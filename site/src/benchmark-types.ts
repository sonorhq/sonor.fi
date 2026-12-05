// The shape of the benchmark results, the export's public.json (see benchmarks.ts for the data). Kept apart from the
// data so the page's code can use the types and the platform list without importing the data.

export const PLATFORMS = ["linux", "windows"] as const;
export type BenchPlatform = (typeof PLATFORMS)[number];

export interface BenchApp {
  /** Stable id; the Sonor entry is `sonor`. */
  id: string;
  name: string;
  version: string;
  /** Runs this app was measured in. */
  runs: number;
}

/**
 * One measurement for one app: a number, `{ na }` for a scenario the app cannot run (`na` says why, for the
 * page), or `null` when it has not been measured. Only a number is ranked.
 */
export type BenchValue = number | { na: string } | null;

export interface BenchRow {
  id: string;
  label: string;
  unit: string;
  lower_is_better: boolean;
  /** Keyed by app id. An app missing from here is not measured. */
  values: Record<string, BenchValue>;
  /** Set by the page's filter (SHOWN_ROWS): false for a row the page does not lead with. Missing counts as headline. */
  headline?: boolean;
}

export interface BenchGroup {
  label: string;
  rows: BenchRow[];
}

export interface Benchmark {
  platform: BenchPlatform;
  /** The host the numbers were measured on, one line. */
  host: string;
  /** The day of the run, YYYY-MM-DD. */
  date: string;
  /** Runs per app; each number is their median. */
  runs: number;
  apps: BenchApp[];
  groups: BenchGroup[];
  /** Sample numbers for the layout, not results: shown only in development, and the page says so. Leave out for a real export. */
  sample?: boolean;
}
