import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getPlayerFilePaths,
  getRepoFile,
  getStorageHealth,
  putRepoFile,
  readPlayerIndex,
  savePlayerIndexEntry,
} from "@/lib/github";
import {
  isValidAdvancementsJson,
  isValidStatisticsJson,
  parseAdvancementsJson,
  parseStatisticsJson,
  slugifyPlayerName,
} from "@/lib/minecraft";
import type {
  PlayerIndexEntry,
  RawMinecraftAdvancements,
  RawMinecraftStatistics,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB per JSON file

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const health = getStorageHealth();
  if (!health.configured) {
    return NextResponse.json({
      storage: health,
      players: [],
    });
  }

  try {
    const { index } = await readPlayerIndex();
    return NextResponse.json({
      storage: health,
      players: index.players,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membaca data pemain.";
    return NextResponse.json({ error: message, storage: health }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const health = getStorageHealth();
  if (!health.configured) {
    return NextResponse.json(
      {
        error: `Environment variable belum lengkap: ${health.missing.join(", ")}`,
      },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const rawName = String(formData.get("playerName") ?? "").trim();
    const statsInput = formData.get("statistics");
    const advInput = formData.get("advancements");

    if (!rawName || rawName.length < 2 || rawName.length > 32) {
      return NextResponse.json(
        { error: "Nama pemain harus terdiri dari 2 sampai 32 karakter." },
        { status: 400 }
      );
    }

    const slug = slugifyPlayerName(rawName);
    if (!slug) {
      return NextResponse.json(
        { error: "Nama pemain hanya boleh mengandung huruf, angka, _ atau -." },
        { status: 400 }
      );
    }

    const { index } = await readPlayerIndex();
    const existing = index.players.find((p) => p.slug === slug);

    const hasStatsFile = statsInput instanceof File && statsInput.size > 0;
    const hasAdvFile = advInput instanceof File && advInput.size > 0;

    if (!existing && (!hasStatsFile || !hasAdvFile)) {
      return NextResponse.json(
        {
          error:
            "Pemain baru wajib memiliki pasangan file statistics.json DAN advancements.json.",
        },
        { status: 400 }
      );
    }

    if (existing && !hasStatsFile && !hasAdvFile) {
      return NextResponse.json(
        {
          error:
            "Pilih minimal satu file (statistics.json atau advancements.json) untuk diperbarui.",
        },
        { status: 400 }
      );
    }

    const paths = getPlayerFilePaths(slug);
    let rawStats: RawMinecraftStatistics | null = null;
    let rawStatsText: string | null = null;
    let rawAdv: RawMinecraftAdvancements | null = null;
    let rawAdvText: string | null = null;

    if (hasStatsFile) {
      if (statsInput.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: "Ukuran file statistics.json melebihi batas 15 MB." },
          { status: 400 }
        );
      }
      rawStatsText = await statsInput.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawStatsText);
      } catch {
        return NextResponse.json(
          { error: "File statistics.json bukan JSON yang valid." },
          { status: 400 }
        );
      }
      if (!isValidStatisticsJson(parsed)) {
        return NextResponse.json(
          {
            error:
              'Format statistics.json tidak valid. Pastikan file memiliki objek "stats" asli dari Minecraft.',
          },
          { status: 400 }
        );
      }
      rawStats = parsed;
    } else if (existing) {
      const existingStatsFile = await getRepoFile(existing.statsPath);
      if (!existingStatsFile) {
        return NextResponse.json(
          {
            error:
              "File statistics.json lama tidak ditemukan. Unggah ulang kedua file.",
          },
          { status: 400 }
        );
      }
      rawStats = JSON.parse(existingStatsFile.content) as RawMinecraftStatistics;
    }

    if (hasAdvFile) {
      if (advInput.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: "Ukuran file advancements.json melebihi batas 15 MB." },
          { status: 400 }
        );
      }
      rawAdvText = await advInput.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawAdvText);
      } catch {
        return NextResponse.json(
          { error: "File advancements.json bukan JSON yang valid." },
          { status: 400 }
        );
      }
      if (!isValidAdvancementsJson(parsed)) {
        return NextResponse.json(
          {
            error:
              "Format advancements.json tidak valid. Harus berupa objek JSON asli dari Minecraft.",
          },
          { status: 400 }
        );
      }
      rawAdv = parsed;
    } else if (existing) {
      const existingAdvFile = await getRepoFile(existing.advancementsPath);
      if (!existingAdvFile) {
        return NextResponse.json(
          {
            error:
              "File advancements.json lama tidak ditemukan. Unggah ulang kedua file.",
          },
          { status: 400 }
        );
      }
      rawAdv = JSON.parse(existingAdvFile.content) as RawMinecraftAdvancements;
    }

    if (!rawStats || !rawAdv) {
      return NextResponse.json(
        { error: "Pasangan file pemain tidak lengkap." },
        { status: 400 }
      );
    }

    // Store raw original JSON strings unmodified in GitHub
    if (hasStatsFile && rawStatsText !== null) {
      await putRepoFile(
        paths.statsPath,
        rawStatsText,
        `${existing ? "Update" : "Upload"} statistics.json untuk ${rawName}`
      );
    }

    if (hasAdvFile && rawAdvText !== null) {
      await putRepoFile(
        paths.advancementsPath,
        rawAdvText,
        `${existing ? "Update" : "Upload"} advancements.json untuk ${rawName}`
      );
    }

    const parsedStats = parseStatisticsJson(rawStats);
    const parsedAdv = parseAdvancementsJson(rawAdv);

    const activeCategoriesCount = parsedStats.categories.filter(
      (c) => c.count > 0
    ).length;

    const entry: PlayerIndexEntry = {
      slug,
      name: rawName,
      updatedAt: new Date().toISOString(),
      dataVersion: parsedStats.dataVersion ?? parsedAdv.dataVersion ?? null,
      statsCount: parsedStats.totalEntries,
      statsCategoriesCount: activeCategoriesCount,
      advancementsDone: parsedAdv.doneNonRecipe,
      advancementsTotal: parsedAdv.totalNonRecipe,
      recipesDone: parsedAdv.doneRecipes,
      recipesTotal: parsedAdv.totalRecipes,
      statsPath: paths.statsPath,
      advancementsPath: paths.advancementsPath,
    };

    const updatedIndex = await savePlayerIndexEntry(entry);

    return NextResponse.json({
      ok: true,
      mode: existing ? "updated" : "created",
      player: entry,
      players: updatedIndex.players,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menyimpan data pemain.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
