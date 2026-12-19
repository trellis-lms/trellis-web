/*
 * One story for the signed-in sample instructor, so every Teaching screen has content: two question
 * banks, two exams written in the text builder, two classes (nine learners), and one session in each
 * state, with submitted, in-progress, absent and released learners. Built through the same commands
 * the screens use, so the rules that guard the real flow also guard the sample. There is no endpoint
 * yet; the exam, session and attempt contracts replace it when they land.
 */
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import { ATTEMPT_STATES } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { deliverySnapshot } from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { resolveQuestionRevision } from "../questions/questionAuthoring.selectors";
import { saveExamAssessment } from "@/entities/learning/examText/examText.preview";
import { SAMPLE_EXAMS, type SampleExam } from "@/entities/learning/examText/examText.fixtures";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import { GRADING_MANUAL_ASSESSMENT_ID } from "../grading/grading.constants";
import {
  INSTRUCTOR_COURSE_IDS,
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "../model/instructor.constants";
import { applySessionCommand } from "./assessmentSession.preview";
import { participantResult } from "./assessmentSession.selectors";
import { defaultSessionSettings, sessionModePreset } from "./assessmentSession.defaults";
import { SESSION_ACTIONS as A, SESSION_MODES } from "./assessmentSession.constants";
import type {
  InstructorActor,
  InstructorModel,
  InstructorResult,
  SampleOwner,
} from "../model/instructor.types";
import type { OwnedQuestionBank } from "../questions/questionBank.types";
import type { TeachingCohort } from "../groups/teachingGroups.types";
import type { ReviewAttempt } from "../assessmentReview/assessmentReview.types";
import type { AssessmentSession, SessionCommand, SessionSettings } from "./assessmentSession.types";

export const STORY_IDS = {
  WEB_BANK: "bank-web-fundamentals",
  GRAMMAR_BANK: "bank-english-grammar",
  CLASS_FOUNDATIONS: "cohort-foundations",
  CLASS_EVENING: "personal-class-evening",
} as const;

const SAMPLE_REASON = "Sample data";
const EVENING_MEMBERS = [
  { id: "1021", name: "Hana Kim" },
  { id: "1022", name: "Diego Alvarez" },
  { id: "1023", name: "Aisha Khan" },
  { id: "1024", name: "Lucas Meyer" },
] as const;
/** Coprime with both exam lengths (15 and 8), so a learner's wrong answers spread across the paper. */
const WRONG_ANSWER_STRIDE = 7;

type Attendance =
  | { kind: "submitted"; correct: number; at: string }
  | { kind: "inProgress"; startedAt: string; expiresAt: string }
  | { kind: "absent" };
type Roster = Record<string, Attendance>;

function unwrap(result: InstructorResult): InstructorModel {
  if (!result.ok) throw new Error(`Sample data step failed: ${result.error}`);
  return result.model;
}
function session(model: InstructorModel, id: string): AssessmentSession {
  const found = model.assessmentSessions.find((item) => item.id === id);
  if (!found) throw new Error("Missing sample session");
  return found;
}
const bank = (id: string, name: string, subject: string, owner: SampleOwner): OwnedQuestionBank => ({
  id,
  ownerId: owner.id,
  scope: INSTRUCTOR_SCOPES.PERSONAL,
  name,
  subject,
  revision: 1,
  archived: false,
  writerIds: [],
});

function withExam(
  model: InstructorModel,
  exam: SampleExam,
  bankId: string,
  actor: InstructorActor,
): { model: InstructorModel; source: AssessmentSource } {
  const draft = parseExamText(exam.text);
  const result = saveExamAssessment(
    model,
    {
      draftId: exam.key,
      bankId,
      assessmentId: null,
      expectedRevision: 0,
      title: exam.title,
      subject: exam.subject,
      totalPoints: exam.totalPoints,
      questions: draft.questions,
    },
    actor,
  );
  if (!result.ok) throw new Error(`Sample exam failed: ${result.error}`);
  const definition = result.model.standaloneAssessments.find((item) => item.id === result.assessmentId);
  const revision = definition?.revisions.at(-1);
  if (!revision) throw new Error("Missing sample exam revision");
  return {
    model: result.model,
    source: { kind: SOURCE.STANDALONE, assessmentId: result.assessmentId, pinnedRevisionId: revision.id },
  };
}

function settingsFor(
  name: string,
  mode: SessionSettings["mode"],
  window: { opensAt: string; closesAt: string; dueAt?: string },
): SessionSettings {
  return { ...defaultSessionSettings(name), ...sessionModePreset(mode), ...window };
}

function run(model: InstructorModel, command: SessionCommand, actor: InstructorActor): InstructorModel {
  return unwrap(applySessionCommand(model, command, actor));
}
function step(
  model: InstructorModel,
  id: string,
  kind: typeof A.OPEN | typeof A.CLOSE | typeof A.SCHEDULE,
  actor: InstructorActor,
) {
  return run(
    model,
    {
      sessionId: id,
      expectedRevision: session(model, id).revision,
      reason: SAMPLE_REASON,
      confirmed: true,
      kind,
    },
    actor,
  );
}
function create(
  model: InstructorModel,
  source: AssessmentSource,
  classId: string | undefined,
  settings: SessionSettings,
  actor: InstructorActor,
): { model: InstructorModel; id: string } {
  const id = `session-${model.sessionSequence}`;
  return {
    id,
    model: run(
      model,
      {
        sessionId: "",
        expectedRevision: 0,
        reason: SAMPLE_REASON,
        confirmed: true,
        kind: A.CREATE,
        source,
        classId,
        settings,
      },
      actor,
    ),
  };
}

/** Fills one paper: the first `correct` questions in a learner-specific order are answered right. */
function answersFor(model: InstructorModel, target: AssessmentSession, correct: number, seed: number) {
  const snapshot = deliverySnapshot(model, target);
  if (!snapshot) throw new Error("Missing sample paper");
  const total = snapshot.questionRevisionIds.length;
  return snapshot.questionRevisionIds.map((revisionId, index) => {
    const payload = resolveQuestionRevision(model, revisionId)?.revision.payload;
    if (!payload) throw new Error("Missing sample question");
    const right = (index * WRONG_ANSWER_STRIDE + seed) % total < correct;
    const key = new Set(payload.correctOptionIds ?? [payload.correctOptionId]);
    const wrong = payload.options.find((option) => !key.has(option.id));
    const selected =
      payload.kind === QUESTION_KINDS.SHORT_ANSWER ? [] : right ? [...key] : wrong ? [wrong.id] : [];
    return {
      revisionId,
      selectedOptionIds: selected,
      text:
        payload.kind === QUESTION_KINDS.SHORT_ANSWER
          ? right
            ? (payload.acceptedAnswers[0] ?? "")
            : "Not sure"
          : "",
      points: right ? scorePoints(snapshot.pointUnits[revisionId] ?? 0) : 0,
      manualSubmissionId: null,
    };
  });
}

/** Adds the attempts of a roster and links each to its participant row. */
function withAttempts(model: InstructorModel, id: string, roster: Roster): InstructorModel {
  const target = session(model, id);
  const snapshot = deliverySnapshot(model, target);
  if (!snapshot) throw new Error("Missing sample paper");
  const attempts: ReviewAttempt[] = [];
  const linked = target.participants.map((row, index) => {
    const plan = roster[row.userId ?? ""];
    if (!plan || plan.kind === "absent") return row;
    const attemptId = `${target.id}:${row.learnerId}:attempt-1`;
    const base = {
      id: attemptId,
      source: structuredClone(target.source),
      sessionId: target.id,
      actorId: row.userId,
      assessmentId: target.assessmentId,
      cohortId: row.cohortId ?? "",
      learnerUserId: row.userId ?? "",
      learnerName: row.name ?? "",
      revision: 2,
    };
    attempts.push(
      plan.kind === "submitted"
        ? {
            ...base,
            state: ATTEMPT_STATES.SUBMITTED,
            startedAt: plan.at,
            expiresAt: null,
            submittedAt: plan.at,
            answers: answersFor(model, target, plan.correct, index),
          }
        : {
            ...base,
            state: ATTEMPT_STATES.ACTIVE,
            startedAt: plan.startedAt,
            expiresAt: plan.expiresAt,
            submittedAt: null,
            answers: snapshot.questionRevisionIds.map((revisionId) => ({
              revisionId,
              selectedOptionIds: [],
              text: "",
              points: null,
              manualSubmissionId: null,
            })),
          },
    );
    return { ...row, started: true, attemptId, attemptIds: [attemptId] };
  });
  return {
    ...model,
    assessmentAttempts: [...model.assessmentAttempts, ...attempts],
    assessmentSessions: model.assessmentSessions.map((item) =>
      item.id === id ? { ...item, participants: linked } : item,
    ),
  };
}

function release(model: InstructorModel, id: string, actor: InstructorActor): InstructorModel {
  const target = session(model, id);
  const signatures: Record<string, string> = {};
  for (const row of target.participants) {
    const result = participantResult(model, target, row);
    if (result && !result.pending) signatures[row.learnerId] = result.signature;
  }
  return run(
    model,
    {
      sessionId: id,
      expectedRevision: target.revision,
      reason: SAMPLE_REASON,
      confirmed: true,
      kind: A.RELEASE,
      learnerIds: Object.keys(signatures),
      signatures,
    },
    actor,
  );
}

function eveningClass(owner: SampleOwner): TeachingCohort {
  return {
    id: STORY_IDS.CLASS_EVENING,
    name: "Evening web class",
    scope: INSTRUCTOR_SCOPES.PERSONAL,
    instructorId: owner.id,
    instructorName: owner.name,
    revision: 1,
    members: EVENING_MEMBERS.map((member) => ({ ...member })),
    personal: {
      description: "Weekday evening group.",
      archived: false,
      courseSlug: null,
      formerMembers: [],
      invitations: [],
    },
  };
}

export function addTeachingStory(base: InstructorModel, owner: SampleOwner): InstructorModel {
  const actor: InstructorActor = {
    persona: INSTRUCTOR_PERSONAS.PERSONAL,
    userId: owner.id,
    displayName: owner.name,
    now: INSTRUCTOR_NOW,
    outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
  };
  let model: InstructorModel = {
    ...base,
    teachingCohorts: [...base.teachingCohorts, eveningClass(owner)],
    questionBanks: [
      ...base.questionBanks,
      bank(STORY_IDS.WEB_BANK, "Web fundamentals", SAMPLE_EXAMS.WEB.subject, owner),
      bank(STORY_IDS.GRAMMAR_BANK, "English grammar", SAMPLE_EXAMS.GRAMMAR.subject, owner),
    ],
  };
  const web = withExam(model, SAMPLE_EXAMS.WEB, STORY_IDS.WEB_BANK, actor);
  const grammar = withExam(web.model, SAMPLE_EXAMS.GRAMMAR, STORY_IDS.GRAMMAR_BANK, actor);
  model = grammar.model;

  // Class A, midterm: closed, scores in four bands, one learner absent, results released.
  const midterm = create(
    model,
    web.source,
    STORY_IDS.CLASS_FOUNDATIONS,
    settingsFor("Web fundamentals · midterm", SESSION_MODES.EXAM, {
      opensAt: "2026-11-30T01:00:00Z",
      closesAt: "2026-12-01T03:00:00Z",
    }),
    actor,
  );
  model = step(midterm.model, midterm.id, A.OPEN, actor);
  model = withAttempts(model, midterm.id, {
    "1002": { kind: "submitted", correct: 14, at: "2026-11-30T01:40:00Z" },
    "1004": { kind: "submitted", correct: 11, at: "2026-11-30T01:42:00Z" },
    "1005": { kind: "submitted", correct: 8, at: "2026-11-30T01:44:00Z" },
    "1012": { kind: "submitted", correct: 5, at: "2026-11-30T01:50:00Z" },
    "1013": { kind: "absent" },
  });
  model = release(step(model, midterm.id, A.CLOSE, actor), midterm.id, actor);

  // Class B, homework: open, with a submission, a paper in progress and a learner not started.
  const evening = create(
    model,
    web.source,
    STORY_IDS.CLASS_EVENING,
    settingsFor("Web fundamentals · evening homework", SESSION_MODES.HOMEWORK, {
      opensAt: "2026-12-02T01:00:00Z",
      closesAt: "2026-12-10T15:00:00Z",
      dueAt: "2026-12-09T15:00:00Z",
    }),
    actor,
  );
  model = step(evening.model, evening.id, A.OPEN, actor);
  model = withAttempts(model, evening.id, {
    "1021": { kind: "submitted", correct: 13, at: "2026-12-02T12:30:00Z" },
    "1022": { kind: "submitted", correct: 9, at: "2026-12-02T13:10:00Z" },
    "1023": { kind: "inProgress", startedAt: "2026-12-03T01:45:00Z", expiresAt: "2026-12-03T03:00:00Z" },
  });

  // Class A, grammar check: closed and fully marked, results not released yet.
  const quick = create(
    model,
    grammar.source,
    STORY_IDS.CLASS_FOUNDATIONS,
    settingsFor("English grammar · quick check", SESSION_MODES.EXAM, {
      opensAt: "2026-12-01T07:00:00Z",
      closesAt: "2026-12-01T09:00:00Z",
    }),
    actor,
  );
  model = step(quick.model, quick.id, A.OPEN, actor);
  model = withAttempts(model, quick.id, {
    "1002": { kind: "submitted", correct: 8, at: "2026-12-01T07:20:00Z" },
    "1004": { kind: "submitted", correct: 6, at: "2026-12-01T07:22:00Z" },
    "1005": { kind: "submitted", correct: 4, at: "2026-12-01T07:25:00Z" },
    "1012": { kind: "submitted", correct: 7, at: "2026-12-01T07:28:00Z" },
    "1013": { kind: "submitted", correct: 2, at: "2026-12-01T07:35:00Z" },
  });
  model = step(model, quick.id, A.CLOSE, actor);

  // A draft and a scheduled session, so the list also shows what has not started.
  model = create(
    model,
    grammar.source,
    STORY_IDS.CLASS_EVENING,
    settingsFor("English grammar · evening review", SESSION_MODES.PRACTICE, { opensAt: "", closesAt: "" }),
    actor,
  ).model;
  const retake = create(
    model,
    web.source,
    STORY_IDS.CLASS_FOUNDATIONS,
    settingsFor("Web fundamentals · retake", SESSION_MODES.EXAM, {
      opensAt: "2026-12-08T01:00:00Z",
      closesAt: "2026-12-08T03:00:00Z",
    }),
    actor,
  );
  model = step(retake.model, retake.id, A.SCHEDULE, actor);

  // A second session on the course assessment, next to the open "Winter writing check".
  const course = INSTRUCTOR_COURSE_IDS.CHINESE;
  return create(
    model,
    {
      kind: SOURCE.COURSE,
      courseSlug: course,
      versionId: `${course}:v1`,
      assessmentId: GRADING_MANUAL_ASSESSMENT_ID,
    },
    undefined,
    settingsFor("Winter writing check · make-up", SESSION_MODES.EXAM, { opensAt: "", closesAt: "" }),
    actor,
  ).model;
}
