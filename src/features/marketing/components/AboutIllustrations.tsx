import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { BookX, CalendarCheck, Play, RotateCcw, Users, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

/**
 * Small drawings of Trellis screens for the about page, built from the same tokens as the app so
 * they follow the theme. Decorative: the text beside them says the same thing, so screen readers
 * skip them.
 */

/** Heights of the bars in the listening card's waveform, as a share of the row. */
const WAVE = [40, 70, 55, 90, 65, 35, 80, 50, 95, 60, 45, 75, 30, 60, 85, 40] as const;

/** The two sentences in the mistakes card. */
const MISTAKE_KEYS = ["mistakeA", "mistakeB"] as const;

/** The widths of the class card's progress bars, one per learner. */
const CLASS_ROWS = [
  { initial: "A", width: "w-[92%]", done: true },
  { initial: "B", width: "w-[68%]", done: true },
  { initial: "C", width: "w-[18%]", done: false },
] as const;

export function MockCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("rounded-card border border-border bg-surface p-4 text-left shadow-raised", className)}
    >
      {children}
    </div>
  );
}

/** A caption line with one word tapped, and the meaning that opens under it. */
export function WordMock({ className }: { className?: string }) {
  const t = useTranslations("marketing.about.mock");
  return (
    <MockCard className={className}>
      <p className="text-sm leading-relaxed text-fg">
        {t("caption")}{" "}
        <span className="rounded-sm bg-info-subtle px-1 font-semibold text-fg-brand underline decoration-2 underline-offset-4">
          {t("word")}
        </span>
        .
      </p>
      <div className="mt-3 rounded-control border border-border bg-canvas p-3">
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold text-fg">{t("word")}</span>
          <span className="text-sm text-fg-muted">{t("ipa")}</span>
          <span className="ml-auto grid size-7 place-items-center rounded-full bg-info-subtle text-fg-brand">
            <Icon icon={Volume2} size="sm" />
          </span>
        </div>
        <p className="mt-1 text-sm text-fg-muted">{t("meaning")}</p>
      </div>
    </MockCard>
  );
}

/** One sentence played back and written down, with the wrong word put right. */
export function DictationMock({ className }: { className?: string }) {
  const t = useTranslations("marketing.about.mock");
  return (
    <MockCard className={className}>
      <div className="flex items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
          <Icon icon={Play} size="sm" />
        </span>
        <span className="text-xs font-semibold text-fg-muted">{t("listen")}</span>
        <span className="ml-auto flex h-6 items-center gap-0.5">
          {WAVE.map((height, index) => (
            <span
              key={index}
              className={cn("w-1 rounded-full", index < 9 ? "bg-brand" : "bg-border")}
              style={{ height: `${height}%` }}
            />
          ))}
        </span>
      </div>
      <p className="mt-4 rounded-control border border-border bg-canvas px-3 py-2 text-sm leading-relaxed text-fg">
        {t("typed")} <span className="text-danger line-through">{t("wrong")}</span>{" "}
        <span className="font-semibold text-success">{t("right")}</span>.
      </p>
      <div className="mt-3 flex justify-end">
        <span className="rounded-full bg-success-subtle px-2.5 py-0.5 text-xs font-semibold text-success">
          {t("score")}
        </span>
      </div>
    </MockCard>
  );
}

/** Sentences answered wrong, waiting to be tried again. */
export function MistakesMock({ className }: { className?: string }) {
  const t = useTranslations("marketing.about.mock");
  return (
    <MockCard className={className}>
      <div className="flex items-center gap-2 text-sm font-semibold text-fg">
        <Icon icon={BookX} size="sm" className="text-danger" />
        {t("mistakesTitle")}
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {MISTAKE_KEYS.map((key) => (
          <li
            key={key}
            className="flex items-center gap-3 rounded-control border border-border bg-canvas px-3 py-2 text-sm text-fg"
          >
            <span className="min-w-0 flex-1 truncate">{t(key)}</span>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-fg-brand">
              <Icon icon={RotateCcw} size="sm" />
              {t("again")}
            </span>
          </li>
        ))}
      </ul>
    </MockCard>
  );
}

/** A piece of work being set for a class. */
export function AssignMock({ className }: { className?: string }) {
  const t = useTranslations("marketing.about.mock");
  return (
    <MockCard className={className}>
      <p className="text-sm font-semibold text-fg">{t("assignTitle")}</p>
      <div className="mt-2 flex flex-col gap-1.5 text-xs text-fg-muted">
        <span className="inline-flex items-center gap-1.5">
          <Icon icon={CalendarCheck} size="sm" />
          {t("due")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Icon icon={Users} size="sm" />
          {t("assigned")}
        </span>
      </div>
      <div className="mt-4 flex justify-end">
        <span className="rounded-control bg-brand px-3 py-1.5 text-xs font-semibold text-on-brand">
          {t("assign")}
        </span>
      </div>
    </MockCard>
  );
}

/** A class at a glance: who handed the work in and who needs help. */
export function ClassMock({ className }: { className?: string }) {
  const t = useTranslations("marketing.about.mock");
  return (
    <MockCard className={className}>
      <p className="text-sm font-semibold text-fg">{t("classTitle")}</p>
      <p className="text-xs text-fg-muted">{t("learners")}</p>
      <ul className="mt-3 flex flex-col gap-3">
        {CLASS_ROWS.map(({ initial, width, done }) => (
          <li key={initial} className="flex items-center gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-info-subtle text-xs font-semibold text-fg-brand">
              {initial}
            </span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas">
              <span className={cn("block h-full rounded-full", width, done ? "bg-brand" : "bg-warning")} />
            </span>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-semibold",
                done ? "bg-success-subtle text-success" : "bg-warning-subtle text-warning",
              )}
            >
              {done ? t("done") : t("needsHelp")}
            </span>
          </li>
        ))}
      </ul>
    </MockCard>
  );
}
