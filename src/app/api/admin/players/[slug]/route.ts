import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  deleteRepoFile,
  getStorageHealth,
  readPlayerIndex,
  removePlayerIndexEntry,
} from "@/lib/github";
import { slugifyPlayerName } from "@/lib/minecraft";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  context: { params: { slug: string } }
) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const health = getStorageHealth();
  if (!health.configured) {
    return NextResponse.json(
      { error: `Environment variable belum lengkap: ${health.missing.join(", ")}` },
      { status: 503 }
    );
  }

  const slug = slugifyPlayerName(context.params.slug || "");
  if (!slug) {
    return NextResponse.json(
      { error: "Slug pemain tidak valid." },
      { status: 400 }
    );
  }

  try {
    const { index } = await readPlayerIndex();
    const target = index.players.find((p) => p.slug === slug);

    if (!target) {
      return NextResponse.json(
        { error: "Pemain tidak ditemukan." },
        { status: 404 }
      );
    }

    await deleteRepoFile(
      target.statsPath,
      `Hapus statistics.json milik ${target.name}`
    );
    await deleteRepoFile(
      target.advancementsPath,
      `Hapus advancements.json milik ${target.name}`
    );
    const updated = await removePlayerIndexEntry(slug);

    return NextResponse.json({
      ok: true,
      deleted: target.name,
      players: updated.players,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghapus data pemain.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
