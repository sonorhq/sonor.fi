// Environment: server
// The server-side inputs of /compare and its home teaser, and the shown benchmark blocks, so no page's code carries a hidden app.
import { BENCHMARKS, SAMPLE_BENCHMARKS, SHOWN_APPS, SHOWN_ROWS } from "./benchmarks";
import { visibleBenchmarks, type Blocks } from "./benchmark-results";
import { compareSummary, comparisonView } from "./comparison";
import type { CompareSummary, Comparison } from "./comparison-types";
import { FEATURES_COMPARED } from "./features-compared";

/**
 * The benchmark blocks the page shows, with the hidden apps removed here on the server: the page's code and its data
 * never carry them. The sample blocks are referenced only in the development branch, so a production build serves none.
 * Keep `import.meta.env.DEV` inline: a flag passed in would keep the sample blocks in the build.
 */
export function shownBenchmarks(): Blocks {
  return visibleBenchmarks(import.meta.env.DEV ? { ...BENCHMARKS, ...SAMPLE_BENCHMARKS } : BENCHMARKS, import.meta.env.DEV, SHOWN_APPS, SHOWN_ROWS);
}

/** The /compare view of the Linux block, or null when the block is not in the data. */
export function shownComparison(): Comparison | null {
  const linux = shownBenchmarks().linux;
  return linux ? comparisonView(linux, FEATURES_COMPARED, SHOWN_APPS.linux, SHOWN_ROWS) : null;
}

/** The home page's teaser numbers, computed on the server; the rows themselves are not sent. */
export function shownCompareSummary(): CompareSummary | null {
  const view = shownComparison();
  return view ? compareSummary(view) : null;
}
