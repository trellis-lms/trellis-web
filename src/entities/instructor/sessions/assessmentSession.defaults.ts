import {
  SESSION_LATE_POLICIES,
  SESSION_ASSISTANCE,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import { STATEMENT_SCORING } from "@/entities/learning/assessment/scoring.constants";
import { richTextFromPlain } from "@/ui/editor/richText.document";
import {
  SESSION_DEFAULTS as DEFAULTS,
  SESSION_MODES as M,
  SESSION_AUDIENCES as AU,
  SESSION_DISCLOSURES as D,
  SESSION_PROCTORING as PR,
  SESSION_GROUP_ORDER as GO,
  SESSION_KEYBOARDS as KB,
} from "./assessmentSession.constants";
import type { SessionDelivery, SessionSettings } from "./assessmentSession.types";
export function defaultSessionDelivery(): SessionDelivery {
  return {
    computerLab: false,
    password: "",
    proctoring: PR.OFF,
    identityFields: [],
    appOnly: false,
    shuffleQuestions: false,
    shuffleOptions: false,
    groupOrder: GO.KEEP,
    hideGroupTitles: false,
    restartNumbering: false,
    keyboards: [KB.BASIC],
    hideAttemptCount: false,
  };
}
export function sessionModePreset(
  mode: SessionSettings["mode"],
): Pick<SessionSettings, "mode" | "durationMinutes" | "maxAttempts" | "disclosure" | "releaseAtHandIn"> {
  const practice = mode !== M.EXAM;
  return {
    mode,
    durationMinutes: practice ? null : DEFAULTS.DURATION,
    maxAttempts: mode === M.PRACTICE ? null : DEFAULTS.ATTEMPTS,
    releaseAtHandIn: mode === M.PRACTICE,
    disclosure: {
      score: D.FINAL,
      responses: practice ? D.FINAL : D.CLOSED,
      answers: practice ? D.FINAL : D.CLOSED,
      explanations: practice ? D.FINAL : D.CLOSED,
    },
  };
}
export function defaultSessionSettings(name: string): SessionSettings {
  return {
    name,
    mode: M.EXAM,
    purpose: "",
    instructions: richTextFromPlain(""),
    notice: richTextFromPlain(""),
    paperHeader: "",
    dueAt: "",
    lateSubmission: SESSION_LATE_POLICIES.REJECT,
    assistance: SESSION_ASSISTANCE.DISABLED,
    opensAt: "",
    closesAt: "",
    durationMinutes: DEFAULTS.DURATION,
    maxAttempts: DEFAULTS.ATTEMPTS,
    audience: AU.ALL,
    audienceIds: [],
    disclosure: { score: D.FINAL, responses: D.CLOSED, answers: D.CLOSED, explanations: D.CLOSED },
    threshold: DEFAULTS.THRESHOLD,
    hideIncorrectAnswers: false,
    releaseAtHandIn: false,
    statementScoring: STATEMENT_SCORING.ALL_OR_NOTHING,
    requireFullScreen: false,
    autoSubmitAfterLeaves: null,
    delivery: defaultSessionDelivery(),
  };
}
