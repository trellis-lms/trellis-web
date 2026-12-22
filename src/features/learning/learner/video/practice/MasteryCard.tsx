"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Target } from "@/ui/icons/lucide";

type Props = { known: number; learning: number; total: number; onStart: () => void };

const PERCENT = 100;

/** Where the learner stands on this video, and the way to what is left. */
export function MasteryCard({ known, learning, total, onStart }: Props) {
  const t = useTranslations("videoPractice");
  const share = (count: number) => `${(count / Math.max(total, 1)) * PERCENT}%`;
  const summary = [
    ...(known > 0 ? [t("mastery.knownCount", { count: known })] : []),
    ...(learning > 0 ? [t("mastery.learningCount", { count: learning })] : []),
  ].join(" · ");
  const isAllKnown = known === total;
  return (
    <section
      aria-label={t("mastery.label")}
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-canvas p-4"
    >
      <p className="text-sm font-medium text-fg">
        {isAllKnown ? t("set.allKnownTitle") : summary || t("mastery.none")}
      </p>
      <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-control bg-surface-sunken">
        <span className="bg-success" style={{ width: share(known) }} />
        <span className="bg-warning" style={{ width: share(learning) }} />
      </div>
      {isAllKnown ? (
        <p className="text-sm text-fg-muted">{t("set.allKnownNote")}</p>
      ) : (
        <Button
          variant="primary"
          size="sm"
          width="100%"
          label={t("set.start")}
          icon={<Icon icon={Target} size="sm" />}
          onClick={onStart}
        />
      )}
    </section>
  );
}
