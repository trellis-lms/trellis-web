"use client";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { PaperQuestion, RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { useFullScreen } from "@/shared/hooks/useFullScreen";
import { requestFullScreen } from "@/shared/lib/fullScreen";
import { formatClock } from "@/shared/lib/format";
import { ArrowLeft, ArrowRight, Clock, Maximize, Send } from "@/ui/icons/lucide";
import { ExamQuestionCard } from "./ExamQuestionCard";
import { QuestionNavigator } from "./QuestionNavigator";
import {
  QUESTIONS_PER_PAGE,
  pageCount,
  pageOfQuestion,
  questionAnchor,
  readFlags,
  writeFlags,
} from "./examPaging";

/** The newest leave count replaces the last warning instead of stacking over the paper. */
export const LEAVE_TOAST_ID = "exam-leave-warning";
// Handing in is the normal end of a paper, not a destructive act.
const SUBMIT_VARIANT = "primary";

export const SAVE_TONES = {
  MUTED: "text-fg-muted",
  SUCCESS: "text-success",
  ERROR: "text-danger",
} as const;
export type SaveTone = (typeof SAVE_TONES)[keyof typeof SAVE_TONES];

/** What the paper shows of the answers; the sample runtime and the server each keep their own. */
export type PaperWork = {
  responses: readonly RuntimeResponse[];
  answered: number;
  answeredIds: ReadonlySet<string>;
  /** A hand-in is on its way: the paper is locked. */
  busy: boolean;
  /**
   * The line under the paper saying whether the answers are saved. While `isFailing` (they are not
   * reaching the server) it is repeated under the header, where it is seen from any question.
   */
  status: { text: string; tone: SaveTone; isFailing?: boolean };
  /** A short note on a question, by revision id (an answer replaced by a newer one). */
  notes?: ReadonlyMap<string, string>;
  change: (value: RuntimeResponse) => void;
  save: () => void;
};

/**
 * The page a taker answers on, outside the app shell: the exam's title, the clock, the progress and
 * "Nộp bài" on top, the questions below, five to a page. It draws the paper and knows nothing of
 * where the answers go: the sample runtime and the server each plug their own `work` in.
 */
export function ExamPaperView({
  title,
  subtitle,
  questions,
  work,
  remaining,
  leaveCount,
  requireFullScreen,
  flagScope,
  notice,
  onHandIn,
  onLeave,
}: {
  title: string;
  subtitle?: string | undefined;
  questions: readonly PaperQuestion[];
  work: PaperWork;
  /** Seconds left; null hides the clock. */
  remaining: number | null;
  leaveCount: number;
  requireFullScreen: boolean;
  /** The taker's flags are kept per attempt in this tab. */
  flagScope: string;
  /** A line under the header that the taker must not miss (the clock ran out). */
  notice?: string | undefined;
  onHandIn: () => void;
  /** Offers a way back out of the paper, where leaving does not end the attempt. */
  onLeave?: (() => void) | undefined;
}) {
  const t = useTranslations("learnerRounds.exam"),
    tPaper = useTranslations("learnerRounds.paper"),
    tRuntime = useTranslations("importFirst.runtime"),
    fullScreen = useFullScreen();
  const body = useRef<HTMLElement>(null);
  const showFullScreenBar = requireFullScreen && fullScreen.supported && !fullScreen.active;
  const total = questions.length;
  const revisionIds = questions.map((q) => q.revisionId);
  const pages = pageCount(total);
  const [page, setPage] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [flagged, setFlagged] = useState<ReadonlySet<string>>(() => new Set(readFlags(flagScope)));
  const start = page * QUESTIONS_PER_PAGE;
  const onPage = questions.slice(start, start + QUESTIONS_PER_PAGE);
  const unanswered = total - work.answered;
  const flaggedCount = revisionIds.filter((id) => flagged.has(id)).length;
  const isLastPage = page === pages - 1;

  function toggleFlag(revisionId: string) {
    const next = new Set(flagged);
    if (next.has(revisionId)) next.delete(revisionId);
    else next.add(revisionId);
    setFlagged(next);
    writeFlags(flagScope, [...next]);
  }
  // The target may sit on another page: render that page first, then scroll to the question.
  function jumpTo(index: number) {
    flushSync(() => setPage(pageOfQuestion(index)));
    document.getElementById(questionAnchor(index))?.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function turnPage(next: number) {
    flushSync(() => setPage(next));
    // The paper may sit in its own scrolling box, so the window is not what to scroll.
    (body.current?.closest("dialog") ?? window).scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex min-h-dvh min-w-0 flex-col bg-canvas">
      <header className="sticky top-0 z-sticky border-b border-border bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-6xl min-w-0 items-center gap-3 px-4 sm:gap-4 sm:px-6">
          {onLeave ? (
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              label={t("leave")}
              icon={<Icon icon={ArrowLeft} />}
              onClick={onLeave}
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold">{title}</h1>
            {subtitle ? <p className="hidden truncate text-xs text-fg-muted sm:block">{subtitle}</p> : null}
          </div>
          {remaining !== null ? (
            <span
              role="timer"
              aria-label={t("timeLeft")}
              className="inline-flex items-center gap-1.5 rounded-control border border-border px-3 py-1.5 text-sm font-semibold tabular-nums"
            >
              <Icon icon={Clock} size="sm" color="secondary" />
              {formatClock(remaining)}
            </span>
          ) : null}
          {leaveCount > 0 ? (
            <Badge variant="warning" label={tPaper("leftCount", { count: leaveCount })} />
          ) : null}
          <Button
            variant="primary"
            icon={<Icon icon={Send} />}
            label={t("submit")}
            isDisabled={work.busy}
            onClick={() => setConfirming(true)}
          />
        </div>
        {notice ? (
          <p
            role="status"
            className="border-t border-border bg-info-subtle px-4 py-2 text-center text-sm sm:px-6"
          >
            {notice}
          </p>
        ) : null}
        {work.status.isFailing ? (
          // Seen only: the status line under the paper is the live region that reads it out.
          <p
            aria-hidden
            className="border-t border-border bg-danger-subtle px-4 py-2 text-center text-sm sm:px-6"
          >
            {work.status.text}
          </p>
        ) : null}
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

      <main
        ref={body}
        className="mx-auto grid w-full max-w-6xl min-w-0 flex-1 items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:py-8"
      >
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
                note={work.notes?.get(question.revisionId)}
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
            <p role="status" className={`text-xs ${work.status.tone}`}>
              {work.status.text}
            </p>
            <Button
              size="sm"
              variant="ghost"
              label={tRuntime("save")}
              isDisabled={work.busy}
              onClick={work.save}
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
          onHandIn();
        }}
      />
    </div>
  );
}
