import type { components } from "@/shared/api/generated/openapi";

type Wire = components["schemas"]["MistakeView"];

/** A small notebook covering each source, for the screens against the mock backend. */
export const MISTAKE_SEED: readonly Wire[] = [
  {
    id: "1",
    source: "EXAM",
    kind: "SINGLE",
    state: "OPEN",
    misses: 2,
    lastMissedAt: "2026-12-20T09:00:00Z",
    origins: [
      {
        key: "exam:1",
        source: "EXAM",
        title: "Mid-term sample",
        note: "Sample class",
        formerClass: false,
        at: "2026-12-20T09:00:00Z",
        attemptId: "1",
      },
    ],
    answer: { optionIds: ["B"] },
    question: {
      prompt: "Which city is the capital of Viet Nam?",
      options: [
        { id: "A", text: "Ha Noi", correct: true },
        { id: "B", text: "Hue", correct: false },
      ],
      accepted: [],
      explanation: "Ha Noi is the capital.",
    },
  },
  {
    id: "2",
    source: "VIDEO",
    kind: "DICTATION",
    state: "OPEN",
    misses: 1,
    lastMissedAt: "2026-12-19T09:00:00Z",
    origins: [
      {
        key: "video:aaaaaaaaaaa",
        source: "VIDEO",
        title: "Sample video",
        note: "",
        formerClass: false,
        at: "2026-12-19T09:00:00Z",
      },
    ],
    answer: { text: "The harbour was quite" },
    sentence: {
      text: "The harbour was quiet at dawn.",
      translation: "",
      videoId: "aaaaaaaaaaa",
      videoTitle: "Sample video",
      language: "en",
      startMs: 12000,
      endMs: 15500,
    },
  },
  {
    id: "3",
    source: "OWN_SET",
    kind: "FILL_BLANK",
    state: "FIXED",
    misses: 1,
    lastMissedAt: "2026-12-18T09:00:00Z",
    fixedAt: "2026-12-19T10:00:00Z",
    setId: "set-1",
    questionId: "1",
    origins: [
      {
        key: "ownSet:set-1",
        source: "OWN_SET",
        title: "Capitals",
        note: "Geography",
        formerClass: false,
        at: "2026-12-18T09:00:00Z",
        setId: "set-1",
      },
    ],
    question: { prompt: "Capital of Japan?", options: [], accepted: ["Tokyo"] },
  },
];
