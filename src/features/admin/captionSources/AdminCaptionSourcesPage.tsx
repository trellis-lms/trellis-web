"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  CAPTION_ERRORS,
  CAPTION_PROVIDER_NAMES,
  CAPTION_SOURCE_NAMES,
} from "@/entities/adminCaptionSources/captionSources.constants";
import {
  useCaptionHistory,
  useCaptionSources,
  useSaveCaptionPolicy,
} from "@/entities/adminCaptionSources/captionSources.queries";
import {
  captionChanges,
  captionWarnings,
  moveCaptionSource,
  sourceKeyState,
} from "@/entities/adminCaptionSources/captionSources.selectors";
import type {
  CaptionSourceSetting,
  CaptionSourcesModel,
} from "@/entities/adminCaptionSources/captionSources.types";
import { captionErrorKey } from "@/entities/adminCaptionSources/captionSources.utils";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { PageShell, SCREEN_STATES } from "@/ui/layout/PageShell";
import { SettingsSaveBar } from "@/ui/layout/SettingsSaveBar";
import { CaptionKeysSection } from "./CaptionKeysSection";
import { CaptionSourceRow } from "./CaptionSourceRow";
import { CaptionUsageSection } from "./CaptionUsageSection";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";

const BANNER_TONES = { WARNING: "warning", ERROR: "error" } as const;

export function AdminCaptionSourcesPage() {
  return (
    <RequirePermission permission={PERMISSIONS.CAPTION_SOURCE_MANAGE}>
      <CaptionSourcesScreen />
    </RequirePermission>
  );
}

function CaptionSourcesScreen() {
  const t = useTranslations("adminCaptions");
  const query = useCaptionSources();
  return (
    <PageShell
      title={t("title")}
      description={t("description")}
      // A failed refresh keeps the loaded page, so an unsaved draft survives it.
      state={query.data ? SCREEN_STATES.READY : screenStateOf(query)}
      loading={<Skeleton className="h-64 w-full rounded-card" />}
      error={
        <ErrorState
          title={t("load.error")}
          description={t("load.errorDescription")}
          retryLabel={t("load.retry")}
          onRetry={() => void query.refetch()}
        />
      }
    >
      {query.data ? (
        <div className="flex min-w-0 flex-col gap-8">
          {query.isError ? (
            <Banner
              status={BANNER_TONES.WARNING}
              title={t("load.stale")}
              endContent={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("load.retry")}
                  onClick={() => void query.refetch()}
                />
              }
            />
          ) : null}
          <CaptionPolicyForm model={query.data} readAt={new Date(query.dataUpdatedAt).toISOString()} />
          <CaptionKeysSection model={query.data} />
          <CaptionUsageSection />
          <CaptionPolicyHistory />
        </div>
      ) : null}
    </PageShell>
  );
}

function CaptionPolicyForm({ model, readAt }: { model: CaptionSourcesModel; readAt: string }) {
  const t = useTranslations("adminCaptions");
  const showToast = useAppToast();
  const save = useSaveCaptionPolicy();
  /** Null while nothing is edited: the list then follows what the server holds. */
  const [edited, setEdited] = useState<{ version: number; settings: CaptionSourceSetting[] } | null>(null);
  const draft = edited?.settings ?? model.settings;
  const stale = edited !== null && edited.version !== model.version;
  const dirty = edited !== null && captionChanges(model.settings, draft).length > 0;
  const warnings = captionWarnings(draft, model.keys);

  const edit = (settings: CaptionSourceSetting[]) =>
    setEdited({ version: edited?.version ?? model.version, settings });

  function apply() {
    if (!edited) return;
    save.mutate(
      { expectedVersion: edited.version, settings: edited.settings },
      {
        onSuccess: () => {
          setEdited(null);
          showToast({ body: t("saved") });
        },
        onError: (cause) => {
          const error = captionErrorKey(cause);
          // A conflict stays on the page with the way out of it; a toast would be gone before it is read.
          if (error !== CAPTION_ERRORS.CONFLICT)
            showToast({ body: t(`errors.${error}`), tone: TOAST_TONES.ERROR });
        },
      },
    );
  }

  return (
    <section aria-labelledby="caption-order" className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 id="caption-order" className="text-lg font-semibold">
          {t("orderTitle")}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">{t("orderHint")}</p>
      </div>
      {warnings.map((warning) => (
        <Banner
          key={warning}
          status={BANNER_TONES.WARNING}
          title={t(`warnings.${warning}.title`)}
          description={t(`warnings.${warning}.description`)}
        />
      ))}
      <ol className="min-w-0 divide-y divide-border rounded-card border border-border bg-surface">
        {draft.map((setting, index) => {
          const activity = model.activity.find((item) => item.id === setting.id);
          return activity ? (
            <CaptionSourceRow
              key={setting.id}
              setting={setting}
              activity={activity}
              keyState={sourceKeyState(setting.id, model.keys)}
              readAt={readAt}
              position={index + 1}
              total={draft.length}
              onChange={(next) => edit(draft.map((item) => (item.id === next.id ? next : item)))}
              onMove={(direction) => edit(moveCaptionSource(draft, index, direction))}
            />
          ) : null;
        })}
      </ol>
      <p className="text-xs text-fg-muted">{t("dayNote")}</p>
      {stale ? (
        <Banner
          status={BANNER_TONES.ERROR}
          title={t("conflict.title")}
          description={t("conflict.description")}
          endContent={
            <Button
              size="sm"
              variant="secondary"
              label={t("conflict.load")}
              onClick={() => setEdited(null)}
            />
          }
        />
      ) : null}
      <SettingsSaveBar note={dirty && !stale ? t("unsaved") : undefined}>
        <Button
          variant="secondary"
          label={t("discard")}
          isDisabled={!dirty || stale}
          onClick={() => setEdited(null)}
        />
        <Button
          variant="primary"
          label={t("save")}
          isLoading={save.isPending}
          isDisabled={!dirty || stale}
          onClick={apply}
        />
      </SettingsSaveBar>
    </section>
  );
}

function CaptionPolicyHistory() {
  const t = useTranslations("adminCaptions");
  const locale = useLocale();
  const history = useCaptionHistory();
  const pager = useCursorPages({
    data: history.data && { pages: history.data.pages.map((page) => ({ items: page.entries })) },
    hasNextPage: history.hasNextPage,
    isFetchingNextPage: history.isFetchingNextPage,
    fetchNextPage: history.fetchNextPage,
  });
  const entries = pager.items ?? [];
  return (
    <section aria-labelledby="caption-history" className="min-w-0">
      <h2 id="caption-history" className="text-lg font-semibold">
        {t("historyTitle")}
      </h2>
      {history.isPending ? <Skeleton className="mt-3 h-24 w-full rounded-card" /> : null}
      {history.isSuccess && !entries.length ? (
        <p className="mt-3 text-sm text-fg-muted">{t("historyEmpty")}</p>
      ) : null}
      <ol className="mt-3 divide-y divide-border">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="grid min-w-0 gap-1 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4"
          >
            <ul className="min-w-0">
              {entry.changes.map((change) => {
                const name =
                  "provider" in change
                    ? CAPTION_PROVIDER_NAMES[change.provider]
                    : CAPTION_SOURCE_NAMES[change.sourceId];
                return <li key={`${change.kind}-${name}`}>{t(`changes.${change.kind}`, { name })}</li>;
              })}
            </ul>
            <p className="text-fg-muted">
              {t("historyMeta", {
                author: entry.author ?? t("unknownAuthor"),
                time: formatDateTime(entry.at, locale),
              })}
            </p>
          </li>
        ))}
      </ol>
      {history.isError ? (
        <div className="mt-3 flex min-w-0 flex-wrap items-center gap-3">
          <p className="text-sm text-danger">{t("historyError")}</p>
          <Button
            size="sm"
            variant="secondary"
            label={t("load.retry")}
            onClick={() => void (history.isFetchNextPageError ? history.fetchNextPage() : history.refetch())}
          />
        </div>
      ) : null}
      <CursorPager pager={pager} />
    </section>
  );
}
