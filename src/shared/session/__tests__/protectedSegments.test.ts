import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { PROTECTED_SEGMENTS } from "../session.constants";

const PROTECTED_ROOT = join(process.cwd(), "src", "app", "[locale]", "(protected)");
const isGroup = (name: string) => name.startsWith("(") && name.endsWith(")");
const isRouteFolder = (name: string) => !name.startsWith("_") && !name.startsWith("@");

/** URL segments of the folders directly under `dir`, descending through `(route groups)`. */
function topLevelSegments(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && isRouteFolder(entry.name))
    .flatMap((entry) => (isGroup(entry.name) ? topLevelSegments(join(dir, entry.name)) : [entry.name]));
}

it("lists every top-level protected route folder, so the proxy redirect never skips one", () => {
  const missing = topLevelSegments(PROTECTED_ROOT).filter((segment) => !PROTECTED_SEGMENTS.includes(segment));

  expect(missing).toEqual([]);
});
