"use client";

import { useTranslations } from "next-intl";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Switch } from "@astryxdesign/core/Switch";
import { ANSWER_LANGUAGES, baseLanguageOf } from "@/entities/learning/answerText/answerText.constants";
import { READING_STYLES, type ReadingStyle } from "@/entities/learning/videoStudy/videoStudy.constants";
import { usePronunciation, useReadingStyle } from "./usePronunciation";

type Props = {
  language: string;
  /** Readings are being computed: the switch keeps its place, and works once they arrive. */
  isPreparing?: boolean;
};

const isReadingStyle = (value: string): value is ReadingStyle =>
  value === READING_STYLES.PINYIN || value === READING_STYLES.ZHUYIN;

/**
 * Rendered only where there are readings to show; a language without them has no switch at all.
 * Chinese also offers pinyin or zhuyin, shown only while readings are on, since it changes nothing else.
 */
export function PronunciationSwitch({ language, isPreparing = false }: Props) {
  const t = useTranslations("videoPractice.pronunciation");
  const [isShown, setShown] = usePronunciation(language);
  const [style, setStyle] = useReadingStyle(language);
  const isOn = isShown && !isPreparing;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Switch
        label={isPreparing ? t("preparing") : t("label")}
        value={isOn}
        onChange={setShown}
        isDisabled={isPreparing}
      />
      {isOn && baseLanguageOf(language) === ANSWER_LANGUAGES.ZH ? (
        <SegmentedControl
          size="sm"
          label={t("styleLabel")}
          value={style}
          onChange={(value) => {
            if (isReadingStyle(value)) setStyle(value);
          }}
        >
          {Object.values(READING_STYLES).map((value) => (
            <SegmentedControlItem key={value} value={value} label={t(`styles.${value}`)} />
          ))}
        </SegmentedControl>
      ) : null}
    </div>
  );
}
