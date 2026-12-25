"use client";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { PARTICIPANT_PAGE_MAX, RELEASABLE } from "@/entities/examRounds/examRounds.constants";
import { useRoundParticipants } from "@/entities/examRounds/examRounds.queries";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ReleaseDialog } from "./ReleaseDialog";
import { useRoundErrorText } from "./useRoundErrorText";
import { useSeatName } from "./useSeatName";

/** Every paper of a round that is ready to go out, a page at a time; each page is released on its own. */
export function RoundReleaseDialog({ roundId, onClose }: { roundId: string; onClose: () => void }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    seatName = useSeatName();
  const ready = useRoundParticipants(
    roundId,
    { paperStatus: RELEASABLE },
    { pageSize: PARTICIPANT_PAGE_MAX },
  );
  const { items, ...pager } = useCursorPages(ready);
  const papers = (items ?? []).flatMap((student) =>
    student.attemptId && student.gradeNumber
      ? [
          {
            studentId: student.studentId,
            guestId: student.guestId,
            name: seatName(student),
            email: student.email,
            attemptId: student.attemptId,
            gradeNumber: student.gradeNumber,
          },
        ]
      : [],
  );
  const placeholder = items ? null : ready.isError ? (
    <ErrorState
      title={t("common.loadFailed")}
      description={errorText(ready.error)}
      retryLabel={t("common.retry")}
      onRetry={() => void ready.refetch()}
    />
  ) : (
    <Skeleton height={120} />
  );
  return (
    <ReleaseDialog
      roundId={roundId}
      papers={papers}
      list={{ placeholder, pager: <CursorPager pager={pager} />, hasMore: pager.totalPages > 1 }}
      onClose={onClose}
    />
  );
}
