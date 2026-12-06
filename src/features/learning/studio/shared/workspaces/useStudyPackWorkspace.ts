"use client";
import { useSyncExternalStore } from "react";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type {
  StudyPackContextValue,
  PackOutcome,
} from "@/features/learning/shared/studyPacks/StudyPackContext";
import type {
  PackActor,
  PackSources,
  PackCommand,
  PackResult,
} from "@/entities/learning/studyPacks/studyPack.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import {
  PACK_ACTIONS as A,
  PACK_ERRORS as E,
  PACK_IDS,
  PACK_ITEM_KINDS as K,
} from "@/entities/learning/studyPacks/studyPack.constants";
import {
  activeShareRevision,
  packView,
  sharedPackView,
} from "@/entities/learning/studyPacks/studyPack.selectors";
import { packItemKey, questionShareable } from "@/entities/learning/studyPacks/studyPack.sources";
import { exportPackShare, hydratePackShare } from "@/entities/learning/studyPacks/studyPack.transport";
import { assessmentRuntimeWorkspace } from "./useConnectedAssessmentWorkspace";
import {
  subscribePackCache,
  packCacheRevision,
  packCacheServerRevision,
  readCachedShare,
  writeCachedShares,
  cachedShareSources,
  saveGuestClaim,
  readGuestClaim,
  clearGuestClaim,
} from "@/features/learning/shared/studyPacks/studyPackShareCache";
export function useStudyPackWorkspace(
  store: InstructorPreviewStore,
  actorFor: (area: ContentArea) => PackActor,
  learnerSources: () => PackSources,
  learnerGeneration: () => number,
  workbookNow?: () => string,
) {
  useSyncExternalStore(subscribePackCache, packCacheRevision, packCacheServerRevision);
  const sources = (): PackSources => ({ ...learnerSources(), sharedRecall: cachedShareSources() });
  const generation = (area: ContentArea) =>
    `${store.getGeneration()}:${area === CONTENT_AREAS.LEARNING ? learnerGeneration() : 0}:${packCacheRevision()}`;
  function rights(model: InstructorModel): InstructorModel {
    return {
      ...model,
      packShares: model.packShares.map((share) =>
        share.token !== PACK_IDS.SAMPLE_SHARE &&
        (!readCachedShare(share.token) || readCachedShare(share.token)?.revoked)
          ? { ...share, revoked: true }
          : share,
      ),
    };
  }
  function forToken(model: InstructorModel, token: string) {
    if (token === PACK_IDS.SAMPLE_SHARE) return rights(model);
    const envelope = readCachedShare(token);
    return envelope ? hydratePackShare(rights(model), envelope) : null;
  }
  function sync(before: InstructorModel, next: InstructorModel) {
    const tokens = next.packShares
      .filter(
        (s) =>
          !s.revoked &&
          next.studyPacks.some(
            (p) => p.id === s.packId && p.ownerId !== PACK_IDS.PUBLIC_OWNER && !p.archived,
          ),
      )
      .map((s) => s.token);
    const envelopes = tokens.flatMap((token) => {
      const e = exportPackShare(next, token, sources());
      return e ? [e] : [];
    });
    const revoked = next.packShares
      .filter((s) => s.revoked && !before.packShares.find((old) => old.id === s.id)?.revoked)
      .map((s) => s.token);
    if (envelopes.length || revoked.length) writeCachedShares(envelopes, revoked);
  }
  function commit(result: PackResult, before: InstructorModel): PackOutcome {
    if (!result.ok) return result;
    try {
      sync(before, result.model);
    } catch {
      return { ok: false, error: E.STORAGE };
    }
    store.commit(result.model);
    return {
      ok: true,
      ...(result.packId ? { packId: result.packId } : {}),
      ...(result.shareId ? { shareId: result.shareId } : {}),
      ...(result.sessionId ? { sessionId: result.sessionId } : {}),
      ...(result.attemptId ? { attemptId: result.attemptId } : {}),
    };
  }
  const guestActor = (guestId: string): PackActor => ({
    userId: guestId,
    name: "Guest",
    available: true,
    guest: true,
    now: store.getNow(),
  });
  async function run(
    command: PackCommand,
    expected: string,
    area: ContentArea,
    override?: PackActor,
  ): Promise<PackOutcome> {
    const { applyStudyPack } = await import("@/entities/learning/studyPacks/studyPack.preview");
    const { startPackPractice, claimGuestPractice } =
      await import("@/entities/learning/studyPacks/studyPack.practice");
    if (generation(area) !== expected) return { ok: false, error: E.STALE };
    const before = store.getModel(),
      actor = override ?? actorFor(area);
    const token =
      command.kind === A.SHARE
        ? undefined
        : "token" in command
          ? command.token
          : command.kind === A.CLAIM
            ? command.claim.token
            : undefined;
    const model = token ? forToken(before, token) : rights(before);
    if (!model) return { ok: false, error: E.REVOKED };
    const result =
      command.kind === A.PRACTICE
        ? startPackPractice(model, command, actor, sources())
        : command.kind === A.CLAIM
          ? claimGuestPractice(model, command, actor, sources())
          : applyStudyPack(model, command, actor, sources());
    return commit(result, before);
  }
  const api: StudyPackContextValue = {
    generation,
    actor: actorFor,
    owned: (area) =>
      store.model.studyPacks.filter((p) => p.ownerId === actorFor(area).userId && !actorFor(area).guest),
    saved: (area) => store.model.savedPacks.filter((s) => s.ownerId === actorFor(area).userId),
    shares: (packId, area) =>
      store.model.studyPacks.some((p) => p.id === packId && p.ownerId === actorFor(area).userId)
        ? store.model.packShares.filter((s) => s.packId === packId)
        : [],
    resources: (area) =>
      store.model.learningDocuments.filter(
        (d) => d.context?.ownerId === actorFor(area).userId && !actorFor(area).guest,
      ),
    savedView: (id, area) => {
      const saved = store.model.savedPacks.find((s) => s.id === id && s.ownerId === actorFor(area).userId),
        share = saved && store.model.packShares.find((s) => s.id === saved.shareId);
      if (!share) return null;
      const model = forToken(store.model, share.token),
        view = model && sharedPackView(model, share.token, actorFor(area), sources());
      return view ? { view, token: share.token } : null;
    },
    workbookPractice: async (id, revisionId, token, area) => {
      const { applyWorkbook } = await import("@/entities/learning/workbooks/workbook.preview");
      const actor = actorFor(area),
        before = store.getModel(),
        model = token ? forToken(before, token) : rights(before);
      if (!model) return { ok: false, error: E.REVOKED };
      const result = applyWorkbook(
        model,
        { kind: "practiceWorkbook", workbookId: id, revisionId, token },
        {
          actor: { ...actor, now: workbookNow?.() ?? actor.now, persona: "personal", outcome: "success" },
          sources: sources(),
        },
      );
      if (!result.outcome.ok) return { ok: false, error: E.ACCESS };
      store.commit(result.model);
      return { ok: true, sessionId: result.outcome.sessionId };
    },
    candidates: (area) => {
      const actor = actorFor(area),
        model = store.model;
      return [
        ...model.workbooks
          .filter((w) => !w.archived && w.ownerId === actor.userId)
          .flatMap((w) =>
            w.versions.map((v) => ({
              item: { kind: K.WORKBOOK, workbookId: w.id, revisionId: v.id },
              title: v.title,
              version: v.number,
              key: packItemKey({ kind: K.WORKBOOK, workbookId: w.id, revisionId: v.id }),
            })),
          ),
        ...model.questionBank.flatMap((q) =>
          q.revisions
            .filter((r) => questionShareable(model, r.id, actor.userId))
            .map((r) => ({
              item: { kind: K.QUESTION, revisionId: r.id },
              title: r.payload.prompt,
              version: r.number,
              key: packItemKey({ kind: K.QUESTION, revisionId: r.id }),
            })),
        ),
        ...model.learningDocuments.flatMap((d) =>
          d.context?.ownerId === actor.userId && !d.context.withdrawn
            ? d.context.versions.map((v) => ({
                item: { kind: K.RESOURCE, resourceId: d.id, version: v.version },
                title: v.name ?? d.fileName,
                version: v.version,
                key: packItemKey({ kind: K.RESOURCE, resourceId: d.id, version: v.version }),
              }))
            : [],
        ),
        ...sources()
          .library.filter((e) => e.ownerId === actor.libraryOwnerId || e.ownerId === actor.userId)
          .map((e) => ({
            item: {
              kind: K.RECALL,
              itemId: e.id,
              revision: e.contentRevision ?? e.revision,
              ownerId: e.ownerId,
            },
            title: e.term,
            version: e.contentRevision ?? e.revision,
            key: packItemKey({
              kind: K.RECALL,
              itemId: e.id,
              revision: e.contentRevision ?? e.revision,
              ownerId: e.ownerId,
            }),
          })),
      ];
    },
    run,
    resource: async (command, expected, area) => {
      const { applyPackResource } = await import("@/entities/learning/studyPacks/studyPack.resources");
      if (expected !== generation(area)) return { ok: false, error: E.STALE };
      return commit(applyPackResource(store.getModel(), command, actorFor(area)), store.getModel());
    },
    checksum: async (value) => {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
      return `sha256:${Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, "0")).join("")}`;
    },
    view: (id, revisionId, area) => {
      const p = store.model.studyPacks.find(
          (p) => p.id === id && p.ownerId === actorFor(area).userId && !p.archived,
        ),
        r = p?.versions.find((r) => r.id === revisionId);
      return p && r ? packView(store.model, p, r, undefined, actorFor(area), sources()) : null;
    },
    shared: (token, guest) => {
      const model = forToken(store.model, token);
      const actor = guest ? guestActor(PACK_IDS.GUEST) : actorFor(CONTENT_AREAS.LEARNING);
      return model ? sharedPackView(model, token, actor, sources()) : null;
    },
    practice: (packId, revisionId, token, guestId, area) =>
      run(
        { kind: A.PRACTICE, packId, revisionId, token, sample: Boolean(guestId) },
        generation(area),
        area,
        guestId ? guestActor(guestId) : undefined,
      ),
    runtime: (area) =>
      assessmentRuntimeWorkspace(
        store,
        () => actorFor(area),
        () => generation(area),
        rights,
        workbookNow,
        sources,
      ),
    guestRuntime: (id) =>
      assessmentRuntimeWorkspace(
        store,
        () => guestActor(id),
        () => generation(CONTENT_AREAS.LEARNING),
        rights,
        workbookNow,
        sources,
      ),
    saveGuest: async (token, guestId, area) => {
      const access = activeShareRevision(rights(store.getModel()), token);
      if (!access) return { ok: false, error: E.CLAIM };
      const session = store
        .getModel()
        .assessmentSessions.findLast(
          (s) =>
            s.source.kind === "studyPack" &&
            s.source.packId === access.pack.id &&
            s.source.revisionId === access.revision.id &&
            s.source.shareId === access.share.id &&
            s.source.sample &&
            s.participants.some((p) => p.userId === guestId),
        );
      const attempt =
        session &&
        store
          .getModel()
          .assessmentAttempts.find((a) => a.id === session.participants[0]?.attemptId && a.receipt);
      if (!attempt) return { ok: false, error: E.CLAIM };
      const claim = {
        claimId: `${PACK_IDS.CLAIM}${guestId}:${attempt.id}`,
        token,
        revisionId: access.revision.id,
        responses: attempt.answers.map((a) => ({
          revisionId: a.revisionId,
          text: a.text,
          selectedOptionIds: [...a.selectedOptionIds],
          ...(a.pairs ? { pairs: structuredClone(a.pairs) } : {}),
          ...(a.orderedIds ? { orderedIds: [...a.orderedIds] } : {}),
        })),
      };
      if (actorFor(area).guest) {
        try {
          saveGuestClaim(claim);
          return { ok: true };
        } catch {
          return { ok: false, error: E.STORAGE };
        }
      }
      return run({ kind: A.CLAIM, claim }, generation(area), area);
    },
    claimGuest: async (area) => {
      const claim = readGuestClaim();
      if (!claim) return { ok: false, error: E.CLAIM };
      const result = await run({ kind: A.CLAIM, claim }, generation(area), area);
      if (result.ok) clearGuestClaim();
      return result;
    },
  };
  return { api, rights, sync };
}
