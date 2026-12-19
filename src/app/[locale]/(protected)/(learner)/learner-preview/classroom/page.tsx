import { ClassroomLibrary } from "@/features/learning/shared/classroom/ClassroomLibrary";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
export default function ClassroomPage() {
  return <ClassroomLibrary area={CONTENT_AREAS.LEARNING} />;
}
