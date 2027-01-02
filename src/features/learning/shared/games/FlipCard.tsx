"use client";

import { MathText } from "@/features/learning/shared/math/MathText";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import type { ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import { Check } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { BOARD_CARD_BORDER, BOARD_CARD_CLASS } from "./panelLook";

/** A question on the front, its answer key and explanation on the back; shared by the exam builder and the student's review. */
export function FlipCard({
  card,
  isFlipped,
  onFlip,
  isBusy = false,
}: {
  card: ExamFlashcard;
  isFlipped: boolean;
  onFlip: () => void;
  /** The back is still being read from the server. */
  isBusy?: boolean;
}) {
  const t = useTranslations("examBuilder.flashcards");
  return (
    <button
      type="button"
      aria-pressed={isFlipped}
      aria-busy={isBusy}
      disabled={isBusy}
      aria-label={isFlipped ? t("showQuestion") : t("showAnswer")}
      onClick={onFlip}
      className="group w-full rounded-card text-left outline-none perspective-distant focus-visible:ring-2 focus-visible:ring-ring disabled:animate-pulse"
    >
      <span
        className={cn(
          "grid transition-transform duration-slow transform-3d motion-reduce:transition-none",
          isFlipped && "rotate-y-180",
        )}
      >
        <CardFace card={card} isBack={false} />
        <CardFace card={card} isBack />
      </span>
    </button>
  );
}

function CardFace({ card, isBack }: { card: ExamFlashcard; isBack: boolean }) {
  const t = useTranslations("examBuilder");
  return (
    <span
      className={cn(
        "col-start-1 row-start-1 flex min-h-80 flex-col gap-5 rounded-card border p-6 backface-hidden md:p-8",
        BOARD_CARD_CLASS,
        isBack ? "rotate-y-180 border-success" : cn(BOARD_CARD_BORDER, "group-hover:border-border-strong"),
      )}
    >
      <span className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
        <span className="flex min-w-0 items-center gap-2">
          <span className="rounded-control bg-surface-sunken px-2 py-1 font-semibold text-fg">
            {t("question.number", { number: card.number })}
          </span>
          {card.section ? <span className="truncate">{card.section}</span> : null}
        </span>
        <span className={isBack ? "font-semibold text-success" : undefined}>
          {isBack ? t("flashcards.answer") : t(`types.${card.type}`)}
        </span>
      </span>

      <span className="text-xl leading-snug font-semibold break-words whitespace-pre-wrap text-fg">
        <MathText text={card.prompt} />
      </span>

      {card.type === Q.ESSAY ? (
        isBack ? null : (
          <span className="text-sm text-fg-muted">{t("flashcards.essayHint")}</span>
        )
      ) : card.type === Q.FILL_BLANK ? (
        isBack ? (
          <span className="rounded-control bg-success-subtle px-4 py-3 text-lg font-semibold text-success">
            {card.answer}
          </span>
        ) : (
          <span className="text-sm text-fg-muted">{t("flashcards.fillHint")}</span>
        )
      ) : (
        <span className="flex flex-col gap-2">
          {card.choices.map((choice) => {
            const isStatement = card.type === Q.TRUE_FALSE;
            const isHighlighted = isBack && (choice.isCorrect || isStatement);
            return (
              <span
                key={choice.letter}
                className={cn(
                  "flex items-center gap-3 rounded-control border px-3 py-2 text-sm",
                  isBack && !isStatement && !choice.isCorrect
                    ? "border-transparent text-fg-subtle"
                    : isHighlighted && choice.isCorrect
                      ? "border-success bg-success-subtle text-fg"
                      : "border-border text-fg",
                )}
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-xs font-semibold text-fg-muted">
                  {choice.letter}
                </span>
                <span className="min-w-0 flex-1 break-words">
                  <MathText text={choice.text} />
                </span>
                {isBack && isStatement ? (
                  <span
                    className={cn(
                      "rounded-control px-2 py-0.5 text-xs font-semibold",
                      choice.isCorrect ? "bg-success text-on-brand" : "bg-danger-subtle text-danger",
                    )}
                  >
                    {t(choice.isCorrect ? "question.true" : "question.false")}
                  </span>
                ) : isBack && choice.isCorrect ? (
                  <Icon icon={Check} size="sm" className="shrink-0 text-success" />
                ) : null}
              </span>
            );
          })}
        </span>
      )}

      {isBack && card.explanation ? (
        <span className="rounded-control bg-surface-sunken px-4 py-3 text-sm text-fg">
          <span className="mb-1 block font-semibold text-fg-muted">{t("question.explanation")}</span>
          <span className="whitespace-pre-wrap">
            <MathText text={card.explanation} />
          </span>
        </span>
      ) : null}

      {!isBack ? <span className="mt-auto text-xs text-fg-muted">{t("flashcards.flipHint")}</span> : null}
    </span>
  );
}
