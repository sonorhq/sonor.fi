// Cookieless page counts by PostHog (EU cloud), sent through the Worker at /ingest (src/edge.ts). Off unless
// VITE_POSTHOG_KEY is set at build, and for browsers that send Do Not Track or Global Privacy Control.
// The privacy page (pages/privacy/+Page.tsx) describes exactly this; change them together.
import type { PostHog, PostHogConfig } from "posthog-js/dist/module.slim";

export const POSTHOG_CONFIG: Partial<PostHogConfig> = {
  api_host: "/ingest",
  ui_host: "https://eu.posthog.com",
  defaults: "2026-08-30",
  cookieless_mode: "always",
  person_profiles: "never",
  // Page loads only: the slim bundle has no history autocapture, so +onPageTransitionEnd counts Vike's navigations.
  capture_pageview: true,
  capture_pageleave: true,
  autocapture: false,
  capture_dead_clicks: false,
  capture_heatmaps: false,
  capture_exceptions: false,
  capture_performance: false,
  disable_scroll_properties: true,
  disable_session_recording: true,
  disable_surveys: true,
  disable_product_tours: true,
  disable_conversations: true,
  disable_web_experiments: true,
  advanced_disable_flags: true,
  // No PostHog-hosted code runs here: only the bundled library from this site's build.
  disable_external_dependency_loading: true,
};

type Signals = { doNotTrack?: string | null; globalPrivacyControl?: boolean };
/** True when the browser asks not to be tracked (GPC or DNT). posthog-js ignores both in cookieless "always" mode. */
export const asksNotToTrack = (nav: Signals) => nav.globalPrivacyControl === true || nav.doNotTrack === "1";

let posthog: PostHog | undefined;

export async function startAnalytics(): Promise<void> {
  const key = import.meta.env.VITE_POSTHOG_KEY;
  if (!key || asksNotToTrack(navigator as Signals)) return;
  const { default: client } = await import("posthog-js/dist/module.slim");
  client.init(key, POSTHOG_CONFIG);
  posthog = client;
}

/** Counts a Vike client navigation. Ones made before the library loaded are covered by its first pageview. */
export function countPageview(): void {
  posthog?.capture("$pageview");
}
