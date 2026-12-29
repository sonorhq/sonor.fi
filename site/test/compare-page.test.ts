import { renderPage } from "vike/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BENCHMARKS } from "../src/benchmarks";
import { COMPARE_HOSTS } from "../src/compare-hosts";
import type { Benchmark } from "../src/benchmark-types";
import { FEATURES_COMPARED } from "../src/features-compared";

// The compare page reads the built output (the test script runs `vike build` first) and never calls the network.
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 503 })));
});

async function render(url: string) {
  const { httpResponse } = await renderPage({ urlOriginal: `https://sonor.fi${url}`, headersOriginal: {} });
  if (!httpResponse) throw new Error(`no response for ${url}`);
  return (await httpResponse.getBody()) as string;
}

const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0;

/** The machine links in the switch: their targets, labels and whether each is the selected one. */
function hostLinks(html: string) {
  const nav = html.match(/<nav class="tabs two cmp-hosts"[\s\S]*?<\/nav>/)?.[0] ?? "";
  return [...nav.matchAll(/<a href="([^"]+)"([^>]*)>([^<]+)<\/a>/g)].map((match) => ({
    href: match[1],
    label: match[3],
    current: match[2].includes('aria-current="true"'),
  }));
}

/** The other players' repositories on GitHub, as "owner/repo", from the sources of their answers. */
const PLAYER_REPOS = new Set(
  FEATURES_COMPARED.groups
    .flatMap((group) => group.rows)
    .flatMap((row) => Object.entries(row.values))
    .filter(([id]) => id !== "sonor")
    .flatMap(([, value]) => value.source?.match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)/)?.[1] ?? []),
);

/** The page without its links to the other players' repositories, whose paths may look like ours. */
const withoutPlayerLinks = (html: string) =>
  html.replaceAll(/https:\/\/github\.com\/([\w.-]+\/[\w.-]+)[^"]*/g, (link, repo) => (PLAYER_REPOS.has(repo) ? "" : link));

const DESKTOP = BENCHMARKS.linux!;
const LOW_END = BENCHMARKS.linuxLowEnd!;
const PAGES: [string, Benchmark][] = [
  ["/compare", DESKTOP],
  ["/compare?host=low-end", LOW_END],
];
const TITLE = "Faster than the players that do more. Does more than the players that keep up.";

describe.each(PAGES)("the compare page at %s", (url, bench) => {
  it("names every shown player with its version, and the host and date of the run", async () => {
    const html = await render(url);
    expect(html).toContain(bench.host);
    expect(html).toContain(bench.date);
    expect(html).toContain(`Sonor was measured again later, ${COMPARE_HOSTS.find((host) => bench === BENCHMARKS[host.block])!.sonorRun}.`);
    for (const app of bench.apps) {
      expect(html).toContain(app.name);
      expect(html).toContain(app.version);
    }
  });

  it("draws one speed map with its title, and the table beside it", async () => {
    const html = await render(url);
    expect(count(html, /<svg class="cmp-map"/g)).toBe(1);
    expect(html).toMatch(/<svg class="cmp-map"[\s\S]*?<title id="[^"]+">Speed against features, \d+ players<\/title>/);
    expect(html).toContain('class="cmp-rank"');
  });

  it("holds the scorecard in a dialog, and lists the 46 features in the matrix", async () => {
    const html = await render(url);
    expect(html).toContain('<dialog class="compare-modal"');
    expect(count(html, /<th scope="row" class="cmp-feat-col">/g)).toBe(46);
  });

  it("gives every player its sources list", async () => {
    expect(count(await render(url), /<details class="cmp-source">/g)).toBe(bench.apps.length);
  });

  it("says no player is ahead of Sonor on both, and keeps the headline, since the data shows none", async () => {
    const html = await render(url);
    expect(html).toContain("No player is ahead of Sonor on both speed and features.");
    expect(html).toContain(`<h1 class="cmp-title">${TITLE}</h1>`);
  });

  it("points its canonical at /compare, whatever the machine", async () => {
    expect(await render(url)).toContain('rel="canonical" href="https://sonor.fi/compare"');
  });

  it("keeps the sections in order, each under its anchor", async () => {
    const html = await render(url);
    const ids = ["speed-and-features", "behind", "feature-matrix", "measured", "method"].map((id) => html.indexOf(`id="${id}"`));
    for (const at of ids) expect(at).toBeGreaterThan(-1);
    expect([...ids].sort((a, b) => a - b)).toEqual(ids);
  });

  it("shows both machines in the switch, with the selected one marked and no other", async () => {
    const html = await render(url);
    const links = hostLinks(html);
    expect(links.map((link) => link.href)).toEqual(["/compare", "/compare?host=low-end"]);
    expect(links.map((link) => link.label)).toEqual(["Fast desktop", "Low-end PC"]);
    expect(links.filter((link) => link.current).map((link) => link.href)).toEqual([url]);
  });

  it("shows no sample data and no internal path or private repository name", async () => {
    const html = await render(url);
    expect(html).not.toContain("Sample data.");
    for (const [, repo] of html.matchAll(/github\.com\/sonorhq\/([\w.-]+)/g)) expect(repo).toBe("sonor");
    const own = withoutPlayerLinks(html);
    expect(own).not.toContain("core/");
    expect(own).not.toContain(".java");
  });
});

it("only leaves out links to the compared players when it looks for internal paths", () => {
  expect([...PLAYER_REPOS].filter((repo) => repo.startsWith("sonorhq/"))).toEqual([]);
  const other = '<a href="https://github.com/someone/app/blob/main/core/main.go">';
  expect(withoutPlayerLinks(other)).toBe(other);
  expect(withoutPlayerLinks('<a href="https://github.com/jeffvli/feishin/blob/v1/core/a.ts">')).toBe('<a href="">');
});

describe("the machine on the compare page", () => {
  it("shows the low-end PC's host and date, and not the desktop's", async () => {
    const html = await render("/compare?host=low-end");
    expect(html).toContain(LOW_END.host);
    expect(html).not.toContain(DESKTOP.host);
    expect(html).toContain(`Measured on a low-end PC, ${LOW_END.date}.`);
    expect(html).toContain("Low-end PC: " + LOW_END.host);
  });

  it("names the other machine in the method, with a link to its view", async () => {
    const html = await render("/compare?host=low-end");
    expect(html).toContain('The same players were measured on <a href="/compare">a fast desktop</a>, too.');
  });

  it("renders the desktop for a machine it does not know", async () => {
    const html = await render("/compare?host=nonsense");
    expect(html).toContain(DESKTOP.host);
    expect(html).toContain(`Measured on a fast desktop, ${DESKTOP.date}.`);
    expect(hostLinks(html).filter((link) => link.current).map((link) => link.href)).toEqual(["/compare"]);
  });
});
