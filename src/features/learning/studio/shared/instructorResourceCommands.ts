import { createInstructorCourse } from "@/entities/instructor/courseCreation.preview";
import type { InstructorPreviewStore } from "./useInstructorModel";
import type { InstructorContextValue } from "./InstructorPreviewContext";
import { applyIntegrationCommand } from "@/entities/instructor/integration.preview";
import { applyMaterialCommand } from "@/entities/instructor/material.preview";
import { applyAssessmentSettings } from "@/entities/instructor/assessmentReview.preview";
import { applyLearnerCommand } from "@/entities/instructor/learnerManagement.preview";
import { authoringAssetId } from "@/entities/instructor/authoringDocument.preview";
import { instructorCanReadCourse } from "@/entities/instructor/instructor.preview";
export function instructorResourceCommands(
  store: InstructorPreviewStore,
): Pick<
  InstructorContextValue,
  | "createCourse"
  | "applyIntegration"
  | "applyMaterial"
  | "applyAssessment"
  | "applyLearner"
  | "setAuthoringAssetsAvailable"
> {
  return {
    createCourse: (command, generation) => store.run(command, generation, createInstructorCourse),
    applyIntegration: (command, generation) => store.run(command, generation, applyIntegrationCommand),
    applyMaterial: (command, generation) => store.run(command, generation, applyMaterialCommand),
    applyAssessment: (command, generation) => store.run(command, generation, applyAssessmentSettings),
    applyLearner: (command, generation) => store.run(command, generation, applyLearnerCommand),
    setAuthoringAssetsAvailable: (available) => {
      const current = store.getModel();
      const ids = current.courses
        .filter((item) => instructorCanReadCourse(store.getActor().persona, item))
        .map((item) => authoringAssetId(item.course.slug));
      store.commit({
        ...current,
        revokedAuthoringAssets: available
          ? current.revokedAuthoringAssets.filter((id) => !ids.includes(id))
          : Array.from(new Set([...current.revokedAuthoringAssets, ...ids])),
      });
      store.invalidate();
    },
  };
}
