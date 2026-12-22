"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import {
  ATTEMPT_STATES as S,
  RUNTIME_ACTIONS as A,
  SUBMIT_KINDS,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import type { SubmitKind } from "@/entities/learning/assessment/assessmentRuntime.types";
import { useRouter } from "@/i18n/navigation";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useFullScreen } from "@/shared/hooks/useFullScreen";
import { exitFullScreen, requestFullScreen } from "@/shared/lib/fullScreen";
import { formatClock } from "@/shared/lib/format";
import { ArrowLeft, ArrowRight, Clock, Maximize, Send } from "@/ui/icons/lucide";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useAssessmentRuntime } from "./AssessmentRuntimeContext";
import { ExamQuestionCard } from "./ExamQuestionCard";
import { useAttemptWork, type ActiveAttempt } from "./useAttemptWork";
import { useExamClock } from "./useExamClock";
import { attemptClockNow } from "./attemptClock";
import { useExamFocusRecord } from "./useExamFocusRecord";
import { QuestionNavigator } from "./QuestionNavigator";
import {
  QUESTIONS_PER_PAGE,
  pageCount,
  pageOfQuestion,
  questionAnchor,
  readFlags,
  writeFlags,
} from "./examPaging";

const LEAVE_TOAST_ID = "exam-leave-warning";
// Handing in is the normal end of a paper, not a destructive act.
const SUBMIT_VARIANT = "primary";

/**
 * The page a taker answers on, outside the app shell: the exam's title, the clock, the progress and
 * "Nộp bài" on top, the questions below. It serves a class round and a link round alike; `backHref`
 * is the summary page it returns to once the paper is handed in.
 */
export function ExamTakingPage({ roundId, backHref }: { roundId: string; backHref: string }) {
  const runtime = useAssessmentRuntime(),
    t = useTranslations("learnerRounds.exam"),
    delivery = runtime.deliveries.find((item) => item.id === roundId),
    attempt = delivery?.history.find((item) => item.state === S.ACTIVE && item.questions && item.responses);
  if (!delivery)
    return (
      <div className="p-6">
        <EmptyState
          title={t("notFoundTitle")}
          description={t("notFoundNote")}
          actions={<Button variant="secondary" label={t("backToSummary")} href={backHref} />}
        />
      </div>
    );
  // Nothing open to answer (handed in, expired, or opened by hand): the summary is where it ends.
  if (!attempt) return <ReturnToSummary backHref={backHref} />;
  return (
    <ExamPaper
      key={`${attempt.id}:${runtime.generation}`}
      delivery={delivery}
      attempt={attempt}
      backHref={backHref}
    />
  );
}

function ReturnToSummary({ backHref }: { backHref: string }) {
  const router = useRouter(),
    t = useTranslations("learnerRounds.exam");
  useEffect(() => {
    router.replace(backHref);
  }, [router, backHref]);
  return (
    <p role="status" className="p-6 text-sm text-fg-muted">
      {t("returning")}
    </p>
  );
}

function ExamPaper({
  delivery,
  attempt,
  backHref,
}: {
  delivery: LearnerDelivery;
  attempt: ActiveAttempt;
  backHref: string;
}) {
  const runtime = useAssessmentRuntime(),
    t = useTranslations("learnerRounds.exam"),
    tPaper = useTranslations("learnerRounds.paper"),
    tRuntime = useTranslations("importFirst.runtime"),
    router = useRouter(),
    showToast = useAppToast(),
    fullScreen = useFullScreen(),
    work = useAttemptWork(delivery, attempt);
  // The store answers the count a render later, so the warning counts the leaves it has just recorded.
  const leaves = useRef(attempt.leaveCount);
  const handingIn = useRef(false);

  async function handIn(kind: SubmitKind) {
    if (handingIn.current) return;
    handingIn.current = true;
    const ok = await work.apply(A.SUBMIT, kind);
    if (!ok) {
      handingIn.current = false;
      return;
    }
    exitFullScreen();
    router.replace(backHref);
  }

  useExamFocusRecord({
    enabled: true,
    watchFullScreen: delivery.requireFullScreen,
    onLeave: async (event) => {
      const result = await runtime.run(
        { kind: A.RECORD_LEAVE, sessionId: delivery.id, attemptId: attempt.id, event },
        runtime.generation,
      );
      if (!result.ok) return;
      leaves.current += 1;
      const limit = delivery.autoSubmitAfterLeaves;
      if (limit !== null && leaves.current >= limit) {
        await handIn(SUBMIT_KINDS.LEAVE_LIMIT);
        return;
      }
      showToast({
        tone: TOAST_TONES.INFO,
        body: tPaper("leftWarning", { count: leaves.current }),
        // The newest count replaces the last warning instead of stacking over the paper.
        uniqueID: LEAVE_TOAST_ID,
      });
    },
  });
  // Read once: the countdown then runs on real time from this instant of the attempt clock.
  const [clockNow] = useState(() => attemptClockNow(attempt.id, delivery.now));
  const remaining = useExamClock({
    now: clockNow,
    expiresAt: attempt.expiresAt ?? undefined,
    onTimeUp: () => void handIn(SUBMIT_KINDS.TIME_UP),
  });

  const showFullScreenBar = delivery.requireFullScreen && fullScreen.supported && !fullScreen.active;
  const total = attempt.questions?.length ?? 0;
  const revisionIds = attempt.questions?.map((q) => q.revisionId) ?? [];
  const pages = pageCount(total);
  const [page, setPage] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [flagged, setFlagged] = useState<ReadonlySet<string>>(() => new Set(readFlags(attempt.id)));
  const start = page * QUESTIONS_PER_PAGE;
  const onPage = attempt.questions?.slice(start, start + QUESTIONS_PER_PAGE) ?? [];
  const unanswered = total - work.answered;
  const flaggedCount = revisionIds.filter((id) => flagged.has(id)).length;
  const isLastPage = page === pages - 1;

  function toggleFlag(revisionId: string) {
    const next = new Set(flagged);
    if (next.has(revisionId)) next.delete(revisionId);
    else next.add(revisionId);
    setFlagged(next);
    writeFlags(attempt.id, [...next]);
  }
  // The target may sit on another page: render that page first, then scroll to the question.
  function jumpTo(index: number) {
    flushSync(() => setPage(pageOfQuestion(index)));
    document.getElementById(questionAnchor(index))?.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function turnPage(next: number) {
    flushSync(() => setPage(next));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex min-h-dvh min-w-0 flex-col bg-canvas">
      <header className="sticky top-0 z-sticky border-b border-border bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-6xl min-w-0 items-center gap-3 px-4 sm:gap-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold">{delivery.name}</h1>
            <p className="hidden truncate text-xs text-fg-muted sm:block">{delivery.title}</p>
          </div>
          {remaining !== null && delivery.durationMinutes ? (
            <span
              role="timer"
              aria-label={t("timeLeft")}
              className="inline-flex items-center gap-1.5 rounded-control border border-border px-3 py-1.5 text-sm font-semibold tabular-nums"
            >
              <Icon icon={Clock} size="sm" color="secondary" />
              {formatClock(remaining)}
            </span>
          ) : null}
          {attempt.leaveCount > 0 ? (
            <Badge variant="warning" label={tPaper("leftCount", { count: attempt.leaveCount })} />
          ) : null}
          <Button
            variant="primary"
            icon={<Icon icon={Send} />}
            label={t("submit")}
            isDisabled={work.busy}
            onClick={() => setConfirming(true)}
          />
        </div>
        {showFullScreenBar ? (
          <div className="border-t border-border bg-warning-subtle">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
              <p className="min-w-0 text-sm">{t("fullScreenNote")}</p>
              <Button
                size="sm"
                variant="secondary"
                icon={<Icon icon={Maximize} size="sm" />}
                label={t("fullScreenAction")}
                onClick={requestFullScreen}
              />
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto grid w-full max-w-6xl min-w-0 flex-1 items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:py-8">
        <aside className="min-w-0 lg:sticky lg:top-24">
          <QuestionNavigator
            revisionIds={revisionIds}
            answeredIds={work.answeredIds}
            flaggedIds={flagged}
            currentPage={page}
            pageOf={pageOfQuestion}
            onJump={jumpTo}
          />
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          {onPage.map((question, offset) => {
            const response = work.responses.find((r) => r.revisionId === question.revisionId);
            return response ? (
              <ExamQuestionCard
                key={question.revisionId}
                question={question}
                index={start + offset}
                total={total}
                response={response}
                flagged={flagged.has(question.revisionId)}
                disabled={work.busy}
                onChange={work.change}
                onToggleFlag={() => toggleFlag(question.revisionId)}
              />
            ) : null;
          })}

          <nav
            aria-label={t("pages")}
            className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-3 sm:flex-nowrap sm:p-4"
          >
            <Button
              variant="secondary"
              icon={<Icon icon={ArrowLeft} />}
              label={t("previousPage")}
              isDisabled={page === 0}
              onClick={() => turnPage(page - 1)}
            />
            {/* On a phone the count takes its own row, so both buttons keep their full label. */}
            <span className="order-first w-full text-center text-sm whitespace-nowrap text-fg-muted tabular-nums sm:order-none sm:w-auto">
              {t("pageOf", { page: page + 1, total: pages })}
            </span>
            {isLastPage ? (
              <Button
                variant="primary"
                icon={<Icon icon={Send} />}
                label={t("submit")}
                isDisabled={work.busy}
                onClick={() => setConfirming(true)}
              />
            ) : (
              <Button
                variant="primary"
                icon={<Icon icon={ArrowRight} />}
                label={t("nextPage")}
                onClick={() => turnPage(page + 1)}
              />
            )}
          </nav>

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-1">
            <p
              role="status"
              className={`text-xs ${work.error ? "text-danger" : work.saved ? "text-success" : "text-fg-muted"}`}
            >
              {work.error
                ? tRuntime(work.error)
                : work.unsaved
                  ? tRuntime("unsaved")
                  : work.saved
                    ? tRuntime("saved")
                    : tRuntime("saveNote")}
            </p>
            <Button
              size="sm"
              variant="ghost"
              label={tRuntime("save")}
              isDisabled={work.busy}
              onClick={() => void work.apply(A.SAVE)}
            />
          </div>
        </div>
      </main>

      <AlertDialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        title={t("confirmTitle")}
        description={
          unanswered || flaggedCount
            ? t("confirmPending", { unanswered, flagged: flaggedCount })
            : t("confirmAllDone")
        }
        actionLabel={t("submit")}
        actionVariant={SUBMIT_VARIANT}
        cancelLabel={t("keepWorking")}
        isActionLoading={work.busy}
        onAction={() => {
          setConfirming(false);
          void handIn(SUBMIT_KINDS.MANUAL);
        }}
      />
    </div>
  );
}
