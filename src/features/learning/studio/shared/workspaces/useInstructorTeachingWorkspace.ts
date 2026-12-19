"use client";
import { useState } from "react";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { InstructorContextValue } from "../preview/InstructorPreviewContext";
import { NEW_ASSIGNMENT_KEY } from "@/entities/instructor/groups/teachingGroups.constants";
import { applyTeachingCommand } from "@/entities/instructor/groups/teachingGroups.preview";
import { INSTRUCTOR_ERRORS, INSTRUCTOR_OUTCOMES } from "@/entities/instructor/model/instructor.constants";
import type { AssignmentInput } from "@/entities/instructor/groups/teachingGroups.types";
export function useInstructorTeachingWorkspace(store: InstructorPreviewStore) {
  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, AssignmentInput>>({});

  const api: Pick<InstructorContextValue, "assignmentDrafts" | "updateAssignmentDraft" | "applyTeaching"> = {
    assignmentDrafts,
    updateAssignmentDraft: (key, input) => setAssignmentDrafts((previous) => ({ ...previous, [key]: input })),
    applyTeaching: (command, expectedGeneration) => {
      if (expectedGeneration !== store.getGeneration())
        return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
      const result = applyTeachingCommand(store.getModel(), command, {
        persona: store.getActor().persona,
        outcome: store.getActor().outcome,
      });
      store.setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
      if (result.ok) {
        store.commit(result.model);
        setAssignmentDrafts((previous) =>
          Object.fromEntries(
            Object.entries(previous).filter(
              ([key]) => key !== (command.input.assignmentId || NEW_ASSIGNMENT_KEY),
            ),
          ),
        );
      }
      return result;
    },
  };
  return {
    api,
    clear: () => {
      setAssignmentDrafts({});
    },
  };
}
