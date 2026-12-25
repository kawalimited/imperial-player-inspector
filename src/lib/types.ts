export type StatCategoryKey =
  | "minecraft:killed"
  | "minecraft:killed_by"
  | "minecraft:mined"
  | "minecraft:crafted"
  | "minecraft:used"
  | "minecraft:broken"
  | "minecraft:picked_up"
  | "minecraft:dropped"
  | "minecraft:custom";

export interface RawMinecraftStatistics {
  stats?: Record<string, Record<string, number>>;
  DataVersion?: number;
  [key: string]: unknown;
}

export interface RawAdvancementEntry {
  criteria?: Record<string, string>;
  done?: boolean;
}

export type RawMinecraftAdvancements = Record<
  string,
  RawAdvancementEntry | number | unknown
>;

export interface PlayerIndexEntry {
  slug: string;
  name: string;
  updatedAt: string;
  dataVersion: number | null;
  statsCount: number;
  statsCategoriesCount: number;
  advancementsDone: number;
  advancementsTotal: number;
  recipesDone: number;
  recipesTotal: number;
  statsPath: string;
  advancementsPath: string;
}

export interface PlayerIndexFile {
  version: number;
  updatedAt: string;
  players: PlayerIndexEntry[];
}

export interface ParsedStatItem {
  categoryKey: string;
  categoryLabel: string;
  id: string;
  value: number;
}

export interface ParsedAdvancementItem {
  id: string;
  namespace: string;
  group: string;
  readableName: string;
  done: boolean;
  achievedAt: string | null;
  isRecipe: boolean;
  criteriaCount: number;
}

export interface PlayerDetailPayload {
  player: PlayerIndexEntry;
  statistics: {
    dataVersion: number | null;
    totalEntries: number;
    categories: Array<{
      key: string;
      label: string;
      count: number;
    }>;
    items: ParsedStatItem[];
  };
  advancements: {
    dataVersion: number | null;
    totalAll: number;
    doneAll: number;
    totalNonRecipe: number;
    doneNonRecipe: number;
    totalRecipes: number;
    doneRecipes: number;
    items: ParsedAdvancementItem[];
  };
}
