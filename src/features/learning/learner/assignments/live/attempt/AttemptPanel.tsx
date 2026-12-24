"use client";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  ATTEMPT_ERROR_MESSAGES,
  ATTEMPT_STATES,
  RESULT_STATUS,
} from "@/entities/examAttempts/examAttempts.constants";
import { useStartAttempt } from "@/entities/examAttempts/examAttempts.queries";
import { ASSIGNMENT_STATUS } from "@/entities/examRounds/examRounds.constants";
import type { AssignmentItem, ExamAssignment } from "@/entities/examRounds/examRounds.types";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { formatDateTime } from "@/shared/lib/format";
import { exitFullScreen, requestFullScreen } from "@/shared/lib/fullScreen";
import { Play } from "@/ui/icons/lucide";

/**
 * What the student can do with the paper now: start it (after the rules, the first time), go
 * back to the running attempt, or read when and how it was handed in and open its result.
 */
export function AttemptPanel({ detail }: { detail: ExamAssignment }) {
  const t = useTranslations("examRounds.attempt");
  const { item } = detail;
  const used = item.attemptsUsed ?? 0;
  const running = item.runningAttemptId;
  const handedIn = !running && used > 0;
  if (!running && !item.canStart && !handedIn && item.status !== ASSIGNMENT_STATUS.MISSED) return null;
  return (
    <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5">
      {running ? (
        <p className="text-sm">
          {t(detail.durationMinutes || item.closesAt ? "runningNoteTimed" : "runningNote")}
        </p>
      ) : item.canStart && used === 0 ? (
        <RulesNotice detail={detail} />
      ) : null}
      {handedIn ? <HandedIn item={item} used={used} /> : null}
      {running || item.canStart ? (
        <div className="flex flex-wrap items-center gap-3">
          <StartButton detail={detail} label={t(running ? "continue" : used ? "startAgain" : "start")} />
          {detail.maxAttempts ? (
            <span className="text-sm text-fg-muted">
              {t("attemptsUsed", { used, max: detail.maxAttempts })}
            </span>
          ) : null}
        </div>
      ) : item.status === ASSIGNMENT_STATUS.MISSED && !handedIn ? (
        <p className="text-sm text-fg-muted">{t("missedNote")}</p>
      ) : null}
    </section>
  );
}

function RulesNotice({ detail }: { detail: ExamAssignment }) {
  const t = useTranslations("examRounds.attempt.rules");
  const lines = [
    detail.durationMinutes ? t("duration", { count: detail.durationMinutes }) : t("noDuration"),
    ...(detail.item.closesAt ? [t("closing")] : []),
    detail.maxAttempts ? t("attempts", { count: detail.maxAttempts }) : t("manyAttempts"),
    ...(detail.requireFullScreen ? [t("fullScreen")] : []),
    ...(detail.leaveLimit ? [t("leaveLimit", { count: detail.leaveLimit })] : []),
    t("autosave"),
    t(detail.releaseAtHandIn ? "resultsAtOnce" : "resultsLater"),
  ];
  return (
    <div className="space-y-2">
      <h2 className="text-base font-semibold">{t("title")}</h2>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

function StartButton({ detail, label }: { detail: ExamAssignment; label: string }) {
  const start = useStartAttempt(),
    router = useRouter(),
    roundId = detail.item.id,
    key = useAttemptKey(`${roundId}:start`, "start");
  const feedback = useMutationFeedback({ error: { codeMessages: ATTEMPT_ERROR_MESSAGES } });
  function onStart() {
    // Browsers allow full screen only inside the click, so it is asked before the request.
    if (detail.requireFullScreen) requestFullScreen();
    start.mutate(
      { roundId, key: key.current() },
      {
        onSuccess: (view) => {
          key.settle(true);
          router.push(
            view.state === ATTEMPT_STATES.HANDED_IN
              ? LEARNING_ROUTES.assignmentReceipt(roundId, view.id)
              : LEARNING_ROUTES.assignmentTake(roundId, view.id),
          );
        },
        onError: (cause) => {
          key.settle(!isOutcomeUnknown(cause));
          exitFullScreen();
          feedback.onError(cause);
        },
      },
    );
  }
  return (
    <Button
      variant="primary"
      icon={<Icon icon={Play} />}
      label={label}
      isLoading={start.isPending}
      onClick={onStart}
    />
  );
}

/** When and how the last paper was handed in, its score once open, and the way to its result. */
function HandedIn({ item, used }: { item: AssignmentItem; used: number }) {
  const t = useTranslations("examRounds.attempt"),
    locale = useLocale() as Locale,
    linkBack = useReturnLink();
  const isReleased = item.resultStatus === RESULT_STATUS.RELEASED;
  return (
    <div className="space-y-1">
      <p className="text-base font-semibold">{t("handedInTitle")}</p>
      {item.lastHandedInAt ? (
        <p className="text-sm">
          {t("handedInWhen", { date: formatDateTime(item.lastHandedInAt, locale) })}
          {item.lastHandInKind ? <span className="ml-1">{t(`kinds.${item.lastHandInKind}`)}</span> : null}
        </p>
      ) : (
        <p className="text-sm">{t("handedInCount", { count: used })}</p>
      )}
      {item.score !== undefined && item.maxScore !== undefined ? (
        <p className="text-sm">
          {t("score")} <PaperScore score={item.score} maximum={item.maxScore} />
        </p>
      ) : isReleased ? null : (
        <p className="text-sm text-fg-muted">{t("resultsLater")}</p>
      )}
      {isReleased && item.lastHandedInAttemptId ? (
        <span className="flex pt-2">
          <Button
            variant="secondary"
            label={t("seeResult")}
            href={linkBack(LEARNING_ROUTES.result(item.lastHandedInAttemptId))}
          />
        </span>
      ) : null}
    </div>
  );
}
