"use client";

import { useTranslations } from "next-intl";
import { formatClock } from "@/features/learning/shared/learning.format";
import { Bookmark, Check, Play } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { Icon } from "@astryxdesign/core/Icon";
import {
  DICTATION_TOKEN_STATES,
  SHOWCASE_ACCURACY_PERCENT,
  SHOWCASE_DICTATION,
  SHOWCASE_LINES,
  SHOWCASE_LINE_INDEX,
  SHOWCASE_WORD_INDEX,
  type DictationState,
} from "./videoShowcase.constants";

/** Rows past the third are hidden on a phone, so the popover has room under the active row. */
const PHONE_ROWS = 3;

/** Same tokens as the real dictation panel, so the marks mean what they mean on the study screen. */
const TOKEN_CLASSES: Record<DictationState, string> = {
  [DICTATION_TOKEN_STATES.CORRECT]: "bg-success-subtle text-fg",
  [DICTATION_TOKEN_STATES.WRONG]: "bg-danger-subtle text-fg",
};
const DICTATION_DELAYS = ["stagger-3", "stagger-6", "stagger-9", "stagger-12"] as const;

type PanelProps = { isStill: boolean; paused: string | false };

/** Dictation: the hidden sentence replayed, what was typed with each word marked, and the score. */
export function DictationScene({ isStill }: PanelProps) {
  const t = useTranslations("videoStudy.dictation");
  return (
    <div className="flex h-full flex-col justify-center gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fg text-canvas">
          <Icon icon={Play} size="sm" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">{t("play")}</p>
          <p className="truncate text-xs text-fg-muted">{t("answerLabel")}</p>
        </div>
      </div>
      <p className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-control border border-border bg-canvas px-3 py-2 text-base font-medium">
        {SHOWCASE_DICTATION.map(({ word, state }, index) => (
          <span
            key={word}
            className={cn(
              "rounded-control px-1.5 py-0.5",
              TOKEN_CLASSES[state],
              !isStill && "animate-appear",
              DICTATION_DELAYS[index],
            )}
          >
            {word}
          </span>
        ))}
      </p>
      <div className={cn("flex items-center gap-3", !isStill && "animate-appear stagger-14")}>
        <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken">
          {/* Three of four words right: the bar matches SHOWCASE_ACCURACY_PERCENT. */}
          <span className="absolute inset-y-0 left-0 w-3/4 rounded-full bg-success" />
        </span>
        <span className="shrink-0 text-xs font-semibold text-fg tabular-nums">
          {t("accuracy", { percent: SHOWCASE_ACCURACY_PERCENT })}
        </span>
      </div>
    </div>
  );
}

/** Transcript with a word clicked: its popover offers the meaning and "Save word". */
export function WordsScene({ isStill }: PanelProps) {
  const t = useTranslations("videoStudy");
  const tm = useTranslations("home.videoShowcase.mock");
  const activeIndex = SHOWCASE_LINE_INDEX.WORDS;
  const meaning = tm("meaning");
  const word = SHOWCASE_LINES[activeIndex]?.words[SHOWCASE_WORD_INDEX] ?? "";
  return (
    <div className="relative h-full overflow-hidden">
      <ul>
        {SHOWCASE_LINES.map((line, index) => {
          const isActive = index === activeIndex;
          return (
            <li
              key={line.startSeconds}
              className={cn(
                "h-9 items-center gap-3 px-3 text-sm",
                index < PHONE_ROWS ? "flex" : "hidden sm:flex",
                isActive ? "bg-brand/10 font-medium text-fg" : "text-fg-muted",
              )}
            >
              <span className="w-8 shrink-0 font-mono text-xs text-fg-subtle tabular-nums">
                {formatClock(line.startSeconds)}
              </span>
              <span className="flex min-w-0 gap-x-1 whitespace-nowrap">
                {line.words.map((text, wordIndex) => {
                  const isPicked = isActive && wordIndex === SHOWCASE_WORD_INDEX;
                  return (
                    <span key={`${text}-${wordIndex}`} className="relative">
                      {text}
                      {isPicked ? (
                        <span
                          className={cn(
                            "absolute inset-x-0 -bottom-0.5 h-0.5 origin-left bg-fg-brand",
                            !isStill && "animate-grow-x stagger-3",
                          )}
                        />
                      ) : null}
                    </span>
                  );
                })}
              </span>
              {isActive ? (
                <span className="ml-auto flex shrink-0 items-center gap-1 text-xs text-fg-muted">
                  <Icon icon={Bookmark} size="sm" />
                  <span className="hidden sm:inline">{t("transcript.saveSentence")}</span>
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div
        className={cn(
          "absolute inset-x-2 bottom-2 flex items-center gap-3 rounded-card border border-border bg-canvas p-3 sm:inset-x-auto sm:right-3 sm:w-64",
          !isStill && "animate-appear stagger-5",
        )}
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-fg">{word}</p>
          <p className="truncate text-xs text-fg-muted">{meaning}</p>
        </div>
        <span className="relative grid h-8 w-24 shrink-0 place-items-center">
          <span
            className={cn(
              "absolute inset-0 grid place-items-center rounded-control bg-fg text-xs font-semibold text-canvas",
              isStill ? "opacity-0" : "animate-tick-out stagger-14",
            )}
          >
            {t("popover.save")}
          </span>
          <span
            className={cn(
              "absolute inset-0 flex items-center justify-center gap-1 rounded-control border border-border bg-success-subtle text-xs font-semibold text-success",
              !isStill && "animate-tick-in stagger-14",
            )}
          >
            <Icon icon={Check} size="sm" />
            {t("popover.saved")}
          </span>
        </span>
      </div>
    </div>
  );
}
