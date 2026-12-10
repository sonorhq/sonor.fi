// The /compare numbers, computed from the benchmark block and the feature answers passed in. Pure and client-safe:
// this file imports neither data file, so the tests can feed it fixtures.
import { rankRow, rowKey, SONOR_ID, uniformRuns, withShownApps, withShownRows, type RowResult } from "./benchmark-results";
import type { Benchmark, BenchRow } from "./benchmark-types";
import type { CompareHost } from "./compare-hosts";
import type {
  CategoryPlaces,
  CompareSummary,
  Combination,
  Comparison,
  FeatureData,
  FeatureRef,
  FeatureRow,
  Has,
  LossCard,
  MemoryFact,
  PlayerScore,
} from "./comparison-types";

/** The scorecard's groups of headline rows, by row key (see rowKey). */
export const CATEGORIES: { label: string; rows: string[] }[] = [
  { label: "Startup", rows: ["startup.library_shown", "warm.settled"] },
  { label: "Memory", rows: ["idle.pss_total", "play.pss_total"] },
  { label: "CPU and wakeups", rows: ["idle.wakeups", "visible.cpu_total", "hidden.cpu_total", "visible.wakeups_app"] },
  { label: "Long lists", rows: ["open.settled", "scroll.cpu_seconds", "scroll.fps"] },
  {
    label: "Playback",
    rows: [
      "start.first_visual",
      "t2a.first_audio",
      "gapless.mp3.silences",
      "gapless.mp3.discontinuities",
      "gapless.flac.silences",
      "gapless.flac.discontinuities",
    ],
  },
];

/** Whether a loss card's sentence is true on a machine; rows are the machine's ranked rows, by row id. */
type LossCheck = (result: RowResult, rows: ReadonlyMap<string, RowResult>) => boolean;

/**
 * The rows the page's loss cards show, in order, each with the one sentence the page says about it. A card whose
 * check fails on a machine is dropped there, so no sentence is printed that the machine's numbers do not carry.
 */
export const LOSS_CARDS: { id: string; text: string; holds: LossCheck }[] = [
  {
    id: "gpu.idle.pss_total",
    text: "Idle with the library open, Sonor is in the heavier half of the players for memory.",
    holds: (result) => result.sonor !== undefined && result.sonor.rank > result.ranked.length / 2,
  },
  {
    id: "gpu.startup.library_shown",
    text: "Supersonic shows the library sooner on a first start, though Sonor settles first once the app has run before.",
    holds: (result, rows) => {
      const supersonic = result.ranked.find((entry) => entry.app.id === "supersonic");
      const sonor = result.sonor;
      const warm = rows.get("gpu.warm.settled")?.sonor;
      return (
        supersonic?.rank === 1 &&
        sonor !== undefined &&
        supersonic.rank < sonor.rank &&
        warm !== undefined &&
        warm.rank === 1 &&
        !warm.tied
      );
    },
  },
];

/** The row the memory fact and the home teaser read. */
const MEMORY_ROW = "gpu.idle.pss_total";

/** The rows the measured section shows, where Sonor is strong; the losses have their own section. */
export const MEASURED_ROWS = [
  "gpu.warm.settled",
  "cpu.scroll.cpu_seconds",
  "cpu.visible.cpu_total",
  "gpu.gapless.flac.silences",
  "gpu.idle.wakeups",
  "gpu.open.settled",
];

/** The combinations of features the page lists, by feature row id. */
export const COMBINATIONS: { title: string; text: string; rows: string[]; speedPlace?: number }[] = [
  {
    title: "Desktop, phone and car",
    text: "An app for Linux, macOS and Windows, for Android and iPhone, with Android Auto and CarPlay.",
    rows: ["linux-macos-and-windows", "android-app", "iphone-app", "android-auto", "carplay"],
  },
  {
    title: "Chromecast and DLNA",
    text: "Both kinds of speaker and TV, from the same Devices list.",
    rows: ["chromecast", "dlna-upnp-speakers-and-tvs"],
  },
  {
    title: "Subsonic, Jellyfin, Emby and Plex",
    text: "Four kinds of server in one player: the Subsonic family, Jellyfin, Emby and Plex.",
    rows: ["subsonic-opensubsonic-navidrome", "jellyfin", "emby", "plex"],
  },
  {
    title: "Find it, play it, add it",
    text: "Search beyond your library and add what you find, with a discovery provider on your server.",
    rows: ["search-and-play-beyond-your-library", "add-it-to-your-library-from-the-player"],
  },
  {
    title: "Top three for speed, with a phone app",
    text: "A place in the first three of the measurements, and an app for your phone.",
    rows: ["android-app", "iphone-app"],
    speedPlace: 3,
  },
];

/** Points per answer: yes is one, in part half, anything else none. */
const POINTS: Record<Has, number> = { yes: 1, part: 0.5, no: 0, unknown: 0 };

/**
 * Each player's fractional place in a row: 1 plus the players ahead, plus half for each tie. Only numbers rank, as in
 * rankRow.
 */
function fractionalPlaces(row: BenchRow): Record<string, number> {
  const scored = Object.entries(row.values).flatMap(([id, value]) => (typeof value === "number" ? [{ id, value }] : []));
  const ahead = (other: number, value: number) => (row.lower_is_better ? other < value : other > value);
  return Object.fromEntries(
    scored.map(({ id, value }) => {
      const better = scored.filter((other) => ahead(other.value, value)).length;
      const tied = scored.filter((other) => other.id !== id && other.value === value).length;
      return [id, 1 + better + 0.5 * tied];
    }),
  );
}

/** Whether a player is at least as fast and as featureful as Sonor, and better at one of the two. */
function dominates(speed: number, features: number, sonorSpeed: number, sonorFeatures: number): boolean {
  return speed >= sonorSpeed && features >= sonorFeatures && (speed > sonorSpeed || features > sonorFeatures);
}

/**
 * The comparison for /compare, or null when fewer than two shown players have feature answers, or Sonor is not among
 * them. The shown players and the headline rows are applied here, so a caller cannot leave the others in.
 */
export function comparisonView(
  bench: Benchmark,
  features: FeatureData,
  shownApps: string[] | "all",
  shownRows: string[] | "all",
): Comparison | null {
  const shown = withShownRows(withShownApps(bench, shownApps), shownRows);
  const candidates = shown.apps.map((app) => app.id).filter((id) => features.apps[id] !== undefined);
  if (!candidates.includes(SONOR_ID)) return null;
  const scoped = withShownApps(shown, candidates);

  const headline = scoped.groups
    .flatMap((group) => group.rows)
    .filter((row) => row.headline !== false && Object.values(row.values).filter((value) => typeof value === "number").length >= 2);

  const averages: Record<string, number[]> = {};
  const topThree: Record<string, number> = {};
  const firsts: Record<string, number> = {};
  const headToHead: Record<string, { wins: number; ties: number; losses: number }> = {};
  const categoryPlaces: Record<string, Record<string, number[]>> = {};
  for (const id of candidates) {
    averages[id] = [];
    topThree[id] = 0;
    firsts[id] = 0;
    headToHead[id] = { wins: 0, ties: 0, losses: 0 };
  }
  for (const category of CATEGORIES) categoryPlaces[category.label] = {};

  for (const row of headline) {
    const result = rankRow(scoped.apps, row);
    const places = fractionalPlaces(row);
    const sonorValue = row.values[SONOR_ID];
    const key = rowKey(row.id);
    for (const entry of result.ranked) {
      const id = entry.app.id;
      averages[id].push(places[id]);
      if (entry.rank <= 3) topThree[id]++;
      if (entry.rank === 1) firsts[id]++;
      for (const category of CATEGORIES) {
        if (!category.rows.includes(key)) continue;
        (categoryPlaces[category.label][id] ??= []).push(places[id]);
      }
      if (id !== SONOR_ID && typeof sonorValue === "number") {
        const record = headToHead[id];
        if (sonorValue === entry.value) record.ties++;
        else if (row.lower_is_better ? sonorValue < entry.value : sonorValue > entry.value) record.wins++;
        else record.losses++;
      }
    }
  }

  const ids = candidates.filter((id) => averages[id].length > 0);
  if (ids.length < 2 || !ids.includes(SONOR_ID)) return null;
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

  const featureRows = features.groups.flatMap((group) => group.rows);
  const rowsById = new Map(featureRows.map((row) => [row.id, row]));
  const has = (rowId: string, id: string): Has => rowsById.get(rowId)?.values[id]?.has ?? "unknown";
  const points = (id: string, rows: FeatureRow[]) => rows.reduce((sum, row) => sum + POINTS[has(row.id, id)], 0);

  const unscored = ids.map((id) => {
    const total = points(id, featureRows);
    return {
      id,
      total,
      groups: Object.fromEntries(features.groups.map((group) => [group.label, points(id, group.rows)])),
    };
  });
  const scoreOf = (id: string) => unscored.find((entry) => entry.id === id)!;

  const measured = ids.map((id) => ({
    id,
    count: averages[id].length,
    share: topThree[id] / averages[id].length,
    average: mean(averages[id]),
  }));
  const speedOrder = [...measured].sort((a, b) => b.share - a.share || a.average - b.average);
  const speedPlace = (id: string) => speedOrder.findIndex((entry) => entry.id === id) + 1;

  const players: PlayerScore[] = speedOrder.map(({ id, count, share, average }) => {
    const app = scoped.apps.find((candidate) => candidate.id === id)!;
    const home = features.apps[id];
    const score = scoreOf(id);
    return {
      id,
      name: app.name,
      short: home.short ?? app.name,
      version: app.version,
      home: home.home,
      measured: count,
      topThree: topThree[id],
      firsts: firsts[id],
      average,
      topThreeShare: share,
      speedPlace: speedPlace(id),
      features: score.total,
      groups: score.groups,
      ...(id === SONOR_ID ? {} : { headToHead: headToHead[id] }),
    };
  });

  const sonor = players.find((player) => player.id === SONOR_ID)!;
  const dominators = players
    .filter((player) => player.id !== SONOR_ID)
    .filter(
      (player) =>
        dominates(player.topThreeShare, player.features, sonor.topThreeShare, sonor.features) ||
        dominates(-player.average, player.features, -sonor.average, sonor.features),
    )
    .map((player) => player.id);

  const others = ids.filter((id) => id !== SONOR_ID);
  const sonorLacks: FeatureRef[] = featureRows
    .filter((row) => has(row.id, SONOR_ID) === "no")
    .map((row) => ({ id: row.id, label: row.label }));
  const onlySonor: FeatureRef[] = featureRows
    .filter((row) => has(row.id, SONOR_ID) === "yes" && others.every((id) => ["no", "unknown"].includes(has(row.id, id))))
    .map((row) => ({ id: row.id, label: row.label }));

  const categories: CategoryPlaces[] = CATEGORIES.map((category) => {
    const bucket = categoryPlaces[category.label];
    const means: Record<string, number> = {};
    for (const id of ids) if (bucket[id]) means[id] = mean(bucket[id]);
    const have = ids.filter((id) => means[id] !== undefined);
    return {
      label: category.label,
      of: have.length,
      places: Object.fromEntries(
        ids.map((id) => [id, means[id] === undefined ? null : 1 + have.filter((other) => means[other] < means[id] - 1e-9).length]),
      ),
    };
  });

  const combinations: Combination[] = COMBINATIONS.map((combo) => ({
    title: combo.title,
    text: combo.text,
    owners: players
      .filter(
        (player) =>
          combo.rows.every((rowId) => has(rowId, player.id) === "yes") &&
          (combo.speedPlace === undefined || player.speedPlace <= combo.speedPlace),
      )
      .map((player) => player.id),
  }));

  const ranked = new Map(scoped.groups.flatMap((group) => group.rows).map((row) => [row.id, rankRow(scoped.apps, row)]));
  const lossCards: LossCard[] = LOSS_CARDS.flatMap(({ id, text, holds }) => {
    const result = ranked.get(id);
    if (!result?.sonor || !holds(result, ranked)) return [];
    const best = result.ranked.filter((entry) => entry.app.id !== SONOR_ID).slice(0, 3);
    return [{ text, result, bars: result.ranked.filter((entry) => entry.app.id === SONOR_ID || best.includes(entry)) }];
  });

  const memoryResult = ranked.get(MEMORY_ROW);
  const memorySonor = memoryResult?.sonor;
  const lightest =
    memoryResult && memorySonor?.rank === 1 && !memorySonor.tied && ids.every((id) => memoryResult.ranked.some((entry) => entry.app.id === id))
      ? { value: Math.round(memorySonor.value), unit: memoryResult.row.unit }
      : null;
  const measuredRows: RowResult[] = MEASURED_ROWS.flatMap((id) => {
    const result = ranked.get(id);
    return result ? [result] : [];
  });

  return {
    host: bench.host,
    date: bench.date,
    runs: uniformRuns(shown.apps.filter((app) => ids.includes(app.id))),
    checked: features.checked,
    headlineRows: headline.length,
    featureRows: featureRows.length,
    players,
    dominators,
    groups: features.groups.map((group) => ({ label: group.label, rows: group.rows.length })),
    sonorLacks,
    onlySonor,
    categories,
    combinations,
    lossCards,
    measured: measuredRows,
    memory: memoryResult ? memoryOf(memoryResult) : null,
    lightest,
    matrix: features.groups.map((group) => ({
      label: group.label,
      rows: group.rows.map((row) => ({
        id: row.id,
        label: row.label,
        note: row.note,
        answers: Object.fromEntries(ids.map((id) => [id, row.values[id] ?? { has: "unknown" as const }])),
      })),
    })),
  };
}

/** Sonor's idle memory with the lighter players it is measured against, or null when Sonor is the lightest. */
function memoryOf(result: RowResult): MemoryFact | null {
  const sonor = result.sonor;
  if (!sonor || sonor.rank === 1) return null;
  const others = result.ranked
    .filter((entry) => entry.app.id !== SONOR_ID && entry.rank < sonor.rank)
    .slice(0, 2)
    .map((entry) => ({ name: entry.app.name, value: Math.round(entry.value) }));
  return { value: Math.round(sonor.value), unit: result.row.unit, others };
}

/** The numbers the home page's teaser shows for one machine, or null when the comparison has no Sonor. */
export function compareSummary(comparison: Comparison, host: CompareHost): CompareSummary | null {
  const sonor = comparison.players.find((player) => player.id === SONOR_ID);
  if (!sonor) return null;
  return {
    phrase: host.phrase,
    alsoOn: null,
    players: comparison.players.length,
    topThree: sonor.topThree,
    measured: sonor.measured,
    features: sonor.features,
    featureRows: comparison.featureRows,
    memory: comparison.memory,
  };
}
