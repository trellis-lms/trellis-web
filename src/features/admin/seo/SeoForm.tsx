"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@astryxdesign/core/Button";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import { auditKeys } from "@/entities/audit/audit.queries";
import { SEARCH_CONSOLE_URL, SEO_FIELDS } from "@/entities/seo/seo.constants";
import { useUpdateSeoSettings } from "@/entities/seo/seo.queries";
import type { SeoSettingsView } from "@/entities/seo/seo.types";
import { seoErrorKey, seoFieldErrors, type SeoFieldErrors } from "@/entities/seo/seo.utils";
import type { Locale } from "@/i18n/routing";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { formatDateTime } from "@/shared/lib/format";
import { fieldError } from "@/shared/lib/formStatus";
import { SettingsRow } from "@/ui/layout/SettingsRow";
import { SettingsSaveBar } from "@/ui/layout/SettingsSaveBar";
import { SeoExtraTags } from "./SeoExtraTags";
import { SeoHomeText } from "./SeoHomeText";
import { SeoShareImage } from "./SeoShareImage";
import { toDraft, toUpdate, type SeoDraft } from "./seoForm.utils";

export function SeoForm({ current }: { current: SeoSettingsView }) {
  const t = useTranslations("adminAccess.seo");
  const locale = useLocale() as Locale;
  const update = useUpdateSeoSettings();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(() => toDraft(current));
  const [version, setVersion] = useState(current.version);
  const [errors, setErrors] = useState<SeoFieldErrors>({});
  const feedback = useMutationFeedback<SeoSettingsView>({
    success: t("saved"),
    errorMessage: (cause) => t(`errors.${seoErrorKey(cause)}`),
  });

  const isStale = version !== current.version;
  const dirty = JSON.stringify(toUpdate(draft, 0)) !== JSON.stringify(toUpdate(toDraft(current), 0));
  const errorOf = (field: string) => {
    const key = errors[field];
    return key ? t(`fieldErrors.${key}`) : undefined;
  };

  function edit(next: Partial<SeoDraft>, field?: string) {
    setDraft((previous) => ({ ...previous, ...next }));
    if (field) setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function load(view: SeoSettingsView) {
    setDraft(toDraft(view));
    setVersion(view.version);
    setErrors({});
  }

  function save() {
    setErrors({});
    update.mutate(toUpdate(draft, version), {
      onSuccess: (result) => {
        load(result);
        feedback.onSuccess(result);
        void queryClient.invalidateQueries({ queryKey: auditKeys.all });
      },
      onError: (error) => {
        setErrors(seoFieldErrors(error));
        feedback.onError(error);
      },
    });
  }

  const verification = [
    { field: SEO_FIELDS.GOOGLE, label: t("google") },
    { field: SEO_FIELDS.BING, label: t("bing") },
  ];

  return (
    <div className="flex min-w-0 flex-col">
      <SettingsRow label={t("verification")} description={t("pasteHint")} isStacked>
        <div className="flex min-w-0 flex-col items-start gap-3">
          {verification.map(({ field, label }) => (
            <TextInput
              key={field}
              label={label}
              width="100%"
              value={draft[field]}
              onChange={(value) => edit({ [field]: value }, field)}
              status={fieldError(errorOf(field))}
            />
          ))}
          <Button
            size="sm"
            variant="ghost"
            label={t("openSearchConsole")}
            href={SEARCH_CONSOLE_URL}
            target="_blank"
            rel="noopener noreferrer"
          />
        </div>
      </SettingsRow>
      <SettingsRow label={t("extraTags")} description={t("extraTagsHint")} isStacked>
        <SeoExtraTags
          rows={draft.extraMetaTags}
          errorOf={errorOf}
          onChange={(extraMetaTags, field) => {
            edit({ extraMetaTags }, field);
            // Without a field the rows moved, so errors held by position no longer fit.
            if (!field) setErrors({});
          }}
        />
      </SettingsRow>
      <SettingsRow
        label={t("indexing")}
        description={
          <>
            {t("indexingHint")}
            {draft.indexingAllowed ? null : (
              <span role="alert" className="mt-1 block font-semibold text-danger">
                {t("indexingOff")}
              </span>
            )}
          </>
        }
      >
        <Switch
          label={t("indexing")}
          isLabelHidden
          value={draft.indexingAllowed}
          onChange={(indexingAllowed) => edit({ indexingAllowed })}
        />
      </SettingsRow>
      <SettingsRow label={t("homeText")} description={t("homeTextHint")} isStacked>
        <SeoHomeText
          locales={draft.locales}
          errorOf={errorOf}
          onChange={(locales, field) => edit({ locales }, field)}
        />
      </SettingsRow>
      <SettingsRow label={t("shareImage")} description={t("shareImageHint")} isStacked>
        <SeoShareImage
          value={draft.defaultShareImageUrl}
          error={errorOf(SEO_FIELDS.SHARE_IMAGE)}
          onChange={(defaultShareImageUrl) => edit({ defaultShareImageUrl }, SEO_FIELDS.SHARE_IMAGE)}
        />
      </SettingsRow>
      <SettingsSaveBar
        note={
          dirty
            ? t("unsaved")
            : current.updatedBy
              ? t("updatedBy", { time: formatDateTime(current.updatedAt, locale), name: current.updatedBy })
              : t("updated", { time: formatDateTime(current.updatedAt, locale) })
        }
      >
        <Button
          variant="primary"
          label={t("save")}
          isLoading={update.isPending}
          isDisabled={!dirty || isStale}
          onClick={save}
        />
      </SettingsSaveBar>
      {isStale ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface p-3"
        >
          <p className="text-sm text-danger">{t("errors.conflict")}</p>
          <Button size="sm" variant="secondary" label={t("loadCurrent")} onClick={() => load(current)} />
        </div>
      ) : null}
    </div>
  );
}
