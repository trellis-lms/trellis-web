import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Spinner } from "@astryxdesign/core/Spinner";

/** The shape of the "captions are ready" card (thumbnail, title, two selectors, actions) while captions are fetched. */
export function VideoPendingSkeleton() {
  const t = useTranslations("videoStudy.pending");
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid gap-6 rounded-dialog border border-border bg-surface p-4 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:p-5 lg:gap-8"
    >
      <Skeleton className="aspect-video w-full rounded-card" />
      <div className="flex min-w-0 flex-col gap-5 md:py-1">
        <p className="flex items-center gap-2 text-sm font-semibold text-fg-muted">
          <Spinner size="sm" aria-label={t("fetching")} />
          {t("fetching")}
        </p>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-3/4 rounded-control" />
          <Skeleton className="h-4 w-1/3 rounded-control" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-16 w-full rounded-control" />
          <Skeleton className="h-16 w-full rounded-control" />
        </div>
        <Skeleton className="h-11 w-48 rounded-control" />
      </div>
    </div>
  );
}
