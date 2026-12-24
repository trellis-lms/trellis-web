"use client";
import { useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ATTEMPT_ERROR_MESSAGES, ATTEMPT_STATES } from "@/entities/examAttempts/examAttempts.constants";
import { useMyAttempt, useStartAttempt } from "@/entities/examAttempts/examAttempts.queries";
import { lastAttemptOf, rememberAttempt } from "@/entities/examAttempts/examAttempts.storage";
import { ASSIGNMENT_STATUS } from "@/entities/examRounds/examRounds.constants";
import type { ExamAssignment } from "@/entities/examRounds/examRounds.types";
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
 * back to the running attempt, or read when and how it was handed in. No score: results come
 * from the teacher's release.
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
      {handedIn ? <HandedIn roundId={item.id} used={used} /> : null}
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
    t("resultsLater"),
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
          rememberAttempt(roundId, view.id);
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

const subscribeStorage = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};
const noAttempt = () => undefined;

/**
 * When and how the last attempt was handed in. The assignment does not name a handed-in attempt,
 * so this reads the one this browser last opened; elsewhere it says only how many were handed in.
 */
function HandedIn({ roundId, used }: { roundId: string; used: number }) {
  const t = useTranslations("examRounds.attempt"),
    locale = useLocale() as Locale;
  // Read after hydration: the server has no storage, so it renders the count alone.
  const attemptId = useSyncExternalStore(subscribeStorage, () => lastAttemptOf(roundId), noAttempt);
  const attempt = useMyAttempt(attemptId);
  const view = attempt.data?.state === ATTEMPT_STATES.HANDED_IN ? attempt.data : undefined;
  return (
    <div className="space-y-1">
      <p className="text-base font-semibold">{t("handedInTitle")}</p>
      {view?.handedInAt ? (
        <p className="text-sm">
          {t("handedInWhen", { date: formatDateTime(view.handedInAt, locale) })}
          {view.handInKind ? <span className="ml-1">{t(`kinds.${view.handInKind}`)}</span> : null}
        </p>
      ) : (
        <p className="text-sm">{t("handedInCount", { count: used })}</p>
      )}
      <p className="text-sm text-fg-muted">{t("resultsLater")}</p>
    </div>
  );
}
