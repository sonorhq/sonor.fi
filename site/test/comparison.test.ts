import { describe, expect, it } from "vitest";
import { BENCHMARKS, SHOWN_APPS, SHOWN_ROWS } from "../src/benchmarks";
import type { Benchmark, BenchApp } from "../src/benchmark-types";
import { CATEGORIES, COMBINATIONS, LOSS_CARDS, MEASURED_ROWS, comparisonView } from "../src/comparison";
import { FEATURES_COMPARED } from "../src/features-compared";
import type { FeatureData } from "../src/comparison-types";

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

describe("the benchmark ranks on the real data", () => {
  const view = real();
  if (!view) throw new Error("the real comparison is null");

  it("counts the 30 headline rows, and Sonor's average and top three", () => {
    expect(view.headlineRows).toBe(30);
    const sonor = player(view, "sonor");
    expect(sonor.measured).toBe(30);
    expect(sonor.average).toBeCloseTo(2.9667, 3);
    expect(sonor.topThree).toBe(22);
    expect(sonor.firsts).toBe(9);
  });

  it("gives the other players the average places of the scorecard", () => {
    expect(player(view, "supersonic").average).toBeCloseTo(3.3667, 3);
    expect(player(view, "strawberry").average).toBeCloseTo(3.8542, 3);
    expect(player(view, "strawberry").measured).toBe(24);
  });

  it("ranks the players by top-three share, ties broken by average place", () => {
    expect(view.players.map((entry) => entry.id)).toEqual([
      "sonor",
      "supersonic",
      "strawberry",
      "tauon",
      "feishin",
      "finamp",
      "jellybox",
      "octoplayer",
      "jellyfindesktop",
      "aonsoku",
    ]);
    expect(view.players.map((entry) => entry.speedPlace)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("counts Sonor's head-to-head record against each other player, as ahead, tied and behind", () => {
    expect(player(view, "octoplayer").headToHead).toEqual({ wins: 24, ties: 4, losses: 0 });
    expect(player(view, "tauon").headToHead).toEqual({ wins: 16, ties: 0, losses: 8 });
    expect(player(view, "supersonic").headToHead).toEqual({ wins: 12, ties: 5, losses: 13 });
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
      sonor: 25,
      supersonic: 18.5,
      strawberry: 21.5,
      tauon: 27.5,
      feishin: 25,
      finamp: 18,
      jellybox: 24.5,
      octoplayer: 29,
      jellyfindesktop: 12.5,
      aonsoku: 15.5,
    });
    expect(view.featureRows).toBe(40);
  });

  it("lists the 14 features Sonor lacks, and no feature only Sonor has", () => {
    expect(view.sonorLacks.map((entry) => entry.label)).toEqual([
      "Plex",
      "Local music folders",
      "ReplayGain or volume normalisation",
      "Crossfade",
      "Equalizer",
      "Visualizer",
      "Smart playlists",
      "Internet radio stations",
      "Podcasts",
      "Scrobbles straight to Last.fm or ListenBrainz",
      "Edits tags",
      "Mini player window",
      "Discord Rich Presence",
      "Translated interface",
    ]);
    expect(view.onlySonor).toEqual([]);
  });

  it("names the owners of each combination, in speed order", () => {
    const owners = Object.fromEntries(view.combinations.map((combo) => [combo.title, combo.owners]));
    expect(owners["Desktop, phone and car"]).toEqual(["sonor", "finamp"]);
    expect(owners["Chromecast and DLNA"]).toEqual(["sonor"]);
    expect(owners["Subsonic, Jellyfin and Emby"]).toEqual(["sonor", "jellybox"]);
    expect(owners["Find it, play it, add it"]).toEqual(["sonor", "octoplayer"]);
    expect(owners["Top three for speed, with a phone app"]).toEqual(["sonor"]);
    expect(view.combinations.map((combo) => combo.title)).toEqual(COMBINATIONS.map((combo) => combo.title));
  });

  it("finds no player ahead of Sonor on both speed and features, under either speed measure", () => {
    expect(view.dominators).toEqual([]);
  });

  it("shows Sonor's worst headline row among the loss cards, and the three the page names", () => {
    const ids = view.lossCards.map((card) => card.result.row.id);
    expect(ids).toEqual(LOSS_CARDS.map((card) => card.id));
    expect(ids).toContain("gpu.visible.wakeups_app");
    for (const card of view.lossCards) {
      expect(card.bars.map((bar) => bar.app.id)).toContain("sonor");
      expect(card.bars.length).toBeLessThanOrEqual(4);
    }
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
    // "heavier than most": Sonor sits in the heavier half of the ranked players.
    const memory = card("gpu.idle.pss_total");
    expect(memory.sonor!.rank).toBeGreaterThan(memory.ranked.length / 2);
    // "Supersonic shows the library sooner on a first start": Supersonic is first in that row.
    expect(card("gpu.startup.library_shown").ranked[0].app.id).toBe("supersonic");
    // "Sonor settles first once the app has run before": first and untied in the warm settled row.
    const warm = view.measured.find((result) => result.row.id === "gpu.warm.settled")!;
    expect(warm.sonor).toMatchObject({ rank: 1, tied: false });
    // "wakes up more often than most of the other players": more players wake less often than Sonor than wake more.
    const wakeups = card("gpu.visible.wakeups_app");
    const lessOften = wakeups.ranked.filter((entry) => entry.rank < wakeups.sonor!.rank).length;
    expect(lessOften).toBeGreaterThan((wakeups.ranked.length - 1) / 2);
  });

  it("returns the six measured rows, each ranked", () => {
    expect(view.measured.map((result) => result.row.id)).toEqual(MEASURED_ROWS);
    expect(MEASURED_ROWS).toHaveLength(6);
    expect(view.measured.every((result) => result.sonor !== undefined)).toBe(true);
  });

  it("gives Sonor's idle memory against the two lighter players, in the row's unit", () => {
    expect(view.memory).toEqual({
      value: 394,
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
