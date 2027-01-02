import type { components } from "@/shared/api/generated/openapi";

type Deck = components["schemas"]["ReviewGameDeckView"];

const option = (id: string, text: string) => ({ id, text });

/** The key of each question, which only the check route tells. */
export const REVIEW_GAME_KEY: Record<string, { choiceIds: string[]; answer?: string }> = {
  "11": { choiceIds: ["A"] },
  "12": { choiceIds: ["true"] },
  "13": { choiceIds: ["s1"] },
  "14": { choiceIds: [], answer: "goes" },
  "15": { choiceIds: ["A", "C"] },
};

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
          options: [option("A", "glad"), option("B", "sad"), option("C", "angry")],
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
          options: [option("true", ""), option("false", "")],
        },
      },
      {
        id: "13",
        number: 3,
        kind: "STATEMENTS",
        correct: false,
        question: {
          prompt: "About the past simple:",
          options: [option("s1", "'Went' is the past of 'go'."), option("s2", "'Goed' is correct.")],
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
        },
      },
      {
        id: "15",
        number: 5,
        kind: "MULTIPLE",
        correct: true,
        question: {
          prompt: "Which are fruits?",
          options: [option("A", "apple"), option("B", "carrot"), option("C", "mango")],
        },
      },
    ],
  },
];
