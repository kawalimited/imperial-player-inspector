import { NextResponse } from "next/server";
import { getGitHubConfig, readPlayerIndex } from "@/lib/github";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!getGitHubConfig()) {
    return NextResponse.json({
      configured: false,
      updatedAt: null,
      players: [],
      message:
        "Penyimpanan GitHub belum dikonfigurasi oleh admin (GITHUB_TOKEN / GITHUB_REPO).",
    });
  }

  try {
    const { index } = await readPlayerIndex();
    return NextResponse.json({
      configured: true,
      updatedAt: index.updatedAt,
      players: index.players,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membaca daftar pemain.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
