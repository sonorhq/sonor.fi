// The sample block the layout tests use: numbers that only show the layout, not results. The site no longer ships a
// sample block; the tests keep one here, so the sample rule (a sample block shows only in development) still has data.
import type { Benchmark } from "../../src/benchmark-types";

export const sampleBenchmark: Benchmark = {
  platform: "linux",
  host: "Linux (Arch-based) on a desktop: AMD Ryzen 9 7900X (12 cores), 64 GB RAM, NVIDIA GeForce RTX 5080",
  date: "2026-11-01",
  runs: 3,
  sample: true,
  apps: [
    { id: "sonor", name: "Sonor", version: "0.0.0", runs: 3 },
    { id: "app-a", name: "App A", version: "0.0.0", runs: 3 },
    { id: "app-b", name: "App B", version: "0.0.0", runs: 3 },
    { id: "app-c", name: "App C", version: "0.0.0", runs: 3 },
    { id: "app-d", name: "App D", version: "0.0.0", runs: 3 },
  ],
  groups: [
    {
      label: "Starting up",
      rows: [
        {
          id: "cold-start",
          label: "Cold start",
          unit: "s",
          lower_is_better: true,
          values: { sonor: 0.82, "app-a": 1.06, "app-b": 1.9, "app-c": 2.3, "app-d": 1.4 },
        },
        {
          id: "relaunch",
          label: "Relaunch with a 2,000-song queue",
          unit: "s",
          lower_is_better: true,
          values: { sonor: 2.46, "app-a": 1.54, "app-b": 2.1, "app-c": 2.9, "app-d": { na: "sample: scenario not run" } },
        },
      ],
    },
    {
      label: "Playing",
      rows: [
        {
          id: "first-audio",
          label: "Play to first audio",
          unit: "s",
          lower_is_better: true,
          values: { sonor: 1, "app-a": 4, "app-b": 0.6, "app-c": 1.4, "app-d": 0.9 },
        },
        {
          id: "playlist",
          label: "Open a 2,000-song playlist",
          unit: "s",
          lower_is_better: true,
          values: { sonor: 0.62, "app-a": 0.62, "app-b": 0.45, "app-c": 1.2, "app-d": 0.8 },
        },
        {
          id: "gapless",
          label: "Gap between two songs of an album",
          unit: "ms",
          lower_is_better: true,
          values: { sonor: 0, "app-a": 10, "app-b": 0, "app-c": 40, "app-d": null },
        },
      ],
    },
    {
      label: "Footprint",
      rows: [
        {
          id: "idle-memory",
          label: "Idle memory",
          unit: "MB",
          lower_is_better: true,
          values: { sonor: 350, "app-a": 275, "app-b": 410, "app-c": 520, "app-d": 440 },
        },
        {
          id: "cpu-playing",
          label: "CPU while playing, window visible",
          unit: "%",
          lower_is_better: true,
          values: { sonor: 37, "app-a": 12, "app-b": 9, "app-c": 18, "app-d": 14 },
        },
        {
          id: "scroll-fps",
          label: "Frame rate scrolling a 2,000-song list",
          unit: "fps",
          lower_is_better: false,
          values: { sonor: 60, "app-a": 58, "app-b": 57, "app-c": 42, "app-d": { na: "sample: scenario not run" } },
        },
      ],
    },
  ],
};
