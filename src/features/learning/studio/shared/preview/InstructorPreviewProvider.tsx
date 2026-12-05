"use client";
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
import { createQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
export function InstructorPreviewProvider({ children }: { children: ReactNode }) {
  const user = useAuthenticatedUser();
  const learner = useLearnerPreview();
  const learnerIdentity =
    learner.persona === LEARNER_PERSONAS.MAIN && user
      ? { id: user.id, name: user.displayName }
      : LEARNER_IDENTITIES[learner.persona];
  const store = useInstructorModel();
  const documents = useInstructorDocumentWorkspace(store);
  const course = useInstructorCourseWorkspace(store, documents),
    questions = useInstructorQuestionWorkspace(store),
    grading = useInstructorGradingWorkspace(store),
    teaching = useInstructorTeachingWorkspace(store);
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
        userId: user?.id ?? "",
        classNow: store.classNow,
        setClassNow: store.setClassNow,
        createQuestionBank: (command, generation) => store.run(command, generation, createQuestionBank),
        learnerIdentity,
        joinPersonalClass: (code) => {
          if (learner.persona === LEARNER_PERSONAS.NONE || learner.access !== LEARNER_ACCESS.AVAILABLE)
            return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
          const result = acceptPersonalClassInvitation(
            store.getModel(),
            code,
            learnerIdentity,
            store.classNow,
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
        ...instructorResourceCommands(store),
      }}
    >
      {children}
    </InstructorContext.Provider>
  );
}
