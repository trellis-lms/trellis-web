"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { isPreviewEnded, usePreviewSession } from "@/entities/preview/preview.queries";
import type { PreviewSession } from "@/entities/preview/preview.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { PREVIEW_ERROR_MESSAGES } from "@/entities/preview/preview.constants";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PageShell } from "@/ui/layout/PageShell";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { PreviewEnded } from "../components/PreviewEnded";
import { PreviewNotFound } from "../components/PreviewNotFound";

type PreviewViewer = { previewId: string; preview: PreviewSession };

const PreviewViewerContext = createContext<PreviewViewer | null>(null);

/** What every screen under `/preview/[previewId]` reads: which lens it runs under, and what it is. */
export function usePreviewViewer(): PreviewViewer {
  const viewer = useContext(PreviewViewerContext);
  if (!viewer) throw new Error("usePreviewViewer must be used inside PreviewViewerProvider");
  return viewer;
}

/**
 * Resolves the preview before any lens-bound screen renders, with the five screen states: a
 * preview that is over (410) or not yours (404) never reaches the course, and nothing under here
 * sends a lens header for a preview that has not been confirmed.
 */
export function PreviewViewerProvider({ previewId, children }: { previewId: string; children: ReactNode }) {
  const t = useTranslations();
  const session = usePreviewSession(previewId);

  if (isPreviewEnded(session.error)) {
    return (
      <PageShell>
        <PreviewEnded />
      </PageShell>
    );
  }

  return (
    <PageShell
      state={screenStateOf(session)}
      loading={<Skeleton className="h-24 w-full rounded-card" />}
      notFound={<PreviewNotFound />}
      error={
        <ErrorState
          title={t("preview.errorTitle")}
          description={getApiErrorMessage(session.error, t, { codeMessages: PREVIEW_ERROR_MESSAGES })}
          retryLabel={t("common.actions.retry")}
          onRetry={() => void session.refetch()}
        />
      }
    >
      {session.data ? (
        <PreviewViewerContext.Provider value={{ previewId, preview: session.data }}>
          {children}
        </PreviewViewerContext.Provider>
      ) : null}
    </PageShell>
  );
}
