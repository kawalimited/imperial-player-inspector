import { NextResponse } from "next/server";
import { getGitHubConfig, readPlayerRawFiles } from "@/lib/github";
import {
  parseAdvancementsJson,
  parseStatisticsJson,
  slugifyPlayerName,
} from "@/lib/minecraft";
import type { PlayerDetailPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: { slug: string } }
) {
  if (!getGitHubConfig()) {
    return NextResponse.json(
      { error: "Penyimpanan GitHub belum dikonfigurasi oleh admin." },
      { status: 503 }
    );
  }

  const slug = slugifyPlayerName(context.params.slug || "");
  if (!slug) {
    return NextResponse.json(
      { error: "Nama pemain tidak valid." },
      { status: 400 }
    );
  }

  try {
    const result = await readPlayerRawFiles(slug);
    if (!result) {
      return NextResponse.json(
        { error: "Data pemain tidak ditemukan." },
        { status: 404 }
      );
    }

    const parsedStats = parseStatisticsJson(result.stats);
    const parsedAdvancements = parseAdvancementsJson(result.advancements);

    const payload: PlayerDetailPayload = {
      player: result.player,
      statistics: parsedStats,
      advancements: parsedAdvancements,
    };

    return NextResponse.json(payload);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat data pemain.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
