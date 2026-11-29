import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { createEdgeHandler } from "../src/edge";

const HSTS = "max-age=31536000; includeSubDomains";
const IMMUTABLE = "public, max-age=31536000, immutable";
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'";

// The Worker's assets and Vike are faked: the tests cover the rules in front of them.
function setup({ assetStatus = 404 }: { assetStatus?: number } = {}) {
  const assets = vi.fn(async () =>
    assetStatus === 404
      ? new Response("Not found", { status: 404 })
      : new Response("png", { status: 200, headers: { "Content-Type": "image/png" } }),
  );
  const render = vi.fn(
    async () => new Response("<html></html>", { status: 200, headers: { "Content-Type": "text/html;charset=utf-8" } }),
  );
  const upstream = vi.fn(async (_request: Request) => new Response("posthog", { status: 200 }));
  const handler = createEdgeHandler({ assets, render, upstream });
  // Redirects are checked without following them, so each hop is visible.
  const get = (url: string, init?: RequestInit) => handler(new Request(url, { redirect: "manual", ...init }));
  return { get, assets, render, upstream };
}

describe("redirects", () => {
  it("sends http to https on the same host, path and query", async () => {
    const { get, render } = setup();
    const res = await get("http://sonor.fi/some/path?x=1&y=2");
    expect(res.status).toBe(301);
    expect(res.headers.get("Location")).toBe("https://sonor.fi/some/path?x=1&y=2");
    expect(render).not.toHaveBeenCalled();
  });

  it("keeps the port out of the https redirect", async () => {
    const res = await setup().get("http://sonor.fi:80/");
    expect(res.status).toBe(301);
    expect(res.headers.get("Location")).toBe("https://sonor.fi/");
  });

  it("sends www to the apex on https, keeping path and query", async () => {
    const res = await setup().get("https://www.sonor.fi/?utm=1");
    expect(res.status).toBe(301);
    expect(res.headers.get("Location")).toBe("https://sonor.fi/?utm=1");
  });

  it("sends /policy to /privacy, keeping the query", async () => {
    const { get, assets, render } = setup();
    for (const path of ["/policy", "/policy/"]) {
      const res = await get(`https://sonor.fi${path}?ref=x`);
      expect(res.status).toBe(301);
      expect(res.headers.get("Location")).toBe("https://sonor.fi/privacy?ref=x");
    }
    expect(assets).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
  });

  it("sends http www in two hops: https first, then the apex", async () => {
    const { get } = setup();
    const first = await get("http://www.sonor.fi/about");
    expect(first.headers.get("Location")).toBe("https://www.sonor.fi/about");
    const second = await get("https://www.sonor.fi/about");
    expect(second.headers.get("Location")).toBe("https://sonor.fi/about");
  });
});

describe("local development", () => {
  it("serves localhost over http, without the https redirect", async () => {
    const { get, render } = setup();
    const res = await get("http://localhost:4321/");
    expect(res.status).toBe(200);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("serves 127.0.0.1 over http too", async () => {
    const { get, render } = setup();
    const res = await get("http://127.0.0.1:8787/privacy");
    expect(res.status).toBe(200);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("still redirects sonor.fi over http", async () => {
    const { get, render } = setup();
    const res = await get("http://sonor.fi/");
    expect(res.status).toBe(301);
    expect(render).not.toHaveBeenCalled();
  });
});

describe("assets and pages", () => {
  it("serves a file from the assets with the security headers, without rendering", async () => {
    const { get, render } = setup({ assetStatus: 200 });
    const res = await get("https://sonor.fi/favicon-32.png");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Strict-Transport-Security")).toBe(HSTS);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(res.headers.get("Content-Security-Policy")).toBe(CSP);
    expect(res.headers.get("Accept-CH")).toBeNull();
    expect(render).not.toHaveBeenCalled();
  });

  it("renders a page the assets don't have, with the security headers and client hints", async () => {
    const { get, render } = setup();
    const res = await get("https://sonor.fi/");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/html");
    expect(res.headers.get("Strict-Transport-Security")).toBe(HSTS);
    expect(res.headers.get("Content-Security-Policy")).toBe(CSP);
    expect(res.headers.get("Accept-CH")).toBe("Sec-CH-UA-Platform, Sec-CH-UA-Arch, Sec-CH-UA-Bitness");
    expect(res.headers.get("Vary")).toBe("User-Agent, Sec-CH-UA-Platform, Sec-CH-UA-Arch, Sec-CH-UA-Bitness");
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("passes a 404 page through with the security headers", async () => {
    const render = vi.fn(async () => new Response("missing", { status: 404, headers: { "Content-Type": "text/html" } }));
    const handler = createEdgeHandler({
      assets: async () => new Response(null, { status: 404 }),
      render,
      upstream: async () => new Response(null, { status: 404 }),
    });
    const res = await handler(new Request("https://sonor.fi/does-not-exist"));
    expect(res.status).toBe(404);
    expect(res.headers.get("Strict-Transport-Security")).toBe(HSTS);
    expect(res.headers.get("Content-Security-Policy")).toContain("default-src 'self'");
  });
});

describe("the PostHog proxy", () => {
  it("passes an event to PostHog's API host, without the visitor's cookie or token", async () => {
    const { get, assets, render, upstream } = setup();
    const res = await get("https://sonor.fi/ingest/i/v0/e/?ip=0", {
      method: "POST",
      body: '{"event":"$pageview"}',
      headers: {
        Cookie: "session=abc",
        Authorization: "Bearer xyz",
        "CF-Connecting-IP": "203.0.113.9",
      },
    });
    expect(res.status).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(1);
    const sent = upstream.mock.calls[0][0] as Request;
    expect(sent.url).toBe("https://eu.i.posthog.com/i/v0/e/?ip=0");
    expect(sent.method).toBe("POST");
    expect(await sent.text()).toBe('{"event":"$pageview"}');
    expect(sent.headers.get("X-Forwarded-For")).toBe("203.0.113.9");
    expect(sent.headers.get("Cookie")).toBeNull();
    expect(sent.headers.get("Authorization")).toBeNull();
    expect(assets).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
  });

  it("drops an Authorization header whatever its token, including a personal key", async () => {
    const { get, upstream } = setup();
    for (const token of ["Bearer phc_x", "Bearer phx_personal"]) {
      await get("https://sonor.fi/ingest/i/v0/e/", { method: "POST", body: "{}", headers: { Authorization: token } });
      const sent = upstream.mock.calls.at(-1)?.[0] as Request;
      expect(sent.headers.get("Authorization")).toBeNull();
    }
  });

  it("sends the SDK files and config to PostHog's assets host", async () => {
    const { get, upstream } = setup();
    await get("https://sonor.fi/ingest/array/phc_x/config");
    await get("https://sonor.fi/ingest/static/x.js");
    expect((upstream.mock.calls[0][0] as Request).url).toBe("https://eu-assets.i.posthog.com/array/phc_x/config");
    expect((upstream.mock.calls[1][0] as Request).url).toBe("https://eu-assets.i.posthog.com/static/x.js");
  });

  it("passes PostHog's status through without the edge headers", async () => {
    const upstream = vi.fn(async () => new Response("down", { status: 503 }));
    const handler = createEdgeHandler({
      assets: async () => new Response(null, { status: 404 }),
      render: async () => new Response("<html></html>", { status: 200 }),
      upstream,
    });
    const res = await handler(new Request("https://sonor.fi/ingest/i/v0/e/", { method: "POST", body: "{}" }));
    expect(res.status).toBe(503);
    expect(res.headers.get("Content-Security-Policy")).toBeNull();
  });

  it("does not proxy a path that only starts with /ingest", async () => {
    const { get, render, upstream } = setup();
    await get("https://sonor.fi/ingestion");
    expect(upstream).not.toHaveBeenCalled();
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("still redirects http to https before proxying", async () => {
    const { get, upstream } = setup();
    const res = await get("http://sonor.fi/ingest/i/v0/e/");
    expect(res.status).toBe(301);
    expect(res.headers.get("Location")).toBe("https://sonor.fi/ingest/i/v0/e/");
    expect(upstream).not.toHaveBeenCalled();
  });
});

describe("caching", () => {
  it("marks a hashed build asset as immutable for a year", async () => {
    const { get, render } = setup({ assetStatus: 200 });
    const res = await get("https://sonor.fi/assets/entries/pages_index.CfmyQMx5.js");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe(IMMUTABLE);
    expect(render).not.toHaveBeenCalled();
  });

  it("leaves a file outside /assets/ without a Cache-Control of its own", async () => {
    const { get } = setup({ assetStatus: 200 });
    const res = await get("https://sonor.fi/favicon-32.png");
    expect(res.headers.get("Cache-Control")).toBeNull();
  });

  it("does not mark a rendered page under /assets/ as immutable", async () => {
    const { get, render } = setup();
    const res = await get("https://sonor.fi/assets/x.js");
    expect(res.status).toBe(200);
    expect(render).toHaveBeenCalledTimes(1);
    expect(res.headers.get("Cache-Control")).not.toBe(IMMUTABLE);
  });

  it("keeps non-hashed files out of public/assets, so only hashed names are immutable", () => {
    expect(existsSync(new URL("../public/assets", import.meta.url))).toBe(false);
  });
});
