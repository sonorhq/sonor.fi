// The shapes of the /compare data and of its computed view. The answers are in features-compared.ts, the calculations
// in comparison.ts. Kept apart so the page can use the types without importing the data.
import type { Ranked, RowResult } from "./benchmark-results";
import type { CompareHostId } from "./compare-hosts";

/** One answer: yes, in part (half a point), no, or not confirmed (counted as no). */
export type Has = "yes" | "part" | "no" | "unknown";

export interface FeatureCell {
  has: Has;
  /** A short qualifier shown with the answer. */
  note?: string;
  /** An https link for another player; a sonor.fi path for Sonor's own answers. */
  source?: string;
}

export interface FeatureRow {
  /** Stable slug of the label. */
  id: string;
  label: string;
  note?: string;
  /** Keyed by app id. A player missing from here is not confirmed. */
  values: Record<string, FeatureCell>;
}

export interface FeatureGroup {
  label: string;
  rows: FeatureRow[];
}

export interface FeatureApp {
  home: string;
  /** The name the map and the matrix header use, when the full name is too long. */
  short?: string;
}

export interface FeatureData {
  /** The day the answers were read, YYYY-MM-DD. */
  checked: string;
  /** Keyed by app id, the same ids as the benchmark block. */
  apps: Record<string, FeatureApp>;
  groups: FeatureGroup[];
}

export interface FeatureRef {
  id: string;
  label: string;
}

export interface PlayerScore {
  id: string;
  name: string;
  short: string;
  version: string;
  home: string;
  /** Headline rows this player has a number in. */
  measured: number;
  topThree: number;
  firsts: number;
  /** Mean of the fractional places over the measured rows; lower is better. */
  average: number;
  /** Share of the measured rows in the top three, from 0 to 1. */
  topThreeShare: number;
  /** 1 is the fastest, by top-three share, ties broken by average place. */
  speedPlace: number;
  features: number;
  /** Points per feature group, keyed by group label. */
  groups: Record<string, number>;
  /** Sonor's record against this player over the rows both have. Absent for Sonor. */
  headToHead?: { wins: number; ties: number; losses: number };
}

export interface LossCard {
  text: string;
  result: RowResult;
  /** Sonor and up to three best other players, best first. */
  bars: Ranked[];
}

export interface CategoryPlaces {
  label: string;
  /** Players with a row in the category. */
  of: number;
  /** Keyed by app id; null for a player with no row in the category. */
  places: Record<string, number | null>;
}

export interface Combination {
  title: string;
  text: string;
  /** App ids that answer yes to every row of the combination, in speed order. */
  owners: string[];
}

export interface MatrixRow {
  id: string;
  label: string;
  note?: string;
  /** Keyed by the compared players' ids; a player with no entry is not confirmed. */
  answers: Record<string, FeatureCell>;
}

export interface MatrixGroup {
  label: string;
  rows: MatrixRow[];
}

export interface MemoryFact {
  /** Sonor's idle memory, rounded, in the row's unit. */
  value: number;
  unit: string;
  /** The two lightest players that are lighter than Sonor, lightest first. */
  others: { name: string; value: number }[];
}

/** What the home page's teaser shows: the computed numbers only, never the rows. */
export interface CompareSummary {
  /** The machine the numbers are for, in words, such as "a fast desktop". */
  phrase: string;
  players: number;
  topThree: number;
  measured: number;
  features: number;
  featureRows: number;
  memory: MemoryFact | null;
  /** Sonor's top three on the other machine, when that machine has a view. */
  alsoOn: {
    id: CompareHostId;
    label: string;
    phrase: string;
    href: string;
    topThree: number;
    measured: number;
  } | null;
}

/** A machine the page can show, with its link. */
export interface HostOption {
  id: CompareHostId;
  label: string;
  href: string;
}

export interface Comparison {
  host: string;
  date: string;
  /** Runs every player was measured in, or null when they differ. */
  runs: number | null;
  checked: string;
  headlineRows: number;
  featureRows: number;
  /** Players in speed order. */
  players: PlayerScore[];
  /** Ids of players ahead of Sonor on speed and on features, under either speed measure. */
  dominators: string[];
  groups: { label: string; rows: number }[];
  sonorLacks: FeatureRef[];
  onlySonor: FeatureRef[];
  categories: CategoryPlaces[];
  combinations: Combination[];
  lossCards: LossCard[];
  measured: RowResult[];
  /** Sonor's idle memory against the lighter players, or null when Sonor is the lightest. */
  memory: MemoryFact | null;
  /** Sonor's idle memory when it is strictly the lightest of every compared player, or null; a tie for first is null. */
  lightest: { value: number; unit: string } | null;
  /** Every feature row, by group, answered by the compared players only. */
  matrix: MatrixGroup[];
}
