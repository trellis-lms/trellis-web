"use client";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { PaperQuestionList } from "./PaperQuestionList";

/** A paper of the sample store; the key is shown only to a teacher allowed to read it. */
export function ExamPaperQuestions({
  questionRevisionIds,
  pointUnits,
  allExplained,
  className,
}: {
  questionRevisionIds: readonly string[];
  pointUnits: Readonly<Record<string, number>>;
  allExplained: boolean;
  className?: string;
}) {
  const preview = useInstructorPreview();
  return (
    <PaperQuestionList
      items={questionRevisionIds.map((id) => ({
        id,
        payload: resolveQuestionRevision(preview.model, id)?.revision.payload,
        points: scorePoints(pointUnits[id] ?? 0),
      }))}
      showKey={instructorCan(preview.persona, C.ANSWER_READ)}
      allExplained={allExplained}
      className={className}
    />
  );
}
