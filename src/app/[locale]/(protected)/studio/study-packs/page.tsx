import { Suspense } from "react";
import { StudyPackLibrary } from "@/features/learning/shared/studyPacks/StudyPackLibrary";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
export default function StudioStudyPacksPage() {
  return (
    <Suspense>
      <StudyPackLibrary area={CONTENT_AREAS.TEACHING} />
    </Suspense>
  );
}
