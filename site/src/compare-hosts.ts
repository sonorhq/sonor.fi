// The machines /compare shows and their links. Client-safe: no data import, so the page and the home teaser share it.
import type { BenchBlock } from "./benchmark-types";

/**
 * The machines in the order the page leads with: the fast desktop first, which is also the default. `sonorRun` says when
 * Sonor was measured again after the block's date; drop it once a full series of every player is imported.
 */
export const COMPARE_HOSTS = [
  { id: "desktop", block: "linux", label: "Fast desktop", phrase: "a fast desktop", sonorRun: "in December 2026" },
  { id: "low-end", block: "linuxLowEnd", label: "Low-end PC", phrase: "a low-end PC", sonorRun: "on 2026-12-22" },
] as const satisfies readonly { id: string; block: BenchBlock; label: string; phrase: string; sonorRun: string }[];

export type CompareHost = (typeof COMPARE_HOSTS)[number];
export type CompareHostId = CompareHost["id"];

export const DEFAULT_HOST: CompareHostId = "desktop";

export function compareHost(id: CompareHostId): CompareHost {
  return COMPARE_HOSTS.find((host) => host.id === id)!;
}

/** The machine a `host` query value names; anything else, or no value, is the default machine. */
export function parseHost(value?: string): CompareHostId {
  return COMPARE_HOSTS.find((host) => host.id === value)?.id ?? DEFAULT_HOST;
}

export function hostHref(id: CompareHostId): string {
  return id === DEFAULT_HOST ? "/compare" : `/compare?host=${id}`;
}
