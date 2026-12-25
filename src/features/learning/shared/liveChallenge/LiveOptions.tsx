"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import {
  LIVE_QUESTION_KINDS as K,
  LIVE_TRUTH_OPTIONS as T,
} from "@/entities/liveChallenge/liveChallenge.constants";
import type { LiveOption, LiveQuestion, LiveReveal } from "@/entities/liveChallenge/liveChallenge.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import { Check } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { LIVE_SCALES, optionLetter, optionTile, type LiveScale } from "./liveLook";

const SIZES: Record<LiveScale, { list: string; tile: string; text: string; mark: string }> = {
  screen: {
    list: "gap-4 md:grid-cols-2",
    tile: "min-h-24 gap-5 px-6 py-5 xl:min-h-32 2xl:min-h-40",
    text: "text-2xl xl:text-3xl 2xl:text-4xl",
    mark: "size-12 text-2xl",
  },
  desk: {
    list: "gap-4 md:grid-cols-2",
    tile: "min-h-20 gap-4 px-5 py-4",
    text: "text-lg xl:text-2xl",
    mark: "size-10 xl:size-14 xl:text-2xl",
  },
  phone: { list: "gap-3", tile: "min-h-16 gap-3 px-4 py-3", text: "text-lg", mark: "size-9" },
};
const SHARE_MAX = 100;

function tileClass(tile: {
  size: string;
  idle: string;
  isChosen: boolean;
  isRight: boolean;
  isRevealed: boolean;
  isDimmed: boolean;
}) {
  return cn(
    "relative flex w-full min-w-0 items-center overflow-hidden rounded-card border-2 text-left font-semibold",
    "transition-[opacity,translate] duration-fast ease-standard",
    tile.size,
    !tile.isRevealed
      ? tile.idle
      : tile.isRight
        ? "border-success bg-tint-mint"
        : "border-border bg-surface text-fg-muted",
    tile.isDimmed && "opacity-50",
    tile.isChosen && "outline-4 outline-offset-2 outline-fg",
  );
}

type Props = {
  question: LiveQuestion;
  scale: LiveScale;
  reveal: LiveReveal | null;
  /** What this player picked: ticked, but not judged until the reveal. */
  chosen?: readonly string[];
  /** Absent on the teacher's screens, where the answers are only shown. */
  onPick?: (optionId: string) => void;
  /** How many answered, to size the bars after the close. */
  answeredCount?: number;
  className?: string;
};

/** The answers of the question, each with its own colour, shape and letter on every screen. */
export function LiveOptions({
  question,
  scale,
  reveal,
  chosen = [],
  onPick,
  answeredCount = 0,
  className,
}: Props) {
  const t = useTranslations("liveChallenge.question");
  const size = SIZES[scale];
  const isMany = question.kind === K.MULTIPLE;
  const textOf = ({ id, text }: LiveOption) =>
    question.kind !== K.TRUE_FALSE ? text : id === T.TRUE ? t("true") : id === T.FALSE ? t("false") : text;
  return (
    <ul className={cn("grid min-w-0", size.list, className)}>
      {question.options.map((option, slot) => {
        const look = optionTile(slot),
          isChosen = chosen.includes(option.id),
          isRight = reveal?.correct.includes(option.id) ?? false,
          count = reveal?.counts[option.id] ?? 0;
        const tile = tileClass({
          size: size.tile,
          idle: look.idle,
          isChosen,
          isRight,
          isRevealed: Boolean(reveal),
          isDimmed: !reveal && !onPick && chosen.length > 0 && !isChosen,
        });
        const content = (
          <>
            <span
              className={cn(
                "relative flex shrink-0 items-center justify-center rounded-control font-semibold",
                size.mark,
                reveal && !isRight ? "bg-surface-sunken text-fg-muted" : look.mark,
              )}
            >
              {optionLetter(slot)}
            </span>
            <span className={cn("relative min-w-0 flex-1 break-words", size.text)}>
              <MathText text={textOf(option)} />
              {reveal && isChosen ? (
                <span className="block text-sm font-medium text-fg-muted">{t("yourChoice")}</span>
              ) : null}
            </span>
            {reveal ? (
              <span className="relative flex shrink-0 items-center gap-3">
                {scale !== LIVE_SCALES.PHONE ? (
                  <span className={cn("tabular-nums", size.text)}>
                    <span aria-hidden="true">{count}</span>
                    <span className="sr-only">{t("picked", { count })}</span>
                  </span>
                ) : null}
                {isRight ? (
                  <span
                    className={cn(
                      "flex items-center justify-center rounded-control bg-success text-on-brand",
                      size.mark,
                    )}
                  >
                    <Icon icon={Check} size={scale === LIVE_SCALES.SCREEN ? "lg" : "md"} />
                    <span className="sr-only">{t("rightAnswer")}</span>
                  </span>
                ) : null}
              </span>
            ) : isChosen ? (
              <Icon icon={Check} size="md" className="relative shrink-0" />
            ) : (
              <Icon icon={look.icon} size="md" className="relative shrink-0 fill-current opacity-30" />
            )}
            {reveal && scale !== LIVE_SCALES.PHONE && answeredCount > 0 ? (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-surface-sunken">
                <span
                  className={cn(
                    "block h-full origin-left animate-grow-x",
                    isRight ? "bg-success" : "bg-border-strong",
                  )}
                  style={{ width: `${(count / answeredCount) * SHARE_MAX}%` }}
                />
              </span>
            ) : null}
          </>
        );
        return (
          <li key={option.id} className="flex min-w-0">
            {onPick ? (
              <button
                type="button"
                aria-pressed={isMany ? isChosen : undefined}
                className={cn(
                  tile,
                  "cursor-pointer focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-0.5",
                )}
                onClick={() => onPick(option.id)}
              >
                {content}
              </button>
            ) : (
              <div className={tile}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
