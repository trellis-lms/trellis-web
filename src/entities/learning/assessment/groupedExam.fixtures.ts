/*
 * The one sample exam whose questions come in groups (a passage and the questions about it), so
 * question shuffling with `groupOrder` can be tried on real data. There is no endpoint yet; the
 * question contract replaces it. The content is data in the language of the exam and is not translated.
 */
import { COURSE_SKILLS } from "@/entities/learning/learning.constants";
import type { CourseSkill } from "@/entities/learning/learning.constants";

type GroupedQuestion = { prompt: string; options: [string, string, string]; correct: 0 | 1 | 2 };
type Passage = {
  id: string;
  /** Groups of the same skill are the ones `bySet` lets swap places. */
  skill: CourseSkill;
  passage: string;
  questions: GroupedQuestion[];
};

export const READING_EXAM = {
  key: "english-reading-passages",
  title: "English reading · three passages",
  subject: "English",
  pointsPerQuestion: 5,
  rubricLabel: "Reading comprehension",
  passages: [
    {
      id: "passage-library",
      skill: COURSE_SKILLS.READING,
      passage:
        "The city library opens at eight and closes at six. Members may borrow five books for two weeks, and a book can be renewed once online.",
      questions: [
        { prompt: "When does the library close?", options: ["At eight", "At six", "At noon"], correct: 1 },
        {
          prompt: "How many books may a member borrow?",
          options: ["Two", "Five", "Fourteen"],
          correct: 1,
        },
        {
          prompt: "How can a member renew a book?",
          options: ["Online", "By post", "It cannot be renewed"],
          correct: 0,
        },
      ],
    },
    {
      id: "passage-market",
      skill: COURSE_SKILLS.READING,
      passage:
        "Every Sunday the farmers' market sells fruit, bread and flowers on the square. Stalls open early, and the best bread is gone by ten.",
      questions: [
        {
          prompt: "Where is the market held?",
          options: ["In a hall", "On the square", "By the river"],
          correct: 1,
        },
        { prompt: "Which product sells out first?", options: ["Fruit", "Flowers", "Bread"], correct: 2 },
        { prompt: "On which day is the market open?", options: ["Saturday", "Sunday", "Monday"], correct: 1 },
      ],
    },
    {
      id: "passage-cloze",
      skill: COURSE_SKILLS.GRAMMAR,
      passage:
        "Last summer my family (1) ___ to the coast. We (2) ___ in a small hotel and (3) ___ every morning.",
      questions: [
        { prompt: "Choose the word for gap (1).", options: ["go", "went", "gone"], correct: 1 },
        { prompt: "Choose the word for gap (2).", options: ["stayed", "stay", "staying"], correct: 0 },
        { prompt: "Choose the word for gap (3).", options: ["swam", "swim", "swum"], correct: 0 },
      ],
    },
  ] satisfies Passage[],
} as const;
const LETTERS = ["a", "b", "c"] as const;
export const READING_OPTION_LETTERS = LETTERS;
