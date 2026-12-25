"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  BarChart3,
  Trophy,
  ArrowRight,
  Clock,
  AlertTriangle,
  Database,
  Users,
} from "lucide-react";
import type { PlayerIndexEntry } from "@/lib/types";
import { formatNumber, formatTimestamp } from "@/lib/minecraft";

interface Props {
  initialPlayers: PlayerIndexEntry[];
  configured: boolean;
  errorMessage?: string | null;
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "?";
  return cleaned.slice(0, 2).toUpperCase();
}

export function PlayerListClient({
  initialPlayers,
  configured,
  errorMessage,
}: Props) {
  const [query, setQuery] = useState("");

  const filteredPlayers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return initialPlayers;
    return initialPlayers.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
    );
  }, [initialPlayers, query]);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="pixel-panel-red p-5 sm:p-7 bg-gradient-to-br from-zinc-950 via-zinc-950 to-red-950/35">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-red-950/80 border border-red-700/70 text-[11px] font-pixel text-red-300 tracking-wider">
              <Database className="w-3.5 h-3.5" />
              DATA JSON ASLI SERVER
            </div>
            <h1 className="font-pixel text-xl sm:text-3xl text-white tracking-wide leading-tight">
              IMPERIAL PLAYER{" "}
              <span className="text-imperial-red">INSPECTOR</span>
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Periksa statistik dan pencapaian (Advancements) setiap pemain{" "}
              <span className="text-white font-semibold">Imperial Hardcore</span>{" "}
              secara terbuka. Cari kode item, mob, atau blok asli seperti{" "}
              <code className="font-mono text-xs bg-zinc-900 border border-zinc-700 px-1.5 py-0.5 text-red-300">
                minecraft:mace
              </code>{" "}
              dan{" "}
              <code className="font-mono text-xs bg-zinc-900 border border-zinc-700 px-1.5 py-0.5 text-red-300">
                minecraft:heavy_core
              </code>
              .
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="bg-zinc-950/90 border-2 border-zinc-800 px-4 py-3 text-center">
              <div className="text-[11px] text-zinc-400 uppercase tracking-wider flex items-center justify-center gap-1">
                <Users className="w-3.5 h-3.5 text-red-500" />
                Pemain
              </div>
              <div className="font-pixel text-xl sm:text-2xl text-white mt-1">
                {formatNumber(initialPlayers.length)}
              </div>
            </div>
            <div className="bg-zinc-950/90 border-2 border-zinc-800 px-4 py-3 text-center">
              <div className="text-[11px] text-zinc-400 uppercase tracking-wider">
                Akses
              </div>
              <div className="font-pixel text-sm sm:text-base text-emerald-400 mt-2">
                PUBLIK
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Error / Config Notice */}
      {!configured && (
        <div className="pixel-panel border-amber-700/80 bg-amber-950/25 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-200 space-y-1">
            <p className="font-semibold">
              Penyimpanan GitHub belum dikonfigurasi.
            </p>
            <p className="text-amber-200/80 text-xs sm:text-sm">
              Admin perlu menambahkan{" "}
              <code className="font-mono bg-zinc-950 px-1 py-0.5 border border-amber-800/60">
                GITHUB_TOKEN
              </code>
              ,{" "}
              <code className="font-mono bg-zinc-950 px-1 py-0.5 border border-amber-800/60">
                GITHUB_REPO
              </code>
              , dan{" "}
              <code className="font-mono bg-zinc-950 px-1 py-0.5 border border-amber-800/60">
                ADMIN_PASSWORD
              </code>{" "}
              pada environment variables Vercel.
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="pixel-panel border-red-700 bg-red-950/30 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="text-sm text-red-200">{errorMessage}</div>
        </div>
      )}

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama pemain..."
            className="pixel-input pl-10"
            aria-label="Cari nama pemain"
          />
        </div>
        <div className="text-xs text-zinc-400">
          Menampilkan{" "}
          <span className="text-white font-semibold">
            {filteredPlayers.length}
          </span>{" "}
          dari {initialPlayers.length} pemain
        </div>
      </div>

      {/* Player Cards Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="pixel-panel p-8 sm:p-12 text-center space-y-3">
          <div className="w-12 h-12 mx-auto bg-zinc-900 border-2 border-zinc-700 flex items-center justify-center">
            <Users className="w-6 h-6 text-zinc-500" />
          </div>
          <h2 className="font-pixel text-sm sm:text-base text-zinc-200">
            {initialPlayers.length === 0
              ? "BELUM ADA DATA PEMAIN"
              : "PEMAIN TIDAK DITEMUKAN"}
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            {initialPlayers.length === 0
              ? "Belum ada file statistics.json dan advancements.json yang diunggah. Admin dapat mengunggah data melalui Panel Admin."
              : `Tidak ada pemain yang cocok dengan pencarian "${query}".`}
          </p>
          {initialPlayers.length === 0 && (
            <div className="pt-2">
              <Link href="/admin" className="pixel-btn-primary text-xs sm:text-sm">
                Buka Panel Admin
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlayers.map((player) => {
            const advPercent =
              player.advancementsTotal > 0
                ? Math.round(
                    (player.advancementsDone / player.advancementsTotal) * 100
                  )
                : 0;

            return (
              <Link
                key={player.slug}
                href={`/players/${player.slug}`}
                className="pixel-panel group hover:border-imperial-red transition-colors flex flex-col justify-between p-4 sm:p-5 gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 bg-gradient-to-br from-red-700 to-zinc-900 border-2 border-red-500/70 flex items-center justify-center shrink-0 font-pixel text-sm text-white shadow-pixel-sm">
                        {getInitials(player.name)}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-semibold text-white text-base group-hover:text-red-400 transition-colors truncate">
                          {player.name}
                        </h2>
                        <div className="text-[11px] font-mono text-zinc-500 truncate">
                          {player.dataVersion
                            ? `DataVersion ${player.dataVersion}`
                            : player.slug}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-imperial-red group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-zinc-950/80 border border-zinc-800 p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                        <BarChart3 className="w-3.5 h-3.5 text-red-500" />
                        Statistik
                      </div>
                      <div className="font-mono font-semibold text-sm text-zinc-100 mt-1">
                        {formatNumber(player.statsCount)}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        {player.statsCategoriesCount} kategori aktif
                      </div>
                    </div>

                    <div className="bg-zinc-950/80 border border-zinc-800 p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        Advancements
                      </div>
                      <div className="font-mono font-semibold text-sm text-zinc-100 mt-1">
                        {formatNumber(player.advancementsDone)}/
                        {formatNumber(player.advancementsTotal)}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        {advPercent}% selesai
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="h-2 w-full bg-zinc-950 border border-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-imperial-red"
                        style={{ width: `${Math.min(100, Math.max(0, advPercent))}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1 truncate">
                    <Clock className="w-3 h-3 shrink-0" />
                    {formatTimestamp(player.updatedAt)}
                  </span>
                  <span className="text-red-400 font-medium shrink-0">
                    Inspeksi
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
