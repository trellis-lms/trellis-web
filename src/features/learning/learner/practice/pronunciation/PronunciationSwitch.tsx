"use client";

import { useTranslations } from "next-intl";
import { Switch } from "@astryxdesign/core/Switch";
import { usePronunciation } from "./usePronunciation";

type Props = {
  language: string;
  /** Readings are being computed: the switch keeps its place, and works once they arrive. */
  isPreparing?: boolean;
};

/** Rendered only where there are readings to show; a language without them has no switch at all. */
export function PronunciationSwitch({ language, isPreparing = false }: Props) {
  const t = useTranslations("videoPractice.pronunciation");
  const [isShown, setShown] = usePronunciation(language);
  return (
    <Switch
      label={isPreparing ? t("preparing") : t("label")}
      value={isShown && !isPreparing}
      onChange={setShown}
      isDisabled={isPreparing}
    />
  );
}
