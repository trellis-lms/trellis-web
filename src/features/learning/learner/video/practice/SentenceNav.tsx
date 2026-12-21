"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ChevronLeft, ChevronRight } from "@/ui/icons/lucide";
import { formatMs } from "../shared/video.format";

type Props = { index: number; total: number; startMs: number; onMove: (delta: number) => void };

/** Which sentence is being practised, with the one before and after it. */
export function SentenceNav({ index, total, startMs, onMove }: Props) {
  const t = useTranslations("videoPractice.nav");
  return (
    <div className="flex items-center justify-between gap-2">
      <IconButton
        label={t("previous")}
        icon={<Icon icon={ChevronLeft} size="sm" />}
        variant="ghost"
        size="sm"
        isDisabled={index === 0}
        onClick={() => onMove(-1)}
      />
      <p className="flex flex-wrap items-baseline justify-center gap-x-2 text-sm text-fg">
        <span className="font-medium tabular-nums">{t("position", { current: index + 1, total })}</span>
        <span className="font-mono text-xs text-fg-subtle">{formatMs(startMs)}</span>
      </p>
      <IconButton
        label={t("next")}
        icon={<Icon icon={ChevronRight} size="sm" />}
        variant="ghost"
        size="sm"
        isDisabled={index >= total - 1}
        onClick={() => onMove(1)}
      />
    </div>
  );
}
