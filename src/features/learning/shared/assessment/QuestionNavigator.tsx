"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Flag } from "@/ui/icons/lucide";

const BOX_TONES = {
  ANSWERED: "border-brand bg-brand text-on-brand",
  OPEN: "border-border bg-surface text-fg hover:border-border-strong hover:bg-surface-hover",
  OPEN_IN_VIEW: "border-transparent bg-brand/10 text-brand hover:bg-brand/15",
} as const;

/** The short line under the number of a question on the page in view; it takes the number's colour. */
function InViewMark() {
  return <span aria-hidden className="absolute bottom-1.5 h-0.5 w-3.5 rounded-full bg-current" />;
}

/**
 * The taker's map of the paper: one numbered box per question, filled once answered, flagged in the
 * corner, and tinted with a line under its number (explained in the legend) when it is on the page in
 * view. A box opens its page and scrolls to it.
 */
export function QuestionNavigator({
  revisionIds,
  answeredIds,
  flaggedIds,
  currentPage,
  pageOf,
  onJump,
}: {
  revisionIds: string[];
  answeredIds: ReadonlySet<string>;
  flaggedIds: ReadonlySet<string>;
  currentPage: number;
  pageOf: (index: number) => number;
  onJump: (index: number) => void;
}) {
  const t = useTranslations("learnerRounds.exam");
  const flaggedCount = revisionIds.filter((id) => flaggedIds.has(id)).length;
  return (
    <nav aria-label={t("questionBox")} className="min-w-0 rounded-card border border-border bg-surface p-5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-semibold">{t("questionBox")}</p>
        <p className="text-xs text-fg-muted tabular-nums">
          {t("answeredShort", { answered: answeredIds.size, total: revisionIds.length })}
        </p>
      </div>
      <span className="mt-3 block">
        <ProgressBar
          label={t("progress")}
          isLabelHidden
          value={answeredIds.size}
          max={revisionIds.length || 1}
        />
      </span>
      <ol className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
        {revisionIds.map((id, index) => {
          const answered = answeredIds.has(id);
          const flagged = flaggedIds.has(id);
          const inView = pageOf(index) === currentPage;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onJump(index)}
                aria-label={t("jumpTo", {
                  number: index + 1,
                  answered: answered ? "yes" : "no",
                  flagged: flagged ? "yes" : "no",
                })}
                aria-current={inView ? "page" : undefined}
                className={`relative flex aspect-square w-full items-center justify-center rounded-control border text-sm font-semibold tabular-nums transition-colors duration-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  answered ? BOX_TONES.ANSWERED : inView ? BOX_TONES.OPEN_IN_VIEW : BOX_TONES.OPEN
                }`}
              >
                {index + 1}
                {inView ? <InViewMark /> : null}
                {flagged ? (
                  <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full border border-surface bg-warning text-on-brand">
                    <Icon icon={Flag} size="xsm" />
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-xs text-fg-muted lg:flex-col">
        <li className="flex items-center gap-2">
          <span aria-hidden className={`size-3.5 rounded-sm border ${BOX_TONES.ANSWERED}`} />
          {t("legendAnswered")}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3.5 rounded-sm border border-border bg-surface" />
          {t("legendOpen")}
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="flex size-3.5 items-end justify-center rounded-sm bg-brand/10 pb-0.5 text-brand"
          >
            <span className="h-0.5 w-2 rounded-full bg-current" />
          </span>
          {t("legendCurrentPage")}
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="flex size-4 items-center justify-center rounded-full bg-warning text-on-brand"
          >
            <Icon icon={Flag} size="xsm" />
          </span>
          {t("legendFlaggedCount", { count: flaggedCount })}
        </li>
      </ul>
    </nav>
  );
}
