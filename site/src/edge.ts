// The rules every request passes before Vike renders it: https and apex redirects,
// the security headers, the client hints that the download pick reads, and the analytics proxy.

const APEX = "sonor.fi";
const WWW = `www.${APEX}`;
const LOCAL = ["localhost", "127.0.0.1"];

// Old or guessed addresses that people visit, and the page each one moved to.
const MOVED: Record<string, string> = { "/policy": "/privacy", "/policy/": "/privacy" };

// Scripts come from this origin only. Styles are the built CSS file, but the Vite dev server injects its CSS as
// style elements, so 'unsafe-inline' stays for styles until the dev server is checked without it.
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'";

const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": CSP,
};

// Lets browsers that send client hints say their platform and architecture on the next visit.
const CLIENT_HINTS = ["Sec-CH-UA-Platform", "Sec-CH-UA-Arch", "Sec-CH-UA-Bitness"];

// /assets/ holds only Vite's build output, named by content hash, so a changed file gets a new name.
const IMMUTABLE = "public, max-age=31536000, immutable";

export interface EdgeDeps {
  /** The static assets binding; answers 404 for anything that isn't a file. */
  assets: (request: Request) => Promise<Response>;
  /** The Vike renderer for everything else. */
  render: (request: Request) => Promise<Response>;
  /** Fetches from PostHog for the /ingest proxy. */
  upstream: (request: Request) => Promise<Response>;
}

// Page counts go to PostHog's EU cloud through this origin, so the page talks to sonor.fi only and the CSP stays 'self'.
// PostHog's documented Worker proxy: SDK files and config from the assets host, events to the API host.
export const INGEST = "/ingest";
const POSTHOG_API = "eu.i.posthog.com";
const POSTHOG_ASSETS = "eu-assets.i.posthog.com";

export const isIngest = (pathname: string) => pathname === INGEST || pathname.startsWith(`${INGEST}/`);

export async function toPostHog(request: Request, url: URL): Promise<Request> {
  const path = url.pathname.slice(INGEST.length) || "/";
  const host = path.startsWith("/static/") || path.startsWith("/array/") ? POSTHOG_ASSETS : POSTHOG_API;
  const headers = new Headers(request.headers);
  headers.delete("cookie");
  // posthog-js sends no Authorization header, and a personal key (phx_) must not be relayed from the visitor.
  headers.delete("authorization");
  // PostHog makes the daily visitor hash from the visitor's IP; without this it would see the Worker's.
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) headers.set("X-Forwarded-For", ip);
  const body = request.method === "GET" || request.method === "HEAD" ? null : await request.arrayBuffer();
  return new Request(`https://${host}${path}${url.search}`, { method: request.method, headers, body, redirect: request.redirect });
}

// Redirects keep the path and query. Nothing is logged.
const redirect = (url: URL) => Response.redirect(url.toString(), 301);

// Responses are re-wrapped so the headers can be added, whatever their origin.
const withEdgeHeaders = (response: Response) => {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  if (headers.get("Content-Type")?.startsWith("text/html")) {
    headers.set("Accept-CH", CLIENT_HINTS.join(", "));
    headers.set("Vary", ["User-Agent", ...CLIENT_HINTS].join(", "));
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};

export function createEdgeHandler({ assets, render, upstream }: EdgeDeps) {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);

    // Local development runs over plain http, so the redirects are for the public site only.
    const local = LOCAL.includes(url.hostname);

    if (!local && url.protocol === "http:") {
      url.protocol = "https:";
      url.port = "";
      return redirect(url);
    }

    if (!local && url.hostname === WWW) {
      url.hostname = APEX;
      return redirect(url);
    }

    const moved = MOVED[url.pathname];
    if (moved) {
      url.pathname = moved;
      return redirect(url);
    }

    // The analytics proxy passes the response through untouched: no edge headers, no logging.
    if (isIngest(url.pathname)) return upstream(await toPostHog(request, url));

    const file = await assets(request);
    if (file.status === 404) return withEdgeHeaders(await render(request));
    const response = withEdgeHeaders(file);
    if (url.pathname.startsWith("/assets/")) response.headers.set("Cache-Control", IMMUTABLE);
    return response;
  };
}
