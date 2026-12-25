"use client";
import { useTranslations } from "next-intl";
import { useGuestExamLink } from "@/entities/examLinks/examLinks.queries";
import {
  AttemptLoadFailure,
  AttemptPaper,
  PaperSkeleton,
} from "@/features/learning/shared/attempt/AttemptPaper";
import { GoTo } from "@/features/learning/shared/attempt/GoTo";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { GuestAttempts } from "./GuestAttempts";

/** The exam page of this browser's guest. A signed-in person takes the exam among their assignments. */
export function LiveExamLinkTake({ code }: { code: string }) {
  const t = useTranslations("examRounds.attempt");
  const link = useGuestExamLink(code);
  const backHref = EXAM_LINK_ROUTES.exam(code);
  const running = link.data?.assignment?.runningAttemptId;
  if (link.data && running)
    return (
      <GuestAttempts code={code} attemptId={running}>
        <AttemptPaper
          attemptId={running}
          title={link.data.title}
          subtitle={link.data.guestName}
          backHref={backHref}
          receiptHref={backHref}
        />
      </GuestAttempts>
    );
  // A kept copy may be from before the start: only a fresh answer says there is nothing to take.
  if (link.isFetching) return <PaperSkeleton />;
  if (link.error)
    return <AttemptLoadFailure error={link.error} backHref={backHref} onRetry={() => void link.refetch()} />;
  return <GoTo href={backHref} note={t("returning")} />;
}
