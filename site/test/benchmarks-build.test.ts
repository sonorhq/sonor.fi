import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// The build of a copy of the site, with the fixture imported and app-b hidden: nothing of a hidden app may reach the
// client files. The copy keeps the real src/benchmarks.ts untouched and symlinks the installed packages.
const COPY_FILES = ["package.json", "tsconfig.json", "vite.config.ts", "wrangler.jsonc", "+server.ts", "pages", "public", "src", "scripts"];
const FIXTURE = fileURLToPath(new URL("./fixtures/public.json", import.meta.url));
const HIDDEN = ["App B", "9.4.2-fixture", "1234.567"];
// The real feature answers of the players the fixture leaves out: none may reach the client.
const FEATURE_TEXT = ["tauonmusicbox.rocks", "Tauon"];

const root = mkdtempSync(join(tmpdir(), "sonor-site-build-"));
const copy = join(root, "site");
// The copy's build also rewrites the shared server-entry runtime (reached through the symlinked node_modules) to point
// at the copy, which afterAll deletes; restoring it keeps the page tests that run later on the real build.
const RUNTIME = realpathSync(join(dirname(realpathSync(new URL("../node_modules/vike", import.meta.url))), "@brillout/vite-plugin-server-entry/dist/esm/runtime/autoImporter.js"));
let savedRuntime: string | null = null;

afterAll(() => {
  if (savedRuntime !== null) writeFileSync(RUNTIME, savedRuntime);
  rmSync(root, { recursive: true, force: true });
});

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((entry) => join(dir, entry))
    .filter((path) => statSync(path).isFile());
}

describe("the build of a site that hides an app", () => {
  it("ships nothing of a hidden app in dist/client", () => {
    savedRuntime = readFileSync(RUNTIME, "utf8");
    mkdirSync(copy);
    for (const entry of COPY_FILES) cpSync(new URL(`../${entry}`, import.meta.url), join(copy, entry), { recursive: true });
    symlinkSync(fileURLToPath(new URL("../node_modules", import.meta.url)), join(copy, "node_modules"), "dir");

    const imported = spawnSync(process.execPath, [join(copy, "scripts/import-benchmarks.mjs"), FIXTURE], { encoding: "utf8" });
    expect(imported.stderr).toBe("");
    expect(imported.status).toBe(0);

    const benchmarks = join(copy, "src/benchmarks.ts");
    const source = readFileSync(benchmarks, "utf8");
    const hidden = source.replace('{ linux: "all", windows: "all" }', '{ linux: ["app-a"], windows: "all" }');
    expect(hidden).not.toBe(source);
    writeFileSync(benchmarks, hidden);

    const built = spawnSync(join(copy, "node_modules/.bin/vike"), ["build"], { cwd: copy, encoding: "utf8" });
    expect(built.status, built.stderr).toBe(0);

    const client = filesUnder(join(copy, "dist/client"));
    expect(client.length).toBeGreaterThan(0);
    for (const file of client) {
      const text = readFileSync(file, "latin1");
      for (const name of [...HIDDEN, ...FEATURE_TEXT]) expect(text, file).not.toContain(name);
    }
  }, 300_000);
});
