import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { seededShuffle } from "../attemptOrder.selectors";

/*
 * The shared attempt-order vectors at the pinned backend commit, run through the app's own
 * shuffle. The server stores each attempt's order with the same steps; a client that drifted from
 * them would letter the choices of a paper differently from the order the server keeps.
 */
type Vectors = { cases: { seed: string; items: string[]; expected: string[] }[] };

const VECTORS_PATH = "contracts/testdata/attempt-order.json";
const root = resolve(import.meta.dirname, "../../../../..");
const backend = process.env.TRELLIS_BACKEND_DIR ?? resolve(root, "../trellis-backend");
const { schemaRevision } = JSON.parse(readFileSync(resolve(root, "scripts/contracts.json"), "utf8")) as {
  schemaRevision: string;
};
const vectors = JSON.parse(
  execFileSync("git", ["show", `${schemaRevision}:${VECTORS_PATH}`], {
    cwd: backend,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  }),
) as Vectors;

describe("the app's attempt order against the shared vectors", () => {
  it("has cases to check", () => {
    expect(vectors.cases.length).toBeGreaterThan(0);
  });
  it.each(vectors.cases.map((item) => [item.seed, item] as const))("%s", (_seed, item) => {
    expect(seededShuffle(item.seed, item.items)).toEqual(item.expected);
  });
});
