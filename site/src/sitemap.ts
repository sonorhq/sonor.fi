// The sitemap's rules, with no node imports so vite.config.ts and the tests can share them.
// Pages are found from the folders (Vike's filesystem routing); a page that sets `route` in its config
// would need an entry by hand.

export const SITE = "https://sonor.fi";

// The files outside its own folder that each page's content comes from, so lastmod moves only with that page.
export const PAGE_CONTENT: Record<string, string[]> = {
  "/": [
    "src/features.ts",
    "src/screenshots.ts",
    "src/shots.ts",
    "src/lightbox.ts",
    "src/components",
    "src/benchmarks.ts",
    "src/benchmark-results.ts",
    "src/benchmark-types.ts",
    "src/features-compared.ts",
    "src/comparison.ts",
    "src/comparison-server.ts",
    "src/comparison-types.ts",
    "src/components/CompareTeaser.tsx",
    "src/compare-hosts.ts",
  ],
  "/discover": ["src/features.ts", "src/components/Features.tsx", "src/components/ShotPair.tsx", "src/components/Zoomable.tsx", "src/shots.ts"],
  "/compare": [
    "src/benchmarks.ts",
    "src/benchmark-results.ts",
    "src/comparison.ts",
    "src/comparison-server.ts",
    "src/comparison-types.ts",
    "src/compare-hosts.ts",
    "src/features-compared.ts",
    "src/components/CompareOverview.tsx",
    "src/components/HostSwitch.tsx",
    "src/components/CompareBehind.tsx",
    "src/components/FeatureMatrix.tsx",
    "src/components/CompareMeasured.tsx",
    "src/components/Scorecard.tsx",
    "src/components/SpeedMap.tsx",
    "src/components/compare-format.ts",
  ],
};

// `pages/privacy/+Page.tsx` is `/privacy`; folders starting with `_` (such as `_error`) are not public pages.
export function routeOf(file: string): string | null {
  const match = /^pages\/(.+)\/\+Page\.tsx$/.exec(file);
  if (!match) return null;
  const segments = match[1].split("/");
  if (segments.some((segment) => segment.startsWith("_"))) return null;
  return "/" + segments.filter((segment) => segment !== "index").join("/");
}

export function sitemapXml(entries: { path: string; lastmod: string }[]): string {
  const urls = [...entries]
    .sort((a, b) => a.path.localeCompare(b.path))
    .map(({ path, lastmod }) => `  <url>\n    <loc>${SITE}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>\n`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`;
}
