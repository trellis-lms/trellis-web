import { SAMPLE_EXAMS } from "@/entities/learning/examText/examText.fixtures";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import { LEARNER_IDENTITIES, LEARNER_MEMBER_IDS } from "@/entities/learning/preview/learnerPreview.constants";
import { identifyQuestions } from "./selfStudy.questions";
import { SELF_STUDY_ID_PREFIX } from "./selfStudy.constants";
import type { SelfStudyOutcome, SelfStudyRun, SelfStudySet } from "./selfStudy.types";

/**
 * A card round names questions by their place in the set: `known` and `missed` hold 0-based
 * positions, so the sample stays right when a sample text gains or loses a question.
 */
type SampleRun = { at: string; score: number | null; known?: readonly number[]; missed?: readonly number[] };

/** Three sets a student wrote, practised over the week before the sample's "now" (3 Dec 2026). */
const SAMPLE_SETS: readonly {
  key: string;
  exam: { title: string; subject: string; text: string };
  createdAt: string;
  runs: readonly SampleRun[];
}[] = [
  {
    key: "math",
    exam: SAMPLE_EXAMS.MATH,
    createdAt: "2026-11-24T12:10:00Z",
    runs: [
      { at: "2026-11-26T12:30:00Z", score: null, known: [0, 2], missed: [1, 3, 4, 5] },
      { at: "2026-11-27T13:00:00Z", score: 120 },
      { at: "2026-11-30T13:20:00Z", score: 180 },
      { at: "2026-12-02T12:40:00Z", score: null, known: [1, 3], missed: [4, 5] },
      { at: "2026-12-02T12:50:00Z", score: null, missed: [5] },
    ],
  },
  {
    key: "vocabulary",
    exam: SAMPLE_EXAMS.VOCABULARY,
    createdAt: "2026-11-28T09:00:00Z",
    runs: [{ at: "2026-12-01T14:00:00Z", score: 90, known: [0, 1, 2], missed: [3] }],
  },
  { key: "networks", exam: SAMPLE_EXAMS.NETWORKS, createdAt: "2026-12-02T15:30:00Z", runs: [] },
];

function outcomesOf(questions: readonly { id: string }[], run: SampleRun): SelfStudyOutcome[] {
  const pick = (positions: readonly number[] = [], isKnown: boolean) =>
    positions.flatMap((at) => {
      const question = questions[at];
      return question ? [{ questionId: question.id, isKnown }] : [];
    });
  return [...pick(run.known, true), ...pick(run.missed, false)];
}

/** The same three sets for every sample student, so whoever signs in has something to open. */
export function createSelfStudyStory(): { selfStudySets: SelfStudySet[]; selfStudyRuns: SelfStudyRun[] } {
  const learners = [...new Set([LEARNER_IDENTITIES.learner.id, ...Object.values(LEARNER_MEMBER_IDS)])];
  const setId = (learnerId: string, key: string) => `${SELF_STUDY_ID_PREFIX}-${learnerId}-${key}`;
  const questionsOf = (learnerId: string, sample: (typeof SAMPLE_SETS)[number]) =>
    identifyQuestions(
      parseExamText(sample.exam.text).questions,
      [],
      (index) => `${setId(learnerId, sample.key)}-q${index}`,
    );
  const sets = learners.flatMap((learnerId) =>
    SAMPLE_SETS.map((sample) => ({
      id: setId(learnerId, sample.key),
      learnerId,
      title: sample.exam.title,
      subject: sample.exam.subject,
      text: sample.exam.text,
      questions: questionsOf(learnerId, sample).map(({ id, content }) => ({ id, content })),
      version: 1,
      createdAt: sample.createdAt,
      updatedAt: sample.createdAt,
    })),
  );
  const runs = learners.flatMap((learnerId) =>
    SAMPLE_SETS.flatMap((sample) => {
      const questions = questionsOf(learnerId, sample);
      return sample.runs.map((run, index) => ({
        id: `${SELF_STUDY_ID_PREFIX}-run-${learnerId}-${sample.key}-${index}`,
        learnerId,
        setId: setId(learnerId, sample.key),
        score: run.score,
        outcomes: outcomesOf(questions, run),
        at: run.at,
      }));
    }),
  );
  return { selfStudySets: sets, selfStudyRuns: runs };
}
