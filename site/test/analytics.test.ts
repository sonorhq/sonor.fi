import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POSTHOG_CONFIG, asksNotToTrack } from "../src/analytics";

const client = vi.hoisted(() => ({ init: vi.fn(), capture: vi.fn() }));
vi.mock("posthog-js/dist/module.slim", () => ({ default: client }));

// startAnalytics keeps the library in module state, so each test loads a fresh copy of the module.
async function loadAnalytics() {
  vi.resetModules();
  return import("../src/analytics");
}

describe("asksNotToTrack", () => {
  it("honours Global Privacy Control", () => {
    expect(asksNotToTrack({ globalPrivacyControl: true })).toBe(true);
  });

  it("honours Do Not Track set to 1", () => {
    expect(asksNotToTrack({ doNotTrack: "1" })).toBe(true);
  });

  it("does not count Do Not Track set to 0, nor no signal", () => {
    expect(asksNotToTrack({ doNotTrack: "0" })).toBe(false);
    expect(asksNotToTrack({})).toBe(false);
  });
});

describe("POSTHOG_CONFIG", () => {
  it("stays cookieless, with no profiles and nothing beyond page counts", () => {
    expect(POSTHOG_CONFIG).toMatchObject({
      api_host: "/ingest",
      cookieless_mode: "always",
      person_profiles: "never",
      autocapture: false,
      capture_heatmaps: false,
      disable_scroll_properties: true,
      disable_session_recording: true,
      disable_surveys: true,
    });
  });
});

describe("startAnalytics", () => {
  beforeEach(() => {
    client.init.mockClear();
    client.capture.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const browser = (signals: { doNotTrack?: string | null; globalPrivacyControl?: boolean }) =>
    vi.stubGlobal("navigator", signals);

  it("does nothing when the build has no key", async () => {
    vi.stubEnv("VITE_POSTHOG_KEY", "");
    browser({});
    const { startAnalytics } = await loadAnalytics();
    await startAnalytics();
    expect(client.init).not.toHaveBeenCalled();
  });

  it("does nothing for a browser that sends Global Privacy Control", async () => {
    vi.stubEnv("VITE_POSTHOG_KEY", "phc_test");
    browser({ globalPrivacyControl: true });
    const { startAnalytics } = await loadAnalytics();
    await startAnalytics();
    expect(client.init).not.toHaveBeenCalled();
  });

  it("does nothing for a browser that sends Do Not Track", async () => {
    vi.stubEnv("VITE_POSTHOG_KEY", "phc_test");
    browser({ doNotTrack: "1" });
    const { startAnalytics } = await loadAnalytics();
    await startAnalytics();
    expect(client.init).not.toHaveBeenCalled();
  });

  it("starts with the key and the config when the build has a key and the browser asks for nothing", async () => {
    vi.stubEnv("VITE_POSTHOG_KEY", "phc_test");
    browser({ doNotTrack: null });
    const { startAnalytics, POSTHOG_CONFIG: config } = await loadAnalytics();
    await startAnalytics();
    expect(client.init).toHaveBeenCalledTimes(1);
    expect(client.init).toHaveBeenCalledWith("phc_test", config);
  });

  it("counts a client navigation as a $pageview once started", async () => {
    vi.stubEnv("VITE_POSTHOG_KEY", "phc_test");
    browser({});
    const { startAnalytics, countPageview } = await loadAnalytics();
    countPageview();
    expect(client.capture).not.toHaveBeenCalled();
    await startAnalytics();
    countPageview();
    expect(client.capture).toHaveBeenCalledWith("$pageview");
  });
});
