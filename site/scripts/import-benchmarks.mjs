// Writes one platform's block of BENCHMARKS (src/benchmarks.ts) from the benchmark export's public.json:
// usage: node site/scripts/import-benchmarks.mjs <public.json>. The block sits between `// benchmarks:begin <platform>`
// and `// benchmarks:end <platform>`, and the export is checked against its shape first; a failed check writes nothing.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const TARGET = fileURLToPath(new URL("../src/benchmarks.ts", import.meta.url));
const TOP_KEYS = ["platform", "host", "date", "runs", "apps", "groups"];
const APP_KEYS = ["id", "name", "version", "runs"];
const GROUP_KEYS = ["label", "rows"];
const ROW_KEYS = ["id", "label", "unit", "lower_is_better", "values"];
const SONOR_ID = "sonor";

class Refused extends Error {}

function refuse(path, message) {
  throw new Refused(`${path}: ${message}`);
}

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkKeys(path, value, keys) {
  if (!isObject(value)) refuse(path, "expected an object");
  const extra = Object.keys(value).filter((key) => !keys.includes(key));
  if (extra.length > 0) refuse(path, `unexpected key ${extra.join(", ")}`);
  const missing = keys.filter((key) => !(key in value));
  if (missing.length > 0) refuse(path, `missing key ${missing.join(", ")}`);
}

function checkString(path, value, { empty = false } = {}) {
  if (typeof value !== "string") refuse(path, "expected a string");
  if (!empty && value.trim() === "") refuse(path, "expected a non-empty string");
}

function checkCount(path, value) {
  if (!Number.isInteger(value) || value < 1) refuse(path, "expected a whole number of at least 1");
}

// Checks the export against the shape the aggregate script writes (scripts/bench/aggregate.py --publish).
function checkExport(bench) {
  checkKeys("public.json", bench, TOP_KEYS);
  if (typeof bench.platform !== "string" || !/^[a-z]+$/.test(bench.platform)) refuse("platform", "expected a platform name, such as linux");
  checkString("host", bench.host);
  if (typeof bench.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(bench.date) || Number.isNaN(Date.parse(bench.date))) {
    refuse("date", "expected YYYY-MM-DD");
  }
  checkCount("runs", bench.runs);

  if (!Array.isArray(bench.apps) || bench.apps.length === 0) refuse("apps", "expected a non-empty list");
  const appIds = new Set();
  bench.apps.forEach((app, index) => {
    const path = `apps[${index}]`;
    checkKeys(path, app, APP_KEYS);
    checkString(`${path}.id`, app.id);
    checkString(`${path}.name`, app.name);
    checkString(`${path}.version`, app.version);
    checkCount(`${path}.runs`, app.runs);
    if (appIds.has(app.id)) refuse(`${path}.id`, `duplicate app ${app.id}`);
    appIds.add(app.id);
  });
  if (!appIds.has(SONOR_ID)) refuse("apps", `no ${SONOR_ID} app`);

  if (!Array.isArray(bench.groups) || bench.groups.length === 0) refuse("groups", "expected a non-empty list");
  const rowIds = new Set();
  bench.groups.forEach((group, groupIndex) => {
    const groupPath = `groups[${groupIndex}]`;
    checkKeys(groupPath, group, GROUP_KEYS);
    checkString(`${groupPath}.label`, group.label);
    if (!Array.isArray(group.rows) || group.rows.length === 0) refuse(`${groupPath}.rows`, "expected a non-empty list");
    group.rows.forEach((row, rowIndex) => {
      const path = `${groupPath}.rows[${rowIndex}]`;
      checkKeys(path, row, ROW_KEYS);
      checkString(`${path}.id`, row.id);
      if (rowIds.has(row.id)) refuse(`${path}.id`, `duplicate row ${row.id}`);
      rowIds.add(row.id);
      checkString(`${path}.label`, row.label);
      checkString(`${path}.unit`, row.unit, { empty: true });
      if (typeof row.lower_is_better !== "boolean") refuse(`${path}.lower_is_better`, "expected true or false");
      if (!isObject(row.values)) refuse(`${path}.values`, "expected an object keyed by app id");
      for (const [appId, value] of Object.entries(row.values)) {
        const valuePath = `${path}.values.${appId}`;
        if (!appIds.has(appId)) refuse(valuePath, "not an app of this export");
        if (value === null || (typeof value === "number" && Number.isFinite(value))) continue;
        if (isObject(value) && Object.keys(value).length === 1 && "na" in value) {
          checkString(`${valuePath}.na`, value.na);
          continue;
        }
        refuse(valuePath, "expected a number, null or { na: reason }");
      }
    });
  });
}

const KEY = /^[A-Za-z_$][\w$]*$/;

// An object literal in the file's style: a short object on one line, a longer one one property per line.
function literal(value, indent) {
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const inner = `${indent}  `;
    return `[\n${value.map((item) => `${inner}${literal(item, inner)},`).join("\n")}\n${indent}]`;
  }
  if (isObject(value)) {
    const inner = `${indent}  `;
    const entries = Object.entries(value).map(([key, item]) => `${KEY.test(key) ? key : JSON.stringify(key)}: ${literal(item, inner)}`);
    const flat = `{ ${entries.join(", ")} }`;
    if (!flat.includes("\n") && indent.length + flat.length <= 100) return flat;
    return `{\n${entries.map((entry) => `${inner}${entry},`).join("\n")}\n${indent}}`;
  }
  return JSON.stringify(value);
}

// Replaces the lines between a platform's markers. Each marker must be there exactly once, begin before end.
function replaceBlock(source, platform, text) {
  const lines = source.split("\n").map((line, index) => ({ index, text: line.trim() }));
  const find = (kind) => lines.filter((line) => line.text === `// benchmarks:${kind} ${platform}`);
  const [begin] = find("begin");
  const [end] = find("end");
  if (find("begin").length !== 1 || find("end").length !== 1 || end.index < begin.index) {
    refuse(TARGET, `no single ${platform} block between its benchmarks:begin and benchmarks:end markers`);
  }
  const all = source.split("\n");
  return [...all.slice(0, begin.index + 1), ...text.split("\n"), ...all.slice(end.index)].join("\n");
}

function main(argv) {
  const [input] = argv;
  if (!input) {
    console.error("usage: node site/scripts/import-benchmarks.mjs <public.json>");
    return 2;
  }

  let bench;
  try {
    bench = JSON.parse(readFileSync(input, "utf8"));
  } catch (error) {
    console.error(`refusing ${input}: not readable JSON (${error.message})`);
    return 1;
  }

  try {
    checkExport(bench);
    const source = readFileSync(TARGET, "utf8");
    const block = `  ${bench.platform}: ${literal(bench, "  ")},`;
    const next = replaceBlock(source, bench.platform, block);
    writeFileSync(TARGET, next);
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    console.error(`refusing ${input}: ${error.message}`);
    return 1;
  }

  console.log(`wrote the ${bench.platform} block (${bench.apps.length} apps, ${bench.groups.length} groups) to ${TARGET}`);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
