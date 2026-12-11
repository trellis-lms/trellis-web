"use client";
import { prepTasks } from "@/entities/learning/personalization/examPrep.tasks";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { LearnerPreviewContextValue } from "@/features/learning/learner/shared/LearnerPreviewContext";
import type { PersonalPrepValue } from "@/features/learning/shared/personalPrep/PersonalPrepContext";
import type { StudyPackContextValue } from "@/features/learning/shared/studyPacks/StudyPackContext";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { PrepActor, PrepInput, PrepModels } from "@/entities/learning/personalization/examPrep.types";
import {
  PREP_ERRORS as E,
  MISTAKE_STATES,
  PREP_COVERAGE,
  DEFAULT_PREP_QUOTAS,
} from "@/entities/learning/personalization/examPrep.constants";
import { INSTRUCTOR_PERSONAS } from "@/entities/instructor/model/instructor.constants";
import { cachedShareSources } from "@/features/learning/shared/studyPacks/studyPackShareCache";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { INSTITUTIONAL_LEARNER_IDS } from "@/entities/learning/assessment/assessmentRuntime.fixtures";
import { originItems, goalReadable } from "@/entities/learning/personalization/examPrep.sources";
import {
  goalCoverage,
  prepRecommendations,
  prepEvidence,
  questionEvidence,
} from "@/entities/learning/personalization/examPrep.evidence";
import { mockSelection } from "@/entities/learning/personalization/examPrep.practice";
import { prepCapacity } from "@/entities/learning/personalization/examPrep.scheduler";
import { PACK_ITEM_KINDS as K } from "@/entities/learning/studyPacks/studyPack.constants";
import {
  packItemKey,
  resolvePackItem,
  questionShareable,
} from "@/entities/learning/studyPacks/studyPack.sources";
import { canReadQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { LEARNER_ERRORS, LEARNER_OUTCOMES } from "@/entities/learning/preview/learnerPreview.constants";
import { assessmentRuntimeWorkspace } from "./useConnectedAssessmentWorkspace";
export function usePersonalPrepWorkspace(
  store: InstructorPreviewStore,
  learner: LearnerPreviewContextValue,
  packs: StudyPackContextValue,
  prepare: (model: InstructorModel) => InstructorModel,
): PersonalPrepValue {
  const getNow = learner.getNow;
  const getActor = (): PrepActor => {
    const actor = packs.actor(CONTENT_AREAS.LEARNING),
      id = actor.libraryOwnerId ?? actor.userId;
    return {
      ...actor,
      now: getNow(),
      institutionalStudentId: INSTITUTIONAL_LEARNER_IDS[actor.userId] ?? actor.userId,
      personalization: learner.getModel().preferences[id]?.personalization ?? false,
    };
  };
  const models = (): PrepModels => ({ learning: learner.getModel(), content: prepare(store.getModel()) });
  const input = (): PrepInput => ({
    actor: getActor(),
    sources: { library: learner.getModel().library, sharedRecall: cachedShareSources() },
  });
  const generation = () =>
    packs.generation(CONTENT_AREAS.LEARNING) +
    ":" +
    learner.getModel().revision +
    ":" +
    learner.getClockGeneration();
  const actor = getActor(),
    model = models(),
    owned = model.learning.examGoals.filter((g) => g.ownerId === actor.userId);
  function commit(next: PrepModels, before: PrepModels) {
    if (
      learner.getModel().revision !== before.learning.revision ||
      !learner.commitPersonal(next.learning, before.learning.revision, learner.getGeneration())
    )
      return false;
    store.commit(next.content);
    return true;
  }
  // Task progress changes must not discard the answer form's unsubmitted draft.
  const runtimeGeneration = () =>
    packs.generation(CONTENT_AREAS.LEARNING) +
    ":" +
    learner.getClockGeneration() +
    ":" +
    String(getActor().personalization);
  const runtime = assessmentRuntimeWorkspace(store, getActor, runtimeGeneration, prepare);
  return {
    quotas: model.learning.prepQuotas[actor.userId] ?? { ...DEFAULT_PREP_QUOTAS },
    actor,
    generation: generation(),
    getNow,
    clockOverride: learner.clockOverride,
    setClock: learner.setClock,
    goals: owned,
    tasks: prepTasks(model.learning).filter((t) => t.ownerId === actor.userId),
    sourceChoices: [
      ...model.content.questionBanks
        .filter((b) => canReadQuestionBank(INSTRUCTOR_PERSONAS.PERSONAL, b, actor.userId) && !b.archived)
        .map((b) => {
          const source = { kind: "bank" as const, bankId: b.id };
          return {
            key: b.id,
            title: b.name,
            source,
            count: originItems(model.content, source, actor)?.length ?? 0,
          };
        }),
      ...model.content.studyPacks
        .filter((p) => p.ownerId === actor.userId && !p.archived)
        .flatMap((p) =>
          p.versions.map((v) => ({
            key: v.id,
            title: v.title,
            source: { kind: "pack" as const, packId: p.id, revisionId: v.id },
            count: v.items.filter((i) => i.kind !== K.WORKBOOK).length,
          })),
        ),
      ...model.content.savedPacks
        .filter((p) => p.ownerId === actor.userId)
        .flatMap((p) => {
          const source = {
              kind: "pack" as const,
              packId: p.packId,
              revisionId: p.revisionId,
              shareId: p.shareId,
            },
            items = originItems(model.content, source, actor);
          return items ? [{ key: p.id, title: p.title, source, count: items.length }] : [];
        }),
    ],
    recalls: model.learning.library.filter((e) => e.ownerId === actor.userId && e.personal),
    runtime,
    filters: (goal) => {
      const payloads = goal.items.flatMap((i) =>
        i.kind === K.QUESTION
          ? [resolveQuestionRevision(models().content, i.revisionId)?.revision.payload]
          : [],
      );
      return {
        topics: [...new Set(payloads.flatMap((p) => (p?.topic ? [p.topic] : [])))],
        groups: [...new Set(payloads.flatMap((p) => (p?.groupId ? [p.groupId] : [])))],
      };
    },
    mockPreview: (goal, config) => {
      const selected = mockSelection(models().content, goal, config);
      return {
        selectedCount: selected.selected.length,
        eligible: selected.eligible,
        shortfall: selected.shortfall,
      };
    },
    capacity: (goal) =>
      prepCapacity(
        goal,
        getNow(),
        goalCoverage(models(), goal, getActor()).items.filter((i) => i.state === PREP_COVERAGE.UNATTEMPTED)
          .length,
      ),
    coverage: (goal) => goalCoverage(models(), goal, getActor()),
    recommendations: (goal) => prepRecommendations(models(), goal, input()),
    items: (goal) => {
      const fresh = models(),
        readable = goalReadable(fresh.content, goal, input());
      return goal.items.map((ref) => {
        const entry = readable ? resolvePackItem(fresh.content, ref, input().sources) : null;
        return {
          key: packItemKey(ref),
          kind: ref.kind,
          title: entry?.title ?? "",
          body:
            entry?.kind === K.RESOURCE
              ? entry.version.body || entry.version.url
              : entry?.kind === K.RECALL
                ? entry.entry.example
                : "",
          available: Boolean(entry),
        };
      });
    },
    mistakes: (goal) => {
      const fresh = models(),
        currentActor = getActor();
      if (!currentActor.personalization || !goalReadable(fresh.content, goal, input())) return [];
      const evidence = prepEvidence(fresh, currentActor);
      return goal.items.flatMap((ref) => {
        if (ref.kind !== K.QUESTION) return [];
        const info = questionEvidence(evidence, ref.revisionId);
        if (!info.lastWrong) return [];
        const question = resolveQuestionRevision(fresh.content, ref.revisionId),
          note = fresh.learning.mistakeNotes.find(
            (n) => n.ownerId === currentActor.userId && n.revisionId === ref.revisionId,
          );
        const alternatives = [
          ...new Set(
            fresh.content.questionFamilies
              .filter((f) => f.ownerId === currentActor.userId && f.revisionIds.includes(ref.revisionId))
              .flatMap((f) => f.revisionIds),
          ),
        ]
          .filter(
            (id) =>
              id !== ref.revisionId &&
              questionShareable(fresh.content, id, currentActor.userId) &&
              (goal.source.kind === "bank"
                ? resolveQuestionRevision(fresh.content, id)?.question.bankId === goal.source.bankId
                : goal.items.some((i) => i.kind === K.QUESTION && i.revisionId === id)),
          )
          .map((id) => ({
            id,
            prompt: resolveQuestionRevision(fresh.content, id)?.revision.payload.prompt ?? "",
          }));
        return [
          {
            revisionId: ref.revisionId,
            prompt: question?.revision.payload.prompt ?? "",
            explanation: question?.revision.payload.rationale ?? "",
            info,
            revision: note?.revision ?? 0,
            note: note?.note ?? "",
            tags: note?.tags ?? [],
            state:
              info.delayed || info.transfer
                ? MISTAKE_STATES.RECOVERED
                : (note?.state ?? MISTAKE_STATES.UNRESOLVED),
            alternatives,
          },
        ];
      });
    },
    run: async (command, expected) => {
      const { applyPrepCommand } = await import("@/entities/learning/personalization/examPrep.preview");
      if (expected !== generation()) return { ok: false, error: E.STALE };
      const before = models(),
        result = applyPrepCommand(before, command, input());
      if (!result.outcome.ok) return result.outcome;
      return commit(result.models, before) ? result.outcome : { ok: false, error: E.STALE };
    },
    authorRecall: async (command, expected) => {
      const { applyRecallAuthoring } = await import("@/entities/learning/library/recallAuthoring.preview");
      if (expected !== generation()) return { ok: false, error: E.STALE };
      const before = models(),
        result = applyRecallAuthoring(before.learning, command, getActor());
      if (!result.ok) return result;
      return commit({ ...before, learning: result.model }, before)
        ? { ok: true }
        : { ok: false, error: E.STALE };
    },
    reviewRecall: async (command, expected) => {
      const { applyRecallCommand } = await import("@/entities/learning/library/flashcard.preview");
      if (expected !== generation()) return { ok: false, error: LEARNER_ERRORS.CONFLICT };
      const before = models(),
        a = getActor();
      const result = applyRecallCommand(
        before.learning,
        command,
        learner.getPersona(),
        LEARNER_OUTCOMES.SUCCESS,
        { ownerId: a.userId, now: a.now, available: a.available },
      );
      if (!result.result.ok) return result.result;
      return commit({ ...before, learning: result.model }, before)
        ? result.result
        : { ok: false, error: LEARNER_ERRORS.CONFLICT };
    },
    families: (area) => model.content.questionFamilies.filter((f) => f.ownerId === packs.actor(area).userId),
    familyChoices: (bankId, area) => {
      const a = packs.actor(area),
        bank = model.content.questionBanks.find((b) => b.id === bankId);
      return bank?.ownerId === a.userId
        ? model.content.questionBank
            .filter((q) => q.bankId === bankId)
            .flatMap((q) => q.revisions.map((r) => ({ id: r.id, prompt: r.payload.prompt })))
        : [];
    },
    saveFamily: async (command, expected, area) => {
      const { applyQuestionFamily } = await import("@/entities/instructor/questions/questionFamily.preview");
      if (expected !== generation()) return { ok: false, error: E.STALE };
      const a = packs.actor(area),
        result = applyQuestionFamily(
          store.getModel(),
          command,
          area === CONTENT_AREAS.TEACHING
            ? store.getActor()
            : {
                persona: INSTRUCTOR_PERSONAS.PERSONAL,
                userId: a.userId,
                displayName: a.name,
                now: a.now,
                outcome: LEARNER_OUTCOMES.SUCCESS,
              },
        );
      if (!result.ok) return result;
      store.commit(result.model);
      return { ok: true };
    },
  };
}
