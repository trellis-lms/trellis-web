import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { startPersonalPractice } from "../assessment/personalPractice.preview";
import { sealPrepItems } from "../personalization/examPrep.sources";
import { PREP_PURPOSES } from "../personalization/examPrep.constants";
import {
  PRACTICE_MODE_ACTIONS as A,
  PRACTICE_MODES as M,
  PRACTICE_MODE_ERRORS as E,
  PRACTICE_MODE_LIMITS as L,
  PRACTICE_MODE_IDS as I,
  PRACTICE_MILESTONES as K,
} from "./practiceMode.constants";
import { modeItems, recoveryIsDelayed, practiceMilestonesFor } from "./practiceMode.selectors";
import type { PracticeModeCommand, PracticeModeInput, PracticeModeResult } from "./practiceMode.types";
export function applyPracticeMode(
  model: InstructorModel,
  command: PracticeModeCommand,
  input: PracticeModeInput,
): PracticeModeResult {
  const { actor } = input,
    fail = (error: (typeof E)[keyof typeof E], available?: number): PracticeModeResult => ({
      model,
      outcome: { ok: false, error, ...(available !== undefined ? { available } : {}) },
    });
  if (!actor.available || actor.guest || !actor.userId || !Number.isFinite(Date.parse(actor.now)))
    return fail(E.ACCESS);
  const preferences = model.practiceGamePreferences[actor.userId] ?? {
    revision: 0,
    enabled: false,
    xpEnabled: false,
  };
  if (command.kind === A.PREFERENCES) {
    if (command.expectedRevision !== preferences.revision) return fail(E.STALE);
    if (typeof command.enabled !== "boolean" || typeof command.xpEnabled !== "boolean")
      return fail(E.REQUIRED);
    return {
      model: {
        ...model,
        practiceGamePreferences: {
          ...model.practiceGamePreferences,
          [actor.userId]: {
            revision: preferences.revision + 1,
            enabled: command.enabled,
            xpEnabled: command.xpEnabled,
          },
        },
      },
      outcome: { ok: true },
    };
  }
  if (command.kind === A.AWARD) {
    if (!preferences.enabled) return fail(E.PREFERENCES);
    const old = model.practiceMilestones.find(
      (a) => a.ownerId === actor.userId && a.kind === command.milestone,
    );
    if (old) return { model, outcome: { ok: true, duplicate: true } };
    if (!practiceMilestonesFor(model, command.attemptId, input).includes(command.milestone))
      return fail(E.EVIDENCE);
    const award = {
      id: I.AWARD + actor.userId + ":" + command.milestone,
      ownerId: actor.userId,
      kind: command.milestone,
      attemptId: command.attemptId,
      at: actor.now,
      xp: preferences.xpEnabled ? (command.milestone === K.INDEPENDENT ? L.XP_INDEPENDENT : L.XP_DELAYED) : 0,
    };
    return {
      model: { ...model, practiceMilestones: [...model.practiceMilestones, award] },
      outcome: { ok: true },
    };
  }
  if (
    !Object.values(M).includes(command.mode) ||
    !command.requestId.trim() ||
    command.requestId.length > L.REQUEST_ID ||
    !Number.isInteger(command.count) ||
    command.count < 1 ||
    command.count > L.ITEMS ||
    (command.mode === M.TIMED &&
      (!Number.isInteger(command.minutes) || command.minutes < 1 || command.minutes > L.MINUTES))
  )
    return fail(E.REQUIRED);
  const id = I.SESSION + actor.userId + ":" + command.requestId,
    signature = JSON.stringify([
      command.source,
      command.mode,
      command.count,
      command.mode === M.TIMED ? command.minutes : null,
    ]);
  const existing = model.assessmentSessions.find((s) => s.id === id);
  if (existing)
    return existing.practiceGame?.signature === signature &&
      existing.source.kind === "personalPractice" &&
      existing.source.ownerId === actor.userId
      ? { model, outcome: { ok: true, sessionId: id, duplicate: true } }
      : fail(E.STALE);
  if (
    model.assessmentSessions.filter(
      (s) => s.practiceGame && s.source.kind === "personalPractice" && s.source.ownerId === actor.userId,
    ).length >= L.RUNS
  )
    return fail(E.LIMIT);
  const items = modeItems(model, command.source, command.mode, input),
    selected = items.slice(0, command.count);
  if (selected.length < command.count) return fail(E.COUNT, items.length);
  const purpose =
    command.mode === M.RECOVERY
      ? recoveryIsDelayed(selected, actor.now)
        ? PREP_PURPOSES.DELAYED
        : PREP_PURPOSES.RETRY
      : command.mode === M.TIMED
        ? PREP_PURPOSES.TIMED
        : PREP_PURPOSES.MASTERY;
  const started = startPersonalPractice(
    sealPrepItems(
      model,
      selected.map((i) => ({ kind: "question", revisionId: i.revisionId })),
    ),
    {
      kind: "personalPractice",
      assessmentId: id + ":assessment",
      ownerId: actor.userId,
      origin: structuredClone(command.source),
      questionRevisionIds: selected.map((i) => i.revisionId),
      purpose,
    },
    id,
    command.source.kind === "bank"
      ? (model.questionBanks.find((b) => command.source.kind === "bank" && b.id === command.source.bankId)
          ?.name ?? "")
      : (model.studyPacks
          .find((p) => command.source.kind === "pack" && p.id === command.source.packId)
          ?.versions.find((v) => command.source.kind === "pack" && v.id === command.source.revisionId)
          ?.title ?? ""),
    command.mode === M.TIMED ? command.minutes : null,
    actor,
    1,
  );
  if (!started.ok) return fail(E.SOURCE);
  return {
    model: {
      ...started.model,
      assessmentSessions: started.model.assessmentSessions.map((s) =>
        s.id === id ? { ...s, practiceGame: { mode: command.mode, signature, createdAt: actor.now } } : s,
      ),
    },
    outcome: { ok: true, sessionId: id },
  };
}
