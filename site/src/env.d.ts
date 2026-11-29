/// <reference types="vite/client" />

// The bindings in wrangler.jsonc.
declare global {
  namespace Cloudflare {
    interface Env {
      ASSETS: Fetcher;
    }
  }

  interface ImportMetaEnv {
    readonly VITE_POSTHOG_KEY?: string;
  }
}

export {};
