import { afterEach, describe, expect, it, vi } from "vitest";
import { BENCHMARKS } from "../src/benchmarks";
import { sampleBenchmark } from "./fixtures/sample-benchmark";
import type { BenchApp, BenchPlatform, BenchRow, Benchmark } from "../src/benchmark-types";
import { rankRow, rowKey, uniformRuns, visibleBenchmarks, withShownApps, withShownRows } from "../src/benchmark-results";
import { shownBenchmarks } from "../src/comparison-server";

const ALL: Record<BenchPlatform, string[] | "all"> = { linux: "all", windows: "all" };

const APPS: BenchApp[] = [
  { id: "sonor", name: "Sonor", version: "1.0.0", runs: 3 },
  { id: "alpha", name: "Alpha", version: "1.0.0", runs: 3 },
  { id: "beta", name: "Beta", version: "1.0.0", runs: 3 },
  { id: "gamma", name: "Gamma", version: "1.0.0", runs: 3 },
  { id: "delta", name: "Delta", version: "1.0.0", runs: 3 },
];

const row = (values: BenchRow["values"], lower_is_better = true): BenchRow => ({
  id: "r",
  label: "Row",
  unit: "s",
  lower_is_better,
  values,
});

const names = (entries: { app: BenchApp }[]) => entries.map((entry) => entry.app.name);

describe("ranking a row", () => {
  it("ranks the lowest value first when lower is better", () => {
    const result = rankRow(APPS, row({ sonor: 1, alpha: 2, beta: 3 }));
    expect(result.ranked.map((entry) => [entry.app.id, entry.rank])).toEqual([
      ["sonor", 1],
      ["alpha", 2],
      ["beta", 3],
    ]);
    expect(result.place).toBe("win");
    expect(result.best?.app.id).toBe("alpha");
  });

  it("ranks the highest value first when higher is better", () => {
    const result = rankRow(APPS, row({ sonor: 60, alpha: 58, beta: 57 }, false));
    expect(result.ranked.map((entry) => entry.app.id)).toEqual(["sonor", "alpha", "beta"]);
    expect(result.place).toBe("win");
  });

  it("puts Sonor behind when another app is better, with the best other app named", () => {
    const lower = rankRow(APPS, row({ sonor: 3, alpha: 1, beta: 2 }));
    expect(lower.place).toBe("loss");
    expect(lower.sonor?.rank).toBe(3);
    expect(lower.best?.app.id).toBe("alpha");

    const higher = rankRow(APPS, row({ sonor: 50, alpha: 58, beta: 57 }, false));
    expect(higher.place).toBe("loss");
    expect(higher.sonor?.rank).toBe(3);
  });

  it("shares a rank between tied values, so the next rank is skipped", () => {
    const result = rankRow(APPS, row({ sonor: 1, alpha: 1, beta: 2 }));
    expect(result.ranked.map((entry) => [entry.app.id, entry.rank, entry.tied])).toEqual([
      ["sonor", 1, true],
      ["alpha", 1, true],
      ["beta", 3, false],
    ]);
    expect(result.place).toBe("tie");
  });

  it("calls a tie behind the first a loss, with Sonor's shared rank", () => {
    const result = rankRow(APPS, row({ sonor: 2, alpha: 1, beta: 2 }));
    expect(result.sonor).toMatchObject({ rank: 2, tied: true });
    expect(result.place).toBe("loss");
  });

  it("leaves na and null out of the ranks and lists them unranked, in app order", () => {
    const result = rankRow(APPS, row({ sonor: 1, alpha: 2, beta: { na: "it cannot play this" }, gamma: null, delta: 5 }));
    expect(result.ranked.map((entry) => entry.app.id)).toEqual(["sonor", "alpha", "delta"]);
    expect(result.ranked.map((entry) => entry.rank)).toEqual([1, 2, 3]);
    expect(result.unranked).toEqual([
      { app: APPS[2], na: "it cannot play this" },
      { app: APPS[3], na: null },
    ]);
    expect(result.place).toBe("win");
  });

  it("treats an app missing from the values as not measured", () => {
    const result = rankRow(APPS, row({ sonor: 1 }));
    expect(names(result.unranked)).toEqual(["Alpha", "Beta", "Gamma", "Delta"]);
    expect(result.unranked.every((entry) => entry.na === null)).toBe(true);
  });

  it("has no place when no other app has a number to compare with", () => {
    const result = rankRow(APPS, row({ sonor: 1, alpha: { na: "sample" }, beta: null }));
    expect(result.place).toBe("none");
    expect(result.best).toBeUndefined();
    expect(result.ranked.map((entry) => entry.app.id)).toEqual(["sonor"]);
  });

  it("has no place when Sonor has no number, and still ranks the others", () => {
    const result = rankRow(APPS, row({ sonor: null, alpha: 2, beta: 1 }));
    expect(result.place).toBe("none");
    expect(result.sonor).toBeUndefined();
    expect(result.ranked.map((entry) => entry.app.id)).toEqual(["beta", "alpha"]);
  });

  it("only ranks apps that are in the benchmark, ignoring values for any other id", () => {
    const result = rankRow(APPS, row({ sonor: 1, alpha: 2, ghost: 0 }));
    const seen = [...names(result.ranked), ...names(result.unranked)];
    expect(seen).not.toContain("ghost");
    expect(seen.every((name) => APPS.some((app) => app.name === name))).toBe(true);
    expect(result.ranked.map((entry) => entry.app.id)).toEqual(["sonor", "alpha"]);
  });
});

const block = (sample?: boolean): Benchmark => ({
  platform: "linux",
  host: "host",
  date: "2026-01-01",
  runs: 3,
  apps: APPS,
  groups: [],
  ...(sample ? { sample: true } : {}),
});

describe("which blocks show", () => {
  it("shows a real block in production, and a sample block only in development", () => {
    const real = block();
    const sample = block(true);
    expect(visibleBenchmarks({ linux: real }, false, ALL, "all").linux).toEqual(real);
    expect(visibleBenchmarks({ linux: sample }, false, ALL, "all").linux).toBeNull();
    expect(visibleBenchmarks({ linux: sample }, true, ALL, "all").linux).toEqual(sample);
  });

  it("shows a block with no data as null, in both modes", () => {
    for (const dev of [false, true]) {
      expect(visibleBenchmarks({}, dev, ALL, "all")).toEqual({ linux: null, linuxLowEnd: null, windows: null });
    }
  });

  it("hides an app that is not shown on a platform from both of its blocks", () => {
    const shown = visibleBenchmarks({ linux: block(), linuxLowEnd: block() }, false, { linux: ["alpha"], windows: "all" }, "all");
    for (const bench of [shown.linux, shown.linuxLowEnd]) {
      expect(bench?.apps.map((app) => app.id)).toEqual(["sonor", "alpha"]);
    }
  });

  describe("shownBenchmarks", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("hides a sample block when the build is not development", () => {
      // The rule is tested on a fixture sample: shownBenchmarks reads the real data, which the page test covers.
      expect(visibleBenchmarks({ linux: block(true) }, false, ALL, "all")).toEqual({ linux: null, linuxLowEnd: null, windows: null });
    });

    it("shows the real block in development, since no sample block ships", () => {
      vi.stubEnv("DEV", true);
      const linux = shownBenchmarks().linux;
      expect(linux?.sample).toBeUndefined();
      expect(linux?.apps).toEqual(BENCHMARKS.linux?.apps);
      expect(shownBenchmarks().linuxLowEnd?.apps).toEqual(BENCHMARKS.linuxLowEnd?.apps);
    });

    it("shows a sample block in development when one is given", () => {
      vi.stubEnv("DEV", true);
      expect(visibleBenchmarks({ linux: sampleBenchmark }, true, ALL, "all").linux).toEqual(sampleBenchmark);
    });
  });
});

describe("the run count", () => {
  it("is one number when every app was measured in the same runs", () => {
    expect(uniformRuns(APPS)).toBe(3);
  });

  it("is null when the apps were measured in different numbers of runs", () => {
    expect(uniformRuns([APPS[0], { ...APPS[1], runs: 5 }])).toBeNull();
  });
});

describe("the apps the page shows", () => {
  const bench: Benchmark = {
    platform: "linux",
    host: "host",
    date: "2026-01-01",
    runs: 3,
    apps: APPS,
    groups: [
      {
        label: "Group",
        rows: [{ id: "a", label: "A", unit: "s", lower_is_better: true, values: { sonor: 2, alpha: 1, beta: 3, gamma: 4 } }],
      },
    ],
  };

  it("shows every app when the list is 'all'", () => {
    expect(withShownApps(bench, "all")).toEqual(bench);
    expect(withShownApps(bench, "all").apps).toEqual(APPS);
  });

  it("drops a row no shown app has a number for, and a group left with no row", () => {
    const sparse: Benchmark = {
      ...bench,
      groups: [
        {
          label: "Kept",
          rows: [
            { id: "a", label: "A", unit: "s", lower_is_better: true, values: { sonor: 1, alpha: 2 } },
            { id: "gap", label: "Gap", unit: "ms", lower_is_better: true, values: { sonor: null, alpha: null, beta: null } },
            { id: "reason", label: "Reason", unit: "ms", lower_is_better: true, values: { sonor: { na: "cannot run it" }, alpha: null } },
          ],
        },
        { label: "Gone", rows: [{ id: "b", label: "B", unit: "s", lower_is_better: true, values: { alpha: 1, beta: null } }] },
      ],
    };
    const shown = withShownApps(sparse, ["beta"]);
    expect(shown.groups.map((group) => [group.label, group.rows.map((row) => row.id)])).toEqual([["Kept", ["a"]]]);
    const all = withShownApps(sparse, "all");
    expect(all.groups.map((group) => [group.label, group.rows.map((row) => row.id)])).toEqual([
      ["Kept", ["a"]],
      ["Gone", ["b"]],
    ]);
  });

  it("keeps only the listed apps, and Sonor even when the list leaves it out", () => {
    expect(withShownApps(bench, ["beta"]).apps.map((app) => app.id)).toEqual(["sonor", "beta"]);
    expect(withShownApps(bench, []).apps.map((app) => app.id)).toEqual(["sonor"]);
  });

  it("ignores an id the export does not have", () => {
    expect(withShownApps(bench, ["ghost", "gamma"]).apps.map((app) => app.id)).toEqual(["sonor", "gamma"]);
    expect(withShownApps(bench, ["ghost"]).apps.map((app) => app.id)).toEqual(["sonor"]);
  });

  it("ranks only among the shown apps", () => {
    const all = rankRow(bench.apps, bench.groups[0].rows[0]);
    expect(all.place).toBe("loss");
    expect(all.best?.app.id).toBe("alpha");

    const onlyBeta = withShownApps(bench, ["beta"]);
    const shown = rankRow(onlyBeta.apps, onlyBeta.groups[0].rows[0]);
    expect(shown.ranked.map((entry) => [entry.app.id, entry.rank])).toEqual([
      ["sonor", 1],
      ["beta", 2],
    ]);
    expect(shown.place).toBe("win");
    expect(shown.best?.app.id).toBe("beta");
  });

  it("names only the shown apps in the run's copy and the versions", () => {
    const shown = withShownApps(bench, ["gamma"]);
    expect(shown.apps.map((app) => app.name)).toEqual(["Sonor", "Gamma"]);
    expect(uniformRuns(shown.apps)).toBe(3);
  });

  it("leaves no hidden id in any row's values, numbers or na reasons", () => {
    const shown = withShownApps(
      { ...bench, groups: [{ label: "Group", rows: [{ id: "b", label: "B", unit: "s", lower_is_better: true, values: { sonor: 1, alpha: 2, beta: { na: "cannot play" }, gamma: 3, delta: null } }] }] },
      ["gamma"],
    );
    const ids = shown.groups.flatMap((group) => group.rows.flatMap((row) => Object.keys(row.values)));
    expect(ids.sort()).toEqual(["gamma", "sonor"]);
    expect(JSON.stringify(shown)).not.toMatch(/Alpha|Beta|cannot play|delta/);
  });

  it("applies the list to each platform in visibleBenchmarks, and leaves a platform with no block as null", () => {
    const shown = visibleBenchmarks({ linux: bench }, false, { linux: ["alpha"], windows: "all" }, "all");
    expect(shown.linux?.apps.map((app) => app.id)).toEqual(["sonor", "alpha"]);
    expect(shown.windows).toBeNull();
  });
});

describe("the rows the page leads with", () => {
  const row = (id: string, values: BenchRow["values"] = { sonor: 1, alpha: 2 }): BenchRow => ({ id, label: id, unit: "s", lower_is_better: true, values });
  const block = (rows: BenchRow[]): Benchmark => ({
    platform: "linux",
    host: "host",
    date: "2026-01-01",
    runs: 3,
    apps: APPS,
    groups: [{ label: "Group", rows }],
  });

  it("takes a row's key without its profile prefix", () => {
    expect(rowKey("gpu.startup.library_shown")).toBe("startup.library_shown");
    expect(rowKey("cpu.scroll.fps")).toBe("scroll.fps");
    expect(rowKey("cold-start")).toBe("cold-start");
  });

  it("matches a key across both profiles, and leaves the others out of the headline", () => {
    const marked = withShownRows(block([row("gpu.warm.settled"), row("cpu.warm.settled"), row("gpu.idle.rss")]), ["warm.settled"]);
    expect(marked.groups[0].rows.map((entry) => [entry.id, entry.headline])).toEqual([
      ["gpu.warm.settled", true],
      ["cpu.warm.settled", true],
      ["gpu.idle.rss", false],
    ]);
  });

  it("leads with every row for 'all', and changes nothing", () => {
    const bench = block([row("gpu.idle.rss")]);
    expect(withShownRows(bench, "all")).toBe(bench);
  });

  it("ignores a key the block does not have", () => {
    const marked = withShownRows(block([row("gpu.idle.rss")]), ["ghost.key"]);
    expect(marked.groups[0].rows[0]).toMatchObject({ id: "gpu.idle.rss", headline: false });
  });

  it("keeps the values of every row as they are", () => {
    const marked = withShownRows(block([row("gpu.idle.rss", { sonor: 1, alpha: { na: "reason" } })]), []);
    expect(marked.groups[0].rows[0].values).toEqual({ sonor: 1, alpha: { na: "reason" } });
  });
});
