"use client";
import { useTranslations } from "next-intl";
import { useMyAssignment } from "@/entities/examRounds/examRounds.queries";
import {
  AttemptLoadFailure,
  AttemptPaper,
  PaperSkeleton,
} from "@/features/learning/shared/attempt/AttemptPaper";
import { GoTo } from "@/features/learning/shared/attempt/GoTo";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";

/**
 * The exam page of an assignment. It opens the attempt the start named (or, after a reload without
 * it, the running one of the round).
 */
export function LiveAssignmentTake({ roundId, attemptId }: { roundId: string; attemptId?: string }) {
  const t = useTranslations("examRounds.attempt");
  const assignment = useMyAssignment(roundId);
  const id = attemptId ?? assignment.data?.item.runningAttemptId;
  const backHref = LEARNING_ROUTES.assignment(roundId);
  if (id)
    return (
      <AttemptPaper
        attemptId={id}
        title={assignment.data?.item.name}
        subtitle={assignment.data?.item.title}
        backHref={backHref}
        receiptHref={LEARNING_ROUTES.assignmentReceipt(roundId, id)}
      />
    );
  if (assignment.data) return <GoTo href={backHref} note={t("returning")} />;
  if (assignment.error)
    return (
      <AttemptLoadFailure
        error={assignment.error}
        backHref={backHref}
        onRetry={() => void assignment.refetch()}
      />
    );
  return <PaperSkeleton />;
}
