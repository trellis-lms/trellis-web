"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { ClipboardCheck, PlayCircle, Send } from "@/ui/icons/lucide";
import { ROUND_FOCUS, type RoundFocus } from "./ExamRoundsList";

type Counts = Record<RoundFocus, number>;
const TILES = [
  { focus: ROUND_FOCUS.LIVE, icon: PlayCircle, tone: "bg-info-subtle" },
  { focus: ROUND_FOCUS.PENDING, icon: ClipboardCheck, tone: "bg-warning-subtle" },
  { focus: ROUND_FOCUS.READY, icon: Send, tone: "bg-success-subtle" },
] as const;

/** What needs the teacher today, across every exam; each tile opens the rounds it counts. */
export function AttentionStrip({
  counts,
  onSelect,
}: {
  counts: Counts;
  onSelect: (focus: RoundFocus) => void;
}) {
  const t = useTranslations("instructor.exams.attention");
  return (
    <section aria-label={t("label")} className="grid gap-3 sm:grid-cols-3">
      {TILES.map(({ focus, icon, tone }) => (
        <button
          key={focus}
          type="button"
          onClick={() => onSelect(focus)}
          className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4 text-left transition-colors duration-fast hover:border-border-strong"
        >
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tone}`}>
            <Icon icon={icon} size="md" color="primary" />
          </span>
          <span className="min-w-0">
            <span className="block text-2xl leading-none font-semibold">{counts[focus]}</span>
            <span className="mt-1 block text-xs text-fg-muted">{t(focus)}</span>
          </span>
        </button>
      ))}
    </section>
  );
}
