"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Button } from "@astryxdesign/core/Button";
import type { Capability } from "@/entities/identityAdmin/identityAdmin.types";
import { PageShell, SCREEN_STATES } from "@/ui/layout/PageShell";
import { cn } from "@/ui/lib/cn";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { useAdminPreview } from "../providers/AdminPreviewProvider";

export function AdminPreviewScreen({
  title,
  description,
  capability,
  empty = false,
  missing = false,
  actions,
  className,
  children,
}: {
  title: string;
  description?: string;
  capability: Capability;
  empty?: boolean;
  missing?: boolean;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations("adminAccess");
  const { screen, setScreen, can } = useAdminPreview();
  const state =
    screen !== SCREEN_STATES.READY
      ? screen
      : missing
        ? SCREEN_STATES.NOT_FOUND
        : empty
          ? SCREEN_STATES.EMPTY
          : SCREEN_STATES.READY;
  if (!can(capability)) {
    return (
      <PageShell title={title} className={cn("lg:max-w-none", className)}>
        <EmptyState title={t("states.forbidden")} description={t("states.forbiddenDescription")} />
      </PageShell>
    );
  }
  return (
    <PageShell
      className={cn("lg:max-w-none", className)}
      title={title}
      description={description}
      actions={actions}
      state={state}
      loading={<Skeleton className="h-64 w-full rounded-card" />}
      empty={
        <EmptyState
          title={t("states.empty")}
          description={t("states.emptyDescription")}
          actions={<Button label={t("actions.reset")} onClick={() => setScreen(SCREEN_STATES.READY)} />}
        />
      }
      error={
        <ErrorState
          title={t("states.error")}
          description={t("states.errorDescription")}
          retryLabel={t("actions.retry")}
          onRetry={() => setScreen(SCREEN_STATES.READY)}
        />
      }
      notFound={<EmptyState title={t("states.notFound")} description={t("states.notFoundDescription")} />}
    >
      {children}
    </PageShell>
  );
}
