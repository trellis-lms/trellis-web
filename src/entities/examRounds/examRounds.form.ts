import type { RichDocument } from "@/ui/editor/richText.types";
import { STATEMENT_SCORING, type StatementScoring } from "@/entities/learning/assessment/scoring.constants";
import { toApiDateTime } from "@/shared/lib/apiDateTime";
import {
  DEFAULT_LEAVE_LIMIT,
  LATE_POLICIES,
  MODE_PRESETS,
  RELEASE_RULES,
  ROUND_AUDIENCES,
  ROUND_LIMITS,
  ROUND_MODES,
  type RoundField,
  type ViolationCode,
} from "./examRounds.constants";
import type {
  RoundAudience,
  RoundLatePolicy,
  RoundMode,
  RoundReleaseRules,
  RoundSettings,
  RoundSettingsRequest,
} from "./examRounds.types";

/**
 * What the form holds. Times stay as the instants the server sent (or `toApiDateTime` of what was
 * typed), so an untouched time goes back exactly and a locked one is not read as changed.
 */
export type RoundForm = {
  name: string;
  mode: RoundMode;
  audience: RoundAudience;
  classIds: string[];
  studentIds: string[];
  opensAt: string;
  closesAt: string;
  dueAt: string;
  latePolicy: RoundLatePolicy;
  durationMinutes: number | null;
  maxAttempts: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  requireFullScreen: boolean;
  leaveLimit: number | null;
  release: Required<RoundReleaseRules>;
  threshold: number;
  hideIncorrectAnswers: boolean;
  releaseAtHandIn: boolean;
  statementScoring: StatementScoring;
  instructions: RichDocument;
  notice: RichDocument;
  paperHeader: string;
};

const emptyDocument = (): RichDocument => ({ type: "doc", content: [] });

export function modePreset(mode: RoundMode) {
  const preset = MODE_PRESETS[mode];
  return {
    mode,
    durationMinutes: preset.durationMinutes,
    maxAttempts: preset.maxAttempts,
    releaseAtHandIn: preset.releaseAtHandIn,
    release: {
      score: RELEASE_RULES.FINAL,
      responses: preset.release,
      answers: preset.release,
      explanations: preset.release,
    },
  };
}

export function emptyRoundForm(name: string, classIds: string[]): RoundForm {
  return {
    name,
    audience: ROUND_AUDIENCES.CLASSES,
    classIds,
    studentIds: [],
    opensAt: "",
    closesAt: "",
    dueAt: "",
    latePolicy: LATE_POLICIES.REJECT,
    ...modePreset(ROUND_MODES.EXAM),
    shuffleQuestions: false,
    shuffleOptions: false,
    requireFullScreen: false,
    leaveLimit: null,
    threshold: 0,
    hideIncorrectAnswers: false,
    statementScoring: STATEMENT_SCORING.ALL_OR_NOTHING,
    instructions: emptyDocument(),
    notice: emptyDocument(),
    paperHeader: "",
  };
}

export function formOfSettings(settings: RoundSettings): RoundForm {
  return {
    name: settings.name,
    mode: settings.mode,
    audience: settings.audience,
    classIds: settings.classIds,
    studentIds: settings.studentIds,
    opensAt: settings.opensAt ?? "",
    closesAt: settings.closesAt ?? "",
    dueAt: settings.dueAt ?? "",
    latePolicy: settings.latePolicy,
    durationMinutes: settings.durationMinutes ?? null,
    maxAttempts: settings.maxAttempts ?? null,
    shuffleQuestions: settings.shuffleQuestions ?? false,
    shuffleOptions: settings.shuffleOptions ?? false,
    requireFullScreen: settings.requireFullScreen ?? false,
    leaveLimit: settings.leaveLimit ?? null,
    release: {
      score: settings.release.score ?? RELEASE_RULES.NEVER,
      responses: settings.release.responses ?? RELEASE_RULES.NEVER,
      answers: settings.release.answers ?? RELEASE_RULES.NEVER,
      explanations: settings.release.explanations ?? RELEASE_RULES.NEVER,
    },
    threshold: settings.threshold,
    hideIncorrectAnswers: settings.hideIncorrectAnswers ?? false,
    releaseAtHandIn: settings.releaseAtHandIn ?? false,
    statementScoring: settings.statementScoring,
    instructions: settings.instructions as unknown as RichDocument,
    notice: settings.notice as unknown as RichDocument,
    paperHeader: settings.paperHeader ?? "",
  };
}

export const leaveLimitFor = (enabled: boolean) => (enabled ? DEFAULT_LEAVE_LIMIT : null);

/**
 * The server takes both ends of the window or neither. A closing time with no opening time means
 * "open now", so the opening time is now. A round already open with no times is the exception: it
 * takes a closing time alone, and its opening becomes the moment it was given.
 */
export function requestOfForm(
  form: RoundForm,
  now: Date = new Date(),
  isOpenWithoutTimes = false,
): RoundSettingsRequest {
  return {
    name: form.name.trim(),
    mode: form.mode,
    audience: form.audience,
    classIds: form.audience === ROUND_AUDIENCES.CLASSES ? form.classIds : [],
    studentIds: form.audience === ROUND_AUDIENCES.STUDENTS ? form.studentIds : [],
    opensAt: isOpenWithoutTimes
      ? undefined
      : form.opensAt || (form.closesAt ? toApiDateTime(now) : undefined),
    closesAt: form.closesAt || undefined,
    dueAt: form.dueAt || undefined,
    latePolicy: form.latePolicy,
    durationMinutes: form.durationMinutes ?? undefined,
    maxAttempts: form.maxAttempts ?? undefined,
    shuffleQuestions: form.shuffleQuestions,
    shuffleOptions: form.shuffleOptions,
    requireFullScreen: form.requireFullScreen,
    leaveLimit: form.leaveLimit ?? undefined,
    release: form.release,
    threshold: form.threshold,
    hideIncorrectAnswers: form.hideIncorrectAnswers,
    releaseAtHandIn: form.releaseAtHandIn,
    statementScoring: form.statementScoring,
    instructions: form.instructions as unknown as RoundSettingsRequest["instructions"],
    notice: form.notice as unknown as RoundSettingsRequest["notice"],
    paperHeader: form.paperHeader.trim() || undefined,
  };
}

export type FormProblems = Partial<Record<RoundField, ViolationCode>>;

const outside = (value: number | null, max: number) =>
  value !== null && (!Number.isInteger(value) || value < 1 || value > max);

/** The checks a teacher can fix before sending; the server repeats all of them. */
export function problemsOf(
  form: RoundForm,
  totalPoints: number,
  now: Date = new Date(),
  isOpenWithoutTimes = false,
): FormProblems {
  const request = requestOfForm(form, now, isOpenWithoutTimes);
  const problems: FormProblems = {};
  if (!request.name) problems.name = "REQUIRED";
  else if ([...request.name].length > ROUND_LIMITS.NAME) problems.name = "TOO_LONG";
  if (form.audience === ROUND_AUDIENCES.CLASSES && !form.classIds.length) problems.classIds = "REQUIRED";
  if (form.audience === ROUND_AUDIENCES.STUDENTS && !form.studentIds.length) problems.studentIds = "REQUIRED";
  if (request.opensAt && !request.closesAt) problems.closesAt = "REQUIRED";
  if (request.opensAt && request.closesAt && Date.parse(request.closesAt) <= Date.parse(request.opensAt))
    problems.closesAt = "WINDOW";
  if (isOpenWithoutTimes && request.closesAt && Date.parse(request.closesAt) <= now.getTime())
    problems.closesAt = "WINDOW";
  if (
    request.dueAt &&
    (!request.closesAt ||
      Date.parse(request.dueAt) > Date.parse(request.closesAt) ||
      (request.opensAt && Date.parse(request.dueAt) <= Date.parse(request.opensAt)))
  )
    problems.dueAt = "WINDOW";
  if (outside(form.durationMinutes, ROUND_LIMITS.DURATION)) problems.durationMinutes = "RANGE";
  if (outside(form.maxAttempts, ROUND_LIMITS.ATTEMPTS)) problems.maxAttempts = "RANGE";
  if (outside(form.leaveLimit, ROUND_LIMITS.LEAVES)) problems.leaveLimit = "RANGE";
  if (form.threshold < 0 || form.threshold > totalPoints) problems.threshold = "RANGE";
  if ([...form.paperHeader.trim()].length > ROUND_LIMITS.PAPER_HEADER) problems.paperHeader = "TOO_LONG";
  return problems;
}
