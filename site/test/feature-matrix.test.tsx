import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Benchmark, BenchApp } from "../src/benchmark-types";
import { comparisonView } from "../src/comparison";
import { FeatureMatrix } from "../src/components/FeatureMatrix";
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

/** One feature row, answered by Sonor and by Alpha as given. */
const features = (sonor: "yes" | "no", alpha: "yes" | "no"): FeatureData => ({
  checked: "2026-12-05",
  apps: { sonor: { home: "/" }, alpha: { home: "https://example.com/alpha" } },
  groups: [{ label: "Group", rows: [{ id: "r1", label: "Offline sync", values: { sonor: { has: sonor }, alpha: { has: alpha } } }] }],
});

function render(featureData: FeatureData) {
  const view = comparisonView(bench, featureData, "all", "all");
  if (!view) throw new Error("the fixture comparison is null");
  return renderToStaticMarkup(<FeatureMatrix comparison={view} />);
}

describe("the features only Sonor has", () => {
  it("lists them when Sonor is the only player that has a feature", () => {
    const html = render(features("yes", "no"));
    expect(html).toContain("Only Sonor has these:");
    expect(html).toContain('<li>Offline sync</li>');
  });

  it("says so when no feature is Sonor's alone", () => {
    const html = render(features("yes", "yes"));
    expect(html).toContain("No single feature here is Sonor&#x27;s alone.");
    expect(html).not.toContain("Only Sonor has these:");
  });
});
