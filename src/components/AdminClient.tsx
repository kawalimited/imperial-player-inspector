"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Shield,
  Lock,
  LogOut,
  Upload,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  FileJson,
  X,
} from "lucide-react";
import type { PlayerIndexEntry } from "@/lib/types";
import { formatNumber, formatTimestamp } from "@/lib/minecraft";

interface StorageHealth {
  configured: boolean;
  missing: string[];
  repo: string | null;
  branch: string;
  dataPath: string;
}

export function AdminClient() {
  const [loadingSession, setLoadingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [storage, setStorage] = useState<StorageHealth | null>(null);
  const [players, setPlayers] = useState<PlayerIndexEntry[]>([]);

  // Login state
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Add player upload form state
  const [playerName, setPlayerName] = useState("");
  const [statsFile, setStatsFile] = useState<File | null>(null);
  const [advFile, setAdvFile] = useState<File | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Replace modal state
  const [editingPlayer, setEditingPlayer] = useState<PlayerIndexEntry | null>(
    null
  );
  const [editStatsFile, setEditStatsFile] = useState<File | null>(null);
  const [editAdvFile, setEditAdvFile] = useState<File | null>(null);
  const [editBusy, setEditBusy] = useState(false);

  // Delete busy state
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);

  async function loadAdminData() {
    const res = await fetch("/api/admin/players", { cache: "no-store" });
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = (await res.json()) as {
      storage?: StorageHealth;
      players?: PlayerIndexEntry[];
      error?: string;
    };
    if (data.storage) setStorage(data.storage);
    if (Array.isArray(data.players)) setPlayers(data.players);
    if (data.error) setFeedback({ type: "error", text: data.error });
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/session", { cache: "no-store" });
        const data = (await res.json()) as {
          authenticated: boolean;
          authConfigured: boolean;
          storage?: StorageHealth;
        };
        if (!active) return;
        setAuthConfigured(data.authConfigured);
        setAuthenticated(data.authenticated);
        if (data.storage) setStorage(data.storage);
        if (data.authenticated) {
          await loadAdminData();
        }
      } catch {
        // ignore initial fetch error
      } finally {
        if (active) setLoadingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setLoginError(data.error ?? "Login gagal.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      await loadAdminData();
    } catch {
      setLoginError("Terjadi kesalahan jaringan saat login.");
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setPlayers([]);
    setFeedback(null);
  }

  async function handleUploadNew(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    if (!playerName.trim()) {
      setFeedback({ type: "error", text: "Nama pemain wajib diisi." });
      return;
    }
    if (!statsFile || !advFile) {
      setFeedback({
        type: "error",
        text: "Harap pilih pasangan file statistics.json DAN advancements.json.",
      });
      return;
    }

    setUploadBusy(true);
    try {
      const fd = new FormData();
      fd.append("playerName", playerName.trim());
      fd.append("statistics", statsFile);
      fd.append("advancements", advFile);

      const res = await fetch("/api/admin/players", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: string;
        players?: PlayerIndexEntry[];
        error?: string;
      };

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Gagal mengunggah data pemain.",
        });
        return;
      }

      if (Array.isArray(data.players)) setPlayers(data.players);
      setFeedback({
        type: "success",
        text: `Data pemain "${playerName.trim()}" berhasil ${
          data.mode === "updated" ? "diperbarui" : "diunggah"
        } ke penyimpanan permanen.`,
      });
      setPlayerName("");
      setStatsFile(null);
      setAdvFile(null);
      e.currentTarget.reset();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat mengunggah file.",
      });
    } finally {
      setUploadBusy(false);
    }
  }

  async function handleReplaceSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPlayer) return;
    setFeedback(null);

    if (!editStatsFile && !editAdvFile) {
      setFeedback({
        type: "error",
        text: "Pilih minimal satu file untuk mengganti data pemain.",
      });
      return;
    }

    setEditBusy(true);
    try {
      const fd = new FormData();
      fd.append("playerName", editingPlayer.name);
      if (editStatsFile) fd.append("statistics", editStatsFile);
      if (editAdvFile) fd.append("advancements", editAdvFile);

      const res = await fetch("/api/admin/players", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        players?: PlayerIndexEntry[];
        error?: string;
      };

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Gagal memperbarui data pemain.",
        });
        return;
      }

      if (Array.isArray(data.players)) setPlayers(data.players);
      setFeedback({
        type: "success",
        text: `Data pemain "${editingPlayer.name}" berhasil diganti.`,
      });
      setEditingPlayer(null);
      setEditStatsFile(null);
      setEditAdvFile(null);
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat memperbarui file.",
      });
    } finally {
      setEditBusy(false);
    }
  }

  async function handleDelete(player: PlayerIndexEntry) {
    const confirmed = window.confirm(
      `Hapus seluruh data JSON milik "${player.name}" (statistics.json & advancements.json)?`
    );
    if (!confirmed) return;

    setDeletingSlug(player.slug);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/players/${player.slug}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        players?: PlayerIndexEntry[];
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Gagal menghapus pemain.",
        });
        return;
      }
      if (Array.isArray(data.players)) setPlayers(data.players);
      setFeedback({
        type: "success",
        text: `Data pemain "${player.name}" telah dihapus permanen.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menghapus pemain.",
      });
    } finally {
      setDeletingSlug(null);
    }
  }

  if (loadingSession) {
    return (
      <div className="pixel-panel p-10 text-center text-sm text-zinc-400">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto py-6 sm:py-10">
        <div className="pixel-panel-red p-6 sm:p-7 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto bg-imperial-red border-2 border-red-400/70 shadow-pixel-sm flex items-center justify-center">
              <Lock className="w-6 h-6 text-white" />
            </div>
            <h1 className="font-pixel text-lg text-white">PANEL ADMIN</h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Masuk untuk mengunggah, mengganti, atau menghapus file JSON pemain
              Imperial Hardcore.
            </p>
          </div>

          {!authConfigured && (
            <div className="bg-amber-950/35 border border-amber-700 p-3 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                Environment variable{" "}
                <code className="font-mono">ADMIN_PASSWORD</code> belum diatur
                di server.
              </span>
            </div>
          )}

          {loginError && (
            <div className="bg-red-950/40 border border-red-700 p-3 text-xs text-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-zinc-300"
              >
                Password Admin
              </label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password admin..."
                className="pixel-input"
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loginBusy || !authConfigured}
              className="pixel-btn-primary w-full text-sm"
            >
              {loginBusy ? "Memverifikasi..." : "Masuk ke Panel Admin"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pixel-panel-red p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-imperial-red border-2 border-red-400/70 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-pixel text-lg sm:text-xl text-white">
              ADMIN DASHBOARD
            </h1>
            <p className="text-xs text-zinc-400">
              Kelola pasangan file{" "}
              <code className="font-mono text-zinc-300">statistics.json</code>{" "}
              &amp;{" "}
              <code className="font-mono text-zinc-300">advancements.json</code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="pixel-btn-secondary text-xs sm:text-sm self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>

      {/* Storage Status */}
      {storage && (
        <div
          className={`pixel-panel p-4 flex items-start gap-3 text-xs sm:text-sm ${
            storage.configured
              ? "border-emerald-800/80 bg-emerald-950/20"
              : "border-amber-700 bg-amber-950/25"
          }`}
        >
          {storage.configured ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            {storage.configured ? (
              <>
                <div className="font-semibold text-emerald-200">
                  Penyimpanan Permanen GitHub Aktif
                </div>
                <div className="text-xs text-zinc-400 font-mono">
                  Repo: {storage.repo} • Branch: {storage.branch} • Folder:{" "}
                  {storage.dataPath}/
                </div>
              </>
            ) : (
              <>
                <div className="font-semibold text-amber-200">
                  Environment Variables Belum Lengkap
                </div>
                <div className="text-xs text-amber-200/80">
                  Tambahkan variabel berikut di Vercel:{" "}
                  <code className="font-mono">
                    {storage.missing.join(", ")}
                  </code>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`pixel-panel p-4 flex items-start justify-between gap-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-700 bg-emerald-950/25 text-emerald-200"
              : "border-red-700 bg-red-950/30 text-red-200"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-zinc-400 hover:text-white"
            aria-label="Tutup pesan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Form */}
      <section className="pixel-panel p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <Upload className="w-4 h-4 text-red-500" />
          <h2 className="font-pixel text-sm text-white">
            TAMBAH / UNGGAH PEMAIN
          </h2>
        </div>

        <form onSubmit={handleUploadNew} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="player-name"
              className="block text-xs font-medium text-zinc-300"
            >
              Nama Pemain Minecraft
            </label>
            <input
              id="player-name"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Contoh: Steve_Imperial"
              className="pixel-input max-w-md"
              required
            />
            <p className="text-[11px] text-zinc-500">
              Kedua file akan otomatis dihubungkan dan disimpan dengan nama
              pemain ini agar tidak tertukar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-zinc-950 border-2 border-dashed border-zinc-700 p-4 space-y-2">
              <label
                htmlFor="stats-file"
                className="flex items-center gap-2 text-xs font-semibold text-zinc-200"
              >
                <FileJson className="w-4 h-4 text-red-400" />
                File statistics.json (Wajib)
              </label>
              <input
                id="stats-file"
                type="file"
                accept=".json,application/json"
                onChange={(e) => setStatsFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:border file:border-zinc-600 file:bg-zinc-900 file:text-zinc-200 file:text-xs hover:file:bg-zinc-800 cursor-pointer"
                required
              />
              {statsFile && (
                <div className="text-[11px] font-mono text-emerald-400 truncate">
                  {statsFile.name} ({Math.ceil(statsFile.size / 1024)} KB)
                </div>
              )}
            </div>

            <div className="bg-zinc-950 border-2 border-dashed border-zinc-700 p-4 space-y-2">
              <label
                htmlFor="adv-file"
                className="flex items-center gap-2 text-xs font-semibold text-zinc-200"
              >
                <FileJson className="w-4 h-4 text-amber-400" />
                File advancements.json (Wajib)
              </label>
              <input
                id="adv-file"
                type="file"
                accept=".json,application/json"
                onChange={(e) => setAdvFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:border file:border-zinc-600 file:bg-zinc-900 file:text-zinc-200 file:text-xs hover:file:bg-zinc-800 cursor-pointer"
                required
              />
              {advFile && (
                <div className="text-[11px] font-mono text-emerald-400 truncate">
                  {advFile.name} ({Math.ceil(advFile.size / 1024)} KB)
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={uploadBusy || !storage?.configured}
            className="pixel-btn-primary text-xs sm:text-sm"
          >
            <Upload className="w-4 h-4" />
            {uploadBusy
              ? "Mengunggah ke GitHub..."
              : "Unggah Pasangan JSON Pemain"}
          </button>
        </form>
      </section>

      {/* Player List Management */}
      <section className="pixel-panel overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex items-center justify-between gap-2">
          <h2 className="font-pixel text-sm text-white">
            PEMAIN TERUNGGAH ({players.length})
          </h2>
          <button
            type="button"
            onClick={() => void loadAdminData()}
            className="pixel-btn-secondary text-xs py-1.5 px-3"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {players.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-400">
            Belum ada pemain yang diunggah.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950 border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-4">Pemain</th>
                  <th className="py-3 px-4">Statistik</th>
                  <th className="py-3 px-4">Advancements</th>
                  <th className="py-3 px-4">Diperbarui</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80 text-sm">
                {players.map((p) => (
                  <tr key={p.slug} className="hover:bg-zinc-900/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{p.name}</div>
                      <div className="font-mono text-[11px] text-zinc-500">
                        {p.slug}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-200 whitespace-nowrap">
                      {formatNumber(p.statsCount)} entri
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-200 whitespace-nowrap">
                      {formatNumber(p.advancementsDone)}/
                      {formatNumber(p.advancementsTotal)}
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-400 whitespace-nowrap">
                      {formatTimestamp(p.updatedAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/players/${p.slug}`}
                          className="pixel-btn-secondary py-1.5 px-2.5 text-xs"
                          title="Lihat profil publik"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlayer(p);
                            setEditStatsFile(null);
                            setEditAdvFile(null);
                          }}
                          className="pixel-btn-secondary py-1.5 px-2.5 text-xs"
                        >
                          Ganti File
                        </button>
                        <button
                          type="button"
                          disabled={deletingSlug === p.slug}
                          onClick={() => void handleDelete(p)}
                          className="inline-flex items-center gap-1 bg-red-950/70 hover:bg-red-800 border-2 border-red-800 text-red-200 px-2.5 py-1.5 text-xs transition-colors disabled:opacity-50"
                          title="Hapus pemain"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Replace Modal */}
      {editingPlayer && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="pixel-panel-red w-full max-w-lg p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-pixel text-sm sm:text-base text-white">
                  GANTI DATA PEMAIN
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Pemain:{" "}
                  <span className="text-white font-semibold">
                    {editingPlayer.name}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlayer(null)}
                className="text-zinc-400 hover:text-white"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReplaceSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  statistics.json baru (opsional)
                </label>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => setEditStatsFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:border file:border-zinc-600 file:bg-zinc-900 file:text-zinc-200 file:text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  advancements.json baru (opsional)
                </label>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => setEditAdvFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:border file:border-zinc-600 file:bg-zinc-900 file:text-zinc-200 file:text-xs"
                />
              </div>

              <p className="text-[11px] text-zinc-500">
                File yang tidak dipilih akan tetap mempertahankan file lama agar
                pasangan data pemain selalu utuh.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlayer(null)}
                  className="pixel-btn-secondary text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="pixel-btn-primary text-xs"
                >
                  {editBusy ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
