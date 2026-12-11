/** Instructor-only answer payload samples; replace with authorized revision contracts at integration. */
import { QUESTION_BANK } from "@/entities/learning/studio/studio.fixtures";
import { COURSE_LANGUAGES, COURSE_SKILLS } from "@/entities/learning/learning.constants";
import { QUESTION_KINDS, QUESTION_DIFFICULTIES } from "@/entities/learning/studio/studio.constants";
import { INSTRUCTOR_COURSE_IDS, INSTRUCTOR_NOW } from "../model/instructor.constants";
import { VERSION_AUTHOR } from "../courses/courseVersion.constants";
import { QUESTION_USE_KINDS } from "./questionAuthoring.constants";
import type { AuthoredQuestion, QuestionPayload, QuestionUse } from "./questionAuthoring.types";
const SAMPLE_ANSWERS: Record<string, Pick<QuestionPayload, "options" | "correctOptionId" | "rationale">> = {
  "q-measure-word": {
    options: [
      { id: "option-1", text: "本" },
      { id: "option-2", text: "只" },
      { id: "option-3", text: "条" },
    ],
    correctOptionId: "option-1",
    rationale: "本 is the measure word for bound volumes such as books.",
  },
  "q-weekend-plans": {
    options: [
      { id: "option-1", text: "你周末有什么计划？" },
      { id: "option-2", text: "你叫什么名字？" },
      { id: "option-3", text: "这本书多少钱？" },
    ],
    correctOptionId: "option-1",
    rationale: "周末 refers to the weekend; 有什么计划 asks about plans.",
  },
  "q-library-habit": {
    options: [
      { id: "option-1", text: "我周末通常去图书馆。" },
      { id: "option-2", text: "我昨天去了图书馆。" },
    ],
    correctOptionId: "option-1",
    rationale: "通常 describes a usual habit, rather than one past visit.",
  },
  "q-email-opening": {
    options: [
      { id: "option-1", text: "Dear Ms Taylor," },
      { id: "option-2", text: "Hey there!" },
      { id: "option-3", text: "What is up?" },
    ],
    correctOptionId: "option-1",
    rationale: "A named formal salutation suits an initial professional email.",
  },
};
export function createAuthoredQuestions(): AuthoredQuestion[] {
  const questions = QUESTION_BANK.map((item): AuthoredQuestion => ({
    id: item.id,
    courseSlug:
      item.language === COURSE_LANGUAGES.CHINESE
        ? INSTRUCTOR_COURSE_IDS.CHINESE
        : INSTRUCTOR_COURSE_IDS.ENGLISH,
    revision: 1,
    creationKey: null,
    revisions: item.revisions.map((revision) => ({
      sealed: revision.isFrozen,
      id: revision.id,
      number: revision.number,
      at: revision.createdAt,
      author: VERSION_AUTHOR,
      summary: revision.number === 1 ? "Initial question wording" : "Clarified the requested measure word",
      payload: {
        prompt:
          item.id === "q-measure-word" && revision.number === 1
            ? "Which measure word belongs with a book?"
            : item.prompt,
        kind: item.kind,
        points: item.points,
        difficulty: item.difficulty,
        language: item.language,
        skill: COURSE_SKILLS.READING,
        options: SAMPLE_ANSWERS[item.id]?.options.map((option) => ({ ...option })) ?? [],
        correctOptionId: SAMPLE_ANSWERS[item.id]?.correctOptionId ?? "",
        acceptedAnswers: [],
        rationale:
          SAMPLE_ANSWERS[item.id]?.rationale ??
          "Manual response review is outside the initial authoring subset.",
      },
    })),
  }));
  return [
    ...questions,
    {
      id: "q-opening-time",
      courseSlug: INSTRUCTOR_COURSE_IDS.ENGLISH,
      revision: 1,
      creationKey: null,
      revisions: [
        {
          sealed: false,
          id: "opening-time:r1",
          number: 1,
          at: INSTRUCTOR_NOW,
          author: VERSION_AUTHOR,
          summary: "Short exact-answer sample",
          payload: {
            prompt: "The library opens at 9:00. Enter its opening time.",
            kind: QUESTION_KINDS.SHORT_ANSWER,
            points: 1,
            difficulty: QUESTION_DIFFICULTIES.EASY,
            language: COURSE_LANGUAGES.ENGLISH,
            skill: COURSE_SKILLS.READING,
            options: [],
            correctOptionId: "",
            acceptedAnswers: ["9:00", "09:00"],
            rationale: "Only the listed example answers are accepted in this preview.",
          },
        },
      ],
    },
    {
      id: "q-research-only",
      courseSlug: INSTRUCTOR_COURSE_IDS.RESEARCH,
      revision: 1,
      creationKey: null,
      revisions: [
        {
          sealed: false,
          id: "research-question:r1",
          number: 1,
          at: INSTRUCTOR_NOW,
          author: VERSION_AUTHOR,
          summary: "Research workspace example",
          payload: {
            prompt: "Choose a suitable greeting for a business meeting.",
            kind: QUESTION_KINDS.SINGLE_CHOICE,
            points: 1,
            difficulty: QUESTION_DIFFICULTIES.EASY,
            language: COURSE_LANGUAGES.CHINESE,
            skill: COURSE_SKILLS.SPEAKING,
            options: [
              { id: "option-1", text: "您好，很高兴认识您。" },
              { id: "option-2", text: "明天见。" },
            ],
            correctOptionId: "option-1",
            acceptedAnswers: [],
            rationale: "A polite introduction fits a first meeting.",
          },
        },
      ],
    },
  ];
}
export const ARCHIVED_QUESTION_USES: readonly QuestionUse[] = [
  {
    id: "unit-two-quiz",
    title: "Unit 2 quiz",
    courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
    kind: QUESTION_USE_KINDS.ARCHIVED,
    revisionIds: ["rev-1"],
  },
];
