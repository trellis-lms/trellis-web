"use client";
import { applyClassPostCommand } from "@/entities/instructor/classPosts/classPosts.preview";
import {
  hideStartGuide,
  markWelcomeSeen,
  START_GUIDE_ROLES,
} from "@/entities/instructor/model/startGuide.preview";
import {
  deleteSelfStudySet,
  recordSelfStudyRun,
  saveSelfStudySet,
} from "@/entities/learning/selfStudy/selfStudy.preview";
import { IMPORT_ERRORS } from "@/entities/learning/contentImport/contentImport.constants";
import { applyReviewGameRun } from "@/entities/learning/assessment/reviewGames.preview";
import { recordMistakeRetry } from "@/entities/learning/mistakes/mistakes.preview";
import { AssessmentRuntimeContext } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useConnectedAssessmentWorkspace } from "../workspaces/useConnectedAssessmentWorkspace";
import { saveExamAssessment } from "@/entities/learning/examText/examText.preview";
import { joinRoundByLink } from "@/entities/learning/assessment/examLink.preview";
import { RUNTIME_ERRORS } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { markInboxRead } from "@/entities/instructor/inbox/inbox.preview";
import { applyChatCommand } from "@/entities/messaging/messaging.preview";
import { publishStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import { copyExamQuestions } from "@/entities/learning/assessment/assessmentCopy.preview";
import type { ReactNode } from "react";
import { InstructorContext } from "./InstructorPreviewContext";
import { useInstructorModel } from "./useInstructorModel";
import { useInstructorQuestionWorkspace } from "../workspaces/useInstructorQuestionWorkspace";
import { useInstructorGradingWorkspace } from "../workspaces/useInstructorGradingWorkspace";
import { instructorResourceCommands } from "./instructorResourceCommands";
import {
  applyPersonalClassCommand,
  acceptPersonalClassInvitation,
} from "@/entities/instructor/groups/personalClass.preview";
import {
  applyVideoLessonCommand,
  applyVideoProgress,
} from "@/entities/instructor/videoLessons/videoLessons.preview";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import {
  applyCardAction,
  applyCardActions,
  applyReviewAnswer,
  editReviewCard,
  markReviewGuideSeen,
  moveReviewCards,
  setCardsTopic,
  saveSentenceCardSettings,
  undoReviewAnswer,
} from "@/entities/learning/review/review.preview";
import {
  recordExerciseAttempt,
  removeSentenceCard,
  saveSentenceCard,
} from "@/entities/learning/videoPractice/videoPractice.preview";
import { useLearnerPreview } from "@/features/learning/learner/shared/LearnerPreviewContext";
import {
  LEARNER_PERSONAS,
  LEARNER_IDENTITIES,
  LEARNER_ACCESS,
  learnerMemberId,
} from "@/entities/learning/preview/learnerPreview.constants";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import { QUESTION_ERRORS } from "@/entities/instructor/questions/questionAuthoring.constants";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { INSTRUCTOR_OUTCOMES } from "@/entities/instructor/model/instructor.constants";
import { createQuestionBank, applyBankCommand } from "@/entities/instructor/questions/questionBank.preview";
export function InstructorPreviewProvider({ children }: { children: ReactNode }) {
  const user = useAuthenticatedUser();
  const learner = useLearnerPreview();
  const learnerIdentity =
    learner.persona === LEARNER_PERSONAS.MAIN && user
      ? { id: user.id, name: user.displayName }
      : LEARNER_IDENTITIES[learner.persona];
  function currentLearnerIdentity() {
    const persona = learner.getPersona();
    return persona === LEARNER_PERSONAS.MAIN && user
      ? { id: user.id, name: user.displayName }
      : LEARNER_IDENTITIES[persona];
  }
  function canActAsLearner() {
    return learner.getPersona() !== LEARNER_PERSONAS.NONE && learner.getAccess() === LEARNER_ACCESS.AVAILABLE;
  }
  const store = useInstructorModel();
  function currentRuntimeActor() {
    const identity = currentLearnerIdentity();
    return {
      userId: identity.id,
      name: identity.name,
      now: store.getNow(),
      available:
        Boolean(user) &&
        learner.getPersona() !== LEARNER_PERSONAS.NONE &&
        learner.getAccess() === LEARNER_ACCESS.AVAILABLE,
      institutionalLearnerId:
        learner.getPersona() === LEARNER_PERSONAS.MAIN ? learnerMemberId(identity.id) : identity.id,
      memberId: learnerMemberId(identity.id),
    };
  }
  const runtime = useConnectedAssessmentWorkspace(store, currentRuntimeActor, learner.getGeneration);
  const questions = useInstructorQuestionWorkspace(store, contentActor),
    grading = useInstructorGradingWorkspace(store);
  function contentActor(_area: ContentArea = CONTENT_AREAS.TEACHING) {
    return store.getActor();
  }
  function contentGeneration(_area: ContentArea) {
    return `${store.getGeneration()}`;
  }
  function clearWorkspaces() {
    questions.clear();
    grading.clear();
  }
  return (
    <InstructorContext.Provider
      value={{
        contentGeneration,
        importContent: async (command, generation, area) => {
          const { applyContentImport } =
            await import("@/entities/learning/contentImport/contentImport.preview");
          if (generation !== contentGeneration(area)) return { ok: false, error: IMPORT_ERRORS.CONTEXT };
          const actor = contentActor(area);
          const result = applyContentImport(store.getModel(), command, actor);
          store.setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
          if (result.ok) store.commit(result.model, actor);
          return result;
        },
        publishDefinition: (command, generation) =>
          command.questionRevisionIds.some(questions.hasUnsavedQuestion)
            ? { ok: false, error: QUESTION_ERRORS.UNSAVED }
            : store.run(command, generation, publishStandaloneAssessment),
        copyExamQuestions: (command, generation) => store.run(command, generation, copyExamQuestions),
        saveExam: (command, generation) =>
          store.run(command, generation, saveExamAssessment, contentActor(CONTENT_AREAS.TEACHING)),
        userId: store.getActor().userId ?? "",
        selectedBanks: store.selectedBanks,
        selectQuestionBank: (bankId, area = CONTENT_AREAS.TEACHING) => store.selectBank(area, bankId),
        contentActor,
        applyBank: (command, generation, area) =>
          store.run(command, generation, applyBankCommand, contentActor(area)),
        classNow: store.classNow,
        createQuestionBank: (command, generation, area) =>
          store.run(command, generation, createQuestionBank, contentActor(area)),
        learnerIdentity: { ...learnerIdentity, id: learnerMemberId(learnerIdentity.id) },
        applyClassPost: (command, generation) => store.run(command, generation, applyClassPostCommand),
        applyVideoLesson: (command, generation) => store.run(command, generation, applyVideoLessonCommand),
        recordVideoProgress: (command) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = applyVideoProgress(
            store.getModel(),
            command,
            learnerMemberId(currentLearnerIdentity().id),
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        answerReview: (command) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = applyReviewAnswer(
            store.getModel(),
            command,
            learnerMemberId(currentLearnerIdentity().id),
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        undoReview: (clientReviewId) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = undoReviewAnswer(
            store.getModel(),
            learnerMemberId(currentLearnerIdentity().id),
            clientReviewId,
            store.classNow,
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        actOnCard: (cardId, action) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = applyCardAction(
            store.getModel(),
            learnerMemberId(currentLearnerIdentity().id),
            cardId,
            action,
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        actOnCards: (cardIds, action) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = applyCardActions(
            store.getModel(),
            learnerMemberId(currentLearnerIdentity().id),
            cardIds,
            action,
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        moveCards: (cardIds, deckId) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = moveReviewCards(
            store.getModel(),
            learnerMemberId(currentLearnerIdentity().id),
            cardIds,
            deckId,
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        setCardsTopic: (cardIds, topic) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = setCardsTopic(
            store.getModel(),
            learnerMemberId(currentLearnerIdentity().id),
            cardIds,
            topic,
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        editCard: (cardId, edit) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = editReviewCard(
            store.getModel(),
            learnerMemberId(currentLearnerIdentity().id),
            cardId,
            edit,
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        recordExercise: (command) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = recordExerciseAttempt(
            store.getModel(),
            learnerMemberId(currentLearnerIdentity().id),
            command,
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        setSentenceSaved: (sentence, saved) => {
          if (!canActAsLearner()) return;
          const learnerId = learnerMemberId(currentLearnerIdentity().id);
          store.commit(
            saved
              ? saveSentenceCard(store.getModel(), learnerId, sentence, store.getNow())
              : removeSentenceCard(store.getModel(), learnerId, sentence),
          );
        },
        saveSentenceSettings: (settings) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = saveSentenceCardSettings(store.getModel(), {
            ...settings,
            learnerId: learnerMemberId(currentLearnerIdentity().id),
          });
          if (result.ok) store.commit(result.model);
          return result;
        },
        markReviewGuideSeen: () => {
          if (!canActAsLearner()) return;
          store.commit(markReviewGuideSeen(store.getModel(), learnerMemberId(currentLearnerIdentity().id)));
        },
        recordReviewGame: (command) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = applyReviewGameRun(
            store.getModel(),
            command,
            currentRuntimeActor(),
            learnerMemberId(currentLearnerIdentity().id),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        retryMistake: (command) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = recordMistakeRetry(
            store.getModel(),
            command,
            currentRuntimeActor(),
            learnerMemberId(currentLearnerIdentity().id),
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        saveSelfStudySet: (command) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const learnerId = learnerMemberId(currentLearnerIdentity().id);
          const result = saveSelfStudySet(store.getModel(), command, learnerId, store.classNow);
          if (result.ok) store.commit(result.model);
          return result;
        },
        deleteSelfStudySet: (setId) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = deleteSelfStudySet(
            store.getModel(),
            setId,
            learnerMemberId(currentLearnerIdentity().id),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        recordSelfStudyRun: (command) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const learnerId = learnerMemberId(currentLearnerIdentity().id);
          const result = recordSelfStudyRun(store.getModel(), command, learnerId, store.classNow);
          if (result.ok) store.commit(result.model);
          return result;
        },
        markInboxRead: (recipientId, itemIds) => {
          store.commit(markInboxRead(store.getModel(), recipientId, itemIds, store.classNow));
        },
        applyChat: (command, viewerId) => {
          const result = applyChatCommand(store.getModel(), command, viewerId, store.getNow());
          if (result.ok) store.commit(result.model);
          return result;
        },
        joinPersonalClass: (code) => {
          if (!canActAsLearner()) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = acceptPersonalClassInvitation(
            store.getModel(),
            code,
            { ...currentLearnerIdentity(), id: learnerMemberId(currentLearnerIdentity().id) },
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        joinExamLink: (code) => {
          if (!canActAsLearner()) return { ok: false, error: RUNTIME_ERRORS.ACCESS };
          const identity = currentLearnerIdentity(),
            memberId = learnerMemberId(identity.id);
          const result = joinRoundByLink(
            store.getModel(),
            { code, taker: { userId: memberId, name: identity.name, guest: false }, memberId },
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        applyPersonalClass: (command, generation) =>
          store.run(command, generation, applyPersonalClassCommand),
        model: store.model,
        persona: store.persona,
        generation: store.generation,
        reset: () => {
          clearWorkspaces();
          store.reset();
        },
        startBlank: () => {
          clearWorkspaces();
          store.startBlank();
        },
        hideStartGuide: (role) => {
          const ownerId =
            role === START_GUIDE_ROLES.TEACHER
              ? (store.getActor().userId ?? "")
              : learnerMemberId(currentLearnerIdentity().id);
          if (ownerId) store.commit(hideStartGuide(store.getModel(), role, ownerId));
        },
        markWelcomeSeen: (role) => {
          if (user) store.commit(markWelcomeSeen(store.getModel(), role, user.id));
        },
        ...questions.api,
        ...grading.api,
        ...instructorResourceCommands(store),
      }}
    >
      <AssessmentRuntimeContext.Provider value={runtime}>{children}</AssessmentRuntimeContext.Provider>
    </InstructorContext.Provider>
  );
}
