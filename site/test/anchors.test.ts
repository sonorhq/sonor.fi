import { renderPage } from "vike/server";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// The pages read the GitHub releases; stubbed so the suite never calls the network.
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 503 })));
});

const PAGES = ["/", "/compare", "/compare?host=low-end", "/discover", "/privacy"];
const pages: Record<string, string> = {};

beforeAll(async () => {
  for (const url of PAGES) {
    const { httpResponse } = await renderPage({ urlOriginal: `https://sonor.fi${url}`, headersOriginal: {} });
    if (!httpResponse) throw new Error(`no response for ${url}`);
    pages[url] = (await httpResponse.getBody()) as string;
  }
});

const idsOf = (html: string) => [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
const targetsOf = (html: string, prefix: string) => [...html.matchAll(new RegExp(`href="${prefix}([^"]+)"`, "g"))].map((match) => match[1]);

describe("the anchors", () => {
  for (const url of PAGES) {
    it(`has unique ids on ${url}`, () => {
      const ids = idsOf(pages[url]);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it(`points each in-page link on ${url} at an id on that page`, () => {
      const ids = new Set(idsOf(pages[url]));
      for (const target of targetsOf(pages[url], "#")) expect(ids.has(target), `#${target} on ${url}`).toBe(true);
    });
  }

  it("points each /#x link at an id on the home page", () => {
    const ids = new Set(idsOf(pages["/"]));
    for (const url of PAGES) {
      for (const target of targetsOf(pages[url], "/#")) expect(ids.has(target), `/#${target} linked from ${url}`).toBe(true);
    }
  });

  it("points each /compare#x link at an id on the compare page", () => {
    const ids = new Set(idsOf(pages["/compare"]));
    for (const url of PAGES) {
      for (const target of targetsOf(pages[url], "/compare#")) expect(ids.has(target), `/compare#${target} linked from ${url}`).toBe(true);
    }
  });
});
