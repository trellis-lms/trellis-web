"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { MISTAKE_SOURCES } from "@/entities/learning/mistakes/mistakes.constants";
import { GamePanel } from "@/features/learning/shared/games/GamePanel";
import { BOARD_CARD_BORDER, BOARD_CARD_CLASS } from "@/features/learning/shared/games/panelLook";
import { useRouter } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { stopSpeaking } from "@/shared/lib/speech";
import { TrailName } from "@/shared/navigation/TrailName";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { BookX, CircleCheck } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { useMistakes } from "../useMistakes";
import { PracticeSummary } from "./PracticeSummary";
import { QuestionBoard } from "./QuestionBoard";
import { SentenceBoard } from "./SentenceBoard";
import { useMistakePractice } from "./useMistakePractice";

const PANEL = { icon: BookX, tile: "bg-tint-rose", ink: "text-danger" } as const;

/** Retrying what was got wrong, one question at a time, ten at most. */
export function MistakePractice() {
  const t = useTranslations("mistakes"),
    mistakes = useMistakes();
  if (!mistakes) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return <Round mistakes={mistakes} />;
}

function Round({ mistakes }: { mistakes: NonNullable<ReturnType<typeof useMistakes>> }) {
  const t = useTranslations("mistakes.practice"),
    router = useRouter(),
    toast = useAppToast(),
    practice = useMistakePractice(mistakes);
  const { current, index, total } = practice;
  const isLast = index + 1 >= total;
  const orWarn = (isStored: boolean) => {
    if (!isStored) toast({ body: t("saveFailed"), tone: TOAST_TONES.ERROR });
    return isStored;
  };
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
            now={mistakes.now}
            isLast={isLast}
            onAnswer={(result) => orWarn(practice.answerSentence(current, result))}
            onNext={next}
          />
        ) : (
          <QuestionBoard
            key={key}
            entry={current}
            isLast={isLast}
            onAnswer={(answer, isRight) => orWarn(practice.answerQuestion(current, answer, isRight))}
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
