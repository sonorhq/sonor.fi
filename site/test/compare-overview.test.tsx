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

function render(featureData: FeatureData) {
  const view = comparisonView(bench, featureData, "all", "all");
  if (!view) throw new Error("the fixture comparison is null");
  return renderToStaticMarkup(<CompareOverview comparison={view} host="desktop" hosts={[]} />);
}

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
