import type { components } from "@/shared/api/generated/openapi";

type Deck = components["schemas"]["ReviewGameDeckView"];

const option = (id: string, text: string, correct: boolean) => ({ id, text, correct });

/** One released paper, with a question of every kind the games ask. */
export const REVIEW_GAME_SEED: readonly Deck[] = [
  {
    game: {
      roundId: "1",
      name: "Unit 3 review",
      className: "Class A",
      formerClass: false,
      questions: 5,
      missed: 2,
      raceable: 4,
      partial: false,
    },
    questions: [
      {
        id: "11",
        number: 1,
        kind: "SINGLE",
        correct: false,
        question: {
          prompt: "Which word means 'happy'?",
          options: [option("A", "glad", true), option("B", "sad", false), option("C", "angry", false)],
          accepted: [],
          explanation: "Glad and happy mean the same.",
        },
      },
      {
        id: "12",
        number: 2,
        kind: "TRUE_FALSE",
        correct: true,
        question: {
          prompt: "'Children' is the plural of 'child'.",
          options: [option("true", "", true), option("false", "", false)],
          accepted: [],
        },
      },
      {
        id: "13",
        number: 3,
        kind: "STATEMENTS",
        correct: false,
        question: {
          prompt: "About the past simple:",
          options: [
            option("s1", "'Went' is the past of 'go'.", true),
            option("s2", "'Goed' is correct.", false),
          ],
          accepted: [],
        },
      },
      {
        id: "14",
        number: 4,
        kind: "FILL_BLANK",
        correct: true,
        question: {
          prompt: "She ___ to school every day.",
          options: [],
          accepted: ["goes", "walks"],
        },
      },
      {
        id: "15",
        number: 5,
        kind: "MULTIPLE",
        correct: true,
        question: {
          prompt: "Which are fruits?",
          options: [option("A", "apple", true), option("B", "carrot", false), option("C", "mango", true)],
          accepted: [],
        },
      },
    ],
  },
];
