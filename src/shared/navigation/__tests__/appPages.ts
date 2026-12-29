import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const APP_ROOT = join(process.cwd(), "src", "app", "[locale]");
export const PROTECTED_ROOT = join(APP_ROOT, "(protected)");

const isGroup = (name: string) => name.startsWith("(") && name.endsWith(")");
const isRouteFolder = (name: string) => !name.startsWith("_") && !name.startsWith("@");

export type AppPage = { pattern: string; source: string };

/** Every `page.tsx` under `dir` with its URL pattern, route groups removed: `/studio/cohorts/[cohortId]`. */
export function appPages(dir: string, prefix = ""): AppPage[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const own = entries.some((entry) => entry.isFile() && entry.name === "page.tsx")
    ? [{ pattern: prefix || "/", source: readFileSync(join(dir, "page.tsx"), "utf8") }]
    : [];
  const nested = entries
    .filter((entry) => entry.isDirectory() && isRouteFolder(entry.name))
    .flatMap((entry) =>
      appPages(join(dir, entry.name), isGroup(entry.name) ? prefix : `${prefix}/${entry.name}`),
    );
  return [...own, ...nested];
}

export const matchesPattern = (pattern: string, href: string) => {
  const parts = pattern.split("/");
  const target = href.split(/[?#]/, 1)[0]?.split("/") ?? [];
  return (
    parts.length === target.length &&
    parts.every((part, index) => part.startsWith("[") || part === target[index])
  );
};
