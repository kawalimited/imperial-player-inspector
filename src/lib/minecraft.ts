import type {
  ParsedAdvancementItem,
  ParsedStatItem,
  RawAdvancementEntry,
  RawMinecraftAdvancements,
  RawMinecraftStatistics,
  StatCategoryKey,
} from "./types";

export const STANDARD_STAT_CATEGORIES: Array<{
  key: StatCategoryKey;
  label: string;
}> = [
  { key: "minecraft:killed", label: "Killed" },
  { key: "minecraft:killed_by", label: "Killed By" },
  { key: "minecraft:mined", label: "Mined" },
  { key: "minecraft:crafted", label: "Crafted" },
  { key: "minecraft:used", label: "Used" },
  { key: "minecraft:broken", label: "Broken" },
  { key: "minecraft:picked_up", label: "Picked Up" },
  { key: "minecraft:dropped", label: "Dropped" },
  { key: "minecraft:custom", label: "Custom Statistics" },
];

const CATEGORY_LABEL_MAP = new Map<string, string>(
  STANDARD_STAT_CATEGORIES.map((c) => [c.key, c.label])
);

export function getStatCategoryLabel(categoryKey: string): string {
  const known = CATEGORY_LABEL_MAP.get(categoryKey);
  if (known) return known;
  return categoryKey.replace(/^minecraft:/, "").replace(/_/g, " ");
}

export function slugifyPlayerName(rawName: string): string {
  return rawName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function isValidStatisticsJson(
  data: unknown
): data is RawMinecraftStatistics {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  const obj = data as Record<string, unknown>;
  if (!obj.stats || typeof obj.stats !== "object" || Array.isArray(obj.stats)) {
    return false;
  }
  return true;
}

export function isValidAdvancementsJson(
  data: unknown
): data is RawMinecraftAdvancements {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  return true;
}

export function parseStatisticsJson(raw: RawMinecraftStatistics): {
  dataVersion: number | null;
  totalEntries: number;
  categories: Array<{ key: string; label: string; count: number }>;
  items: ParsedStatItem[];
} {
  const dataVersion =
    typeof raw.DataVersion === "number" ? raw.DataVersion : null;
  const statsObj = raw.stats && typeof raw.stats === "object" ? raw.stats : {};

  const items: ParsedStatItem[] = [];
  const countsByKey = new Map<string, number>();

  for (const [categoryKey, entries] of Object.entries(statsObj)) {
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
      continue;
    }
    const categoryLabel = getStatCategoryLabel(categoryKey);
    let count = 0;

    for (const [id, value] of Object.entries(entries)) {
      if (typeof value !== "number" || Number.isNaN(value)) continue;
      items.push({
        categoryKey,
        categoryLabel,
        id,
        value,
      });
      count += 1;
    }
    countsByKey.set(categoryKey, count);
  }

  const orderedCategories: Array<{ key: string; label: string; count: number }> =
    STANDARD_STAT_CATEGORIES.map((cat) => ({
      key: cat.key,
      label: cat.label,
      count: countsByKey.get(cat.key) ?? 0,
    }));

  for (const [key, count] of Array.from(countsByKey.entries())) {
    if (!CATEGORY_LABEL_MAP.has(key)) {
      orderedCategories.push({
        key,
        label: getStatCategoryLabel(key),
        count,
      });
    }
  }

  return {
    dataVersion,
    totalEntries: items.length,
    categories: orderedCategories,
    items,
  };
}

function formatReadableAdvancementName(id: string): string {
  const afterColon = id.includes(":") ? id.split(":").slice(1).join(":") : id;
  const leaf = afterColon.split("/").pop() ?? afterColon;
  return leaf
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function extractLatestTimestamp(
  criteria: Record<string, string> | undefined
): string | null {
  if (!criteria || typeof criteria !== "object") return null;
  const timestamps = Object.values(criteria).filter(
    (v): v is string => typeof v === "string" && v.trim().length > 0
  );
  if (timestamps.length === 0) return null;

  timestamps.sort((a, b) => {
    const tA = Date.parse(a);
    const tB = Date.parse(b);
    if (!Number.isNaN(tA) && !Number.isNaN(tB)) return tB - tA;
    return b.localeCompare(a);
  });

  return timestamps[0];
}

export function parseAdvancementsJson(raw: RawMinecraftAdvancements): {
  dataVersion: number | null;
  totalAll: number;
  doneAll: number;
  totalNonRecipe: number;
  doneNonRecipe: number;
  totalRecipes: number;
  doneRecipes: number;
  items: ParsedAdvancementItem[];
} {
  const dataVersion =
    typeof raw.DataVersion === "number" ? raw.DataVersion : null;

  const items: ParsedAdvancementItem[] = [];
  let doneAll = 0;
  let totalNonRecipe = 0;
  let doneNonRecipe = 0;
  let totalRecipes = 0;
  let doneRecipes = 0;

  for (const [id, entry] of Object.entries(raw)) {
    if (id === "DataVersion") continue;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;

    const adv = entry as RawAdvancementEntry;
    const done = Boolean(adv.done);
    const [namespace, restRaw] = id.includes(":")
      ? [id.split(":")[0], id.split(":").slice(1).join(":")]
      : ["minecraft", id];

    const group = restRaw.includes("/") ? restRaw.split("/")[0] : "other";
    const isRecipe = group === "recipes" || restRaw.startsWith("recipes/");
    const criteriaObj =
      adv.criteria && typeof adv.criteria === "object" ? adv.criteria : undefined;
    const criteriaCount = criteriaObj ? Object.keys(criteriaObj).length : 0;
    const achievedAt = extractLatestTimestamp(criteriaObj);

    if (done) doneAll += 1;
    if (isRecipe) {
      totalRecipes += 1;
      if (done) doneRecipes += 1;
    } else {
      totalNonRecipe += 1;
      if (done) doneNonRecipe += 1;
    }

    items.push({
      id,
      namespace,
      group,
      readableName: formatReadableAdvancementName(id),
      done,
      achievedAt,
      isRecipe,
      criteriaCount,
    });
  }

  // Sort achieved first (newest timestamp first), then alphabetical by ID
  items.sort((a, b) => {
    if (a.done !== b.done) return a.done ? -1 : 1;
    if (a.done && b.done && a.achievedAt && b.achievedAt) {
      const tA = Date.parse(a.achievedAt);
      const tB = Date.parse(b.achievedAt);
      if (!Number.isNaN(tA) && !Number.isNaN(tB) && tA !== tB) {
        return tB - tA;
      }
    }
    return a.id.localeCompare(b.id);
  });

  return {
    dataVersion,
    totalAll: items.length,
    doneAll,
    totalNonRecipe,
    doneNonRecipe,
    totalRecipes,
    doneRecipes,
    items,
  };
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatTimestamp(value: string | null): string {
  if (!value) return "—";
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(parsed));
}
