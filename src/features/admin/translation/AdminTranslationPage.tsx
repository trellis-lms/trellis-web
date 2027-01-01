"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import {
  TRANSLATION_ERRORS,
  TRANSLATION_LIMIT_MAXIMA,
  TRANSLATION_PROVIDER_NAMES,
} from "@/entities/adminTranslation/translationProviders.constants";
import {
  useSaveTranslationKey,
  useSaveTranslationPolicy,
  useTranslationProviders,
} from "@/entities/adminTranslation/translationProviders.queries";
import type {
  TranslationLimits,
  TranslationProviderId,
  TranslationProviderSetting,
  TranslationProvidersModel,
} from "@/entities/adminTranslation/translationProviders.types";
import {
  moveTranslationProvider,
  translationErrorKey,
  translationKeyErrorKey,
} from "@/entities/adminTranslation/translationProviders.utils";
import type { TranslationRouting } from "@/entities/appConfig/appConfig.types";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatNumber } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { PageShell, SCREEN_STATES } from "@/ui/layout/PageShell";
import { SettingsSaveBar } from "@/ui/layout/SettingsSaveBar";
import { TranslationPreviewCard } from "./TranslationPreviewCard";
import { TranslationRoutingCard } from "./TranslationRoutingCard";
import { TranslationHistory } from "./TranslationHistory";
import { TranslationKeyDialog } from "./TranslationKeyDialog";
import { TranslationProviderCard } from "./TranslationProviderCard";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { FormSkeleton } from "@/ui/loading/SkeletonShapes";

type Draft = {
  version: number;
  settings: TranslationProviderSetting[];
  limits: TranslationLimits;
  routing: TranslationRouting;
};

const BANNER_TONES = { WARNING: "warning", ERROR: "error" } as const;
const LIMIT_FIELDS = [
  { key: "dailyRequestsPerUser", max: TRANSLATION_LIMIT_MAXIMA.DAILY_PER_USER },
  { key: "dailyRequestsTotal", max: TRANSLATION_LIMIT_MAXIMA.DAILY_TOTAL },
  { key: "maxTranscriptChars", max: TRANSLATION_LIMIT_MAXIMA.TRANSCRIPT_CHARS },
] as const satisfies readonly { key: keyof TranslationLimits; max: number }[];

export function AdminTranslationPage() {
  return (
    <RequirePermission permission={PERMISSIONS.TRANSLATION_PROVIDER_MANAGE}>
      <TranslationScreen />
    </RequirePermission>
  );
}

function TranslationScreen() {
  const t = useTranslations("adminTranslation");
  const query = useTranslationProviders();
  return (
    <PageShell
      title={t("title")}
      description={t("description")}
      // A failed refresh keeps the loaded page, so an unsaved draft survives it.
      state={query.data ? SCREEN_STATES.READY : screenStateOf(query)}
      loading={
        <LoadingRegion>
          <FormSkeleton />
        </LoadingRegion>
      }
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
          <TranslationSettingsForm model={query.data} />
          <TranslationHistory />
        </div>
      ) : null}
    </PageShell>
  );
}

function TranslationSettingsForm({ model }: { model: TranslationProvidersModel }) {
  const t = useTranslations("adminTranslation");
  const locale = useLocale();
  const showToast = useAppToast();
  const { can } = useCan();
  const save = useSaveTranslationPolicy();
  const saveKey = useSaveTranslationKey();
  const [editing, setEditing] = useState<TranslationProviderId | null>(null);
  const [removing, setRemoving] = useState<TranslationProviderId | null>(null);
  /** Null while nothing is edited: the page then follows what the server holds. */
  const [edited, setEdited] = useState<Draft | null>(null);
  const settings = edited?.settings ?? model.settings;
  const limits = edited?.limits ?? model.limits;
  const routing = edited?.routing ?? model.routing;
  const stale = edited !== null && edited.version !== model.version;
  const dirty =
    edited !== null &&
    JSON.stringify([edited.settings, edited.limits, edited.routing]) !==
      JSON.stringify([model.settings, model.limits, model.routing]);
  const canManageKey = can(PERMISSIONS.TRANSLATION_KEY_MANAGE);

  const edit = (next: Partial<Omit<Draft, "version">>) =>
    setEdited({ version: edited?.version ?? model.version, settings, limits, routing, ...next });

  function apply() {
    if (!edited) return;
    save.mutate(
      {
        expectedVersion: edited.version,
        settings: edited.settings,
        unknownSettings: model.unknownSettings,
        limits: edited.limits,
        routing: edited.routing,
      },
      {
        onSuccess: () => {
          setEdited(null);
          showToast({ body: t("saved") });
        },
        onError: (cause) => {
          const error = translationErrorKey(cause);
          // A conflict stays on the page with the way out of it; a toast would be gone before it is read.
          if (error !== TRANSLATION_ERRORS.CONFLICT)
            showToast({ body: t(`errors.${error}`), tone: TOAST_TONES.ERROR });
        },
      },
    );
  }

  function remove(provider: TranslationProviderId) {
    setRemoving(null);
    saveKey.mutate(
      { provider, key: null },
      {
        onSuccess: () =>
          showToast({ body: t("key.removed", { name: TRANSLATION_PROVIDER_NAMES[provider] }) }),
        onError: (cause) =>
          showToast({ body: t(`key.errors.${translationKeyErrorKey(cause)}`), tone: TOAST_TONES.ERROR }),
      },
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {!model.isAvailable ? (
        <Banner
          status={BANNER_TONES.WARNING}
          title={t("unavailable.title")}
          description={t("unavailable.description")}
        />
      ) : null}
      <section aria-labelledby="translation-providers" className="flex min-w-0 flex-col gap-4">
        <div>
          <h2 id="translation-providers" className="text-lg font-semibold">
            {t("providersTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">{t("providersHint")}</p>
        </div>
        <ol className="flex min-w-0 flex-col gap-4">
          {settings.map((setting, index) => {
            const status = model.providers.find((item) => item.id === setting.id);
            return status ? (
              <TranslationProviderCard
                key={setting.id}
                status={status}
                setting={setting}
                position={index + 1}
                total={settings.length}
                canManageKey={canManageKey}
                onMove={(direction) =>
                  edit({ settings: moveTranslationProvider(settings, index, direction) })
                }
                onChange={(next) =>
                  edit({ settings: settings.map((item) => (item.id === next.id ? next : item)) })
                }
                onEnterKey={() => setEditing(setting.id)}
                onRemoveKey={() => setRemoving(setting.id)}
              />
            ) : null;
          })}
        </ol>
        {!canManageKey ? <p className="text-sm text-fg-muted">{t("key.readOnly")}</p> : null}
      </section>

      <TranslationRoutingCard routing={routing} onChange={(next) => edit({ routing: next })} />

      <section aria-labelledby="translation-limits" className="flex min-w-0 flex-col gap-4">
        <div>
          <h2 id="translation-limits" className="text-lg font-semibold">
            {t("limits.title")}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            {t("limits.today", {
              used: formatNumber(model.requestsToday, locale),
              total: formatNumber(model.limits.dailyRequestsTotal, locale),
            })}
          </p>
        </div>
        <div className="grid min-w-0 gap-4 sm:grid-cols-3">
          {LIMIT_FIELDS.map((field) => (
            <NumberInput
              key={field.key}
              label={t(`limits.${field.key}.label`)}
              description={t(`limits.${field.key}.hint`)}
              value={limits[field.key]}
              min={0}
              max={field.max}
              isIntegerOnly
              isWheelEnabled={false}
              width="100%"
              onChange={(next: number) => edit({ limits: { ...limits, [field.key]: next } })}
            />
          ))}
        </div>
        <p className="text-xs text-fg-muted">{t("limits.note")}</p>
      </section>

      {canManageKey ? (
        <TranslationPreviewCard
          providers={settings.filter((setting) =>
            model.providers.some((item) => item.id === setting.id && item.saved !== null),
          )}
        />
      ) : null}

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

      {editing ? (
        <TranslationKeyDialog
          key={editing}
          provider={editing}
          isReplacing={model.providers.some((item) => item.id === editing && item.saved !== null)}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {removing ? (
        <AlertDialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setRemoving(null);
          }}
          title={t("key.removeTitle", { name: TRANSLATION_PROVIDER_NAMES[removing] })}
          description={t("key.removeDescription")}
          cancelLabel={t("key.cancel")}
          actionLabel={t("provider.remove")}
          onAction={() => remove(removing)}
        />
      ) : null}
    </div>
  );
}
