"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  DICTATION_TOKEN_STATES,
  SHOWCASE_DICTATION,
  SHOWCASE_LINES,
  SHOWCASE_LINE_INDEX,
} from "@/features/video-study/shared/studyDemo.constants";
import { cn } from "@/ui/lib/cn";
import { ModeCard } from "./ModeCard";

const WORDS = SHOWCASE_LINES[SHOWCASE_LINE_INDEX.DICTATION]?.words ?? [];
/** The same slip the desktop preview shows ("your" for "you") is the odd word in the bank. */
const DECOY = SHOWCASE_DICTATION.find((token) => token.state === DICTATION_TOKEN_STATES.WRONG)?.word ?? "";
const BANK = [WORDS[2], WORDS[0], WORDS[3], WORDS[1], DECOY].filter((word): word is string => Boolean(word));
const CHIP =
  "min-h-11 rounded-control px-3 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-ring";

/** Put the words of the line back in order; a word in the wrong place is struck through. */
export function RebuildCard() {
  const t = useTranslations("home.phone.modes.rebuild");
  const [answer, setAnswer] = useState<readonly string[]>([]);
  const isDone = answer.length === WORDS.length && answer.every((word, index) => word === WORDS[index]);
  return (
    <ModeCard title={t("title")} body={t("body")} className="bg-tint-amber">
      <div lang="en" className="flex min-h-24 flex-wrap content-start gap-2">
        {answer.length === 0 ? <p className="text-sm text-fg">{t("hint")}</p> : null}
        {answer.map((word, index) => {
          const isRight = word === WORDS[index];
          return (
            <button
              key={word}
              type="button"
              aria-label={`${t("remove", { word })}${isRight ? "" : `. ${t("wrong")}`}`}
              onClick={() => setAnswer(answer.filter((other) => other !== word))}
              className={cn(
                CHIP,
                isRight ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger line-through",
              )}
            >
              {word}
            </button>
          );
        })}
      </div>
      <div lang="en" className="mt-3 flex min-h-24 flex-wrap content-start gap-2">
        {isDone
          ? null
          : BANK.filter((word) => !answer.includes(word)).map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => {
                  if (answer.length < WORDS.length) setAnswer([...answer, word]);
                }}
                className={cn(CHIP, "bg-surface text-fg")}
              >
                {word}
              </button>
            ))}
      </div>
      <p role="status" className="font-bold text-fg">
        {isDone ? t("done") : null}
      </p>
    </ModeCard>
  );
}
