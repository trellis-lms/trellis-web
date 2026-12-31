import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Clock } from "@/ui/icons/lucide";

/** Handed in with no score yet; `isMarking` where the marks given so far already show. */
export function ResultWaiting({ isMarking = false }: { isMarking?: boolean }) {
  const t = useTranslations("learnerRounds.result");
  return (
    <section className="flex min-w-0 items-start gap-3 rounded-card border border-border bg-surface p-5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-warning-subtle">
        <Icon icon={Clock} size="md" color="primary" />
      </span>
      <div className="min-w-0 space-y-1">
        <h2 className="font-semibold">{t(isMarking ? "markingTitle" : "waitingTitle")}</h2>
        <p className="text-sm text-fg-muted">{t(isMarking ? "markingNote" : "waitingNote")}</p>
      </div>
    </section>
  );
}
