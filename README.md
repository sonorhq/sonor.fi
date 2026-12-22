# sonor.fi

The public side of [Sonor](https://github.com/sonorhq/sonor), a music player for your own Subsonic, Navidrome, Jellyfin, Emby or Plex server.

- `site/`: the website for sonor.fi, a Vike (React) app server-rendered on the `sonor-fi` Worker. The pages are in `site/pages/`, the static files in `site/public/`. `site/src/edge.ts` redirects http to https and www to the apex, adds the security headers, and passes `/ingest/*` on to PostHog, before Vike renders. The latest release (betas included) is read from the GitHub API and cached for ten minutes; the download choice follows the visitor's OS.
- `workers/api/`: the API Worker for api.sonor.fi (`sonor-api`). Today it answers the app's update check.
- `cast-receiver/`: the Cast Custom Web Receiver app (TypeScript, Vite), its protocol spec and tests; the API Worker serves its build at `/cast/receiver/`.

This repo is public so the API's data handling can be audited: read [`workers/api/README.md`](workers/api/README.md) for what is recorded and what isn't, and [`workers/api/src`](workers/api/src) for the code that does it.
Public CI runs here for free, and the Cloudflare secrets only reach the protected `production` environment on `main`.

## Issues

Open issues here only for the public website and the public API. For the app itself, and anything else about Sonor, use [sonorhq/sonor](https://github.com/sonorhq/sonor).

## Development

Requires Node 22.12 or newer and pnpm (the version in `package.json`).

```sh
pnpm install
pnpm -r typecheck
pnpm -r test
pnpm -r build
```

`pnpm --filter sonor-api dev` runs the API Worker locally with `wrangler dev`. For the website, `pnpm --filter sonor-site dev` runs Vike's dev server, and `pnpm --filter sonor-site preview` builds and serves the Worker the way it deploys. Both serve `http://localhost` directly; the http-to-https redirect applies to the public host only.

The website's build writes `site/dist/`, which `wrangler deploy` reads; run `pnpm --filter sonor-site build` before deploying by hand. To test the analytics, build with the key, e.g. `VITE_POSTHOG_KEY=... pnpm --filter sonor-site preview`.

## Website: design, brand and screenshots

- The site is dark only, on the brand's tinted dark tile (`#291006` and darker steps), with paper type (`#f6f4f1`) and Sonor orange (`#f4743b`) for the primary action and the live tab. The colours are the variables at the top of `site/src/styles.css`, in step with the kit's `tokens/brand.css`; `site/src/brand.ts` holds the browser theme colour and the tagline (`TAGLINE`, in the footer). Keep them in step with the kit. The social card has the tagline baked in, so remake it when the tagline changes.
- The logo is the kit's Onada mark (five equal pill bars on a wave, round ends) with the lower-case `sonor` wordmark. `site/src/components/Logo.tsx` is the one place it is drawn, inline: the hero mark waves (`site/src/wave.css`, from the kit's animated mark; static under `prefers-reduced-motion`) and the header shows the static mark with the wordmark; the wordmark path is `site/src/components/wordmark.ts`. `site/public/brand/` keeps the kit's static lockup and mark, and the favicons are the kit's `favicon/` files; the social card (`sonor-social-1200x630.png`) is a composite of the app screenshots, not the kit's `og/` file.
- Features: `site/src/features.ts` holds the copy of the core features, the discovery features (with a `needs` note for a feature only one provider gives) and the coming list. Each claim must match the app today; `site/src/components/Features.tsx` renders them. A core feature's `where` label says "Everywhere" (desktop, Android, iPhone and iPad), "Desktop" (macOS, Windows and Linux), or the exact platforms when it works on only some; the line under the features intro in `site/pages/index/+Page.tsx` tells visitors what the two words cover. `flagship` features get a large row with their picture, the other core features a card grid, `wide` discovery features a two-across picture card, and a feature with no ready picture shows as a text band. An entry's picture shows only when its `ready` flag is true, like the screenshots. A picture can have a `phone` shot beside it, with its own alt and `ready` flag. `site/pages/discover/+Page.tsx` and `site/public/llms.txt` repeat the discovery claims; change them together with `site/src/features.ts`.
- Analytics: cookieless page counts by PostHog (EU), only when the build has `VITE_POSTHOG_KEY` (the `POSTHOG_KEY` variable of the `production` environment; unset means none). Turn on Settings › Web analytics › Cookieless tracking in PostHog before setting the key, or every event is discarded. `site/src/analytics.ts` loads posthog-js's slim bundle after hydration, skips browsers that send GPC or Do Not Track, and counts Vike's client navigations in `pages/+onPageTransitionEnd.ts`. The Worker passes `/ingest/*` to PostHog (`site/src/edge.ts`), so the page only talks to sonor.fi and the CSP stays `'self'`. Only pageviews and pageleaves are sent; change `pages/privacy/+Page.tsx` with any of this.
- Navigation: the sticky header (`site/pages/+Layout.tsx`) has plain links to Features, Compare, Discover and Download, with no JavaScript and no menu button. Features hides under 380 px, where the four items don't fit.
- Downloads: the primary button and the tab pre-selection follow the visitor's OS (from the request, then the browser). `?os=windows` (or macos, linux, android, ios) picks a platform for testing.
- Screenshots: `site/src/screenshots.ts` is the one data file. Each entry is a desktop shot from the app (dark only); an entry shows when `ready` is true. A phone shot goes beside the desktop one when its `phone` entry (`{ src, alt, ready }`) is ready. The home page shows the `home` entry as the hero (a CSS composition, no baked image), `nowplaying` beside the features intro and `discover` beside the discovery intro. Every picture opens in the lightbox: `site/src/components/Zoomable.tsx` renders each one as a link to its file, and the one dialog in the layout takes the click over. The desktop files live in `site/public/screenshots/` (1600 × 1005 WebP), the phone files in `site/public/screenshots/phone/` (900 × 1950, 9:19.5, WebP). Keep each file under about 400 KB.
- Phone shots from an iPhone PNG: `scripts/phone-shot.sh <input.png> [name]` writes `site/public/screenshots/phone/<name>.webp` at 900 × 1950 (quality 82). It needs ImageMagick 7 (`magick`) with WebP support and an sRGB ICC profile. iPhone screenshots are Display P3, so the script converts them to sRGB with that profile before it strips the metadata; without the conversion the colours come out washed out. The profile is found in the usual system locations, or set `SRGB_ICC` to a file. A 9:19.5 image (such as a 1179 × 2556 PNG) is scaled to cover 900 × 1950, and the centre is kept. Then set the entry's `phone` and flip its `ready` flag.
- Compare: `site/src/benchmarks.ts` holds the results, one block per machine: `linux` (a fast desktop), `linuxLowEnd` (a low-end PC) and `windows`. `node site/scripts/import-benchmarks.mjs [--block <id>] [--sonor-version <label>] <public.json>` writes a block between its markers, as an object literal (not a JSON import, so `platform` keeps its literal type). The block defaults to the export's platform, and an export of another platform is refused for it. The script checks the export's shape first and writes nothing if the export is not that shape. A build hash as the Sonor version is refused, since the page shows it: `--sonor-version` names the build instead. `SHOWN_APPS` lists the apps the page shows per platform (`'all'` by default); each list applies to both Linux blocks, and it applies to the speed and to the features. `SHOWN_ROWS` selects which benchmark rows are headline rows; it applies to the benchmark rows only. `site/src/features-compared.ts` holds the feature answers, one per player and row: yes, in part, no, or not confirmed. Scoring is in `site/src/comparison.ts`: yes is one point, in part half, the rest none, and there is no blended score. Speed is each player's share of the headline rows in the top three, with the average place as the tie break. `shownBenchmarks()` in `site/src/comparison-server.ts` removes the hidden apps on the Worker, and `shownComparison()` builds the view from it, so hidden apps reach neither the page's data nor its client bundle. `site/src/benchmark-results.ts` (client-safe, no data import) computes every rank. The copy says every app plays the same music library from the same machine, each on a server the app supports, which is how the harness runs them; change that copy only if the harness changes. Every Sonor answer cites a sonor.fi page only, never code. The page is `site/pages/compare/`; the home teaser reads the same view.
- Sitemap and indexing: `site/dist/client/sitemap.xml` is generated at build from `site/pages/`, with each `lastmod` taken from git history. After a deploy that changed `site/`, CI pings IndexNow; its key is the file `site/public/<key>.txt` and the constant in `site/src/indexnow.ts`. Files under `/assets/` are served as immutable.

## Licence

The source code is under the MIT licence ([`LICENSE`](LICENSE)): the website, the API Worker and the Cast receiver with its protocol spec.

The Sonor name and logo, the screenshots and the website's text are not: all rights reserved, as listed in [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md). The Sonor app itself is proprietary and is not in this repository.
