import type { ReadExam } from "@/entities/questionSetSharing/questionSetSharing.api";

const SEEDED_AT = "2026-01-05T08:00:00Z";

const paper = (id: string, title: string, subject: string): ReadExam => ({
  id,
  title,
  subject,
  questionCount: 1,
  totalPoints: 1,
  savedAt: SEEDED_AT,
  ownerName: "Sample teacher",
  accessPaths: ["SHARED"],
  sections: [
    {
      title: "Part 1",
      questions: [
        {
          questionRevisionId: `${id}-q1`,
          type: "SINGLE_CHOICE",
          prompt: "Which city is the capital of Vietnam?",
          content: {
            options: [
              { id: "a", text: "Ha Noi" },
              { id: "b", text: "Hue" },
            ],
            statements: [],
            leftEntries: [],
            rightEntries: [],
            items: [],
          },
          points: 1,
        },
      ],
    },
  ],
});

/** Exams a sample teacher shared with whoever is signed in. */
export const SHARED_EXAM_SEED: ReadExam[] = [
  paper("shared-1", "Geography revision", "Geography"),
  paper("shared-2", "Midterm practice", "History"),
];

/** A second teacher, so there is someone an exam can be shared with. */
export const SHARE_COLLEAGUES = [
  { id: "colleague-1", email: "colleague@example.test", displayName: "Thu Ha" },
];

/** The signed-in teacher's exam that copied questions go into; the sample store holds its page. */
export const OWN_EXAM_SEED = {
  id: "standalone-assessment-1",
  bankId: "bank-1",
  title: "Web fundamentals · HTML, CSS and SQL",
  revision: 1,
  questionCount: 15,
  totalPoints: 100,
  updatedAt: SEEDED_AT,
};
