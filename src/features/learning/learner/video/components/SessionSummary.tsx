import { useTranslations } from "next-intl";
import { formatMs } from "../shared/video.format";

export type SessionSummaryProps = {
  shadowed: number;
  total: number;
  /** Average dictation accuracy, or undefined before any sentence was checked. */
  dictationAccuracy: number | undefined;
  savedWords: number;
  watchedMs: number;
};

/** The four numbers of this visit. They reset on reload because nothing is stored yet. */
export function SessionSummary({
  shadowed,
  total,
  dictationAccuracy,
  savedWords,
  watchedMs,
}: SessionSummaryProps) {
  const t = useTranslations("videoStudy.summary");
  const items = [
    { key: "shadowed", value: t("shadowedValue", { done: shadowed, total }) },
    {
      key: "dictation",
      value: dictationAccuracy === undefined ? t("none") : t("percent", { percent: dictationAccuracy }),
    },
    { key: "words", value: String(savedWords) },
    { key: "time", value: formatMs(watchedMs) },
  ] as const;

  return (
    <dl
      aria-label={t("title")}
      className="grid w-full grid-cols-4 gap-3 divide-border sm:flex sm:w-auto sm:items-center sm:gap-x-5 sm:divide-x [&>div]:sm:pl-5 [&>div:first-child]:sm:pl-0"
    >
      {items.map((item) => (
        // `dt` must come first in the markup; the value is shown on top.
        <div key={item.key} className="flex min-w-0 flex-col-reverse">
          <dt className="truncate text-xs text-fg-subtle">{t(`labels.${item.key}`)}</dt>
          <dd className="text-base font-semibold text-fg tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
