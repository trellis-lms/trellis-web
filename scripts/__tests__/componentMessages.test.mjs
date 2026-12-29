import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import vietnamese from "@astryxdesign/core/locales/vi-VN.generated.js";
import chinese from "@astryxdesign/core/locales/zh-CN.generated.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const CORE = path.join(ROOT, "node_modules/@astryxdesign/core");
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const read = (file) => readFileSync(file, "utf8");

/** The design-system entry points `src/` imports. */
function importedComponents() {
  const names = new Set();
  for (const file of readdirSync(path.join(ROOT, "src"), { recursive: true })) {
    if (!/\.tsx?$/.test(file)) continue;
    for (const [, name] of read(path.join(ROOT, "src", file)).matchAll(/@astryxdesign\/core\/(\w+)["']/g)) {
      names.add(name);
    }
  }
  return names;
}

/** Message keys named by those entry points and everything they import. */
function reachableKeys(allKeys) {
  const keys = new Set();
  const seen = new Set();
  const queue = [...importedComponents()].map((name) => path.join(CORE, "dist", name, "index.js"));
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file) || !existsSync(file)) continue;
    seen.add(file);
    const source = read(file);
    for (const [, target] of source.matchAll(/(?:from|import)\s*\(?\s*["'](\.[^"']+)["']/g)) {
      queue.push(path.join(path.dirname(file), target));
    }
    // The catalogs themselves name every key.
    if (file.includes(`${path.sep}i18n${path.sep}`)) continue;
    for (const [named] of source.matchAll(/@astryx\.[\w.]+/g)) {
      // A key built at run time leaves its prefix behind: every key under it is needed.
      const matches = named.endsWith(".") ? allKeys.filter((key) => key.startsWith(named)) : [named];
      for (const key of matches) if (allKeys.includes(key)) keys.add(key);
    }
  }
  return [...keys].sort();
}

describe("design-system messages", () => {
  const english = Object.keys(json(path.join(CORE, "locales/en.json")));
  const needed = reachableKeys(english);

  it("finds the keys of the components in use", () => {
    // Guards the walk itself: a changed package layout would otherwise pass with nothing to check.
    expect(needed).toContain("@astryx.field.required");
    expect(needed.length).toBeGreaterThan(100);
  });

  it.each([
    ["vi", vietnamese],
    ["zh", chinese],
  ])("has every one of them in %s", (locale, catalog) => {
    const ours = json(path.join(ROOT, `src/i18n/componentMessages/${locale}.json`));
    expect(needed.filter((key) => !(key in catalog) && !(key in ours))).toEqual([]);
  });
});
