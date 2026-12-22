/*
 * One story for the signed-in sample instructor, so every Teaching screen has content: two question
 * banks, two exams written in the text builder, two classes (nine learners), and one session in each
 * state, with submitted, in-progress, absent and released learners. Built through the same commands
 * the screens use, so the rules that guard the real flow also guard the sample. There is no endpoint
 * yet; the exam, session and attempt contracts replace it when they land.
 */
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import {
  ATTEMPT_STATES,
  MOCK_NETWORK,
  SESSION_LATE_POLICIES,
  SUBMIT_KINDS,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { IntegrityKind, SubmitKind } from "@/entities/learning/assessment/assessmentRuntime.types";
import { CLIENT_DEVICE_TYPES, type ClientLabel } from "@/shared/lib/clientLabel";
import { deliverySnapshot } from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { allocateScorePoints, scorePoints } from "@/entities/learning/assessment/scoring";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { resolveQuestionRevision } from "../questions/questionAuthoring.selectors";
import { saveExamAssessment } from "@/entities/learning/examText/examText.preview";
import { mapExamToBank } from "@/entities/learning/examText/examText.bank";
import { applyQuestionCommand } from "../questions/questionAuthoring.preview";
import { QUESTION_ACTIONS } from "../questions/questionAuthoring.constants";
import { applyGradingCommand } from "../grading/grading.preview";
import { GRADING_ACTIONS } from "../grading/grading.constants";
import { publishStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import {
  DEFINITION_ACTIONS,
  STANDALONE_RUBRIC_CRITERION,
} from "@/entities/learning/assessment/assessmentDefinition.constants";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import { QUESTION_DIFFICULTIES } from "@/entities/learning/studio/studio.constants";
import { READING_EXAM, READING_OPTION_LETTERS } from "@/entities/learning/assessment/groupedExam.fixtures";
import { SAMPLE_EXAMS, type SampleExam } from "@/entities/learning/examText/examText.fixtures";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import {
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "../model/instructor.constants";
import { applySessionCommand } from "./assessmentSession.preview";
import { participantResult } from "./assessmentSession.selectors";
import { attemptOrderFor } from "@/entities/learning/assessment/attemptOrder.preview";
import { defaultSessionSettings, sessionModePreset } from "./assessmentSession.defaults";
import {
  SESSION_ACTIONS as A,
  SESSION_DEFAULTS,
  SESSION_GROUP_ORDER,
  SESSION_MODES,
} from "./assessmentSession.constants";
import type {
  InstructorActor,
  InstructorModel,
  InstructorResult,
  SampleOwner,
} from "../model/instructor.types";
import type { OwnedQuestionBank } from "../questions/questionBank.types";
import type { TeachingCohort } from "../groups/teachingGroups.types";
import type { ReviewAttempt } from "../assessmentReview/assessmentReview.types";
import type { GradingSubmission } from "../grading/grading.types";
import type { AssessmentSession, SessionCommand, SessionSettings } from "./assessmentSession.types";

export const STORY_IDS = {
  WEB_BANK: "bank-web-fundamentals",
  GRAMMAR_BANK: "bank-english-grammar",
  CLASS_FOUNDATIONS: "cohort-foundations",
  CLASS_EVENING: "personal-class-evening",
  CLASS_READING: "personal-class-reading",
} as const;

export const SAMPLE_REASON = "Dữ liệu mẫu";
const EVENING_MEMBERS = [
  { id: "1021", name: "Hana Kim" },
  { id: "1022", name: "Diego Alvarez" },
  { id: "1023", name: "Aisha Khan" },
  { id: "1024", name: "Lucas Meyer" },
] as const;
/** Coprime with both exam lengths (15 and 8), so a learner's wrong answers spread across the paper. */
const READING_MEMBERS = [
  { id: "1002", name: "Minh Anh" },
  { id: "1021", name: "Hana Kim" },
  { id: "1025", name: "Mai Tran" },
  { id: "1026", name: "Đinh Văn Khoa" },
  { id: "1027", name: "Lena Fischer" },
] as const;
const WRONG_ANSWER_STRIDE = 7;

/** How the teacher marked an essay: absent means the paper is handed in and waiting to be graded. */
type EssayMark = { points: number; feedback: string };
/**
 * How a sample hand-in was taken. Without one, the paper is a clean hand-in on the usual desktop
 * browser; a seed adds only what the teacher screens must show: leaves, a changed device or network,
 * or a hand-in made by the clock or the leave limit.
 */
type AttemptSeed = {
  minutes?: number;
  leaves?: { kind: IntegrityKind; minutesBeforeHandIn: number; secondsAway: number }[];
  deviceChange?: boolean;
  networkChange?: boolean;
  submitKind?: SubmitKind;
};
const SAMPLE_CLIENT: ClientLabel = {
  browser: "Chrome",
  os: "macOS",
  deviceType: CLIENT_DEVICE_TYPES.DESKTOP,
};
const SAMPLE_OTHER_CLIENT: ClientLabel = {
  browser: "Safari",
  os: "iOS",
  deviceType: CLIENT_DEVICE_TYPES.MOBILE,
};
const MS_PER_MINUTE = 60_000;
const MS_PER_SECOND = 1000;
type Attendance =
  | { kind: "submitted"; correct: number; at: string; essay?: EssayMark; record?: AttemptSeed }
  | { kind: "inProgress"; startedAt: string; expiresAt: string }
  | { kind: "absent" };
export type Roster = Record<string, Attendance>;

export function unwrap(result: InstructorResult): InstructorModel {
  if (!result.ok) throw new Error(`Sample data step failed: ${result.error}`);
  return result.model;
}
export function session(model: InstructorModel, id: string): AssessmentSession {
  const found = model.assessmentSessions.find((item) => item.id === id);
  if (!found) throw new Error("Missing sample session");
  return found;
}
export const bank = (id: string, name: string, subject: string, owner: SampleOwner): OwnedQuestionBank => ({
  id,
  ownerId: owner.id,
  scope: INSTRUCTOR_SCOPES.PERSONAL,
  name,
  subject,
  revision: 1,
  archived: false,
  writerIds: [],
});

export function withExam(
  model: InstructorModel,
  exam: SampleExam,
  bankId: string,
  actor: InstructorActor,
): { model: InstructorModel; source: AssessmentSource } {
  const draft = parseExamText(exam.text);
  // The sample texts set no total, so it is shared out evenly, as the builder's points dialog does.
  const shares = allocateScorePoints(exam.totalPoints, draft.questions.length) ?? [];
  const result = saveExamAssessment(
    model,
    {
      draftId: exam.key,
      bankId,
      assessmentId: null,
      expectedRevision: 0,
      title: exam.title,
      subject: exam.subject,
      questions: draft.questions.map((question, index) => ({ ...question, points: shares[index] ?? 0 })),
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

/** The one sample exam with a written answer; the text builder has no essay type, so it is built from bank questions. */
export const WRITING_EXAM = {
  key: "english-writing",
  title: "English writing · short task",
  subject: "English",
  totalPoints: 30,
  choices: `Question 1. Which sentence is a polite request?
    A. Give me the pen.   *B. Could you pass me the pen, please?   C. Pen now.   D. You pass pen.
Question 2. Choose the best linking word: I was tired, ___ I finished the report.
    *A. but   B. because   C. so that   D. or`,
  essayPrompt:
    "Write three sentences about what you plan to do this weekend. Use at least two time expressions.",
  rubricLabel: "Clear, correct sentences",
  answer:
    "On Saturday morning I will visit my grandmother. After lunch we will cook together. Next week I will tell my friends about it.",
} as const;

export function withWritingExam(
  model: InstructorModel,
  bankId: string,
  actor: InstructorActor,
): { model: InstructorModel; source: AssessmentSource } {
  const mapping = mapExamToBank(parseExamText(WRITING_EXAM.choices).questions, WRITING_EXAM.subject);
  const essay: QuestionPayload = {
    kind: QUESTION_KINDS.ESSAY,
    prompt: WRITING_EXAM.essayPrompt,
    points: 10,
    difficulty: QUESTION_DIFFICULTIES.MEDIUM,
    subject: WRITING_EXAM.subject,
    options: [],
    correctOptionId: "",
    acceptedAnswers: [],
    rationale: "Look for a clear plan and correct time expressions.",
  };
  let next = model;
  const revisionIds: string[] = [];
  [...mapping.items.map((item) => item.payload), essay].forEach((payload, index) => {
    const created = applyQuestionCommand(
      next,
      {
        kind: QUESTION_ACTIONS.CREATE,
        bankId,
        creationKey: `${WRITING_EXAM.key}:${index}`,
        value: {
          ...payload,
          points: String(payload.points),
          acceptedAnswersText: payload.acceptedAnswers.join("\n"),
          nextOptionNumber: payload.options.length + 1,
        },
      },
      actor,
    );
    if (!created.ok) throw new Error(`Sample question failed: ${created.error}`);
    next = created.model;
    revisionIds.push(created.revisionId);
  });
  const known = next.standaloneAssessments.map((item) => item.id);
  const published = publishStandaloneAssessment(
    next,
    {
      kind: DEFINITION_ACTIONS.PUBLISH,
      assessmentId: null,
      expectedRevision: 0,
      bankId,
      title: WRITING_EXAM.title,
      questionRevisionIds: revisionIds,
      totalPoints: WRITING_EXAM.totalPoints,
      rubricLabel: WRITING_EXAM.rubricLabel,
    },
    actor,
  );
  if (!published.ok) throw new Error(`Sample exam failed: ${published.error}`);
  const definition = published.model.standaloneAssessments.find((item) => !known.includes(item.id));
  const revision = definition?.revisions.at(-1);
  if (!definition || !revision) throw new Error("Missing sample exam revision");
  return {
    model: published.model,
    source: { kind: SOURCE.STANDALONE, assessmentId: definition.id, pinnedRevisionId: revision.id },
  };
}

/** The one sample exam made of passages: each passage is a group of questions with its skill. */
export function withReadingExam(
  model: InstructorModel,
  bankId: string,
  actor: InstructorActor,
): { model: InstructorModel; source: AssessmentSource } {
  let next = model;
  const revisionIds: string[] = [];
  READING_EXAM.passages.forEach((group) => {
    group.questions.forEach((question, position) => {
      const options = question.options.map((text, i) => ({ id: READING_OPTION_LETTERS[i] ?? "", text }));
      const correctOptionId = options[question.correct]?.id ?? "";
      const created = applyQuestionCommand(
        next,
        {
          kind: QUESTION_ACTIONS.CREATE,
          bankId,
          creationKey: `${READING_EXAM.key}:${group.id}:${position}`,
          value: {
            kind: QUESTION_KINDS.SINGLE_CHOICE,
            prompt: question.prompt,
            // Every question of a passage repeats it and names the group, as the content import does.
            passage: group.passage,
            groupId: group.id,
            skill: group.skill,
            points: String(READING_EXAM.pointsPerQuestion),
            difficulty: QUESTION_DIFFICULTIES.MEDIUM,
            subject: READING_EXAM.subject,
            options,
            correctOptionId,
            acceptedAnswersText: "",
            nextOptionNumber: options.length + 1,
            rationale: "",
          },
        },
        actor,
      );
      if (!created.ok) throw new Error(`Sample question failed: ${created.error}`);
      next = created.model;
      revisionIds.push(created.revisionId);
    });
  });
  const known = next.standaloneAssessments.map((item) => item.id);
  const published = publishStandaloneAssessment(
    next,
    {
      kind: DEFINITION_ACTIONS.PUBLISH,
      assessmentId: null,
      expectedRevision: 0,
      bankId,
      title: READING_EXAM.title,
      questionRevisionIds: revisionIds,
      totalPoints: revisionIds.length * READING_EXAM.pointsPerQuestion,
      rubricLabel: READING_EXAM.rubricLabel,
    },
    actor,
  );
  if (!published.ok) throw new Error(`Sample exam failed: ${published.error}`);
  const definition = published.model.standaloneAssessments.find((item) => !known.includes(item.id));
  const revision = definition?.revisions.at(-1);
  if (!definition || !revision) throw new Error("Missing sample exam revision");
  return {
    model: published.model,
    source: { kind: SOURCE.STANDALONE, assessmentId: definition.id, pinnedRevisionId: revision.id },
  };
}

export function settingsFor(
  name: string,
  mode: SessionSettings["mode"],
  window: Pick<SessionSettings, "opensAt" | "closesAt"> &
    Partial<Pick<SessionSettings, "dueAt" | "lateSubmission">>,
): SessionSettings {
  return { ...defaultSessionSettings(name), ...sessionModePreset(mode), ...window };
}

/** A round whose paper is shuffled for every student: questions and answers. */
function shuffledSettings(
  settings: SessionSettings,
  groupOrder: SessionSettings["delivery"]["groupOrder"] = settings.delivery.groupOrder,
): SessionSettings {
  return {
    ...settings,
    delivery: { ...settings.delivery, shuffleQuestions: true, shuffleOptions: true, groupOrder },
  };
}

function run(model: InstructorModel, command: SessionCommand, actor: InstructorActor): InstructorModel {
  return unwrap(applySessionCommand(model, command, actor));
}
export function step(
  model: InstructorModel,
  id: string,
  kind: typeof A.OPEN | typeof A.CLOSE | typeof A.SCHEDULE | typeof A.CANCEL | typeof A.ARCHIVE,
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
export function create(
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
function answersFor(
  model: InstructorModel,
  target: AssessmentSession,
  correct: number,
  seed: number,
  attemptId: string,
) {
  const snapshot = deliverySnapshot(model, target);
  if (!snapshot) throw new Error("Missing sample paper");
  const total = snapshot.questionRevisionIds.length;
  return snapshot.questionRevisionIds.map((revisionId, index) => {
    const payload = resolveQuestionRevision(model, revisionId)?.revision.payload;
    if (!payload) throw new Error("Missing sample question");
    const right = (index * WRONG_ANSWER_STRIDE + seed) % total < correct;
    if (payload.kind === QUESTION_KINDS.ESSAY)
      return {
        revisionId,
        selectedOptionIds: [],
        text: WRITING_EXAM.answer,
        points: null,
        manualSubmissionId: `${attemptId}:${revisionId}:submission`,
      };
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

function isoMinus(iso: string, ms: number) {
  return new Date(Date.parse(iso) - ms).toISOString();
}
function attemptRecord(attemptId: string, handedInAt: string, seed: AttemptSeed) {
  const network = { ipMasked: `${MOCK_NETWORK.PREFIX}${MOCK_NETWORK.MASK}`, ipChanged: false };
  return {
    submitKind: seed.submitKind ?? SUBMIT_KINDS.MANUAL,
    clientStart: SAMPLE_CLIENT,
    clientEnd: seed.deviceChange ? SAMPLE_OTHER_CLIENT : SAMPLE_CLIENT,
    networkStart: network,
    networkEnd: { ...network, ipChanged: seed.networkChange === true },
    integrityEvents: (seed.leaves ?? []).map((leave, index) => {
      const leftAt = isoMinus(handedInAt, leave.minutesBeforeHandIn * MS_PER_MINUTE);
      return {
        id: `${attemptId}:leave-${index + 1}`,
        kind: leave.kind,
        leftAt,
        returnedAt: new Date(Date.parse(leftAt) + leave.secondsAway * MS_PER_SECOND).toISOString(),
        secondsAway: leave.secondsAway,
      };
    }),
  };
}

/** Adds the attempts of a roster and links each to its participant row; essay answers become papers to grade. */
export function withAttempts(
  model: InstructorModel,
  id: string,
  roster: Roster,
  actor?: InstructorActor,
): InstructorModel {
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
      // Seeded papers carry the same stored order a started one would, so shuffled rounds read alike.
      ...attemptOrderFor(model, target, attemptId),
    };
    const record = plan.kind === "submitted" ? (plan.record ?? {}) : {};
    attempts.push(
      plan.kind === "submitted"
        ? {
            ...base,
            ...attemptRecord(attemptId, plan.at, record),
            state: ATTEMPT_STATES.SUBMITTED,
            startedAt: record.minutes ? isoMinus(plan.at, record.minutes * MS_PER_MINUTE) : plan.at,
            expiresAt: null,
            submittedAt: plan.at,
            answers: answersFor(model, target, plan.correct, index, attemptId),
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
  const submissions: GradingSubmission[] = attempts.flatMap((attempt) =>
    attempt.answers.flatMap((answer) =>
      answer.manualSubmissionId
        ? [
            {
              id: answer.manualSubmissionId,
              revision: 1,
              source: structuredClone(target.source),
              sessionId: target.id,
              actorId: attempt.actorId,
              learnerUserId: attempt.learnerUserId ?? "",
              learnerName: attempt.learnerName ?? "",
              cohortId: attempt.cohortId ?? "",
              assessmentId: target.assessmentId,
              questionRevisionId: answer.revisionId,
              rubricId: snapshot.rubricIds[answer.revisionId] ?? "",
              submittedAt: attempt.submittedAt ?? attempt.startedAt ?? "",
              response: answer.text,
              attachments: [],
              grades: [],
            },
          ]
        : [],
    ),
  );
  let next: InstructorModel = {
    ...model,
    assessmentAttempts: [...model.assessmentAttempts, ...attempts],
    gradingSubmissions: [...model.gradingSubmissions, ...submissions],
    assessmentSessions: model.assessmentSessions.map((item) =>
      item.id === id ? { ...item, participants: linked } : item,
    ),
  };
  // Marked through the grading command, so the sample grade is the one the grading screen records.
  for (const submission of submissions) {
    const mark = (roster[submission.learnerUserId] as Extract<Attendance, { kind: "submitted" }>).essay;
    if (!mark || !actor) continue;
    const graded = applyGradingCommand(
      next,
      {
        kind: GRADING_ACTIONS.RECORD,
        submissionId: submission.id,
        confirmed: true,
        draft: {
          expectedRevision: submission.revision,
          scores: { [STANDALONE_RUBRIC_CRITERION]: String(mark.points) },
          feedback: mark.feedback,
          reason: SAMPLE_REASON,
        },
      },
      actor,
    );
    if (!graded.ok) throw new Error(`Sample grade failed: ${graded.error}`);
    next = graded.model;
  }
  return next;
}

export function release(model: InstructorModel, id: string, actor: InstructorActor): InstructorModel {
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
      formerMembers: [],
      invitations: [],
    },
  };
}

function readingClass(owner: SampleOwner): TeachingCohort {
  return {
    id: STORY_IDS.CLASS_READING,
    name: "Saturday reading club",
    scope: INSTRUCTOR_SCOPES.PERSONAL,
    instructorId: owner.id,
    instructorName: owner.name,
    revision: 1,
    members: READING_MEMBERS.map((member) => ({ ...member })),
    personal: {
      description: "Saturday morning group: reading, grammar and short quizzes.",
      archived: false,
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
    teachingCohorts: [...base.teachingCohorts, eveningClass(owner), readingClass(owner)],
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

  // The student chain: Minh Anh has work to do, a result with feedback, and a missed round behind her.
  const writing = withWritingExam(model, STORY_IDS.GRAMMAR_BANK, actor);
  model = writing.model;
  const unitCheck = create(
    model,
    writing.source,
    STORY_IDS.CLASS_FOUNDATIONS,
    shuffledSettings(
      settingsFor("English writing · unit check", SESSION_MODES.EXAM, {
        opensAt: "2026-11-25T01:00:00Z",
        closesAt: "2026-11-25T03:00:00Z",
      }),
    ),
    actor,
  );
  model = step(unitCheck.model, unitCheck.id, A.OPEN, actor);
  model = withAttempts(
    model,
    unitCheck.id,
    {
      "1002": {
        kind: "submitted",
        correct: 2,
        at: "2026-11-25T01:45:00Z",
        essay: {
          points: 8,
          feedback: 'Clear plan and good time words. Check the verb after "will": it stays in its base form.',
        },
      },
      "1004": {
        kind: "submitted",
        correct: 1,
        at: "2026-11-25T01:50:00Z",
        essay: { points: 6, feedback: "Good ideas. Add one more time expression." },
      },
      "1005": {
        kind: "submitted",
        correct: 2,
        at: "2026-11-25T01:55:00Z",
        essay: { points: 9, feedback: "Well organised and easy to follow." },
      },
    },
    actor,
  );
  model = release(step(model, unitCheck.id, A.CLOSE, actor), unitCheck.id, actor);
  const weekly = create(
    model,
    writing.source,
    STORY_IDS.CLASS_FOUNDATIONS,
    {
      ...settingsFor("English writing · weekly task", SESSION_MODES.HOMEWORK, {
        opensAt: "2026-12-01T01:00:00Z",
        closesAt: "2026-12-20T15:00:00Z",
        dueAt: "2026-12-18T15:00:00Z",
      }),
      // The one open round that shows the exam page's rules: a timer, full screen, and a leave limit.
      durationMinutes: 45,
      requireFullScreen: true,
      autoSubmitAfterLeaves: SESSION_DEFAULTS.LEAVES,
    },
    actor,
  );
  model = step(weekly.model, weekly.id, A.OPEN, actor);
  model = withAttempts(
    model,
    weekly.id,
    { "1004": { kind: "submitted", correct: 2, at: "2026-12-02T09:30:00Z" } },
    actor,
  );
  return addReadingClubRounds(model, web.source, grammar.source, actor);
}

/** Shortly before "now", so the bell shows an exam reminder next to the one for the video lesson. */
const QUIZ_REMINDED_AT = "2026-12-03T01:10:00Z";
const QUIZ_REMINDER_TEXT = "Các em nhớ làm bài kiểm tra thứ Bảy nhé, cô sẽ chữa bài ngay sau hạn nộp.";

// Minh Anh's second class: a released result, a quiz still to do and a test on the calendar.
function addReadingClubRounds(
  base: InstructorModel,
  web: AssessmentSource,
  grammar: AssessmentSource,
  actor: InstructorActor,
): InstructorModel {
  const check = create(
    base,
    web,
    STORY_IDS.CLASS_READING,
    settingsFor("Web fundamentals · reading check", SESSION_MODES.EXAM, {
      opensAt: "2026-11-21T02:00:00Z",
      closesAt: "2026-11-21T04:00:00Z",
      // Minh Anh and two classmates hand in after this, so both sides show a late paper.
      dueAt: "2026-11-21T03:00:00Z",
      lateSubmission: SESSION_LATE_POLICIES.UNTIL_CLOSE,
    }),
    actor,
  );
  let model = step(check.model, check.id, A.OPEN, actor);
  model = withAttempts(model, check.id, {
    "1002": { kind: "submitted", correct: 12, at: "2026-11-21T03:10:00Z" },
    "1021": { kind: "submitted", correct: 10, at: "2026-11-21T02:55:00Z" },
    "1025": { kind: "submitted", correct: 15, at: "2026-11-21T03:05:00Z" },
    "1026": { kind: "submitted", correct: 7, at: "2026-11-21T03:20:00Z" },
    "1027": { kind: "absent" },
  });
  model = release(step(model, check.id, A.CLOSE, actor), check.id, actor);

  const quiz = create(
    model,
    grammar,
    STORY_IDS.CLASS_READING,
    shuffledSettings(
      settingsFor("English grammar · Saturday quiz", SESSION_MODES.HOMEWORK, {
        opensAt: "2026-12-01T01:00:00Z",
        closesAt: "2026-12-12T15:00:00Z",
        dueAt: "2026-12-11T15:00:00Z",
      }),
    ),
    actor,
  );
  model = step(quiz.model, quiz.id, A.OPEN, actor);
  model = withAttempts(model, quiz.id, {
    "1021": { kind: "submitted", correct: 7, at: "2026-12-02T03:15:00Z" },
    "1025": { kind: "submitted", correct: 9, at: "2026-12-02T04:40:00Z" },
  });
  model = run(
    model,
    {
      sessionId: quiz.id,
      expectedRevision: session(model, quiz.id).revision,
      reason: "",
      confirmed: true,
      kind: A.REMIND,
      studentIds: ["1002", "1026", "1027"],
      text: QUIZ_REMINDER_TEXT,
    },
    { ...actor, now: QUIZ_REMINDED_AT },
  );

  const term = create(
    model,
    grammar,
    STORY_IDS.CLASS_READING,
    settingsFor("English grammar · term test", SESSION_MODES.EXAM, {
      opensAt: "2026-12-13T02:00:00Z",
      closesAt: "2026-12-13T04:00:00Z",
    }),
    actor,
  );
  model = step(term.model, term.id, A.SCHEDULE, actor);

  // The grouped paper: three passages, shuffled with every group free to move. Minh Anh has not
  // started it; Hana Kim's released hand-in lets the teacher's paper show the original numbers.
  const passages = withReadingExam(model, STORY_IDS.GRAMMAR_BANK, actor);
  const reading = create(
    passages.model,
    passages.source,
    STORY_IDS.CLASS_READING,
    shuffledSettings(
      settingsFor("English reading · passages", SESSION_MODES.HOMEWORK, {
        opensAt: "2026-12-01T01:00:00Z",
        closesAt: "2026-12-30T15:00:00Z",
        dueAt: "2026-12-28T15:00:00Z",
      }),
      SESSION_GROUP_ORDER.ALL,
    ),
    actor,
  );
  model = step(reading.model, reading.id, A.OPEN, actor);
  model = withAttempts(model, reading.id, {
    "1021": { kind: "submitted", correct: 6, at: "2026-12-02T03:30:00Z" },
  });
  return release(model, reading.id, actor);
}
