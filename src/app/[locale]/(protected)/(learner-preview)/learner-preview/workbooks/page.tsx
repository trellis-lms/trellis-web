import { WorkbookLibrary } from "@/features/learning/shared/workbooks/WorkbookLibrary";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
export default function WorkbookPage() {
  return <WorkbookLibrary area={CONTENT_AREAS.LEARNING} />;
}
