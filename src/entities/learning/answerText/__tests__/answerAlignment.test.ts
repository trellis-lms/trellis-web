import { describe, expect, it } from "vitest";
import { ALIGNMENT_STEPS, alignAnswer } from "../answerAlignment";

/** The textbook recurrence, kept apart from the code under test. */
function commonLength(a: readonly string[], b: readonly string[]): number {
  let previous = new Array<number>(b.length + 1).fill(0);
  for (const unit of a) {
    const row = [0];
    b.forEach((other, j) => {
      row.push(unit === other ? (previous[j] ?? 0) + 1 : Math.max(previous[j + 1] ?? 0, row[j] ?? 0));
    });
    previous = row;
  }
  return previous[b.length] ?? 0;
}

/** Every list of up to `longest` units from a small alphabet, so repeats and swaps are all met. */
function listsOf(alphabet: readonly string[], longest: number): string[][] {
  let grown: string[][] = [[]];
  const all: string[][] = [[]];
  for (let length = 1; length <= longest; length += 1) {
    grown = grown.flatMap((list) => alphabet.map((unit) => [...list, unit]));
    all.push(...grown);
  }
  return all;
}

describe("alignAnswer", () => {
  it.each([
    ["es", ["uno", "dos", "tres"], " "],
    ["zh", ["天", "地", "人"], ""],
  ])("matches as many %s units as the longest common subsequence", (language, alphabet, joiner) => {
    const lists = listsOf(alphabet, 4);
    const short = lists.flatMap((original) =>
      lists.flatMap((typed) => {
        const { steps } = alignAnswer(typed.join(joiner), original.join(joiner), language);
        const same = steps.filter((step) => step.kind === ALIGNMENT_STEPS.SAME).length;
        return same === commonLength(original, typed) ? [] : [{ original, typed, same }];
      }),
    );
    expect(short).toEqual([]);
  });
});
