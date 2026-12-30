"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { LoopClip, useIsWatched } from "@/features/video-study/shared/LoopClip";
import {
  SHOWCASE_LINES,
  SHOWCASE_LINE_INDEX,
  SHOWCASE_TRANSLATION_KEYS,
  SHOWCASE_VIDEO,
} from "@/features/video-study/shared/studyDemo.constants";
import { STAGE_WORDS } from "../shared/stageWords.constants";
import { MEDIA_QUERIES } from "@/shared/constants/media.constants";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useSavesData } from "@/shared/hooks/useSavesData";
import { cn } from "@/ui/lib/cn";
import { useIsVideoStudyOffered } from "../hooks/useIsVideoStudyOffered";

// Only a tap shows it.
const PhoneWordCard = dynamic(
  () => import("../components/PhoneWordCard").then((module) => module.PhoneWordCard),
  { ssr: false },
);

const LINE = SHOWCASE_LINES[SHOWCASE_LINE_INDEX.WORDS];
type StageWord = (typeof STAGE_WORDS)[number];

const textOf = ({ from, to }: StageWord) => LINE?.words.slice(from, to).join(" ") ?? "";
/** The word as a dictionary would list it, without the sentence's punctuation. */
const headwordOf = (word: StageWord) => textOf(word).replace(/[.?!,]+$/, "");

/**
 * The top of the phone page: the film edge to edge with one of its lines as a subtitle whose words
 * answer a tap. The film runs muted, only on a phone, only while seen, and not for a visitor who
 * asked for less motion or less data: the poster stands in.
 */
export function PhoneStage() {
  const t = useTranslations("home.phone");
  const tMock = useTranslations("home.videoShowcase.mock");
  const ref = useRef<HTMLElement>(null);
  const isWatched = useIsWatched(ref);
  const isPhone = useMediaQuery(MEDIA_QUERIES.PHONE);
  const isStill = useMediaQuery(MEDIA_QUERIES.REDUCED_MOTION);
  const savesData = useSavesData();
  const isOffered = useIsVideoStudyOffered();
  const [picked, setPicked] = useState<StageWord["key"]>();
  const [saved, setSaved] = useState<StageWord["key"]>();
  const word = isOffered ? STAGE_WORDS.find((candidate) => candidate.key === picked) : undefined;
  const isSaved = word !== undefined && saved === word.key;

  return (
    <section
      ref={ref}
      aria-label={t("stageLabel")}
      className="relative flex min-h-104 flex-col justify-end overflow-hidden bg-fg pt-20 pb-3 text-on-overlay"
      onKeyDown={(event) => {
        if (event.key === "Escape") setPicked(undefined);
      }}
    >
      <LoopClip isPlaying={isPhone && isWatched && !isStill && !savesData} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-b from-scrim/70 via-transparent via-35% to-scrim"
      />
      <div className="relative px-4 text-center">
        <p lang="en" className="flex flex-wrap justify-center gap-x-1.5 text-2xl font-bold">
          {STAGE_WORDS.map((candidate) =>
            isOffered ? (
              <button
                key={candidate.key}
                type="button"
                aria-label={t("wordAria", { word: textOf(candidate) })}
                aria-pressed={picked === candidate.key}
                onClick={() => setPicked(picked === candidate.key ? undefined : candidate.key)}
                className="min-h-11 min-w-6 text-on-overlay focus-visible:outline-2 focus-visible:outline-on-overlay"
              >
                <span
                  className={cn(
                    "border-b-2 pb-0.5",
                    picked === candidate.key
                      ? "border-spotlight text-spotlight"
                      : "border-dotted border-on-overlay/55",
                  )}
                >
                  {textOf(candidate)}
                </span>
              </button>
            ) : (
              <span key={candidate.key} className="text-on-overlay">
                {textOf(candidate)}
              </span>
            ),
          )}
        </p>
        <p className="mt-1 text-base text-on-overlay opacity-90">
          {tMock(SHOWCASE_TRANSLATION_KEYS[SHOWCASE_LINE_INDEX.WORDS])}
        </p>
      </div>
      <div aria-live="polite" className="relative">
        {word ? (
          <PhoneWordCard
            wordKey={word.key}
            headword={headwordOf(word)}
            isSaved={isSaved}
            onSave={() => setSaved(word.key)}
          />
        ) : null}
      </div>
      <p className="relative mt-3 px-4 text-center text-xs text-on-overlay opacity-80">
        {tMock("credit", { channel: SHOWCASE_VIDEO.channel, license: SHOWCASE_VIDEO.license })}
      </p>
    </section>
  );
}
