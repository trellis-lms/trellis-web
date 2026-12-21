"use client";

import { useTranslations } from "next-intl";
import { Switch } from "@astryxdesign/core/Switch";
import { usePronunciation } from "./usePronunciation";

/** Rendered only where there are readings to show; a language without them has no switch at all. */
export function PronunciationSwitch({ language }: { language: string }) {
  const t = useTranslations("videoPractice.pronunciation");
  const [isShown, setShown] = usePronunciation(language);
  return <Switch label={t("label")} value={isShown} onChange={setShown} />;
}
