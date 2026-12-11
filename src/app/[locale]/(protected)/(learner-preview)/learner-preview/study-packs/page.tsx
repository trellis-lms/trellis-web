import { Suspense } from "react";
import { StudyPackLibrary } from "@/features/learning/shared/studyPacks/StudyPackLibrary";
export default function StudyPacksPage() {
  return (
    <Suspense>
      <StudyPackLibrary />
    </Suspense>
  );
}
