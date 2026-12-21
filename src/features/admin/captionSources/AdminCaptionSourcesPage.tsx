"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { CAPTION_ERRORS } from "@/entities/adminCaptionSources/captionSources.constants";
import {
  CAPTION_PROVIDER_NAMES,
  CAPTION_SOURCE_NAMES,
} from "@/entities/adminCaptionSources/captionSources.fixtures";
import {
  captionChanges,
  captionWarnings,
  moveCaptionSource,
  sourceKeyState,
} from "@/entities/adminCaptionSources/captionSources.selectors";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime } from "@/shared/lib/format";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { SettingsSaveBar } from "@/ui/layout/SettingsSaveBar";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminCaptionSources } from "../shared/providers/AdminCaptionSourcesProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { CaptionKeysSection } from "./CaptionKeysSection";
import { CaptionSourceRow } from "./CaptionSourceRow";
import { CaptionUsageSection } from "./CaptionUsageSection";

const BANNER_TONES = { WARNING: "warning", ERROR: "error" } as const;

export function AdminCaptionSourcesPage() {
  const t = useTranslations("adminCaptions");
  return (
    <AdminPreviewScreen
      title={t("title")}
      description={t("description")}
      capability={CAPABILITIES.SETTINGS_READ}
    >
      <div className="flex min-w-0 flex-col gap-8">
        <CaptionPolicyForm />
        <CaptionKeysSection />
        <CaptionUsageSection />
        <CaptionPolicyHistory />
      </div>
    </AdminPreviewScreen>
  );
}

function CaptionPolicyForm() {
  const t = useTranslations("adminCaptions");
  const showToast = useAppToast();
  const { can } = useAdminPreview();
  const { model, save } = useAdminCaptionSources();
  const [draft, setDraft] = useState(model.settings);
  const [version, setVersion] = useState(model.version);
  const writable = can(CAPABILITIES.SETTINGS_WRITE);
  const stale = version !== model.version;
  const dirty = captionChanges(model.settings, draft).length > 0;
  const warnings = captionWarnings(draft, model.keys);

  function apply() {
    const result = save({ expectedVersion: version, settings: draft });
    if (result.ok) {
      setVersion(result.model.version);
      showToast({ body: t("saved") });
      return;
    }
    // A conflict stays on the page with the way out of it; a toast would be gone before it is read.
    if (result.error !== CAPTION_ERRORS.CONFLICT)
      showToast({ body: t(`errors.${result.error}`), tone: TOAST_TONES.ERROR });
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
              position={index + 1}
              total={draft.length}
              writable={writable}
              onChange={(next) => setDraft(draft.map((item) => (item.id === next.id ? next : item)))}
              onMove={(direction) => setDraft(moveCaptionSource(draft, index, direction))}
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
              onClick={() => {
                setDraft(model.settings);
                setVersion(model.version);
              }}
            />
          }
        />
      ) : null}
      <SettingsSaveBar note={!writable ? t("readOnly") : dirty && !stale ? t("unsaved") : undefined}>
        <Button
          variant="secondary"
          label={t("discard")}
          isDisabled={!dirty || stale}
          onClick={() => setDraft(model.settings)}
        />
        <Button
          variant="primary"
          label={t("save")}
          isDisabled={!writable || !dirty || stale}
          onClick={apply}
        />
      </SettingsSaveBar>
    </section>
  );
}

function CaptionPolicyHistory() {
  const t = useTranslations("adminCaptions");
  const locale = useLocale();
  const { model } = useAdminCaptionSources();
  return (
    <section aria-labelledby="caption-history" className="min-w-0">
      <h2 id="caption-history" className="text-lg font-semibold">
        {t("historyTitle")}
      </h2>
      <ol className="mt-3 divide-y divide-border">
        {model.history.map((entry) => (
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
              {t("historyMeta", { author: entry.author, time: formatDateTime(entry.at, locale) })}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
