// Environment: server
// The server-side inputs of /compare and its home teaser, and the shown benchmark blocks, so no page's code carries a hidden app.
import { BENCHMARKS, SAMPLE_BENCHMARKS, SHOWN_APPS, SHOWN_ROWS } from "./benchmarks";
import { BLOCK_PLATFORM } from "./benchmark-types";
import { visibleBenchmarks, type Blocks } from "./benchmark-results";
import { compareSummary, comparisonView } from "./comparison";
import type { CompareSummary, Comparison, HostOption } from "./comparison-types";
import { COMPARE_HOSTS, compareHost, DEFAULT_HOST, hostHref, type CompareHostId } from "./compare-hosts";
import { FEATURES_COMPARED } from "./features-compared";

/** One view per machine; null for a machine whose block is not in the data. */
export type CompareViews = Record<CompareHostId, Comparison | null>;

/**
 * The benchmark blocks the page shows, with the hidden apps removed here on the server: the page's code and its data
 * never carry them. The sample blocks are referenced only in the development branch, so a production build serves none.
 * Keep `import.meta.env.DEV` inline: a flag passed in would keep the sample blocks in the build.
 */
export function shownBenchmarks(): Blocks {
  return visibleBenchmarks(import.meta.env.DEV ? { ...BENCHMARKS, ...SAMPLE_BENCHMARKS } : BENCHMARKS, import.meta.env.DEV, SHOWN_APPS, SHOWN_ROWS);
}

/** The /compare view of every machine, each built once: a request reads these rather than building them again. */
export function shownComparisons(): CompareViews {
  const blocks = shownBenchmarks();
  const views = {} as CompareViews;
  for (const host of COMPARE_HOSTS) {
    const bench = blocks[host.block];
    views[host.id] = bench ? comparisonView(bench, FEATURES_COMPARED, SHOWN_APPS[BLOCK_PLATFORM[host.block]], SHOWN_ROWS) : null;
  }
  return views;
}

/** The machines that have a view, in the order the page leads with. */
export function availableHosts(views: CompareViews = shownComparisons()): HostOption[] {
  return COMPARE_HOSTS.filter((host) => views[host.id] !== null).map((host) => ({
    id: host.id,
    label: host.label,
    href: hostHref(host.id),
  }));
}

/**
 * The home page's teaser numbers for the default machine, computed on the server; the rows themselves are not sent.
 * With another machine that has a view, its top-three count rides along as `alsoOn`.
 */
export function shownCompareSummary(views: CompareViews = shownComparisons()): CompareSummary | null {
  const summaryOf = (id: CompareHostId): CompareSummary | null => {
    const view = views[id];
    return view ? compareSummary(view, compareHost(id)) : null;
  };
  const summary = summaryOf(DEFAULT_HOST);
  if (!summary) return null;
  for (const host of COMPARE_HOSTS) {
    if (host.id === DEFAULT_HOST) continue;
    const other = summaryOf(host.id);
    if (other) {
      return {
        ...summary,
        alsoOn: { id: host.id, label: host.label, phrase: host.phrase, href: hostHref(host.id), topThree: other.topThree, measured: other.measured },
      };
    }
  }
  return summary;
}
