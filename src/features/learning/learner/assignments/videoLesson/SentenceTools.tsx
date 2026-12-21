"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { PLAYBACK_RATES } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { LessonAudio } from "./useLessonAudio";

/** The heading row of a sentence: which one it is, and how fast it is said. */
export function SentenceTools({
  position,
  total,
  audio,
  children,
}: {
  position: number;
  total: number;
  audio: LessonAudio;
  children?: ReactNode;
}) {
  const t = useTranslations("videoLessons.student"),
    tControls = useTranslations("videoStudy.controls");
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3">
      <h2 className="text-sm font-semibold">{t("sentenceOf", { number: position + 1, total })}</h2>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {children}
        <Selector
          label={tControls("speed")}
          isLabelHidden
          size="sm"
          value={String(audio.rate)}
          onChange={(value) => audio.setRate(Number(value))}
          options={PLAYBACK_RATES.map((rate) => ({
            value: String(rate),
            label: tControls("rate", { rate }),
          }))}
        />
      </div>
    </div>
  );
}
