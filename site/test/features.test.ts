import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCENT_ICONS, COMING, CORE_FEATURES, DISCOVERY_FEATURES, isFlagship, readyImage, type Feature } from "../src/features";
import { SCREENSHOTS } from "../src/screenshots";
import { readyPhone } from "../src/shots";

const ALL: Feature[] = [...CORE_FEATURES, ...DISCOVERY_FEATURES];

describe("the feature copy", () => {
  it("has a unique id and a title and text for every feature", () => {
    const ids = ALL.map((feature) => feature.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const feature of ALL) {
      expect(feature.title.trim()).not.toBe("");
      expect(feature.text.trim()).not.toBe("");
    }
  });

  it("uses no em or en dashes, in the features or the coming list", () => {
    const copy = [
      ...ALL.flatMap((feature) => [feature.title, feature.text, feature.where ?? "", feature.image?.alt ?? "", feature.image?.phone?.alt ?? ""]),
      ...COMING,
    ];
    for (const line of copy) {
      expect(line).not.toMatch(/[–—]/);
    }
  });

  it("keeps every picture's alt text and source, and a phone shot's too", () => {
    for (const feature of ALL) {
      if (!feature.image) continue;
      expect(feature.image.alt.trim()).not.toBe("");
      expect(feature.image.src).toMatch(/^\/[^ ]+\.webp$/);
      if (!feature.image.phone) continue;
      expect(feature.image.phone.alt.trim()).not.toBe("");
      expect(feature.image.phone.src).toMatch(/^\/screenshots\/phone\/[^ ]+\.webp$/);
    }
  });

  it("shows a picture only when it is ready", () => {
    const image = { src: "/screenshots/x.webp", width: 10, height: 10, alt: "A picture", ready: true };
    const block = { id: "x", title: "X", text: "X" };
    expect(readyImage({ ...block, image })).toBe(image);
    expect(readyImage({ ...block, image: { ...image, ready: false } })).toBeUndefined();
    expect(readyImage(block)).toBeUndefined();
  });

  it("gives every ready picture a size", () => {
    for (const feature of ALL) {
      const image = readyImage(feature);
      if (!image) continue;
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
    }
  });

  it("keeps the devices feature in the grid, its picture off until a retake", () => {
    const devices = CORE_FEATURES.find((feature) => feature.id === "devices");
    expect(devices?.title).toBe("Play on your other devices");
    expect(devices?.image?.ready).toBe(false);
    expect(readyImage(devices!)).toBeUndefined();
    expect(devices?.text).toContain("Jellyfin and Emby servers, not Plex");
    expect(devices?.where).toBe("Everywhere");
    expect(COMING).not.toContain("Devices on Android");
    expect(COMING).not.toContain("Casting to AirPlay, Chromecast and DLNA");
  });

  it("marks the discovery features that only one provider gives", () => {
    const needs = ALL.map((feature) => feature.needs).filter(Boolean);
    for (const note of needs) {
      expect(["Needs Octo", "Needs Aurral"]).toContain(note);
    }
    expect(DISCOVERY_FEATURES.find((feature) => feature.id === "family")?.needs).toBe("Needs Octo");
    expect(DISCOVERY_FEATURES.find((feature) => feature.id === "lyric-sources")?.needs).toBe("Needs Octo");
  });

  it("has lyric sources as a text band with no picture, since top songs work on any server", () => {
    const lyricsTop = DISCOVERY_FEATURES.find((feature) => feature.id === "lyric-sources");
    expect(lyricsTop?.title).toBe("Lyric sources and animated covers");
    expect(lyricsTop?.wide).toBeUndefined();
    expect(lyricsTop?.image).toBeUndefined();
  });

  it("makes likes a flagship with its picture ready", () => {
    const likes = CORE_FEATURES.find((feature) => feature.id === "likes");
    expect(likes?.flagship).toBe(true);
    expect(readyImage(likes!)?.src).toBe("/screenshots/features/lyrics-top.webp");
  });

  it("does not list ListenBrainz as coming", () => {
    expect(COMING.join(" ")).not.toContain("ListenBrainz");
  });

  it("lists exactly the things still on the way", () => {
    expect(COMING).toEqual([
      "Local music files",
      "App Store, Google Play and Microsoft Store",
      "Scrobbling to Libre.fm, Maloja and Koito",
    ]);
  });

  it("shows six accent icons", () => {
    expect(ACCENT_ICONS).toHaveLength(6);
  });

  it("makes three flagship rows, in order, each with its picture", () => {
    expect(CORE_FEATURES.filter(isFlagship).map((feature) => feature.id)).toEqual(["offline", "lyrics", "likes"]);
  });

  it("puts the devices and cast cards and then sixteen short cards in the grid, each with a platform note", () => {
    const grid = CORE_FEATURES.filter((feature) => !isFlagship(feature) && !feature.visual);
    expect(grid).toHaveLength(18);
    expect(grid.map((feature) => feature.id)).toEqual([
      "devices",
      "cast",
      "gapless",
      "volume-normalisation",
      "car",
      "siri",
      "scrobbling",
      "playlists",
      "queue",
      "share",
      "radio",
      "updates",
      "phone-controls",
      "cache",
      "media-keys",
      "tray",
      "privacy",
      "discord",
    ]);
    for (const feature of grid) {
      expect(feature.where, feature.id).toBeTruthy();
    }
  });

  it("names the platforms with the two short words, and lists them in one order", () => {
    const order = ["Desktop", "macOS", "Windows", "Linux", "Android", "iPhone", "iPad"];
    for (const feature of CORE_FEATURES) {
      const where = feature.where ?? "";
      // All three desktop systems are "Desktop".
      expect(["macOS", "Windows", "Linux"].every((name) => where.includes(name)), feature.id).toBe(false);
      const names = where.split(" · ");
      if (!names.every((name) => order.includes(name))) continue;
      // A plain list of every platform is "Everywhere".
      expect(["Desktop", "Android", "iPhone", "iPad"].every((name) => names.includes(name)), feature.id).toBe(false);
      expect(names, feature.id).toEqual(order.filter((name) => names.includes(name)));
    }
    const labels = (ids: string[]) => ids.map((id) => CORE_FEATURES.find((feature) => feature.id === id)?.where);
    expect(new Set(labels(["offline", "devices", "updates", "accent"]))).toEqual(new Set(["Everywhere"]));
    expect(new Set(labels(["volume-normalisation", "media-keys", "tray", "discord"]))).toEqual(new Set(["Desktop"]));
    expect(labels(["car", "siri", "phone-controls"])).toEqual(["Android · iPhone", "iPhone · iPad", "Android · iPhone · iPad"]);
  });

  it("draws exactly one core feature, the accent band", () => {
    const visuals = CORE_FEATURES.filter((feature) => feature.visual);
    expect(visuals.map((feature) => feature.id)).toEqual(["accent"]);
  });

  it("shows the wide discovery cards, and the family feature as a text band", () => {
    expect(DISCOVERY_FEATURES.filter((feature) => feature.wide).map((feature) => feature.id)).toEqual(["discovery", "search"]);
    expect(readyImage(DISCOVERY_FEATURES.find((feature) => feature.id === "family")!)).toBeUndefined();
  });

  it("keeps every ready picture and phone shot under 400 KB, as a file that exists", () => {
    const files = [
      ...ALL.map((feature) => readyImage(feature)).filter((image) => image !== undefined).map((image) => image.src),
      ...ALL.map((feature) => readyImage(feature)).filter((image) => image !== undefined).map((image) => readyPhone(image.phone)?.src).filter((src) => src !== undefined),
      ...SCREENSHOTS.filter((shot) => shot.ready).map((shot) => shot.desktop),
      ...SCREENSHOTS.filter((shot) => shot.ready).map((shot) => readyPhone(shot.phone)?.src).filter((src) => src !== undefined),
    ];
    expect(files.length).toBeGreaterThan(0);
    for (const src of files) {
      const file = new URL("../public" + src, import.meta.url);
      expect(existsSync(file), src).toBe(true);
      expect(statSync(file).size, src).toBeLessThan(400 * 1024);
    }
  });
});
