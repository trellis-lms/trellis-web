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
export function InstructorPreviewProvider({ children }: { children: ReactNode }) {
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
