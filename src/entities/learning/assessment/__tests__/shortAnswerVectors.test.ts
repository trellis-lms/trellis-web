import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { statementShare } from "../scoring";
import { normalizeShortAnswer } from "../shortAnswer.utils";

/*
 * The shared short-answer vectors at the pinned backend commit. The server marks real papers with
 * the same steps; a drift would mark a sample paper differently from a real one.
 */
type Vectors = { cases: { name: string; input: string; expected: string }[] };

const VECTORS_PATH = "contracts/testdata/short-answer.json";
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

describe("short answers against the shared vectors", () => {
  it("has cases to check", () => {
    expect(vectors.cases.length).toBeGreaterThan(0);
  });
  it.each(vectors.cases.map((item) => [item.name, item] as const))("%s", (_name, item) => {
    expect(normalizeShortAnswer(item.input)).toBe(item.expected);
  });
});

describe("the share a partly right statement set earns", () => {
  it.each([
    [0, 4, 0],
    [1, 4, 0.1],
    [2, 4, 0.25],
    [3, 4, 0.5],
    [4, 4, 1],
    [1, 2, 0.5],
    [3, 5, 0.6],
    [0, 0, 0],
  ])("%i of %i", (right, total, share) => {
    expect(statementShare(right, total)).toBeCloseTo(share);
  });
});
