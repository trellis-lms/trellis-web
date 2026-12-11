import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import {
  defaultSessionSettings,
  sessionModePreset,
} from "@/entities/instructor/sessions/assessmentSession.defaults";
import { SESSION_MODES, SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { applyAssessmentRuntime } from "./assessmentRuntime.preview";
import { RUNTIME_ACTIONS } from "./assessmentRuntime.constants";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { scoreUnits } from "./scoring";
import type { PersonalPracticeSource } from "../personalization/examPrep.types";
import type { RuntimeActor } from "./assessmentRuntime.types";
/** Goals and optional practice modes create deliveries through this same canonical attempt boundary. */
export function startPersonalPractice(
  model: InstructorModel,
  source: Omit<PersonalPracticeSource, "pointUnits">,
  id: string,
  title: string,
  duration: number | null,
  actor: RuntimeActor,
  maxAttempts: number | null = null,
) {
  const pointUnits = Object.fromEntries(
    source.questionRevisionIds.map((revisionId) => {
      const p = resolveQuestionRevision(model, revisionId)?.revision.payload;
      return [revisionId, p?.kind === QUESTION_KINDS.ESSAY ? 0 : (scoreUnits(p?.points ?? 0) ?? 0)];
    }),
  );
  const session: AssessmentSession = {
    id,
    source: { ...source, pointUnits },
    assessmentId: source.assessmentId,
    revision: 1,
    policyRevision: 1,
    publishedAt: actor.now,
    state: SESSION_STATES.OPEN,
    settings: {
      ...defaultSessionSettings(title),
      ...sessionModePreset(SESSION_MODES.PRACTICE),
      durationMinutes: duration,
      maxAttempts,
    },
    participants: [
      {
        learnerId: actor.userId,
        userId: actor.userId,
        name: actor.name,
        cohortId: "",
        restricted: false,
        invalidated: false,
        started: false,
        attemptId: null,
        attemptIds: [],
        alias: "",
        aliasHistory: [],
      },
    ],
    releases: [],
    receipts: [],
  };
  return applyAssessmentRuntime(
    { ...model, assessmentSessions: [...model.assessmentSessions, session] },
    { kind: RUNTIME_ACTIONS.START, sessionId: id, expectedSessionRevision: 1 },
    actor,
  );
}
