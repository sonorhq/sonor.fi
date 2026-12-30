# Repository Guidelines

This repo is the public side of Sonor. The app's source is private and not here.

## Layout

pnpm workspaces, listed in `pnpm-workspace.yaml`:

- `site/` (`sonor-site`): the sonor.fi website, Vike and React, served by a Worker.
- `workers/api/` (`sonor-api`): the API Worker for api.sonor.fi.
- `cast-receiver/` (`sonor-cast-receiver`): the Google Cast Web Receiver, its protocol spec and tests.

Scripts outside the workspaces: `scripts/phone-shot.sh` (iPhone screenshot to the site's phone WebP) and `workers/api/scripts/stats.sh` (release check counts from Analytics Engine).

## Commands

Node 22.12 or newer (`engines` in `package.json`). The pnpm version is pinned by `packageManager` there.

```sh
pnpm install
pnpm -r typecheck
pnpm -r test
pnpm -r build
```

CI (`.github/workflows/ci.yml`) runs these on pull requests and on pushes to `main`. It has no secrets. Run them before you push.

- `pnpm --filter sonor-api dev`: the API Worker with `wrangler dev`.
- `pnpm --filter sonor-site dev`: the Vike dev server.
- `pnpm --filter sonor-site preview`: builds and serves the site the way it deploys.

Both site commands serve `http://localhost`. The http-to-https redirect applies to the public host only.

## Deploy

A push to `main` runs `.github/workflows/deploy.yml` in the `production` environment, the only place the Cloudflare secrets reach. It runs the tests, deploys the API Worker when the repo variable `DEPLOY_API` is `"true"`, builds the site with `POSTHOG_KEY`, runs `wrangler deploy` for the site, and pings IndexNow when `site/` changed.

A new Sonor version gets one pull request here with everything it adds: the compare table, the feature cards, the privacy page if data handling changed, and new pictures of the screens that changed. Merge it as soon as that version is published, never before or days later.

Do not deploy by hand unless the owner asks. Turn on cookieless tracking in PostHog before you set `POSTHOG_KEY`, or PostHog discards every event.

## Issues

- Public issues in this repo cover the website and the public API only. Answer the issues other people open here; open our own work in the private tracker, not here.
- App issues go to https://github.com/sonorhq/sonor. That repo holds the releases, not the source.
- Our own planning, the website's included, is tracked privately. Search that tracker, closed issues included, before you say that no plan exists.
- PRs and commits here describe app work in words, or link a public `sonorhq/sonor` issue.

## Private app rule

Never name or link the app's source repository in files, PR or issue text, commit messages or branch names. Link the app as https://github.com/sonorhq/sonor. Do not write local filesystem paths into files, commits or PRs either.

## Website copy

- The feature copy in `site/src/features.ts` must match what the app does today. Check each claim against the Octo and Aurral capability functions in the app checkout.
- `site/pages/discover/+Page.tsx` and `site/public/llms.txt` repeat the discovery claims. Change them together with `site/src/features.ts`.
- The brand kit (`docs/brand/`) and the desktop screenshot tooling live in the app checkout. `scripts/phone-shot.sh` here covers phone shots only. For design and brand rules, read `README.md`.

## Keeping this file current

A change that alters what this file or `README.md` states updates it in the same PR. Stale text found while working is fixed in the same PR or reported to the owner.

`CLAUDE.md` imports this file with `@AGENTS.md`. Edit this file, not `CLAUDE.md`.
