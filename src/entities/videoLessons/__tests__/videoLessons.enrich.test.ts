import { expect, it } from "vitest";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { withMeanings, withReadingPieces } from "../videoLessons.enrich";

const segment = (text: string, extra = {}) => ({ startMs: 0, endMs: 1000, text, ...extra });
const draft = (patch: Partial<VideoLessonDraft>) =>
  ({
    cues: [segment("one"), segment("two"), segment("edited")],
    translations: [],
    ...patch,
  }) as VideoLessonDraft;

it("fills meanings by sentence text and never over the teacher's own", () => {
  const next = withMeanings(
    draft({ translations: ["mine"] }),
    [segment("two"), segment("one")],
    [segment("hai"), segment("một")],
  );
  expect(next.translations).toEqual(["mine", "hai", ""]);
});

it("returns the same draft when there is nothing to add, so no save follows", () => {
  const current = draft({ translations: ["a", "b", "c"] });
  expect(withMeanings(current, [segment("one")], [segment("x")])).toBe(current);
  expect(withReadingPieces(current, [segment("unknown", { pieces: [{ text: "u" }] })])).toBe(current);
});

it("adds readings only to sentences without them", () => {
  const own = [{ text: "own" }];
  const current = draft({ cues: [segment("one", { pieces: own }), segment("two")] });
  const next = withReadingPieces(current, [
    segment("one", { pieces: [{ text: "other" }] }),
    segment("two", { pieces: [{ text: "found" }] }),
  ]);
  expect(next.cues.map((cue) => cue.pieces)).toEqual([own, [{ text: "found" }]]);
});
