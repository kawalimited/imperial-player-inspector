import type {
  PlayerIndexEntry,
  PlayerIndexFile,
  RawMinecraftAdvancements,
  RawMinecraftStatistics,
} from "./types";

const GITHUB_API_BASE = "https://api.github.com";

export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  dataPath: string;
}

export function getGitHubConfig(): GitHubConfig | null {
  const token = process.env.GITHUB_TOKEN?.trim();
  const repoFull = process.env.GITHUB_REPO?.trim();
  const branch = process.env.GITHUB_BRANCH?.trim() || "main";
  const rawDataPath = process.env.GITHUB_DATA_PATH?.trim() || "data";
  const dataPath = rawDataPath.replace(/^\/+|\/+$/g, "") || "data";

  if (!token || !repoFull || !repoFull.includes("/")) return null;
  const [owner, repo] = repoFull.split("/");
  if (!owner || !repo) return null;

  return { token, owner, repo, branch, dataPath };
}

export function getStorageHealth() {
  const missing: string[] = [];
  if (!process.env.GITHUB_TOKEN?.trim()) missing.push("GITHUB_TOKEN");
  if (!process.env.GITHUB_REPO?.trim() || !process.env.GITHUB_REPO.includes("/")) {
    missing.push("GITHUB_REPO");
  }
  if (!process.env.ADMIN_PASSWORD?.trim()) missing.push("ADMIN_PASSWORD");

  return {
    configured: missing.length === 0,
    missing,
    repo: process.env.GITHUB_REPO?.trim() || null,
    branch: process.env.GITHUB_BRANCH?.trim() || "main",
    dataPath:
      (process.env.GITHUB_DATA_PATH?.trim() || "data").replace(/^\/+|\/+$/g, "") ||
      "data",
  };
}

function buildHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Imperial-Player-Inspector/1.0",
    "Content-Type": "application/json",
  };
}

function encodePath(filePath: string): string {
  return filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

interface GitHubFileResponse {
  sha: string;
  content?: string;
  encoding?: string;
  download_url?: string | null;
}

export async function getRepoFile(
  filePath: string
): Promise<{ content: string; sha: string } | null> {
  const cfg = getGitHubConfig();
  if (!cfg) {
    throw new Error(
      "Penyimpanan GitHub belum dikonfigurasi. Periksa GITHUB_TOKEN dan GITHUB_REPO."
    );
  }

  const url = `${GITHUB_API_BASE}/repos/${cfg.owner}/${cfg.repo}/contents/${encodePath(
    filePath
  )}?ref=${encodeURIComponent(cfg.branch)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: buildHeaders(cfg.token),
    cache: "no-store",
  });

  if (res.status === 404) return null;

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub GET gagal (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as GitHubFileResponse;

  // Handle files larger than 1MB where GitHub omits inline content
  if (typeof data.content === "string" && data.content.length > 0) {
    const decoded = Buffer.from(
      data.content.replace(/\n/g, ""),
      "base64"
    ).toString("utf8");
    return { content: decoded, sha: data.sha };
  }

  if (data.download_url) {
    const rawRes = await fetch(data.download_url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "User-Agent": "Imperial-Player-Inspector/1.0",
      },
      cache: "no-store",
    });
    if (!rawRes.ok) {
      throw new Error(`Gagal mengunduh file besar dari GitHub (${rawRes.status}).`);
    }
    const text = await rawRes.text();
    return { content: text, sha: data.sha };
  }

  return { content: "", sha: data.sha };
}

export async function putRepoFile(
  filePath: string,
  content: string,
  message: string,
  existingSha?: string
): Promise<string> {
  const cfg = getGitHubConfig();
  if (!cfg) {
    throw new Error(
      "Penyimpanan GitHub belum dikonfigurasi. Periksa GITHUB_TOKEN dan GITHUB_REPO."
    );
  }

  let sha = existingSha;
  if (!sha) {
    const current = await getRepoFile(filePath);
    sha = current?.sha;
  }

  const url = `${GITHUB_API_BASE}/repos/${cfg.owner}/${cfg.repo}/contents/${encodePath(
    filePath
  )}`;

  const body: Record<string, string> = {
    message,
    content: Buffer.from(content, "utf8").toString("base64"),
    branch: cfg.branch,
  };
  if (sha) body.sha = sha;

  const res = await fetch(url, {
    method: "PUT",
    headers: buildHeaders(cfg.token),
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub PUT gagal (${res.status}): ${errText.slice(0, 220)}`);
  }

  const result = (await res.json()) as { content?: { sha?: string } };
  return result.content?.sha ?? "";
}

export async function deleteRepoFile(
  filePath: string,
  message: string
): Promise<boolean> {
  const cfg = getGitHubConfig();
  if (!cfg) {
    throw new Error(
      "Penyimpanan GitHub belum dikonfigurasi. Periksa GITHUB_TOKEN dan GITHUB_REPO."
    );
  }

  const current = await getRepoFile(filePath);
  if (!current) return false;

  const url = `${GITHUB_API_BASE}/repos/${cfg.owner}/${cfg.repo}/contents/${encodePath(
    filePath
  )}`;

  const res = await fetch(url, {
    method: "DELETE",
    headers: buildHeaders(cfg.token),
    body: JSON.stringify({
      message,
      sha: current.sha,
      branch: cfg.branch,
    }),
    cache: "no-store",
  });

  if (!res.ok && res.status !== 404) {
    const errText = await res.text();
    throw new Error(`GitHub DELETE gagal (${res.status}): ${errText.slice(0, 220)}`);
  }

  return true;
}

export function getIndexPath(): string {
  const cfg = getGitHubConfig();
  const base = cfg?.dataPath ?? "data";
  return `${base}/index.json`;
}

export function getPlayerFilePaths(slug: string): {
  statsPath: string;
  advancementsPath: string;
} {
  const cfg = getGitHubConfig();
  const base = cfg?.dataPath ?? "data";
  return {
    statsPath: `${base}/players/${slug}/statistics.json`,
    advancementsPath: `${base}/players/${slug}/advancements.json`,
  };
}

export async function readPlayerIndex(): Promise<{
  index: PlayerIndexFile;
  sha?: string;
}> {
  const indexPath = getIndexPath();
  const file = await getRepoFile(indexPath);

  if (!file) {
    return {
      index: {
        version: 1,
        updatedAt: new Date().toISOString(),
        players: [],
      },
    };
  }

  try {
    const parsed = JSON.parse(file.content) as PlayerIndexFile;
    if (!Array.isArray(parsed.players)) {
      return {
        index: {
          version: 1,
          updatedAt: new Date().toISOString(),
          players: [],
        },
        sha: file.sha,
      };
    }
    return { index: parsed, sha: file.sha };
  } catch {
    return {
      index: {
        version: 1,
        updatedAt: new Date().toISOString(),
        players: [],
      },
      sha: file.sha,
    };
  }
}

export async function savePlayerIndexEntry(
  entry: PlayerIndexEntry
): Promise<PlayerIndexFile> {
  const indexPath = getIndexPath();

  for (let attempt = 0; attempt < 2; attempt++) {
    const { index, sha } = await readPlayerIndex();
    const filtered = index.players.filter((p) => p.slug !== entry.slug);
    filtered.push(entry);
    filtered.sort((a, b) => a.name.localeCompare(b.name));

    const updated: PlayerIndexFile = {
      version: 1,
      updatedAt: new Date().toISOString(),
      players: filtered,
    };

    try {
      await putRepoFile(
        indexPath,
        JSON.stringify(updated, null, 2),
        `Update index pemain: ${entry.name}`,
        sha
      );
      return updated;
    } catch (err) {
      if (attempt === 0 && err instanceof Error && err.message.includes("409")) {
        continue;
      }
      throw err;
    }
  }

  throw new Error("Gagal memperbarui index pemain karena konflik GitHub.");
}

export async function removePlayerIndexEntry(
  slug: string
): Promise<PlayerIndexFile> {
  const indexPath = getIndexPath();
  const { index, sha } = await readPlayerIndex();
  const updated: PlayerIndexFile = {
    version: 1,
    updatedAt: new Date().toISOString(),
    players: index.players.filter((p) => p.slug !== slug),
  };

  if (sha) {
    await putRepoFile(
      indexPath,
      JSON.stringify(updated, null, 2),
      `Hapus pemain dari index: ${slug}`,
      sha
    );
  }

  return updated;
}

export async function readPlayerRawFiles(slug: string): Promise<{
  player: PlayerIndexEntry;
  stats: RawMinecraftStatistics;
  advancements: RawMinecraftAdvancements;
} | null> {
  const { index } = await readPlayerIndex();
  const player = index.players.find((p) => p.slug === slug);
  if (!player) return null;

  const [statsFile, advFile] = await Promise.all([
    getRepoFile(player.statsPath),
    getRepoFile(player.advancementsPath),
  ]);

  if (!statsFile || !advFile) return null;

  const stats = JSON.parse(statsFile.content) as RawMinecraftStatistics;
  const advancements = JSON.parse(advFile.content) as RawMinecraftAdvancements;

  return { player, stats, advancements };
}
