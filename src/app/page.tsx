import { PlayerListClient } from "@/components/PlayerListClient";
import { getGitHubConfig, readPlayerIndex } from "@/lib/github";
import type { PlayerIndexEntry } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = Boolean(getGitHubConfig());
  let players: PlayerIndexEntry[] = [];
  let errorMessage: string | null = null;

  if (configured) {
    try {
      const { index } = await readPlayerIndex();
      players = index.players;
    } catch (err) {
      errorMessage =
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar pemain dari penyimpanan GitHub.";
    }
  }

  return (
    <PlayerListClient
      initialPlayers={players}
      configured={configured}
      errorMessage={errorMessage}
    />
  );
}
