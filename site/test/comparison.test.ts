import { describe, expect, it } from "vitest";
import { BENCHMARKS, SHOWN_APPS, SHOWN_ROWS } from "../src/benchmarks";
import { BLOCK_PLATFORM, type Benchmark, type BenchApp, type BenchRow } from "../src/benchmark-types";
import { rankRow, withShownApps, withShownRows, type RowResult } from "../src/benchmark-results";
import { CATEGORIES, COMBINATIONS, LOSS_CARDS, MEASURED_ROWS, comparisonView } from "../src/comparison";
import { COMPARE_HOSTS, DEFAULT_HOST, hostHref, parseHost, type CompareHost } from "../src/compare-hosts";
import { FEATURES_COMPARED } from "../src/features-compared";
import type { Comparison, FeatureData } from "../src/comparison-types";

const [desktop, lowEnd] = COMPARE_HOSTS;
const HASH_LIKE = /\b[0-9a-f]{7,40}\b/i;
/** The loss cards each machine shows: the memory card only where Sonor is in the heavier half for idle memory. */
const LOSS_CARD_IDS: Record<string, string[]> = {
  desktop: ["gpu.startup.library_shown"],
  "low-end": ["gpu.idle.pss_total", "gpu.startup.library_shown"],
};
/** Sonor's worst headline place per machine, the ranks its loss cards show, and where the place is admitted. */
const WORST_PLACE: Record<string, { worst: number; carded: number[]; via: "card" | "memory fact" }> = {
  desktop: { worst: 5, carded: [2], via: "memory fact" },
  "low-end": { worst: 6, carded: [6, 2], via: "card" },
};

function linux(): Benchmark {
  const bench = BENCHMARKS.linux;
  if (!bench) throw new Error("the Linux block is missing");
  return bench;
}

const real = () => comparisonView(linux(), FEATURES_COMPARED, SHOWN_APPS.linux, SHOWN_ROWS);

function player(view: NonNullable<ReturnType<typeof real>>, id: string) {
  const found = view.players.find((entry) => entry.id === id);
  if (!found) throw new Error(`no player ${id}`);
  return found;
}

/** One machine's block, read the way the page reads it. */
function blockOf(host: CompareHost): Benchmark {
  const bench = BENCHMARKS[host.block];
  if (!bench) throw new Error(`the ${host.id} block is missing`);
  return bench;
}

function viewFor(host: CompareHost): Comparison {
  const view = comparisonView(blockOf(host), FEATURES_COMPARED, SHOWN_APPS[BLOCK_PLATFORM[host.block]], SHOWN_ROWS);
  if (!view) throw new Error(`the ${host.id} comparison is null`);
  return view;
}

/** Every headline row of one machine, ranked: the rows the comparison's places and loss cards are taken from. */
function headlineOf(host: CompareHost): RowResult[] {
  const bench = withShownRows(withShownApps(blockOf(host), SHOWN_APPS[BLOCK_PLATFORM[host.block]]), SHOWN_ROWS);
  return bench.groups
    .flatMap((group) => group.rows)
    .filter((row) => row.headline !== false && Object.values(row.values).filter((value) => typeof value === "number").length >= 2)
    .map((row) => rankRow(bench.apps, row));
}

describe.each(COMPARE_HOSTS)("the comparison on the $label", (host) => {
  const view = viewFor(host);

  it("counts 30 headline rows, with no player ahead of Sonor on both speed and features", () => {
    expect(view.headlineRows).toBe(30);
    expect(headlineOf(host)).toHaveLength(30);
    expect(view.dominators).toEqual([]);
  });

  it("lists only the loss cards whose checks hold on this machine, each with Sonor among its bars", () => {
    expect(view.lossCards.map((card) => card.result.row.id)).toEqual(LOSS_CARD_IDS[host.id]);
    for (const card of view.lossCards) {
      expect(card.bars.map((bar) => bar.app.id)).toContain("sonor");
      expect(card.bars.length).toBeLessThanOrEqual(4);
    }
  });

  it("admits Sonor's worst headline place, through a loss card or the memory fact", () => {
    const expected = WORST_PLACE[host.id]!;
    const worst = Math.max(...headlineOf(host).map((result) => result.sonor?.rank ?? 0));
    const carded = view.lossCards.map((card) => card.result.sonor?.rank);
    expect(worst).toBe(expected.worst);
    expect(carded).toEqual(expected.carded);
    if (expected.via === "card") {
      expect(carded).toContain(worst);
    } else {
      expect(view.memory).not.toBeNull();
      const memory = headlineOf(host).find((result) => result.row.id === "gpu.idle.pss_total");
      expect(memory?.sonor?.rank).toBe(worst);
    }
  });

  it("ranks the six measured rows, each with Sonor and at least one other player", () => {
    expect(view.measured.map((result) => result.row.id)).toEqual(MEASURED_ROWS);
    expect(view.measured.every((result) => result.sonor !== undefined && result.ranked.length > 1)).toBe(true);
  });

  it("answers every feature row for every player, in eight groups of 40 rows", () => {
    expect(view.matrix).toHaveLength(8);
    const ids = view.players.map((entry) => entry.id).sort();
    for (const group of view.matrix) {
      for (const row of group.rows) expect(Object.keys(row.answers).sort()).toEqual(ids);
    }
    expect(view.matrix.flatMap((group) => group.rows)).toHaveLength(40);
  });
});

it("gives the same feature totals on both machines, since the answers do not depend on the machine", () => {
  const totals = (host: CompareHost) => Object.fromEntries(viewFor(host).players.map((entry) => [entry.id, entry.features]));
  expect(totals(desktop)).toEqual(totals(lowEnd));
});

it("names no build hash as an app version, in any block", () => {
  for (const bench of Object.values(BENCHMARKS)) {
    for (const app of bench.apps) expect(app.version).not.toMatch(HASH_LIKE);
  }
});

describe("the benchmark ranks on the real data", () => {
  const view = real();
  if (!view) throw new Error("the real comparison is null");

  it("counts the 30 headline rows, and Sonor's average and top three", () => {
    expect(view.headlineRows).toBe(30);
    const sonor = player(view, "sonor");
    expect(sonor.measured).toBe(30);
    expect(sonor.average).toBeCloseTo(2.5, 3);
    expect(sonor.topThree).toBe(26);
    expect(sonor.firsts).toBe(11);
  });

  it("gives the other players the average places of the scorecard", () => {
    expect(player(view, "supersonic").average).toBeCloseTo(3.4333, 3);
    expect(player(view, "strawberry").average).toBeCloseTo(4.0208, 3);
    expect(player(view, "strawberry").measured).toBe(24);
  });

  it("ranks the players by top-three share, ties broken by average place", () => {
    expect(view.players.map((entry) => entry.id)).toEqual([
      "sonor",
      "supersonic",
      "strawberry",
      "finamp",
      "jellybox",
      "feishin",
      "octoplayer",
      "jellyfindesktop",
      "tauon",
      "aonsoku",
    ]);
    expect(view.players.map((entry) => entry.speedPlace)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("counts Sonor's head-to-head record against each other player, as ahead, tied and behind", () => {
    expect(player(view, "octoplayer").headToHead).toEqual({ wins: 24, ties: 4, losses: 0 });
    expect(player(view, "tauon").headToHead).toEqual({ wins: 21, ties: 0, losses: 3 });
    expect(player(view, "supersonic").headToHead).toEqual({ wins: 14, ties: 5, losses: 11 });
    expect(player(view, "sonor").headToHead).toBeUndefined();
  });

  it("places Sonor's scorecard categories as the notes do", () => {
    const places = Object.fromEntries(view.categories.map((category) => [category.label, category.places.sonor]));
    expect(places).toEqual({ Startup: 1, Memory: 4, "CPU and wakeups": 1, "Long lists": 1, Playback: 2 });
    expect(view.categories.map((category) => category.of)).toEqual([10, 10, 10, 9, 10]);
    expect(view.categories.find((category) => category.label === "Long lists")?.places.strawberry).toBeNull();
    expect(view.categories.find((category) => category.label === "Startup")?.places).toMatchObject({
      supersonic: 2,
      jellybox: 3,
      aonsoku: 10,
    });
  });

  it("scores the features as the notes do, with a part as half and not confirmed as none", () => {
    const totals = Object.fromEntries(view.players.map((entry) => [entry.id, entry.features]));
    expect(totals).toEqual({
      sonor: 27,
      supersonic: 18.5,
      strawberry: 21.5,
      tauon: 27.5,
      feishin: 25.5,
      finamp: 18,
      jellybox: 25.5,
      octoplayer: 29.5,
      jellyfindesktop: 13.5,
      aonsoku: 15.5,
    });
    expect(view.featureRows).toBe(40);
  });

  it("lists the 11 features Sonor lacks, and no feature only Sonor has", () => {
    expect(view.sonorLacks.map((entry) => entry.label)).toEqual([
      "Local music folders",
      "Crossfade",
      "Equalizer",
      "Visualizer",
      "Smart playlists",
      "Internet radio stations",
      "Podcasts",
      "Scrobbles straight to Last.fm or ListenBrainz",
      "Edits tags",
      "Mini player window",
      "Translated interface",
    ]);
    expect(view.onlySonor).toEqual([]);
  });

  it("names the owners of each combination, in speed order", () => {
    const owners = Object.fromEntries(view.combinations.map((combo) => [combo.title, combo.owners]));
    expect(owners["Desktop, phone and car"]).toEqual(["sonor", "finamp"]);
    expect(owners["Chromecast and DLNA"]).toEqual(["sonor"]);
    expect(owners["Subsonic, Jellyfin, Emby and Plex"]).toEqual(["sonor"]);
    expect(owners["Find it, play it, add it"]).toEqual(["sonor", "octoplayer"]);
    expect(owners["Top three for speed, with a phone app"]).toEqual(["sonor"]);
    expect(view.combinations.map((combo) => combo.title)).toEqual(COMBINATIONS.map((combo) => combo.title));
  });

  it("finds no player ahead of Sonor on both speed and features, under either speed measure", () => {
    expect(view.dominators).toEqual([]);
  });

  it("answers every feature row for every player, in eight groups", () => {
    expect(view.matrix).toHaveLength(8);
    const ids = view.players.map((entry) => entry.id).sort();
    for (const group of view.matrix) {
      for (const row of group.rows) expect(Object.keys(row.answers).sort()).toEqual(ids);
    }
    expect(view.matrix.flatMap((group) => group.rows)).toHaveLength(40);
  });

  it("pins each loss-card sentence to the rank it states", () => {
    const card = (id: string) => view.lossCards.find((entry) => entry.result.row.id === id)!.result;
    // "heavier than most": Sonor sits in the heavier half of the ranked players. The card is not shown here.
    const memory = headlineOf(desktop).find((result) => result.row.id === "gpu.idle.pss_total")!;
    expect(memory.sonor!.rank).toBe(5);
    expect(memory.sonor!.rank).not.toBeGreaterThan(memory.ranked.length / 2);
    // "Supersonic shows the library sooner on a first start": Supersonic is first in that row.
    expect(card("gpu.startup.library_shown").ranked[0].app.id).toBe("supersonic");
    // "Sonor settles first once the app has run before": first and untied in the warm settled row.
    const warm = view.measured.find((result) => result.row.id === "gpu.warm.settled")!;
    expect(warm.sonor).toMatchObject({ rank: 1, tied: false });
  });

  it("returns the six measured rows, each ranked", () => {
    expect(view.measured.map((result) => result.row.id)).toEqual(MEASURED_ROWS);
    expect(MEASURED_ROWS).toHaveLength(6);
    expect(view.measured.every((result) => result.sonor !== undefined)).toBe(true);
  });

  it("gives Sonor's idle memory against the two lighter players, in the row's unit", () => {
    expect(view.memory).toEqual({
      value: 349,
      unit: "MB",
      others: [
        { name: "Strawberry", value: 168 },
        { name: "Supersonic", value: 211 },
      ],
    });
  });

  it("takes the host, date and run count from the block", () => {
    expect(view.host).toBe(linux().host);
    expect(view.date).toBe(linux().date);
    expect(view.runs).toBe(3);
    expect(view.checked).toBe(FEATURES_COMPARED.checked);
  });
});

describe("the benchmark ranks on the low-end PC", () => {
  const view = viewFor(lowEnd);

  it("counts Sonor's average, top three and firsts", () => {
    const sonor = player(view, "sonor");
    expect(sonor.measured).toBe(30);
    expect(sonor.average).toBeCloseTo(2.2333, 3);
    expect(sonor.topThree).toBe(27);
    expect(sonor.firsts).toBe(14);
  });

  it("gives the other players' averages and the rows they are measured in", () => {
    expect(player(view, "supersonic").average).toBeCloseTo(3.4333, 3);
    expect(player(view, "strawberry").average).toBeCloseTo(3.625, 3);
    expect(player(view, "strawberry").measured).toBe(24);
  });

  it("ranks the players by top-three share, ties broken by average place", () => {
    expect(view.players.map((entry) => entry.id)).toEqual([
      "sonor",
      "supersonic",
      "strawberry",
      "jellybox",
      "tauon",
      "feishin",
      "finamp",
      "octoplayer",
      "jellyfindesktop",
      "aonsoku",
    ]);
  });

  it("counts Sonor's head-to-head record against each other player", () => {
    expect(player(view, "supersonic").headToHead).toEqual({ wins: 15, ties: 4, losses: 11 });
    expect(player(view, "octoplayer").headToHead).toEqual({ wins: 24, ties: 4, losses: 0 });
    expect(player(view, "tauon").headToHead).toEqual({ wins: 20, ties: 0, losses: 4 });
    expect(player(view, "strawberry").headToHead).toEqual({ wins: 15, ties: 3, losses: 6 });
    expect(player(view, "jellybox").headToHead).toEqual({ wins: 23, ties: 2, losses: 5 });
    expect(player(view, "feishin").headToHead).toEqual({ wins: 22, ties: 1, losses: 1 });
    expect(player(view, "finamp").headToHead).toEqual({ wins: 28, ties: 0, losses: 2 });
    expect(player(view, "jellyfindesktop").headToHead).toEqual({ wins: 27, ties: 0, losses: 1 });
    expect(player(view, "aonsoku").headToHead).toEqual({ wins: 28, ties: 0, losses: 0 });
  });

  it("places Sonor's scorecard categories and their player counts", () => {
    const places = Object.fromEntries(view.categories.map((category) => [category.label, category.places.sonor]));
    expect(places).toEqual({ Startup: 1, Memory: 4, "CPU and wakeups": 1, "Long lists": 1, Playback: 1 });
    expect(view.categories.map((category) => category.of)).toEqual([10, 10, 10, 9, 10]);
  });

  it("gives Sonor's idle memory against the two lighter players", () => {
    expect(view.memory).toEqual({
      value: 309,
      unit: "MB",
      others: [
        { name: "Strawberry", value: 167 },
        { name: "Supersonic", value: 188 },
      ],
    });
  });

  it("holds each loss-card check with the rank it states", () => {
    const card = (id: string) => view.lossCards.find((entry) => entry.result.row.id === id)!.result;
    // Sonor sits in the heavier half for idle memory: sixth of ten.
    const memory = card("gpu.idle.pss_total");
    expect(memory.sonor).toMatchObject({ rank: 6 });
    expect(memory.sonor!.rank).toBeGreaterThan(memory.ranked.length / 2);
    // Supersonic is first on a first start, and Sonor is first and untied once warm.
    expect(card("gpu.startup.library_shown").ranked[0].app.id).toBe("supersonic");
    const warm = view.measured.find((result) => result.row.id === "gpu.warm.settled")!;
    expect(warm.sonor).toMatchObject({ rank: 1, tied: false });
  });

  it("places Sonor in each measured row as the numbers do", () => {
    const places = Object.fromEntries(view.measured.map((result) => [result.row.id, result.sonor?.rank]));
    expect(places).toEqual({
      "gpu.warm.settled": 1,
      "cpu.scroll.cpu_seconds": 1,
      "cpu.visible.cpu_total": 1,
      "gpu.gapless.flac.silences": 1,
      "gpu.idle.wakeups": 2,
      "gpu.open.settled": 2,
    });
  });
});

const APPS: BenchApp[] = [
  { id: "sonor", name: "Sonor", version: "1.0.0", runs: 3 },
  { id: "alpha", name: "Alpha", version: "1.0.0", runs: 3 },
  { id: "beta", name: "Beta", version: "1.0.0", runs: 3 },
  { id: "ghost", name: "Ghost", version: "1.0.0", runs: 3 },
];

const bench: Benchmark = {
  platform: "linux",
  host: "host",
  date: "2026-01-01",
  runs: 3,
  apps: APPS,
  groups: [
    {
      label: "Group",
      rows: [{ id: "gpu.a", label: "A", unit: "s", lower_is_better: true, values: { sonor: 1, alpha: 1, beta: 2, ghost: 0 } }],
    },
  ],
};

const features: FeatureData = {
  checked: "2026-12-05",
  apps: {
    sonor: { home: "/" },
    alpha: { home: "https://example.com/alpha" },
    beta: { home: "https://example.com/beta", short: "B" },
  },
  groups: [
    {
      label: "Group",
      rows: [
        {
          id: "r1",
          label: "R1",
          values: { sonor: { has: "part" }, alpha: { has: "yes" }, beta: { has: "unknown" } },
        },
      ],
    },
  ],
};

describe("the calculations on fixtures", () => {
  it("gives tied players the mean of the places they share", () => {
    const view = comparisonView(bench, features, "all", "all");
    expect(view && player(view, "sonor").average).toBe(1.5);
    expect(view && player(view, "alpha").average).toBe(1.5);
    expect(view && player(view, "beta").average).toBe(3);
  });

  it("scores a part as half a point and a player not confirmed as none", () => {
    const view = comparisonView(bench, features, "all", "all");
    expect(view && player(view, "sonor").features).toBe(0.5);
    expect(view && player(view, "alpha").features).toBe(1);
    expect(view && player(view, "beta").features).toBe(0);
    expect(view && player(view, "beta").short).toBe("B");
  });

  it("leaves out a player with no feature answers", () => {
    const view = comparisonView(bench, features, "all", "all");
    expect(view?.players.map((entry) => entry.id)).not.toContain("ghost");
  });

  it("keeps a hidden player out of the view", () => {
    const view = comparisonView(bench, features, ["alpha"], "all");
    expect(view?.players.map((entry) => entry.id)).toEqual(["sonor", "alpha"]);
    const json = JSON.stringify(view);
    expect(json).not.toContain('"Beta"');
    expect(json).not.toContain('"beta"');
  });

  it("is null when fewer than two shown players have feature answers", () => {
    expect(comparisonView(bench, features, [], "all")).toBeNull();
  });
});

describe("the feature data", () => {
  const rows = FEATURES_COMPARED.groups.flatMap((group) => group.rows);
  const appIds = linux().apps.map((app) => app.id).sort();

  it("has the same app ids as the benchmark block", () => {
    expect(Object.keys(FEATURES_COMPARED.apps).sort()).toEqual(appIds);
  });

  it("links to the public sonorhq repository only, by its app repo and its pages", () => {
    const links = [
      ...rows.flatMap((row) => Object.values(row.values).map((cell) => cell.source ?? "")),
      ...Object.values(FEATURES_COMPARED.apps).map((app) => app.home),
    ];
    for (const link of links.filter((entry) => entry.includes("github.com/sonorhq/"))) {
      expect(link).toMatch(/^https:\/\/github\.com\/sonorhq\/sonor(\/|#|$)/);
    }
  });

  it("answers every row for every app, with unique row ids", () => {
    const ids = rows.map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const row of rows) expect(Object.keys(row.values).sort()).toEqual(appIds);
  });

  it("keeps internal paths, private docs and dashes out of the labels, notes and Sonor's answers", () => {
    const pattern = /core\/|\.go\b|\.java|docs\/|[–—]/;
    for (const group of FEATURES_COMPARED.groups) {
      expect(group.label).not.toMatch(pattern);
      for (const row of group.rows) {
        expect(row.label).not.toMatch(pattern);
        if (row.note) expect(row.note).not.toMatch(pattern);
        for (const [id, cell] of Object.entries(row.values)) {
          if (cell.note) expect(cell.note).not.toMatch(pattern);
          if (id === "sonor" && cell.source) expect(cell.source).not.toMatch(pattern);
        }
      }
    }
    for (const [id, app] of Object.entries(FEATURES_COMPARED.apps)) {
      if (id === "sonor") expect(app.home).not.toMatch(pattern);
      if (app.short) expect(app.short).not.toMatch(pattern);
    }
  });

  it("links other players only over https, and Sonor only to its own pages", () => {
    for (const row of rows) {
      for (const [id, cell] of Object.entries(row.values)) {
        if (!cell.source) continue;
        if (id === "sonor") expect(cell.source).toMatch(/^\/(#[a-z-]+)?$|^\/discover$/);
        else expect(cell.source).toMatch(/^https:\/\//);
      }
    }
  });

  it("states the loss-card sentences without digits", () => {
    for (const card of LOSS_CARDS) expect(card.text).not.toMatch(/\d/);
  });

  it("keeps every category row a headline key of the block", () => {
    const keys = new Set(SHOWN_ROWS);
    for (const category of CATEGORIES) for (const key of category.rows) expect(keys.has(key)).toBe(true);
  });
});

describe("the loss cards' checks on fixtures", () => {
  // One memory row, so the card's check alone decides whether the card is shown.
  const withMemory = (values: Record<string, number>): Benchmark => ({
    ...bench,
    groups: [{ label: "Group", rows: [{ id: "gpu.idle.pss_total", label: "Idle", unit: "MB", lower_is_better: true, values }] }],
  });

  it("drops a loss card whose check fails on the machine", () => {
    // Sonor is the lightest of the three, so it is not in the heavier half.
    expect(comparisonView(withMemory({ sonor: 1, alpha: 2, beta: 3 }), features, "all", "all")?.lossCards).toEqual([]);
  });

  it("keeps a loss card whose check holds on the machine", () => {
    const view = comparisonView(withMemory({ sonor: 3, alpha: 1, beta: 2 }), features, "all", "all");
    expect(view?.lossCards.map((card) => card.result.row.id)).toEqual(["gpu.idle.pss_total"]);
  });
});

describe("the machine in the URL", () => {
  it("reads a known machine, and falls back to the default for anything else", () => {
    expect(parseHost("low-end")).toBe("low-end");
    expect(parseHost("desktop")).toBe("desktop");
    expect(parseHost("nonsense")).toBe(DEFAULT_HOST);
    expect(parseHost(undefined)).toBe(DEFAULT_HOST);
  });

  it("links the default machine to /compare without a query", () => {
    expect(hostHref("desktop")).toBe("/compare");
    expect(hostHref("low-end")).toBe("/compare?host=low-end");
  });
});

describe("the library checks on fixtures", () => {
  // Supersonic sorts after Beta in the apps, so a tie for first can put Beta ahead of it in the ranked list.
  const apps: BenchApp[] = [
    { id: "sonor", name: "Sonor", version: "1.0.0", runs: 3 },
    { id: "beta", name: "Beta", version: "1.0.0", runs: 3 },
    { id: "supersonic", name: "Supersonic", version: "1.0.0", runs: 3 },
  ];
  const cardFeatures: FeatureData = {
    checked: "2026-12-05",
    apps: {
      sonor: { home: "/" },
      beta: { home: "https://example.com/beta" },
      supersonic: { home: "https://example.com/supersonic" },
    },
    groups: [
      {
        label: "Group",
        rows: [
          {
            id: "r1",
            label: "R1",
            values: { sonor: { has: "yes" }, beta: { has: "no" }, supersonic: { has: "yes" } },
          },
        ],
      },
    ],
  };
  const row = (id: string, values: Record<string, number>): BenchRow => ({ id, label: id, unit: "s", lower_is_better: true, values });
  const withRows = (...rows: BenchRow[]): Benchmark => ({ platform: "linux", host: "host", date: "2026-01-01", runs: 3, apps, groups: [{ label: "Group", rows }] });
  const cards = (bench: Benchmark) => comparisonView(bench, cardFeatures, "all", "all")?.lossCards.map((card) => card.result.row.id) ?? [];

  it("keeps the library card when Supersonic ties for first, even behind another player", () => {
    const warm = row("gpu.warm.settled", { sonor: 1, beta: 2, supersonic: 3 });
    const library = row("gpu.startup.library_shown", { sonor: 3, beta: 1, supersonic: 1 });
    expect(cards(withRows(library, warm))).toEqual(["gpu.startup.library_shown"]);
  });

  it("drops the library card when Sonor only ties for first on the warm row", () => {
    const warm = row("gpu.warm.settled", { sonor: 1, beta: 3, supersonic: 1 });
    const library = row("gpu.startup.library_shown", { sonor: 2, beta: 3, supersonic: 1 });
    expect(cards(withRows(library, warm))).toEqual([]);
  });

  it("drops the library card when Supersonic is not first on the first start", () => {
    const warm = row("gpu.warm.settled", { sonor: 1, beta: 2, supersonic: 3 });
    const library = row("gpu.startup.library_shown", { sonor: 2, beta: 1, supersonic: 3 });
    expect(cards(withRows(library, warm))).toEqual([]);
  });
});
