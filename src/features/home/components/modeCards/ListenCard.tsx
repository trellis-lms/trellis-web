"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { SHOWCASE_LINES, SHOWCASE_LINE_INDEX } from "@/features/video-study/shared/studyDemo.constants";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { Play } from "@/ui/icons/lucide";
import { ModeCard } from "./ModeCard";
import { Waveform } from "./Waveform";

const SENTENCE = SHOWCASE_LINES[SHOWCASE_LINE_INDEX.DICTATION]?.words.join(" ") ?? "";
const SLOW_RATE = 0.75;

/** The line read slowly by the browser's own English voice: no recording of the film ships with it. */
export function ListenCard() {
  const t = useTranslations("home.phone.modes.listen");
  const tControls = useTranslations("videoStudy.controls");
  const [isMute, setIsMute] = useState(false);
  useEffect(() => stopSpeaking, []);
  return (
    <ModeCard title={t("title")} body={t("body")} className="bg-info-subtle">
      <p lang="en" className="text-xl font-semibold text-fg">
        {SENTENCE}
      </p>
      <Waveform barClassName="bg-brand" />
      <Button
        variant="secondary"
        size="lg"
        className="min-h-11"
        label={t("play", { rate: SLOW_RATE })}
        icon={<Icon icon={Play} size="sm" />}
        onClick={() => setIsMute(!speak(SENTENCE, CONTENT_LANGUAGES.EN, { rate: SLOW_RATE }))}
      >
        {tControls("rate", { rate: SLOW_RATE })}
      </Button>
      <p role="status" className="mt-2 text-sm text-fg">
        {isMute ? t("noSpeech") : null}
      </p>
    </ModeCard>
  );
}
