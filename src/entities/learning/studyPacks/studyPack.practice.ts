import { releasePracticeResult } from "../assessment/assessmentPractice.preview";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import {
  defaultSessionSettings,
  sessionModePreset,
} from "@/entities/instructor/sessions/assessmentSession.defaults";
import { SESSION_MODES, SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { ASSESSMENT_SOURCE_KINDS } from "../assessment/assessmentDefinition.constants";
import { applyAssessmentRuntime } from "../assessment/assessmentRuntime.preview";
import { RUNTIME_ACTIONS } from "../assessment/assessmentRuntime.constants";
import type { PackActor, PackCommand, PackSources, PackResult } from "./studyPack.types";
import { PACK_ACTIONS as A, PACK_ERRORS as E, PACK_IDS } from "./studyPack.constants";
import { resolvePackAccess, activeShareRevision } from "./studyPack.selectors";
import { applyStudyPack } from "./studyPack.preview";
import { packQuestionIds, resolvePackItem } from "./studyPack.sources";
export function startPackPractice(
  model: InstructorModel,
  command: Extract<PackCommand, { kind: typeof A.PRACTICE }>,
  actor: PackActor,
  sources: PackSources,
): PackResult {
  if (!actor.available) return { ok: false, error: E.ACCESS };
  const access = resolvePackAccess(model, actor, command.packId, command.revisionId, command.token);
  if (
    !access ||
    (actor.guest && !command.sample) ||
    access.revision.items.some((i) => !resolvePackItem(model, i, sources))
  )
    return { ok: false, error: E.REVOKED };
  const ids = packQuestionIds(model, access.pack, access.revision.id, command.sample);
  if (!ids.length) return { ok: false, error: E.SOURCE };
  const id = `${PACK_IDS.SESSION}${access.pack.id}:${access.revision.id}:${actor.userId}:${command.sample}`;
  let session = model.assessmentSessions.find((s) => s.id === id);
  let next = model;
  if (!session) {
    session = {
      id,
      source: {
        kind: ASSESSMENT_SOURCE_KINDS.PACK,
        assessmentId: `${access.revision.id}:practice`,
        packId: access.pack.id,
        revisionId: access.revision.id,
        sample: command.sample,
        shareId: access.share?.id,
      },
      assessmentId: `${access.revision.id}:practice`,
      revision: 1,
      policyRevision: 1,
      state: SESSION_STATES.OPEN,
      publishedAt: actor.now,
      settings: {
        ...defaultSessionSettings(access.revision.title),
        ...sessionModePreset(SESSION_MODES.PRACTICE),
        maxAttempts: actor.guest ? 1 : null,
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
    next = { ...model, assessmentSessions: [...model.assessmentSessions, session] };
  }
  const result = applyAssessmentRuntime(
    next,
    { kind: RUNTIME_ACTIONS.START, sessionId: session.id, expectedSessionRevision: session.revision },
    actor,
  );
  return result.ok
    ? { ok: true, model: result.model, sessionId: session.id, attemptId: result.attemptId }
    : { ok: false, error: E.ACCESS };
}
export function claimGuestPractice(
  model: InstructorModel,
  command: Extract<PackCommand, { kind: typeof A.CLAIM }>,
  actor: PackActor,
  sources: PackSources,
): PackResult {
  if (actor.guest || !actor.available) return { ok: false, error: E.ACCESS };
  const claim = command.claim,
    signature = JSON.stringify([claim.token, claim.revisionId, claim.responses]);
  const receipt = model.packClaims.find((r) => r.claimId === claim.claimId);
  if (receipt)
    return receipt.ownerId === actor.userId && receipt.signature === signature
      ? {
          ok: true,
          model,
          attemptId: receipt.attemptId,
          sessionId: model.assessmentSessions.find((s) =>
            s.participants.some((p) => p.attemptIds?.includes(receipt.attemptId)),
          )?.id,
        }
      : { ok: false, error: E.CONFLICT };
  const access = activeShareRevision(model, claim.token);
  if (!access || access.revision.id !== claim.revisionId) return { ok: false, error: E.REVOKED };
  const started = startPackPractice(
    model,
    {
      kind: A.PRACTICE,
      packId: access.pack.id,
      revisionId: access.revision.id,
      token: claim.token,
      sample: true,
    },
    actor,
    sources,
  );
  if (!started.ok || !started.sessionId || !started.attemptId) return started;
  const attempt = started.model.assessmentAttempts.find((a) => a.id === started.attemptId);
  if (!attempt) return { ok: false, error: E.CLAIM };
  const submitted = applyAssessmentRuntime(
    started.model,
    {
      kind: RUNTIME_ACTIONS.SUBMIT,
      sessionId: started.sessionId,
      attemptId: attempt.id,
      expectedRevision: attempt.revision ?? 1,
      responses: claim.responses,
    },
    actor,
  );
  if (!submitted.ok) return { ok: false, error: E.CLAIM };
  const saved = applyStudyPack(submitted.model, { kind: A.SAVE_SHARED, token: claim.token }, actor, sources);
  if (!saved.ok) return saved;
  const released = releasePracticeResult(saved.model, started.sessionId, actor);
  return {
    ok: true,
    attemptId: attempt.id,
    sessionId: started.sessionId,
    model: {
      ...released,
      packClaims: [
        ...released.packClaims,
        { claimId: claim.claimId, ownerId: actor.userId, signature, attemptId: attempt.id },
      ],
    },
  };
}
