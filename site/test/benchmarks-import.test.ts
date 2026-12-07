import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// The importer runs on a copy of its folder, so the real src/benchmarks.ts is never written.
let root: string;
const target = () => join(root, "src/benchmarks.ts");
const read = (file: string) => readFileSync(file, "utf8");

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "import-benchmarks-"));
  mkdirSync(join(root, "scripts"));
  mkdirSync(join(root, "src"));
  cpSync(new URL("../scripts/import-benchmarks.mjs", import.meta.url), join(root, "scripts/import-benchmarks.mjs"));
  cpSync(new URL("../src/benchmarks.ts", import.meta.url), target());
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function run(input: string | null, flags: string[] = []) {
  const args = [join(root, "scripts/import-benchmarks.mjs"), ...flags];
  if (input !== null) {
    const file = join(root, "public.json");
    writeFileSync(file, input);
    args.push(file);
  }
  return spawnSync(process.execPath, args, { encoding: "utf8" });
}

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/public.json", import.meta.url), "utf8")) as Record<string, any>;

/** The export with one change, as the JSON text the importer reads. */
const edited = (change: (bench: any) => void) => {
  const bench = fixture();
  change(bench);
  return JSON.stringify(bench);
};

/** The lines a block's markers enclose. */
const between = (source: string, block: string) => {
  const begin = source.indexOf(`// benchmarks:begin ${block}\n`);
  const end = source.indexOf(`// benchmarks:end ${block}\n`);
  return source.slice(begin, end);
};

describe("importing an export", () => {
  it("writes the platform's block between its markers and leaves the rest of the file as it was", () => {
    const before = read(target());
    const result = run(JSON.stringify(fixture()));

    expect(result.status).toBe(0);
    const after = read(target());
    const start = before.indexOf("export const BENCHMARKS");
    expect(after.slice(0, start)).toBe(before.slice(0, start));
    expect(after.slice(after.indexOf("// benchmarks:end linux\n"))).toBe(before.slice(before.indexOf("// benchmarks:end linux\n")));
    expect(between(after, "linux")).toContain('linux: {\n    platform: "linux",');
    expect(after).toContain('values: { sonor: 0.812, "app-a": 1.06, "app-b": 1.9 },');
  });

  it("writes an object literal that is the export, value for value", async () => {
    expect(run(JSON.stringify(fixture()))).toMatchObject({ status: 0 });
    const module = (await import(/* @vite-ignore */ `${target()}?written`)) as { BENCHMARKS: Record<string, unknown> };
    expect(module.BENCHMARKS.linux).toEqual(fixture());
  });

  it("replaces only one platform, and keeps the other platform's block", () => {
    expect(run(JSON.stringify(fixture())).status).toBe(0);
    const linux = between(read(target()), "linux");

    const windows = edited((bench) => (bench.platform = "windows"));
    expect(run(windows).status).toBe(0);
    const after = read(target());
    expect(between(after, "linux")).toBe(linux);
    expect(between(after, "windows")).toContain('windows: {\n    platform: "windows",');
  });

  it("writes a low-end block between its own markers, and leaves the desktop block byte-identical", () => {
    const before = read(target());
    const result = run(JSON.stringify(fixture()), ["--block", "linuxLowEnd"]);

    expect(result.status).toBe(0);
    const after = read(target());
    expect(between(after, "linux")).toBe(between(before, "linux"));
    expect(between(after, "linuxLowEnd")).toContain('linuxLowEnd: {\n    platform: "linux",');
    expect(after.slice(0, after.indexOf("// benchmarks:begin linuxLowEnd\n"))).toBe(
      before.slice(0, before.indexOf("// benchmarks:begin linuxLowEnd\n")),
    );
    expect(after.slice(after.indexOf("// benchmarks:end linuxLowEnd\n"))).toBe(
      before.slice(before.indexOf("// benchmarks:end linuxLowEnd\n")),
    );
  });

  it("writes the low-end block as the export, value for value", async () => {
    expect(run(JSON.stringify(fixture()), ["--block", "linuxLowEnd"]).status).toBe(0);
    const module = (await import(/* @vite-ignore */ `${target()}?low-end`)) as { BENCHMARKS: Record<string, unknown> };
    expect(module.BENCHMARKS.linuxLowEnd).toEqual(fixture());
  });

  it("names the Sonor version given with --sonor-version, and writes it in place of the export's", async () => {
    const hashed = edited((bench) => (bench.apps[0].version = "build 3f9a1c0"));
    const result = run(hashed, ["--block", "linuxLowEnd", "--sonor-version", "development build"]);

    expect(result.status).toBe(0);
    const module = (await import(/* @vite-ignore */ `${target()}?named`)) as { BENCHMARKS: Record<string, any> };
    expect(module.BENCHMARKS.linuxLowEnd.apps[0]).toEqual({ id: "sonor", name: "Sonor", version: "development build", runs: 3 });
  });

  it("writes the same file again when the same export is imported twice", () => {
    expect(run(JSON.stringify(fixture())).status).toBe(0);
    const once = read(target());
    expect(run(JSON.stringify(fixture())).status).toBe(0);
    expect(read(target())).toBe(once);
  });

  it("prints the usage and writes nothing without a file", () => {
    const before = read(target());
    const result = run(null);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("usage: node site/scripts/import-benchmarks.mjs [--block <id>] [--sonor-version <label>] <public.json>");
    expect(read(target())).toBe(before);
  });

  it("prints the usage for a flag without its value", () => {
    expect(run(JSON.stringify(fixture()), ["--block"]).status).toBe(2);
    expect(run(JSON.stringify(fixture()), ["--sonor-version"]).status).toBe(2);
  });
});

describe("refusing a block that does not fit the export", () => {
  it.each([
    ["an unknown block", ["--block", "macos"], "block: unknown block macos"],
    ["a block of another platform", ["--block", "windows"], "block: windows is a windows block, but the export is linux"],
  ])("refuses %s, and writes nothing", (_name, flags, message) => {
    const before = read(target());
    const result = run(JSON.stringify(fixture()), flags);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(message);
    expect(read(target())).toBe(before);
  });

  it("refuses a build hash as the Sonor version without --sonor-version, and writes nothing", () => {
    const before = read(target());
    const hashed = edited((bench) => (bench.apps[0].version = "build 3f9a1c0"));
    const result = run(hashed, ["--block", "linuxLowEnd"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('apps.sonor.version: build 3f9a1c0 looks like a build hash; pass --sonor-version "<label>"');
    expect(read(target())).toBe(before);
  });

  it.each([
    ["an empty label", "", "--sonor-version: expected a non-empty label"],
    ["a build hash as the label", "3f9a1c0", "--sonor-version: 3f9a1c0 looks like a build hash, not a label"],
  ])("refuses %s given with --sonor-version, and writes nothing", (_name, label, message) => {
    const before = read(target());
    const result = run(JSON.stringify(fixture()), ["--sonor-version", label]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(message);
    expect(read(target())).toBe(before);
  });
});

describe("refusing an export that is not the shape the aggregate script writes", () => {
  const cases: [string, string, string][] = [
    ["an unreadable file", "{ not json", "not readable JSON"],
    ["not an object", "null", "public.json: expected an object"],
    ["a platform the file has no block for", edited((b) => (b.platform = "macos")), "block: unknown block macos"],
    ["a platform name that is not a name", edited((b) => (b.platform = "Linux 1")), "platform: expected a platform name"],
    ["an extra key, such as sample", edited((b) => (b.sample = true)), "public.json: unexpected key sample"],
    ["a missing key", edited((b) => delete b.host), "public.json: missing key host"],
    ["a date that is not YYYY-MM-DD", edited((b) => (b.date = "2026-1-20")), "date: expected YYYY-MM-DD"],
    ["a date that is null", edited((b) => (b.date = null)), "date: expected YYYY-MM-DD"],
    ["zero runs", edited((b) => (b.runs = 0)), "runs: expected a whole number of at least 1"],
    ["no Sonor app", edited((b) => (b.apps = b.apps.filter((app: { id: string }) => app.id !== "sonor"))), "apps: no sonor app"],
    ["an app twice", edited((b) => b.apps.push({ ...b.apps[1] })), "apps[3].id: duplicate app app-a"],
    ["an app with a fractional run count", edited((b) => (b.apps[1].runs = 2.5)), "apps[1].runs: expected a whole number of at least 1"],
    ["no groups", edited((b) => (b.groups = [])), "groups: expected a non-empty list"],
    ["a row id used twice", edited((b) => (b.groups[1].rows[0].id = "gpu.startup.first_paint")), "duplicate row gpu.startup.first_paint"],
    ["a row with a flag that is not a boolean", edited((b) => (b.groups[0].rows[0].lower_is_better = "yes")), "lower_is_better: expected true or false"],
    ["a number written as text", edited((b) => (b.groups[0].rows[0].values["app-b"] = "1.9")), "values.app-b: expected a number, null or { na: reason }"],
    ["a value for an app the export does not have", edited((b) => (b.groups[0].rows[0].values.ghost = 1)), "values.ghost: not an app of this export"],
    ["an empty na reason", edited((b) => (b.groups[0].rows[1].values["app-a"] = { na: "" })), "values.app-a.na: expected a non-empty string"],
  ];

  it.each(cases)("refuses %s, and writes nothing", (_name, input, message) => {
    const before = read(target());
    const result = run(input);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(message);
    expect(read(target())).toBe(before);
  });
});
