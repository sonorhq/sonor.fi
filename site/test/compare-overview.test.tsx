import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Benchmark, BenchApp } from "../src/benchmark-types";
import { comparisonView } from "../src/comparison";
import { CompareOverview } from "../src/components/CompareOverview";
import type { FeatureData } from "../src/comparison-types";

const APPS: BenchApp[] = [
  { id: "sonor", name: "Sonor", version: "1.0.0", runs: 3 },
  { id: "alpha", name: "Alpha", version: "1.0.0", runs: 3 },
];

const bench: Benchmark = {
  platform: "linux",
  host: "host",
  date: "2026-01-01",
  runs: 3,
  apps: APPS,
  groups: [{ label: "Group", rows: [{ id: "gpu.a", label: "A", unit: "s", lower_is_better: true, values: { sonor: 2, alpha: 1 } }] }],
};

/** Two players, one feature row; the answers decide whether Alpha is ahead of Sonor on both measures. */
const features = (sonor: "yes" | "no", alpha: "yes" | "no"): FeatureData => ({
  checked: "2026-12-05",
  apps: { sonor: { home: "/" }, alpha: { home: "https://example.com/alpha" } },
  groups: [{ label: "Group", rows: [{ id: "r1", label: "R1", values: { sonor: { has: sonor }, alpha: { has: alpha } } }] }],
});

/** Two players on the speed row and on idle memory: Sonor's values first, then Alpha's. */
const withRows = (speed: [number, number], memory: [number, number]): Benchmark => ({
  ...bench,
  groups: [
    {
      label: "Group",
      rows: [
        { id: "gpu.a", label: "A", unit: "s", lower_is_better: true, values: { sonor: speed[0], alpha: speed[1] } },
        { id: "gpu.idle.pss_total", label: "Idle memory", unit: "MB", lower_is_better: true, values: { sonor: memory[0], alpha: memory[1] } },
      ],
    },
  ],
});

function render(featureData: FeatureData, source: Benchmark = bench) {
  const view = comparisonView(source, featureData, "all", "all");
  if (!view) throw new Error("the fixture comparison is null");
  return renderToStaticMarkup(<CompareOverview comparison={view} host="desktop" hosts={[]} />);
}

const MOTTO = '<h1 class="cmp-title">Way more, for far less.</h1>';

describe("the overview's headline", () => {
  it("keeps the current headline when no player is ahead of Sonor on both measures", () => {
    const html = render(features("yes", "no"));
    expect(html).toContain('<h1 class="cmp-title">Faster than the players that do more. Does more than the players that keep up.</h1>');
  });

  it("uses the neutral headline when a player is ahead of Sonor on both measures", () => {
    const html = render(features("no", "yes"));
    expect(html).toContain('<h1 class="cmp-title">Sonor&#x27;s speed and features, against 1 other player</h1>');
    expect(html).not.toContain("Faster than the players that do more");
  });

  it("shows the motto when Sonor has the most features, the best average place and the least idle memory", () => {
    const html = render(features("yes", "no"), withRows([1, 2], [1, 2]));
    expect(html).toContain(MOTTO);
    expect(html).toContain("More features than any other player here, 1 of 1, the best average place for speed, 1.00, and the least memory when idle, 1 MB.");
  });

  it("keeps the current headline when Sonor is tied on features", () => {
    const html = render(features("yes", "yes"), withRows([1, 2], [1, 2]));
    expect(html).not.toContain(MOTTO);
    expect(html).toContain('<h1 class="cmp-title">Faster than the players that do more. Does more than the players that keep up.</h1>');
  });

  it("keeps the current headline when Sonor is behind on features", () => {
    const html = render(features("no", "yes"), withRows([1, 2], [1, 2]));
    expect(html).not.toContain(MOTTO);
  });

  it("keeps the current headline when Sonor's average place is tied with a rival", () => {
    // Sonor and Alpha both average 1.5 over the speed and memory rows; Beta is behind both, and Sonor is strictly lightest.
    const trio: Benchmark = {
      ...bench,
      apps: [...APPS, { id: "beta", name: "Beta", version: "1.0.0", runs: 3 }],
      groups: [
        {
          label: "Group",
          rows: [
            { id: "gpu.a", label: "A", unit: "s", lower_is_better: true, values: { sonor: 2, alpha: 1, beta: 3 } },
            { id: "gpu.idle.pss_total", label: "Idle memory", unit: "MB", lower_is_better: true, values: { sonor: 1, alpha: 2, beta: 3 } },
          ],
        },
      ],
    };
    const trioFeatures: FeatureData = {
      checked: "2026-12-05",
      apps: { sonor: { home: "/" }, alpha: { home: "https://example.com/alpha" }, beta: { home: "https://example.com/beta" } },
      groups: [{ label: "Group", rows: [{ id: "r1", label: "R1", values: { sonor: { has: "yes" }, alpha: { has: "no" }, beta: { has: "no" } } }] }],
    };
    const html = render(trioFeatures, trio);
    expect(html).not.toContain(MOTTO);
  });

  it("keeps the current headline when Sonor is not the best on speed", () => {
    const html = render(features("yes", "no"), withRows([2, 1], [1, 2]));
    expect(html).not.toContain(MOTTO);
    expect(html).toContain('<h1 class="cmp-title">Faster than the players that do more. Does more than the players that keep up.</h1>');
  });

  it("keeps the current headline when there is no idle-memory row", () => {
    const speedOnly: Benchmark = {
      ...bench,
      groups: [{ label: "Group", rows: [{ id: "gpu.a", label: "A", unit: "s", lower_is_better: true, values: { sonor: 1, alpha: 2 } }] }],
    };
    const html = render(features("yes", "no"), speedOnly);
    expect(html).not.toContain(MOTTO);
  });

  it("keeps the current headline when a rival has no idle-memory value", () => {
    const noRivalMemory: Benchmark = {
      ...bench,
      groups: [
        {
          label: "Group",
          rows: [
            { id: "gpu.a", label: "A", unit: "s", lower_is_better: true, values: { sonor: 1, alpha: 2 } },
            { id: "gpu.idle.pss_total", label: "Idle memory", unit: "MB", lower_is_better: true, values: { sonor: 1 } },
          ],
        },
      ],
    };
    const html = render(features("yes", "no"), noRivalMemory);
    expect(html).not.toContain(MOTTO);
  });

  it("keeps the current headline when Sonor ties for the lightest on idle memory", () => {
    const html = render(features("yes", "no"), withRows([1, 2], [1, 1]));
    expect(html).not.toContain(MOTTO);
  });

  it("keeps the current headline when another player is lighter on idle memory", () => {
    const html = render(features("yes", "no"), withRows([1, 2], [2, 1]));
    expect(html).not.toContain(MOTTO);
  });

  it("pluralises the other players in the headline and the lede", () => {
    const ids = ["sonor", "alpha", "beta", "gamma"];
    const four: BenchApp[] = ids.map((id) => ({ id, name: id, version: "1.0.0", runs: 3 }));
    const fourBench: Benchmark = {
      ...bench,
      apps: four,
      groups: [{ label: "Group", rows: [{ id: "gpu.a", label: "A", unit: "s", lower_is_better: true, values: { sonor: 2, alpha: 1, beta: 3, gamma: 4 } }] }],
    };
    const fourFeatures: FeatureData = {
      checked: "2026-12-05",
      apps: Object.fromEntries(ids.map((id) => [id, { home: "/" }])),
      groups: [{ label: "Group", rows: [{ id: "r1", label: "R1", values: Object.fromEntries(ids.map((id) => [id, { has: "no" as const }])) }] }],
    };
    const view = comparisonView(fourBench, fourFeatures, "all", "all");
    if (!view) throw new Error("the four-player comparison is null");
    const html = renderToStaticMarkup(<CompareOverview comparison={view} host="desktop" hosts={[]} />);
    expect(html).toContain("against 3 other players</h1>");
    expect(html).toContain("We ran Sonor and 3 other players");
  });
});
