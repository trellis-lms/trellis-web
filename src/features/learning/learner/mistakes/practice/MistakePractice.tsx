"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { MISTAKE_SOURCES } from "@/entities/learning/mistakes/mistakes.constants";
import { useMistakeQueue } from "@/entities/learning/mistakes/mistakes.queries";
import type { Mistake, MistakeScope, MistakeSource } from "@/entities/learning/mistakes/mistakes.types";
import { GamePanel } from "@/features/learning/shared/games/GamePanel";
import { BOARD_CARD_BORDER, BOARD_CARD_CLASS } from "@/features/learning/shared/games/panelLook";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import {
  LEARNING_ROUTES,
  MISTAKE_ENTRY_PARAM,
  MISTAKE_ORIGIN_PARAM,
  MISTAKE_SOURCE_PARAM,
} from "@/shared/constants/routes/learning.routes";
import { stopSpeaking } from "@/shared/lib/speech";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { BookX, CircleCheck } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { PracticeSummary } from "./PracticeSummary";
import { QuestionBoard } from "./QuestionBoard";
import { SentenceBoard } from "./SentenceBoard";
import { useMistakePractice } from "./useMistakePractice";

const SOURCES: readonly MistakeSource[] = Object.values(MISTAKE_SOURCES);
const PANEL = { icon: BookX, tile: "bg-tint-rose", ink: "text-danger" } as const;

/** Retrying what was got wrong, one question at a time, ten at most. */
export function MistakePractice() {
  const t = useTranslations("mistakes"),
    tRoot = useTranslations(),
    params = useSearchParams();
  const scope: MistakeScope = {
    source: SOURCES.find((item) => item === params.get(MISTAKE_SOURCE_PARAM)) ?? "",
    origin: params.get(MISTAKE_ORIGIN_PARAM) ?? "",
  };
  const queue = useMistakeQueue({ ...scope, entry: params.get(MISTAKE_ENTRY_PARAM) ?? "" });
  if (ApiError.is(queue.error) && queue.error.status === HTTP_STATUS.FORBIDDEN)
    return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  if (queue.isError)
    return (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(queue.error, tRoot)}
        retryLabel={t("retry")}
        onRetry={() => void queue.refetch()}
      />
    );
  if (!queue.data)
    return (
      <div role="status" aria-label={t("loading")}>
        <Skeleton height={384} />
      </div>
    );
  return <Round first={queue.data} scope={scope} />;
}

function Round({ first, scope }: { first: readonly Mistake[]; scope: MistakeScope }) {
  const t = useTranslations("mistakes.practice"),
    router = useRouter(),
    toast = useAppToast(),
    practice = useMistakePractice(first, scope);
  const { current, index, total } = practice;
  const isLast = index + 1 >= total;
  const warn = () => toast({ body: t("saveFailed"), tone: TOAST_TONES.ERROR });
  const next = () => {
    stopSpeaking();
    practice.advance();
  };

  let board;
  if (!total)
    board = (
      <div className={cn("rounded-card border px-5 py-10", BOARD_CARD_CLASS, BOARD_CARD_BORDER)}>
        <EmptyState
          icon={<Icon icon={CircleCheck} size="lg" />}
          title={t("empty.title")}
          description={t("empty.note")}
          actions={<Button variant="primary" label={t("summary.back")} href={LEARNING_ROUTES.mistakes} />}
        />
      </div>
    );
  else if (!current)
    board = (
      <PracticeSummary
        fixed={practice.fixed}
        total={total}
        missed={practice.missed.length}
        left={practice.left}
        nextCount={practice.nextCount}
        onRetryMissed={practice.retryMissed}
        onContinue={practice.continueNext}
      />
    );
  else {
    const key = `${practice.round}:${current.id}`;
    board = (
      <>
        <div
          className={cn(
            "mx-auto flex w-full min-w-0 flex-col gap-3",
            // As wide as the card under it, which holds a player for a sentence of a video.
            current.source !== MISTAKE_SOURCES.VIDEO && "max-w-3xl",
          )}
        >
          <p className="flex flex-wrap justify-between gap-3 text-sm text-fg-muted">
            <span>{t("progress", { number: index + 1, total })}</span>
            <span>{t("fixedSoFar", { count: practice.fixed })}</span>
          </p>
          <ProgressBar label={t("progressLabel")} isLabelHidden variant="success" value={index} max={total} />
        </div>
        {current.source === MISTAKE_SOURCES.VIDEO ? (
          <SentenceBoard
            key={key}
            entry={current}
            isLast={isLast}
            check={practice.checkerFor(current)}
            onAnswer={async (result) => {
              const isStored = await practice.answerSentence(current, result);
              if (!isStored) warn();
              return isStored;
            }}
            onGiveUp={() => practice.skip(current)}
            onNext={next}
          />
        ) : (
          <QuestionBoard
            key={key}
            entry={current}
            isLast={isLast}
            onAnswer={async (reply) => {
              const verdict = await practice.answerQuestion(current, reply);
              if (verdict === null) warn();
              return verdict;
            }}
            onNext={next}
          />
        )}
      </>
    );
  }

  return (
    // The phone's answer bar is fixed to the bottom, so the page leaves room for it.
    <div className="min-w-0 pb-24 md:pb-0">
      <TrailName name={t("title")} />
      <GamePanel
        isPage
        fillsHeight
        look={PANEL}
        title={t("title")}
        note={total ? t("count", { count: total }) : undefined}
        closeLabel={t("leave")}
        onClose={() => {
          stopSpeaking();
          router.push(LEARNING_ROUTES.mistakes);
        }}
      >
        {board}
      </GamePanel>
    </div>
  );
}
