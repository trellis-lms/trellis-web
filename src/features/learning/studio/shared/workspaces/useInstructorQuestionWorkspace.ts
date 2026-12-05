"use client";
import { useState } from "react";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { InstructorContextValue } from "../preview/InstructorPreviewContext";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { canReadQuestion } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { applyQuestionCommand } from "@/entities/instructor/questions/questionAuthoring.preview";
import {
  questionFormOf,
  questionPayloadOf,
} from "@/entities/instructor/questions/questionAuthoring.validation";
import {
  newQuestionDraftKey,
  QUESTION_ACTIONS,
  QUESTION_ERRORS,
} from "@/entities/instructor/questions/questionAuthoring.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
} from "@/entities/instructor/model/instructor.constants";
import { QUESTION_KINDS, QUESTION_DIFFICULTIES } from "@/entities/learning/studio/studio.constants";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { InstructorActor } from "@/entities/instructor/model/instructor.types";
import type {
  QuestionCommand,
  QuestionFormDraft,
  QuestionResult,
} from "@/entities/instructor/questions/questionAuthoring.types";
export function useInstructorQuestionWorkspace(
  store: InstructorPreviewStore,
  actorForArea: (area?: ContentArea) => InstructorActor,
) {
  const { model, generation } = store;
  const [questionDrafts, setQuestionDrafts] = useState<Record<string, QuestionFormDraft>>({}),
    [questionVersions, setQuestionVersions] = useState<Record<string, string>>({});
  function applyQuestion(
    command: QuestionCommand,
    expectedGeneration: number,
    area: ContentArea = CONTENT_AREAS.TEACHING,
  ): QuestionResult {
    const commandActor = actorForArea(area);
    if (expectedGeneration !== store.getGeneration()) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    if (command.kind === QUESTION_ACTIONS.PIN || command.kind === QUESTION_ACTIONS.ADD) {
      const id = command.kind === QUESTION_ACTIONS.PIN ? command.toRevisionId : command.revisionId;
      const question = store
        .getModel()
        .questionBank.find(
          (item) =>
            canReadQuestion(store.getModel(), commandActor.persona, item, commandActor.userId) &&
            item.revisions.some((revision) => revision.id === id),
        );
      const revision = question?.revisions.find((item) => item.id === id);
      const unsaved = question ? questionDrafts[`${question.id}:${id}`]?.value : undefined;
      if (
        revision &&
        unsaved &&
        JSON.stringify(questionPayloadOf(unsaved)) !== JSON.stringify(revision.payload)
      )
        return { ok: false, error: QUESTION_ERRORS.UNSAVED };
    }
    const result = applyQuestionCommand(store.getModel(), command, commandActor);
    store.setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    if (result.ok) {
      store.commit(result.model, commandActor);
      setQuestionVersions((previous) => ({ ...previous, [result.questionId]: result.revisionId }));
      if (command.kind === QUESTION_ACTIONS.CREATE || command.kind === QUESTION_ACTIONS.SAVE) {
        const target =
          command.kind === QUESTION_ACTIONS.CREATE
            ? newQuestionDraftKey(command.bankId)
            : `${command.questionId}:${command.revisionId}`;
        setQuestionDrafts((previous) =>
          Object.fromEntries(Object.entries(previous).filter(([key]) => key !== target)),
        );
      }
    }
    return result;
  }

  const api: Pick<
    InstructorContextValue,
    | "questionDraft"
    | "newQuestionDraft"
    | "updateQuestionDraft"
    | "reviewQuestionDraft"
    | "selectedQuestionRevision"
    | "selectQuestionRevision"
    | "applyQuestion"
  > = {
    questionDraft: (question, revision) =>
      questionDrafts[`${question.id}:${revision.id}`] ?? {
        bankId: question.bankId,
        courseSlug: question.courseSlug,
        value: questionFormOf(revision),
        expectedRevision: question.revision,
        creationKey: question.creationKey ?? question.id,
      },
    newQuestionDraft: (_course, area = CONTENT_AREAS.TEACHING) => {
      const actor = actorForArea(area);
      const bank = model.questionBanks.find(
        (item) =>
          item.id === store.selectedBanks[area] && canWriteQuestionBank(actor.persona, item, actor.userId),
      );
      return (
        questionDrafts[newQuestionDraftKey(bank?.id)] ?? {
          bankId: bank?.id,
          courseSlug: null,
          expectedRevision: 0,
          creationKey: `${generation}:${bank?.id}:question-${model.questionSequence}`,
          value: {
            prompt: "",
            kind: QUESTION_KINDS.SINGLE_CHOICE,
            points: "1",
            difficulty: QUESTION_DIFFICULTIES.EASY,
            subject: bank?.subject,
            language: undefined,
            skill: undefined,
            options: [
              { id: "option-1", text: "" },
              { id: "option-2", text: "" },
            ],
            correctOptionId: "",
            acceptedAnswersText: "",
            rationale: "",
            nextOptionNumber: 3,
          },
        }
      );
    },
    updateQuestionDraft: (key, value, area = CONTENT_AREAS.TEACHING) => {
      const draftActor = actorForArea(area);
      if (
        !instructorCan(draftActor.persona, INSTRUCTOR_CAPABILITIES.QUESTION_WRITE) ||
        !instructorCan(draftActor.persona, INSTRUCTOR_CAPABILITIES.ANSWER_READ)
      )
        return;
      setQuestionDrafts((previous) => ({ ...previous, [key]: value }));
    },
    reviewQuestionDraft: (key, expectedRevision) =>
      setQuestionDrafts((previous) =>
        previous[key] ? { ...previous, [key]: { ...previous[key], expectedRevision } } : previous,
      ),
    selectedQuestionRevision: (question) =>
      questionVersions[question.id] ?? question.revisions.at(-1)?.id ?? "",
    selectQuestionRevision: (question, id) => {
      if (question.revisions.some((item) => item.id === id))
        setQuestionVersions((previous) => ({ ...previous, [question.id]: id }));
    },
    applyQuestion,
  };
  return {
    hasUnsavedQuestion: (revisionId: string) => {
      const entry = store
        .getModel()
        .questionBank.find((question) => question.revisions.some((revision) => revision.id === revisionId));
      const revision = entry?.revisions.find((item) => item.id === revisionId);
      const draft = entry && questionDrafts[`${entry.id}:${revisionId}`];
      return Boolean(
        revision &&
        draft &&
        JSON.stringify(questionPayloadOf(draft.value)) !== JSON.stringify(revision.payload),
      );
    },
    api,
    clear: () => {
      setQuestionDrafts({});
      setQuestionVersions({});
    },
  };
}
