"use client";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { WorkbookContextValue } from "@/features/learning/shared/workbooks/WorkbookContext";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { WorkbookActor } from "@/entities/learning/workbooks/workbook.types";
import type { PackSources } from "@/entities/learning/studyPacks/studyPack.types";
import { workbookView } from "@/entities/learning/workbooks/workbook.selectors";
import { workbookAssetList } from "@/entities/learning/workbooks/workbook.sources";
import type { LearnerRevisionView } from "@/entities/learning/revisions/revision.views";
import { useEffect, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { WORKBOOK_ERRORS } from "@/entities/learning/workbooks/workbook.constants";
import { REVISION_ERRORS } from "@/entities/learning/revisions/revision.types";
import { assessmentRuntimeWorkspace } from "./useConnectedAssessmentWorkspace";
export function useWorkbookWorkspace(
  store: InstructorPreviewStore,
  actorFor: (area: ContentArea) => WorkbookActor,
  sources: () => PackSources,
  learnerGeneration: () => number,
  now: () => string,
  sync: (before: InstructorModel, next: InstructorModel) => void,
): WorkbookContextValue {
  const pathname = usePathname();
  const [revisionProjector, setRevisionProjector] = useState<
    ((model: InstructorModel, actor: WorkbookActor) => LearnerRevisionView[]) | null
  >(null);
  const [revisionError, setRevisionError] = useState(false);
  useEffect(() => {
    if (pathname !== WORKBOOK_ROUTES.revisions || revisionProjector) return;
    let active = true;
    void import("@/entities/learning/revisions/revision.views")
      .then((module) => {
        if (active) setRevisionProjector(() => module.learnerRevisionViews);
      })
      .catch(() => {
        if (active) setRevisionError(true);
      });
    return () => {
      active = false;
    };
  }, [pathname, revisionProjector]);
  const generation = (area: ContentArea) =>
    `${store.getGeneration()}:${area === CONTENT_AREAS.LEARNING ? learnerGeneration() : 0}`;
  return {
    generation,
    now,
    owned: (area) =>
      store.model.workbooks.filter((w) => actorFor(area).available && w.ownerId === actorFor(area).userId),
    view: (id, revisionId, area) =>
      store.model.workbooks.some(
        (w) => w.id === id && w.ownerId === actorFor(area).userId && actorFor(area).available,
      )
        ? workbookView(store.model, id, revisionId, true, sources())
        : undefined,
    assets: (area) =>
      actorFor(area).available
        ? workbookAssetList({
            ...store.model,
            learningDocuments: store.model.learningDocuments.filter(
              (d) => d.context?.ownerId === actorFor(area).userId,
            ),
          })
        : [],
    run: async (command, expected, area) => {
      const { applyWorkbook } = await import("@/entities/learning/workbooks/workbook.preview");
      if (expected !== generation(area)) return { ok: false, error: WORKBOOK_ERRORS.STALE };
      const result = applyWorkbook(store.getModel(), command, { actor: actorFor(area), sources: sources() });
      store.setOutcome("success");
      if (result.outcome.ok) {
        try {
          sync(store.getModel(), result.model);
        } catch {
          return { ok: false, error: WORKBOOK_ERRORS.STATE };
        }
        store.commit(result.model);
      }
      return result.outcome;
    },
    revisionsReady: revisionProjector !== null,
    revisionError,
    revisions: revisionProjector?.(store.model, actorFor(CONTENT_AREAS.LEARNING)) ?? [],
    templates: store.model.feedbackTemplates.filter(
      (t) => t.ownerId === actorFor(CONTENT_AREAS.TEACHING).userId,
    ),
    revise: async (command, expected, area) => {
      const { applyRevision } = await import("@/entities/learning/revisions/revision.preview");
      if (expected !== generation(area)) return { ok: false, error: REVISION_ERRORS.STALE };
      const actor = actorFor(area);
      const result = applyRevision(store.getModel(), command, {
        ...actor,
        instructor: { ...actor, displayName: actor.name },
      });
      store.setOutcome("success");
      if (result.outcome.ok) store.commit(result.model);
      return result.outcome;
    },
    runtime: (area) =>
      assessmentRuntimeWorkspace(
        store,
        () => actorFor(area),
        () => generation(area),
        undefined,
        now,
        sources,
      ),
  };
}
