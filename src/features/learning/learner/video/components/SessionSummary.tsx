"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Bookmark, Clock, Mic, PenLine } from "@/ui/icons/lucide";
import { formatMs } from "../shared/video.format";

export type SessionSummaryProps = {
  shadowed: number;
  total: number;
  /** Average dictation accuracy, or undefined before any sentence was checked. */
  dictationAccuracy: number | undefined;
  /** Absent where words cannot be saved. */
  savedWords: number | undefined;
  watchedMs: number;
};

const ICONS = { shadowed: Mic, dictation: PenLine, words: Bookmark, time: Clock } as const;

/** The four numbers of this visit, as compact chips. They reset on reload because nothing is stored yet. */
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
    ...(savedWords === undefined ? [] : [{ key: "words" as const, value: String(savedWords) }]),
    { key: "time", value: formatMs(watchedMs) },
  ] as const;

  return (
    <dl aria-label={t("title")} className="flex flex-wrap items-center gap-2">
      {items.map((item) => (
        <div
          key={item.key}
          className="flex items-center gap-2 rounded-control bg-surface-sunken py-1.5 pr-3 pl-2.5"
        >
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-fg-muted">
            <Icon icon={ICONS[item.key]} size="xsm" />
          </span>
          {/* `dt` comes first in the markup for assistive tech; the value is shown before it. */}
          <dt className="order-last text-xs whitespace-nowrap text-fg-muted">{t(`labels.${item.key}`)}</dt>
          <dd className="text-sm font-semibold whitespace-nowrap text-fg tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
