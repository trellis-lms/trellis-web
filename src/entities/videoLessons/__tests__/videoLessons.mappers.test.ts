import { describe, expect, it } from "vitest";
import {
  toLessonBody,
  toLessonCard,
  toLessonDraft,
  toLessonQuery,
  toQuizStanding,
  toSentenceWork,
} from "../videoLessons.mappers";
import type { LessonContentDto, VideoLessonCardDto } from "../videoLessons.types";

const cue = (text: string, startMs: number) => ({
  startMs,
  endMs: startMs + 1000,
  text,
  readingPieces: [],
});
const content: LessonContentDto = {
  videoId: "video-1",
  title: "Sample lesson",
  channelName: "Sample channel",
  durationSeconds: 60,
  language: "zh-CN",
  cues: [
    { ...cue("Again.", 0), translation: "Lại." },
    { ...cue("Middle.", 1000), flag: "LONG" },
    { ...cue("Again.", 2000), readingPieces: [{ text: "Again.", uncertain: true }] },
  ],
  keyCueIndexes: [2],
  words: [{ id: "w1", word: "again", meaning: "lại", cueIndex: 2 }],
  readingStyle: "PINYIN",
  transcriptId: "transcript-1",
};

describe("lesson content", () => {
  // The editor tells its own lost save from another teacher's by comparing exactly this.
  it("comes back unchanged from the editor's shape", () => {
    const body = toLessonBody(toLessonDraft(content));
    // The server answers every sentence with a list of pieces, also one sent without any.
    const stored = { ...body, cues: body.cues?.map((item) => ({ readingPieces: [], ...item })) };
    expect(toLessonBody(toLessonDraft(stored as LessonContentDto))).toEqual(body);
    expect(body.cues?.map((item) => item.translation)).toEqual(["Lại.", undefined, undefined]);
    expect(body.cues?.map((item) => item.flag)).toEqual([undefined, "LONG", undefined]);
    expect(body.cues?.[2]?.readingPieces).toEqual([{ text: "Again.", uncertain: true }]);
    expect(body.readingStyle).toBe("PINYIN");
  });

  it("points a word at the key sentence when two sentences read the same", () => {
    expect(toLessonBody(toLessonDraft(content)).words?.[0]?.cueIndex).toBe(2);
  });

  it("drops reading systems the server does not know", () => {
    const draft = toLessonDraft(content);
    const pieces = [{ text: "a", readings: { ipa: "a" } }];
    const body = toLessonBody({ ...draft, cues: [{ startMs: 0, endMs: 1000, text: "a", pieces }] });
    expect(body.cues?.[0]?.readingPieces).toEqual([{ text: "a", uncertain: false }]);
  });
});

it("keeps a best score of zero and leaves out sentences nobody rated or wrote", () => {
  const work = toSentenceWork([
    { cueIndex: 0, watched: true, shadowTries: 0, dictationTries: 1, dictationBest: 0 },
    { cueIndex: 3, watched: false, shadowTries: 2, selfRating: "HARD", dictationTries: 0 },
  ]);
  expect(work.watchedCueIndexes).toEqual([0]);
  expect(Object.keys(work.spoken)).toEqual(["3"]);
  expect(work.spoken["3"]?.tries).toBe(2);
  expect(work.written).toEqual({ "0": { best: 0, tries: 1 } });
});

it("sends no filter for 'all' and a blank search", () => {
  const query = toLessonQuery({ query: "  ", status: "all", language: "all", sort: "due" });
  expect(query).toEqual({ q: undefined, status: undefined, language: undefined, sort: "DUE" });
});

it("reads an assignment without an exam as having no quiz", () => {
  expect(toQuizStanding(undefined)).toBe(toQuizStanding("NONE"));
});

it("shows a lesson nobody has been given with no due date and no classes", () => {
  const card = toLessonCard({
    id: "lesson-1",
    status: "UNASSIGNED",
    figures: { completed: 0, students: 0 },
  } as VideoLessonCardDto);
  expect(card.dueAt).toBeUndefined();
  expect(card.classNames).toEqual([]);
});
