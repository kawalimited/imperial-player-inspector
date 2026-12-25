"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Trophy,
  Search,
  Clock,
  CheckCircle2,
  Circle,
  Filter,
  ArrowUpDown,
} from "lucide-react";
import type { PlayerDetailPayload } from "@/lib/types";
import { formatNumber, formatTimestamp } from "@/lib/minecraft";

interface Props {
  data: PlayerDetailPayload;
  initialTab?: "statistics" | "advancements";
}

type SortMode = "value-desc" | "value-asc" | "id-asc";
type AdvStatusFilter = "done" | "pending" | "all";

const PAGE_SIZE = 60;

export function PlayerProfileClient({
  data,
  initialTab = "statistics",
}: Props) {
  const { player, statistics, advancements } = data;
  const [activeTab, setActiveTab] = useState<"statistics" | "advancements">(
    initialTab
  );

  // Statistics state
  const [statCategory, setStatCategory] = useState<string>("all");
  const [statQuery, setStatQuery] = useState<string>("");
  const [statSort, setStatSort] = useState<SortMode>("value-desc");
  const [statLimit, setStatLimit] = useState<number>(PAGE_SIZE);

  // Advancements state
  const [advStatus, setAdvStatus] = useState<AdvStatusFilter>("done");
  const [advQuery, setAdvQuery] = useState<string>("");
  const [includeRecipes, setIncludeRecipes] = useState<boolean>(false);
  const [advGroup, setAdvGroup] = useState<string>("all");
  const [advLimit, setAdvLimit] = useState<number>(PAGE_SIZE);

  const filteredStats = useMemo(() => {
    const q = statQuery.trim().toLowerCase();
    const list = statistics.items.filter((item) => {
      if (statCategory !== "all" && item.categoryKey !== statCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.categoryKey.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (statSort === "value-desc") {
        if (b.value !== a.value) return b.value - a.value;
        return a.id.localeCompare(b.id);
      }
      if (statSort === "value-asc") {
        if (a.value !== b.value) return a.value - b.value;
        return a.id.localeCompare(b.id);
      }
      return a.id.localeCompare(b.id);
    });

    return sorted;
  }, [statistics.items, statCategory, statQuery, statSort]);

  const advGroups = useMemo(() => {
    const set = new Set<string>();
    for (const item of advancements.items) {
      if (!includeRecipes && item.isRecipe) continue;
      set.add(item.group);
    }
    return Array.from(set).sort();
  }, [advancements.items, includeRecipes]);

  const filteredAdvancements = useMemo(() => {
    const q = advQuery.trim().toLowerCase();
    return advancements.items.filter((item) => {
      if (!includeRecipes && item.isRecipe) return false;
      if (advStatus === "done" && !item.done) return false;
      if (advStatus === "pending" && item.done) return false;
      if (advGroup !== "all" && item.group !== advGroup) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.readableName.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
      );
    });
  }, [advancements.items, includeRecipes, advStatus, advGroup, advQuery]);

  const advCounts = useMemo(() => {
    const base = includeRecipes
      ? { total: advancements.totalAll, done: advancements.doneAll }
      : {
          total: advancements.totalNonRecipe,
          done: advancements.doneNonRecipe,
        };
    return {
      ...base,
      pending: Math.max(0, base.total - base.done),
    };
  }, [includeRecipes, advancements]);

  const advPercent =
    advancements.totalNonRecipe > 0
      ? Math.round(
          (advancements.doneNonRecipe / advancements.totalNonRecipe) * 100
        )
      : 0;

  return (
    <div className="space-y-5">
      {/* Back link */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Pemain
        </Link>
      </div>

      {/* Player Header */}
      <section className="pixel-panel-red p-5 sm:p-6 bg-gradient-to-br from-zinc-950 via-zinc-950 to-red-950/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-red-600 to-zinc-900 border-2 border-red-400/80 shadow-pixel-sm flex items-center justify-center shrink-0 font-pixel text-xl text-white">
              {player.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 space-y-1">
              <h1 className="font-pixel text-lg sm:text-2xl text-white truncate">
                {player.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-red-500" />
                  Diperbarui: {formatTimestamp(player.updatedAt)}
                </span>
                {player.dataVersion && (
                  <span className="font-mono text-zinc-500">
                    DataVersion: {player.dataVersion}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 shrink-0">
            <div className="bg-zinc-950/90 border border-zinc-800 px-3.5 py-2.5">
              <div className="text-[10px] text-zinc-400 uppercase tracking-wider">
                Total Statistik
              </div>
              <div className="font-mono font-bold text-base text-white mt-0.5">
                {formatNumber(statistics.totalEntries)}
              </div>
            </div>
            <div className="bg-zinc-950/90 border border-zinc-800 px-3.5 py-2.5">
              <div className="text-[10px] text-zinc-400 uppercase tracking-wider">
                Advancements
              </div>
              <div className="font-mono font-bold text-base text-amber-400 mt-0.5">
                {formatNumber(advancements.doneNonRecipe)}/
                {formatNumber(advancements.totalNonRecipe)}
              </div>
            </div>
            <div className="bg-zinc-950/90 border border-zinc-800 px-3.5 py-2.5 col-span-2 sm:col-span-1">
              <div className="text-[10px] text-zinc-400 uppercase tracking-wider">
                Progres
              </div>
              <div className="font-mono font-bold text-base text-emerald-400 mt-0.5">
                {advPercent}%
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Tabs */}
      <div className="flex items-center gap-2 border-b-2 border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("statistics")}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border-2 transition-colors ${
            activeTab === "statistics"
              ? "bg-imperial-red border-red-400/70 text-white shadow-pixel-sm"
              : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Statistik ({formatNumber(statistics.totalEntries)})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("advancements")}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border-2 transition-colors ${
            activeTab === "advancements"
              ? "bg-imperial-red border-red-400/70 text-white shadow-pixel-sm"
              : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600"
          }`}
        >
          <Trophy className="w-4 h-4" />
          Advancements ({formatNumber(advancements.doneNonRecipe)}/
          {formatNumber(advancements.totalNonRecipe)})
        </button>
      </div>

      {/* STATISTICS TAB */}
      {activeTab === "statistics" && (
        <section className="space-y-4">
          {/* Search & Sort Controls */}
          <div className="pixel-panel p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={statQuery}
                  onChange={(e) => {
                    setStatQuery(e.target.value);
                    setStatLimit(PAGE_SIZE);
                  }}
                  placeholder="Cari kode item/mob/blok (contoh: mace, heavy_core, shulker_shell, ominous_bottle)..."
                  className="pixel-input pl-10"
                />
              </div>

              <div className="relative sm:w-52 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={statSort}
                  onChange={(e) => setStatSort(e.target.value as SortMode)}
                  className="pixel-input pl-9 pr-3 cursor-pointer"
                  aria-label="Urutkan statistik"
                >
                  <option value="value-desc">Nilai Tertinggi</option>
                  <option value="value-asc">Nilai Terendah</option>
                  <option value="id-asc">Kode ID (A → Z)</option>
                </select>
              </div>
            </div>

            {/* Category Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <Filter className="w-3.5 h-3.5 text-zinc-500 shrink-0 mr-1" />
              <button
                type="button"
                onClick={() => {
                  setStatCategory("all");
                  setStatLimit(PAGE_SIZE);
                }}
                className={`px-2.5 py-1 text-xs font-medium border whitespace-nowrap transition-colors ${
                  statCategory === "all"
                    ? "bg-red-950 border-imperial-red text-white"
                    : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600"
                }`}
              >
                Semua ({formatNumber(statistics.totalEntries)})
              </button>

              {statistics.categories.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setStatCategory(cat.key);
                    setStatLimit(PAGE_SIZE);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium border whitespace-nowrap transition-colors ${
                    statCategory === cat.key
                      ? "bg-red-950 border-imperial-red text-white"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600"
                  }`}
                >
                  {cat.label} ({formatNumber(cat.count)})
                </button>
              ))}
            </div>
          </div>

          {/* Count indicator */}
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span>
              Ditemukan{" "}
              <span className="text-white font-semibold">
                {formatNumber(filteredStats.length)}
              </span>{" "}
              entri statistik asli
            </span>
            {statQuery && (
              <button
                type="button"
                onClick={() => setStatQuery("")}
                className="text-red-400 hover:underline"
              >
                Reset pencarian
              </button>
            )}
          </div>

          {/* Statistics Table */}
          <div className="pixel-panel overflow-hidden">
            {filteredStats.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-400">
                Tidak ada statistik yang cocok dengan filter atau pencarian saat
                ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-950 border-b-2 border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
                      <th className="py-3 px-4 font-semibold">Kategori</th>
                      <th className="py-3 px-4 font-semibold">
                        Kode ID Minecraft
                      </th>
                      <th className="py-3 px-4 font-semibold text-right">
                        Nilai
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80 text-sm">
                    {filteredStats.slice(0, statLimit).map((item) => (
                      <tr
                        key={`${item.categoryKey}::${item.id}`}
                        className="hover:bg-zinc-900/70 transition-colors"
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 text-[11px] font-medium bg-zinc-950 border border-zinc-700 text-red-300">
                            {item.categoryLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs sm:text-sm text-zinc-100 break-all">
                          {item.id}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-right text-white whitespace-nowrap tabular-nums">
                          {formatNumber(item.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {filteredStats.length > statLimit && (
              <div className="p-3 bg-zinc-950/70 border-t border-zinc-800 text-center">
                <button
                  type="button"
                  onClick={() => setStatLimit((prev) => prev + PAGE_SIZE)}
                  className="pixel-btn-secondary text-xs"
                >
                  Tampilkan Lebih Banyak (
                  {formatNumber(filteredStats.length - statLimit)} tersisa)
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ADVANCEMENTS TAB */}
      {activeTab === "advancements" && (
        <section className="space-y-4">
          {/* Controls */}
          <div className="pixel-panel p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={advQuery}
                  onChange={(e) => {
                    setAdvQuery(e.target.value);
                    setAdvLimit(PAGE_SIZE);
                  }}
                  placeholder="Cari ID atau nama advancement..."
                  className="pixel-input pl-10"
                />
              </div>

              <div className="sm:w-48 shrink-0">
                <select
                  value={advGroup}
                  onChange={(e) => {
                    setAdvGroup(e.target.value);
                    setAdvLimit(PAGE_SIZE);
                  }}
                  className="pixel-input cursor-pointer"
                  aria-label="Filter grup advancement"
                >
                  <option value="all">Semua Grup</option>
                  {advGroups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAdvStatus("done");
                    setAdvLimit(PAGE_SIZE);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors ${
                    advStatus === "done"
                      ? "bg-emerald-950/70 border-emerald-600 text-emerald-200"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Diperoleh ({formatNumber(advCounts.done)})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdvStatus("pending");
                    setAdvLimit(PAGE_SIZE);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors ${
                    advStatus === "pending"
                      ? "bg-red-950/70 border-imperial-red text-red-200"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                  }`}
                >
                  <Circle className="w-3.5 h-3.5" />
                  Belum Diperoleh ({formatNumber(advCounts.pending)})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdvStatus("all");
                    setAdvLimit(PAGE_SIZE);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
                    advStatus === "all"
                      ? "bg-zinc-800 border-zinc-500 text-white"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                  }`}
                >
                  Semua ({formatNumber(advCounts.total)})
                </button>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeRecipes}
                  onChange={(e) => {
                    setIncludeRecipes(e.target.checked);
                    setAdvGroup("all");
                    setAdvLimit(PAGE_SIZE);
                  }}
                  className="accent-red-600 w-3.5 h-3.5"
                />
                Sertakan recipes ({formatNumber(advancements.totalRecipes)})
              </label>
            </div>
          </div>

          <div className="text-xs text-zinc-400 px-1">
            Menampilkan{" "}
            <span className="text-white font-semibold">
              {formatNumber(filteredAdvancements.length)}
            </span>{" "}
            entri advancement dari file JSON asli
          </div>

          {/* Advancements List */}
          <div className="pixel-panel overflow-hidden">
            {filteredAdvancements.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-400">
                Tidak ada advancement yang cocok dengan filter saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-950 border-b-2 border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold">
                        Advancement &amp; ID Asli
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">
                        Waktu Perolehan
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80 text-sm">
                    {filteredAdvancements.slice(0, advLimit).map((adv) => (
                      <tr
                        key={adv.id}
                        className="hover:bg-zinc-900/70 transition-colors"
                      >
                        <td className="py-3 px-4 whitespace-nowrap align-top">
                          {adv.done ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-emerald-950/70 border border-emerald-700 text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              SELESAI
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-zinc-950 border border-zinc-700 text-zinc-400">
                              <Circle className="w-3 h-3" />
                              BELUM
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-white text-sm">
                            {adv.readableName}
                          </div>
                          <div className="font-mono text-xs text-zinc-400 break-all mt-0.5">
                            {adv.id}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-zinc-300 whitespace-nowrap align-top">
                          {adv.achievedAt ? (
                            <div>
                              <div>{formatTimestamp(adv.achievedAt)}</div>
                              <div className="font-mono text-[10px] text-zinc-500 mt-0.5">
                                {adv.achievedAt}
                              </div>
                            </div>
                          ) : (
                            <span className="text-zinc-600">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {filteredAdvancements.length > advLimit && (
              <div className="p-3 bg-zinc-950/70 border-t border-zinc-800 text-center">
                <button
                  type="button"
                  onClick={() => setAdvLimit((prev) => prev + PAGE_SIZE)}
                  className="pixel-btn-secondary text-xs"
                >
                  Tampilkan Lebih Banyak (
                  {formatNumber(filteredAdvancements.length - advLimit)} tersisa)
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
