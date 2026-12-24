import { describe, expect, it } from "vitest";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { QUESTION_KINDS } from "../../studio/studio.constants";
import { writeAnswers, type HandIn } from "../assessmentHandIn.preview";
import { SUBMIT_KINDS } from "../assessmentRuntime.constants";
import { STATEMENT_SCORING, type StatementScoring } from "../scoring.constants";

const AT = "2030-01-01T00:00:00Z";
const STATEMENTS = ["a", "b", "c", "d"];

// Only the parts of the sample store that marking one paper reads.
const model = {
  questionBanks: [{ id: "bank" }],
  questionBank: [
    {
      revisions: [
        {
          id: "question-r1",
          payload: {
            kind: QUESTION_KINDS.MULTI_CHOICE,
            statementGroup: true,
            options: STATEMENTS.map((id) => ({ id })),
            correctOptionIds: ["a", "b"],
          },
        },
      ],
    },
  ],
  standaloneAssessments: [
    {
      id: "exam",
      revisions: [
        {
          id: "exam-r1",
          bankId: "bank",
          questionRevisionIds: ["question-r1"],
          pointUnits: { "question-r1": 100 },
          rubricIds: {},
        },
      ],
    },
  ],
  assessmentSessions: [],
  assessmentAttempts: [{ id: "attempt", answers: [] }],
  gradingSubmissions: [],
} as unknown as InstructorModel;

function pointsFor(statementScoring: StatementScoring) {
  const handIn = {
    session: {
      id: "session",
      assessmentId: "exam",
      source: { assessmentId: "exam", pinnedRevisionId: "exam-r1" },
      settings: { statementScoring },
    },
    seat: { learnerId: "learner" },
    attempt: model.assessmentAttempts[0],
    // "c" is ticked although it is false: three of the four statements are right.
    responses: [{ revisionId: "question-r1", selectedOptionIds: ["a", "b", "c"], text: "" }],
    actorId: "learner",
    submit: { at: AT, kind: SUBMIT_KINDS.TIME_UP },
  } as unknown as HandIn;
  return writeAnswers(model, handIn)?.model.assessmentAttempts[0]?.answers[0]?.points;
}

describe("sample marking of a true/false statement set", () => {
  it("gives half the points for three of four with partial scoring", () => {
    expect(pointsFor(STATEMENT_SCORING.PARTIAL)).toBe(0.5);
  });

  it("gives nothing for three of four with all-or-nothing scoring", () => {
    expect(pointsFor(STATEMENT_SCORING.ALL_OR_NOTHING)).toBe(0);
  });
});
