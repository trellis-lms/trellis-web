"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  SHOWCASE_LINES,
  SHOWCASE_LINE_INDEX,
  SHOWCASE_WORD_INDEX,
} from "@/features/video-study/shared/studyDemo.constants";
import { ModeCard } from "./ModeCard";

const WORD = SHOWCASE_LINES[SHOWCASE_LINE_INDEX.WORDS]?.words[SHOWCASE_WORD_INDEX] ?? "";

/** The saved word as a card that turns over to its meaning. */
export function FlashCard() {
  const t = useTranslations("home.phone.modes.flash");
  const tMock = useTranslations("home.videoShowcase.mock");
  const [isTurned, setIsTurned] = useState(false);
  return (
    <ModeCard title={t("title")} body={t("body")} className="bg-tint-mint">
      <button
        type="button"
        aria-pressed={isTurned}
        onClick={() => setIsTurned(!isTurned)}
        className="grid h-40 w-full place-content-center gap-1 rounded-card bg-surface px-3 text-center focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span lang={isTurned ? undefined : "en"} className="text-2xl font-bold text-fg">
          {isTurned ? tMock("meaning") : WORD}
        </span>
        <span lang={isTurned ? "en" : undefined} className="text-sm text-fg-muted">
          {isTurned ? t("example") : t("hint")}
        </span>
      </button>
    </ModeCard>
  );
}
