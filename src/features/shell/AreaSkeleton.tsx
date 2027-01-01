import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { cn } from "@/ui/lib/cn";

const CARDS = [0, 1, 2];

/**
 * A screen before it is there: a title, a row of cards and a list. It fills the content panel of the
 * shell, which is already drawn around it. No hooks of the browser, so a `loading.tsx` adds no script
 * of its own to the first load.
 */
export function AreaSkeleton({ className }: { className?: string }) {
  const t = useTranslations("shell.closed");
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className={cn("flex w-full min-w-0 flex-col gap-6", className)}
    >
      <div className="flex flex-col gap-2">
        <Skeleton height={32} width="40%" />
        <Skeleton height={16} width="70%" index={1} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {CARDS.map((card) => (
          <Skeleton key={card} height={112} index={card} />
        ))}
      </div>
      <Skeleton height={240} index={3} />
    </div>
  );
}
