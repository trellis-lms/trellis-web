"use client";

import { useTranslations } from "next-intl";
import { LazyFeedbackButton } from "@/features/feedback/shared/LazyFeedbackButton";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { CONTAINER_WIDTHS } from "@/ui/layout/Container";
import { PageShell } from "@/ui/layout/PageShell";

/** Segment error boundary. Next resets it on navigation; `reset` retries the render in place. */
export default function SegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("common");
  return (
    <main>
      <PageShell width={CONTAINER_WIDTHS.DEFAULT}>
        <ErrorState
          title={t("states.errorTitle")}
          description={t("states.errorDescription")}
          reference={error.digest}
          retryLabel={t("actions.retry")}
          onRetry={reset}
        />
        <div className="mt-4 flex justify-center">
          <LazyFeedbackButton />
        </div>
      </PageShell>
    </main>
  );
}
