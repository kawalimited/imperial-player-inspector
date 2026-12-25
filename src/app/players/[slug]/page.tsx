import Link from "next/link";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { PlayerProfileClient } from "@/components/PlayerProfileClient";
import { getGitHubConfig, readPlayerRawFiles } from "@/lib/github";
import {
  parseAdvancementsJson,
  parseStatisticsJson,
  slugifyPlayerName,
} from "@/lib/minecraft";
import type { PlayerDetailPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PlayerDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { tab?: string };
}) {
  const slug = slugifyPlayerName(params.slug || "");

  if (!getGitHubConfig()) {
    return (
      <div className="pixel-panel p-8 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
        <h1 className="font-pixel text-base text-white">
          PENYIMPANAN BELUM DIKONFIGURASI
        </h1>
        <p className="text-sm text-zinc-400">
          Admin perlu mengatur environment variables GitHub di Vercel.
        </p>
        <Link href="/" className="pixel-btn-secondary text-xs">
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  let payload: PlayerDetailPayload | null = null;
  let errorMessage: string | null = null;

  try {
    const result = await readPlayerRawFiles(slug);
    if (result) {
      payload = {
        player: result.player,
        statistics: parseStatisticsJson(result.stats),
        advancements: parseAdvancementsJson(result.advancements),
      };
    }
  } catch (err) {
    errorMessage =
      err instanceof Error ? err.message : "Gagal memuat data pemain.";
  }

  if (errorMessage) {
    return (
      <div className="pixel-panel border-red-700 p-8 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-red-400 mx-auto" />
        <h1 className="font-pixel text-base text-white">GAGAL MEMUAT DATA</h1>
        <p className="text-sm text-red-200">{errorMessage}</p>
        <Link href="/" className="pixel-btn-secondary text-xs">
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Pemain
        </Link>
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="pixel-panel p-8 text-center space-y-4">
        <h1 className="font-pixel text-base text-white">
          PEMAIN TIDAK DITEMUKAN
        </h1>
        <p className="text-sm text-zinc-400">
          Data untuk pemain{" "}
          <code className="font-mono text-red-300">{params.slug}</code> belum
          tersedia atau telah dihapus.
        </p>
        <Link href="/" className="pixel-btn-primary text-xs">
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Pemain
        </Link>
      </div>
    );
  }

  const initialTab =
    searchParams.tab === "advancements" ? "advancements" : "statistics";

  return <PlayerProfileClient data={payload} initialTab={initialTab} />;
}
