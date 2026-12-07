// Ranks and places for the benchmark rows, computed from the blocks it is given. A rank is
// competition ranking (1, 2, 2, 4): ties share a rank. Only numbers are ranked; `{ na }` and `null` are not.
import { BLOCKS, BLOCK_PLATFORM, type BenchApp, type BenchBlock, type BenchPlatform, type BenchRow, type Benchmark } from "./benchmark-types";

/** The app Sonor's numbers belong to, by id. */
export const SONOR_ID = "sonor";

/** Sonor's place in a row: first alone, first tied, behind the first, or no comparison at all. */
export type Place = "win" | "tie" | "loss" | "none";

export interface Ranked {
  app: BenchApp;
  value: number;
  rank: number;
  tied: boolean;
}

export interface Unranked {
  app: BenchApp;
  /** Why the app has no number, when the app cannot run the scenario; null when it is not measured. */
  na: string | null;
}

export interface RowResult {
  row: BenchRow;
  /** Best first. */
  ranked: Ranked[];
  /** In the order of the apps. */
  unranked: Unranked[];
  place: Place;
  /** Sonor's entry in `ranked`, when it has a number. */
  sonor?: Ranked;
  /** The best app other than Sonor, when there is one. */
  best?: Ranked;
}

/** Ranks one row over the apps of the benchmark. Values for an id that is not an app are ignored. */
export function rankRow(apps: BenchApp[], row: BenchRow): RowResult {
  const scored: { app: BenchApp; value: number }[] = [];
  const unranked: Unranked[] = [];
  for (const app of apps) {
    const value = row.values[app.id];
    if (typeof value === "number") scored.push({ app, value });
    else unranked.push({ app, na: typeof value === "object" && value !== null ? value.na : null });
  }

  // Array.sort is stable, so apps with the same value keep the order of the apps.
  scored.sort((a, b) => (row.lower_is_better ? a.value - b.value : b.value - a.value));
  const ranked: Ranked[] = scored.map(({ app, value }) => {
    const rank = scored.findIndex((other) => other.value === value) + 1;
    const tied = scored.filter((other) => other.value === value).length > 1;
    return { app, value, rank, tied };
  });

  const sonor = ranked.find((entry) => entry.app.id === SONOR_ID);
  const best = ranked.find((entry) => entry.app.id !== SONOR_ID);
  let place: Place = "none";
  if (sonor && best) place = sonor.rank > 1 ? "loss" : sonor.tied ? "tie" : "win";

  return { row, ranked, unranked, place, sonor, best };
}

export type Blocks = Record<BenchBlock, Benchmark | null>;

/**
 * The block with only the apps the owner shows, and no value of a hidden app left in it. A row no shown app has a
 * number for is dropped, and so is a group left empty. Sonor always stays; an unknown id is ignored.
 */
export function withShownApps(bench: Benchmark, shown: string[] | "all"): Benchmark {
  const ids = shown === "all" ? null : new Set([SONOR_ID, ...shown]);
  const keep = (id: string) => ids === null || ids.has(id);
  const groups = bench.groups.flatMap((group) => {
    const rows = group.rows
      .map((row) => ({ ...row, values: Object.fromEntries(Object.entries(row.values).filter(([id]) => keep(id))) }))
      .filter((row) => Object.values(row.values).some((value) => typeof value === "number"));
    return rows.length > 0 ? [{ ...group, rows }] : [];
  });
  return { ...bench, apps: bench.apps.filter((app) => keep(app.id)), groups };
}

/** A row id without its profile prefix: `gpu.startup.library_shown` is `startup.library_shown`. */
export function rowKey(id: string): string {
  return id.slice(id.indexOf(".") + 1);
}

/**
 * Marks the rows the page leads with: those whose key (see rowKey) is in `shown`, or every row for 'all'. The others
 * stay, with `headline: false`, so the comparison leaves them out. An unknown key is ignored.
 */
export function withShownRows(bench: Benchmark, shown: string[] | "all"): Benchmark {
  if (shown === "all") return bench;
  const groups = bench.groups.map((group) => ({
    ...group,
    rows: group.rows.map((row) => ({ ...row, headline: shown.includes(rowKey(row.id)) })),
  }));
  return { ...bench, groups };
}

/**
 * The block each machine shows: a real block as it is, a sample block (`sample: true`) only when `dev` is true,
 * and null for a block with nothing to show. The block keeps only the apps its platform's `shownApps` lists and marks
 * its rows by `shownRows`.
 */
export function visibleBenchmarks(
  blocks: Partial<Record<BenchBlock, Benchmark>>,
  dev: boolean,
  shownApps: Record<BenchPlatform, string[] | "all">,
  shownRows: string[] | "all",
): Blocks {
  const shown = {} as Blocks;
  for (const block of BLOCKS) {
    const bench = blocks[block];
    shown[block] = bench && (dev || !bench.sample) ? withShownRows(withShownApps(bench, shownApps[BLOCK_PLATFORM[block]]), shownRows) : null;
  }
  return shown;
}

/** The run count every app shares, or null when the apps were measured in different numbers of runs. */
export function uniformRuns(apps: BenchApp[]): number | null {
  const counts = new Set(apps.map((app) => app.runs));
  return counts.size === 1 ? apps[0].runs : null;
}
