import { renderPage } from "vike/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BENCHMARKS } from "../src/benchmarks";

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

describe("the compare page in production", () => {
  it("names every shown player with its version, and the host and date of the run", async () => {
    const html = await render("/compare");
    const linux = BENCHMARKS.linux!;
    expect(html).toContain(linux.host);
    expect(html).toContain(linux.date);
    for (const app of linux.apps) {
      expect(html).toContain(app.name);
      expect(html).toContain(app.version);
    }
  });

  it("draws one speed map with its title, and the table beside it", async () => {
    const html = await render("/compare");
    expect(count(html, /<svg class="cmp-map"/g)).toBe(1);
    expect(html).toMatch(/<svg class="cmp-map"[\s\S]*?<title id="[^"]+">Speed against features, \d+ players<\/title>/);
    expect(html).toContain('class="cmp-rank"');
  });

  it("holds the scorecard in a dialog, and lists the 40 features in the matrix", async () => {
    const html = await render("/compare");
    expect(html).toContain('<dialog class="compare-modal"');
    expect(count(html, /<th scope="row" class="cmp-feat-col">/g)).toBe(40);
  });

  it("gives every player its sources list", async () => {
    const html = await render("/compare");
    expect(count(html, /<details class="cmp-source">/g)).toBe(BENCHMARKS.linux!.apps.length);
  });

  it("says no player is ahead of Sonor on both, since the data shows none", async () => {
    expect(await render("/compare")).toContain("No player is ahead of Sonor on both speed and features.");
  });

  it("keeps the sections in order, each under its anchor", async () => {
    const html = await render("/compare");
    const ids = ["speed-and-features", "behind", "feature-matrix", "measured", "method"].map((id) => html.indexOf(`id="${id}"`));
    for (const at of ids) expect(at).toBeGreaterThan(-1);
    expect([...ids].sort((a, b) => a - b)).toEqual(ids);
  });

  it("shows no sample data and no internal path or private repository name", async () => {
    const html = await render("/compare");
    expect(html).not.toContain("Sample data.");
    for (const [, repo] of html.matchAll(/github\.com\/sonorhq\/([\w.-]+)/g)) expect(repo).toBe("sonor");
    expect(html).not.toContain("core/");
    expect(html).not.toContain(".java");
  });
});
