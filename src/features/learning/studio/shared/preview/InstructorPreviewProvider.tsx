"use client";
import { ClassroomContext } from "@/features/learning/shared/classroom/ClassroomContext";
import { PracticeModeContext } from "@/features/learning/shared/practiceModes/PracticeModeContext";
import { useClassroomWorkspace } from "../workspaces/useClassroomWorkspace";
import { usePracticeModeWorkspace } from "../workspaces/usePracticeModeWorkspace";
import { WorkbookContext } from "@/features/learning/shared/workbooks/WorkbookContext";
import { useWorkbookWorkspace } from "../workspaces/useWorkbookWorkspace";
import { PersonalPrepContext } from "@/features/learning/shared/personalPrep/PersonalPrepContext";
import { usePersonalPrepWorkspace } from "../workspaces/usePersonalPrepWorkspace";
import { StudyPackContext } from "@/features/learning/shared/studyPacks/StudyPackContext";
import { useStudyPackWorkspace } from "../workspaces/useStudyPackWorkspace";
import { PACK_IDS } from "@/entities/learning/studyPacks/studyPack.constants";
import { LEARNER_SOURCE_STATES } from "@/entities/learning/preview/learnerPreview.constants";
import { IMPORT_ERRORS } from "@/entities/learning/contentImport/contentImport.constants";
import { AssessmentRuntimeContext } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useConnectedAssessmentWorkspace } from "../workspaces/useConnectedAssessmentWorkspace";
import { INSTITUTIONAL_LEARNER_IDS } from "@/entities/learning/assessment/assessmentRuntime.fixtures";
import { publishStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import type { ReactNode } from "react";
import { InstructorContext } from "./InstructorPreviewContext";
import { useInstructorDocumentWorkspace } from "../workspaces/useInstructorDocumentWorkspace";
import { useInstructorModel } from "./useInstructorModel";
import { useInstructorCourseWorkspace } from "../workspaces/useInstructorCourseWorkspace";
import { useInstructorQuestionWorkspace } from "../workspaces/useInstructorQuestionWorkspace";
import { useInstructorGradingWorkspace } from "../workspaces/useInstructorGradingWorkspace";
import { useInstructorTeachingWorkspace } from "../workspaces/useInstructorTeachingWorkspace";
import { instructorResourceCommands } from "./instructorResourceCommands";
import {
  applyPersonalClassCommand,
  acceptPersonalClassInvitation,
} from "@/entities/instructor/groups/personalClass.preview";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { useLearnerPreview } from "@/features/learning/learner/shared/LearnerPreviewContext";
import {
  LEARNER_PERSONAS,
  LEARNER_IDENTITIES,
  LEARNER_ACCESS,
} from "@/entities/learning/preview/learnerPreview.constants";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import { QUESTION_ERRORS } from "@/entities/instructor/questions/questionAuthoring.constants";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { INSTRUCTOR_PERSONAS, INSTRUCTOR_OUTCOMES } from "@/entities/instructor/model/instructor.constants";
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
  const store = useInstructorModel();
  const packs = useStudyPackWorkspace(
    store,
    (area) => {
      const actor = contentActor(area),
        nativeId = actor.userId ?? PACK_IDS.GUEST;
      return {
        userId: user ? nativeId : PACK_IDS.GUEST,
        name: actor.displayName ?? "Guest",
        available: Boolean(user) && actor.persona !== INSTRUCTOR_PERSONAS.NONE,
        guest: !user,
        now: store.getNow(),
        libraryOwnerId: INSTITUTIONAL_LEARNER_IDS[nativeId] ?? nativeId,
      };
    },
    () => {
      const model = learner.getModel();
      return {
        library: model.library.filter(
          (entry) =>
            Boolean(entry.personal) ||
            model.sources.some(
              (source) => source.id === entry.sourceId && source.state === LEARNER_SOURCE_STATES.AVAILABLE,
            ),
        ),
      };
    },
    learner.getGeneration,
    learner.getNow,
  );
  const workbooks = useWorkbookWorkspace(
    store,
    (area) => {
      const actor = contentActor(area),
        nativeId = actor.userId ?? PACK_IDS.GUEST;
      return {
        ...actor,
        userId: nativeId,
        name: actor.displayName ?? "Guest",
        available: Boolean(user) && actor.persona !== INSTRUCTOR_PERSONAS.NONE,
        guest: !user,
        now: learner.getNow(),
        libraryOwnerId: INSTITUTIONAL_LEARNER_IDS[nativeId] ?? nativeId,
        institutionalStudentId: INSTITUTIONAL_LEARNER_IDS[nativeId] ?? nativeId,
      };
    },
    () => ({
      library: learner
        .getModel()
        .library.filter(
          (entry) =>
            Boolean(entry.personal) ||
            learner
              .getModel()
              .sources.some(
                (source) => source.id === entry.sourceId && source.state === LEARNER_SOURCE_STATES.AVAILABLE,
              ),
        ),
    }),
    learner.getGeneration,
    learner.getNow,
    packs.sync,
  );
  const personalPrep = usePersonalPrepWorkspace(store, learner, packs.api, packs.rights);
  const classroom = useClassroomWorkspace(
    store,
    (area) => {
      const a = contentActor(area);
      return {
        ...a,
        userId: a.userId ?? "",
        name: a.displayName ?? "",
        available: Boolean(user) && a.persona !== INSTRUCTOR_PERSONAS.NONE,
        now: learner.getNow(),
      };
    },
    () => learner.getGeneration() + learner.getClockGeneration(),
    learner.getNow,
    packs.rights,
  );
  const practiceModes = usePracticeModeWorkspace(store, learner, packs.api, personalPrep, packs.rights);
  const runtime = useConnectedAssessmentWorkspace(
    store,
    () => {
      const identity = currentLearnerIdentity();
      return {
        userId: identity.id,
        name: identity.name,
        now: store.getNow(),
        available:
          Boolean(user) &&
          learner.getPersona() !== LEARNER_PERSONAS.NONE &&
          learner.getAccess() === LEARNER_ACCESS.AVAILABLE,
        institutionalStudentId:
          learner.getPersona() === LEARNER_PERSONAS.MAIN
            ? INSTITUTIONAL_LEARNER_IDS[identity.id]
            : identity.id,
      };
    },
    learner.getGeneration,
    packs.rights,
    learner.getNow,
    () => ({
      library: learner
        .getModel()
        .library.filter(
          (entry) =>
            Boolean(entry.personal) ||
            learner
              .getModel()
              .sources.some(
                (source) => source.id === entry.sourceId && source.state === LEARNER_SOURCE_STATES.AVAILABLE,
              ),
        ),
    }),
  );
  const documents = useInstructorDocumentWorkspace(store);
  const course = useInstructorCourseWorkspace(store, documents),
    questions = useInstructorQuestionWorkspace(store, contentActor),
    grading = useInstructorGradingWorkspace(store, learner.getNow),
    teaching = useInstructorTeachingWorkspace(store);
  function contentActor(area: ContentArea = CONTENT_AREAS.TEACHING) {
    return area === CONTENT_AREAS.LEARNING
      ? {
          persona:
            !user ||
            learner.getPersona() === LEARNER_PERSONAS.NONE ||
            learner.getAccess() !== LEARNER_ACCESS.AVAILABLE
              ? INSTRUCTOR_PERSONAS.NONE
              : INSTRUCTOR_PERSONAS.PERSONAL,
          userId: currentLearnerIdentity().id,
          displayName: currentLearnerIdentity().name,
          now: store.getNow(),
          outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
        }
      : store.getActor();
  }
  function contentGeneration(area: ContentArea) {
    return `${store.getGeneration()}:${area === CONTENT_AREAS.LEARNING ? learner.getGeneration() : 0}`;
  }
  function clearWorkspaces() {
    documents.clear();
    course.clear();
    questions.clear();
    grading.clear();
    teaching.clear();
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
        userId: store.getActor().userId ?? "",
        selectedBanks: store.selectedBanks,
        selectQuestionBank: (bankId, area = CONTENT_AREAS.TEACHING) => store.selectBank(area, bankId),
        contentActor,
        applyBank: (command, generation, area) =>
          store.run(command, generation, applyBankCommand, contentActor(area)),
        classNow: store.classNow,
        setClassNow: store.setClassNow,
        createQuestionBank: (command, generation, area) =>
          store.run(command, generation, createQuestionBank, contentActor(area)),
        learnerIdentity,
        joinPersonalClass: (code) => {
          if (
            learner.getPersona() === LEARNER_PERSONAS.NONE ||
            learner.getAccess() !== LEARNER_ACCESS.AVAILABLE
          )
            return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = acceptPersonalClassInvitation(
            store.getModel(),
            code,
            currentLearnerIdentity(),
            store.getNow(),
          );
          if (result.ok) store.commit(result.model);
          return result;
        },
        applyPersonalClass: (command, generation) =>
          store.run(command, generation, applyPersonalClassCommand),
        context: store.context,
        setContext: (value) => {
          clearWorkspaces();
          store.setContext(value);
        },
        model: store.model,
        persona: store.persona,
        outcome: store.outcome,
        screen: store.screen,
        generation: store.generation,
        setOutcome: store.setOutcome,
        setScreen: store.setScreen,
        setPersona: (value) => {
          clearWorkspaces();
          store.setPersona(value);
        },
        reset: () => {
          clearWorkspaces();
          store.reset();
        },
        ...documents.api,
        ...course.api,
        ...questions.api,
        ...grading.api,
        ...teaching.api,
        ...instructorResourceCommands(store, learner.getNow),
      }}
    >
      <StudyPackContext.Provider value={packs.api}>
        <PersonalPrepContext.Provider value={personalPrep}>
          <ClassroomContext.Provider value={classroom}>
            <PracticeModeContext.Provider value={practiceModes}>
              <WorkbookContext.Provider value={workbooks}>
                <AssessmentRuntimeContext.Provider value={runtime}>
                  {children}
                </AssessmentRuntimeContext.Provider>
              </WorkbookContext.Provider>
            </PracticeModeContext.Provider>
          </ClassroomContext.Provider>
        </PersonalPrepContext.Provider>
      </StudyPackContext.Provider>
    </InstructorContext.Provider>
  );
}
