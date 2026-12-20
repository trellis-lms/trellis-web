"use client";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { canReadSubmission } from "@/entities/instructor/grading/grading.preview";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { StudentPaperPage } from "../results/StudentPaperPage";

/**
 * A written answer's link (from the bell or an older list) opens the whole paper it belongs to,
 * where that answer is scored in place.
 */
export function InstructorSubmissionPage({ submissionId }: { submissionId: string }) {
  const tRoot = useTranslations("instructor");
  const preview = useInstructorPreview();
  const submission = preview.model.gradingSubmissions.find(
    (item) =>
      item.id === submissionId && canReadSubmission(preview.model, preview.persona, item, preview.userId),
  );
  const attempt = submission
    ? preview.model.assessmentAttempts.find((item) =>
        item.answers.some((answer) => answer.manualSubmissionId === submission.id),
      )
    : undefined;
  if (!submission?.sessionId || !attempt)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  return <StudentPaperPage sessionId={submission.sessionId} attemptId={attempt.id} />;
}
