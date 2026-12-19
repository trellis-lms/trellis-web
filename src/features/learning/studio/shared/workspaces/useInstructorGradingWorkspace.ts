"use client";
import { useState } from "react";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { InstructorContextValue } from "../preview/InstructorPreviewContext";
import {
  applyGradingCommand,
  canGradeSubmission,
  gradingContext,
} from "@/entities/instructor/grading/grading.preview";
import { INSTRUCTOR_ERRORS, INSTRUCTOR_OUTCOMES } from "@/entities/instructor/model/instructor.constants";
import type { GradingDraft, GradingSubmission } from "@/entities/instructor/grading/grading.types";
export function useInstructorGradingWorkspace(store: InstructorPreviewStore, workbookNow?: () => string) {
  const { model } = store;
  const [gradingDrafts, setGradingDrafts] = useState<Record<string, GradingDraft>>({}),
    [savedGradingFeedback, setSavedGradingFeedback] = useState<Record<string, string>>({});
  function gradingDraftFor(submission: GradingSubmission): GradingDraft {
    const latest = submission.grades.at(-1);
    const context = gradingContext(model, submission);
    return (
      gradingDrafts[submission.id] ?? {
        expectedRevision: submission.revision,
        scores: Object.fromEntries(
          (context?.rubric.criteria ?? []).map((criterion) => [
            criterion.id,
            latest?.scores[criterion.id] === undefined ? "" : String(latest.scores[criterion.id]),
          ]),
        ),
        feedback: latest?.feedback ?? "",
        tasks: structuredClone(latest?.tasks ?? []),
        reason: "",
      }
    );
  }

  const api: Pick<
    InstructorContextValue,
    | "gradingDraftFor"
    | "savedGradingFeedback"
    | "updateGradingDraft"
    | "saveGradingFeedback"
    | "reviewGradingDraft"
    | "applyGrading"
  > = {
    gradingDraftFor,
    savedGradingFeedback,
    updateGradingDraft: (id, draft) => {
      const submission = store
        .getModel()
        .gradingSubmissions.find(
          (item) =>
            item.id === id &&
            canGradeSubmission(store.getModel(), store.getActor().persona, item, store.getActor().userId),
        );
      if (submission) setGradingDrafts((previous) => ({ ...previous, [id]: draft }));
    },
    saveGradingFeedback: (id) => {
      const submission = store
        .getModel()
        .gradingSubmissions.find(
          (item) =>
            item.id === id &&
            canGradeSubmission(store.getModel(), store.getActor().persona, item, store.getActor().userId),
        );
      if (submission)
        setSavedGradingFeedback((previous) => ({
          ...previous,
          [id]: gradingDraftFor(submission).feedback,
        }));
    },
    reviewGradingDraft: (id) => {
      const submission = store
        .getModel()
        .gradingSubmissions.find(
          (item) =>
            item.id === id &&
            canGradeSubmission(store.getModel(), store.getActor().persona, item, store.getActor().userId),
        );
      if (submission)
        setGradingDrafts((previous) =>
          previous[id]
            ? { ...previous, [id]: { ...previous[id], expectedRevision: submission.revision } }
            : previous,
        );
    },
    applyGrading: (command, expectedGeneration) => {
      if (expectedGeneration !== store.getGeneration())
        return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
      const submission = store.getModel().gradingSubmissions.find((s) => s.id === command.submissionId);
      const actor =
        submission?.source?.kind === "workbook" && workbookNow
          ? { ...store.getActor(), now: workbookNow() }
          : store.getActor();
      const result = applyGradingCommand(store.getModel(), command, actor);
      store.setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
      if (result.ok) {
        store.commit(result.model);
        setGradingDrafts((previous) =>
          Object.fromEntries(Object.entries(previous).filter(([id]) => id !== command.submissionId)),
        );
      }
      return result;
    },
  };
  return {
    api,
    clear: () => {
      setGradingDrafts({});
      setSavedGradingFeedback({});
    },
  };
}
