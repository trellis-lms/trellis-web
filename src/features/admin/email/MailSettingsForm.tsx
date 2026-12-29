"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  MAIL_ERROR_OPTIONS,
  MAIL_ERRORS,
  MAIL_LIMITS,
  MAIL_PORTS,
  MAIL_PRESET_VALUES,
  MAIL_PRESETS,
  MAIL_SECURITY,
  MAIL_TEST_SENT,
  type MailPreset,
} from "@/entities/adminMail/mailSettings.constants";
import { useSaveMailSettings, useTestMailSettings } from "@/entities/adminMail/mailSettings.queries";
import type { MailSecurity, MailSettings, MailSettingsDraft } from "@/entities/adminMail/mailSettings.types";
import {
  isSameMailDraft,
  needsMailPassword,
  presetOf,
  toMailDraft,
  toMailRequest,
} from "@/entities/adminMail/mailSettings.utils";
import { useMe } from "@/entities/auth/auth.queries";
import { UnsavedGuard } from "@/features/learning/shared/UnsavedGuard";
import type { MessageKey } from "@/i18n/i18n.types";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime } from "@/shared/lib/format";
import { SettingsSaveBar } from "@/ui/layout/SettingsSaveBar";

const BANNER_TONES = { SUCCESS: "success", ERROR: "error" } as const;

export function MailSettingsForm({ settings }: { settings: MailSettings }) {
  const t = useTranslations("adminEmail");
  const tRoot = useTranslations();
  const locale = useLocale();
  const me = useMe();
  const showToast = useAppToast();
  const save = useSaveMailSettings();
  const test = useTestMailSettings();
  /** Null while nothing is edited: the form then follows what the server holds. */
  const [edited, setEdited] = useState<{ draft: MailSettingsDraft; version: number } | null>(null);
  const [preset, setPreset] = useState<MailPreset | null>(null);
  const saved = toMailDraft(settings);
  const draft = edited?.draft ?? saved;
  const dirty = edited !== null && !isSameMailDraft(saved, draft);
  const stale = edited !== null && edited.version !== settings.version;
  const chosenPreset = preset ?? presetOf(draft);
  const passwordRequired = needsMailPassword(settings, draft);
  const complete =
    Boolean(draft.host.trim() && draft.fromName.trim() && draft.fromAddress.trim()) &&
    (!passwordRequired || Boolean(draft.password));

  const message = (error: unknown) =>
    getApiErrorMessage(error, tRoot as (key: MessageKey) => string, MAIL_ERROR_OPTIONS);

  function change(changes: Partial<MailSettingsDraft>) {
    setEdited({ version: edited?.version ?? settings.version, draft: { ...draft, ...changes } });
    // A result or a refusal describes the values that were sent, not these.
    test.reset();
    save.reset();
  }

  function discard() {
    setEdited(null);
    setPreset(null);
    test.reset();
    save.reset();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!dirty || !complete || stale) return;
    test.reset();
    save.mutate(
      { body: toMailRequest(draft), version: edited.version },
      {
        onSuccess: () => {
          setEdited(null);
          setPreset(null);
          showToast({ body: t("saved") });
        },
      },
    );
  }

  return (
    <form onSubmit={submit} className="flex min-w-0 flex-col gap-4">
      <UnsavedGuard isDirty={dirty} />
      <Selector
        label={t("preset.label")}
        value={chosenPreset}
        options={Object.values(MAIL_PRESETS).map((value) => ({ value, label: t(`preset.${value}`) }))}
        onChange={(value) => {
          setPreset(value as MailPreset);
          change(MAIL_PRESET_VALUES[value as MailPreset]);
        }}
      />
      {chosenPreset === MAIL_PRESETS.OTHER ? null : (
        <p className="text-sm text-fg-muted">{t(`presetHints.${chosenPreset}`)}</p>
      )}
      <TextInput
        label={t("fields.host")}
        value={draft.host}
        onChange={(host) => {
          setPreset(null);
          change({ host: host.slice(0, MAIL_LIMITS.HOST) });
        }}
        autoComplete="off"
        hasSpellCheck={false}
        width="100%"
      />
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Selector
          label={t("fields.port")}
          value={String(draft.port)}
          options={MAIL_PORTS.map((port) => ({ value: String(port), label: String(port) }))}
          onChange={(port) => change({ port: Number(port) })}
        />
        <Selector
          label={t("fields.security")}
          value={draft.security}
          options={Object.values(MAIL_SECURITY).map((value) => ({ value, label: t(`security.${value}`) }))}
          onChange={(security) => change({ security: security as MailSecurity })}
        />
      </div>
      <TextInput
        label={t("fields.username")}
        value={draft.username}
        onChange={(username) => change({ username: username.slice(0, MAIL_LIMITS.USERNAME) })}
        autoComplete="off"
        hasSpellCheck={false}
        width="100%"
      />
      <TextInput
        type="password"
        label={t("fields.password")}
        description={
          passwordRequired
            ? settings.passwordSet
              ? t("password.again")
              : t("password.enter")
            : settings.passwordChangedAt
              ? t("password.kept", { time: formatDateTime(settings.passwordChangedAt, locale) })
              : undefined
        }
        value={draft.password}
        onChange={(password) => change({ password: password.slice(0, MAIL_LIMITS.PASSWORD) })}
        // Browsers ignore "off" on password fields and offer the admin's own sign-in password.
        autoComplete="new-password"
        hasSpellCheck={false}
        width="100%"
      />
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <TextInput
          label={t("fields.fromName")}
          value={draft.fromName}
          onChange={(fromName) => change({ fromName: fromName.slice(0, MAIL_LIMITS.FROM_NAME) })}
          width="100%"
        />
        <TextInput
          type="email"
          label={t("fields.fromAddress")}
          value={draft.fromAddress}
          onChange={(fromAddress) => change({ fromAddress: fromAddress.slice(0, MAIL_LIMITS.FROM_ADDRESS) })}
          width="100%"
        />
      </div>
      <div aria-live="polite" className="flex min-w-0 flex-col gap-3">
        {test.data ? (
          <Banner
            status={test.data.outcome === MAIL_TEST_SENT ? BANNER_TONES.SUCCESS : BANNER_TONES.ERROR}
            title={t(`test.${test.data.outcome}`, { email: me.data?.email ?? "" })}
          />
        ) : null}
        {test.error ? <Banner status={BANNER_TONES.ERROR} title={message(test.error)} /> : null}
        {save.error && !ApiError.is(save.error, MAIL_ERRORS.VERSION_MISMATCH) ? (
          <Banner status={BANNER_TONES.ERROR} title={message(save.error)} />
        ) : null}
        {stale ? (
          <Banner
            status={BANNER_TONES.ERROR}
            title={t("errors.conflict")}
            endContent={<Button size="sm" variant="secondary" label={t("loadSaved")} onClick={discard} />}
          />
        ) : null}
      </div>
      <SettingsSaveBar note={dirty && !stale ? t("unsaved") : undefined}>
        <Button
          variant="secondary"
          label={t("sendTest")}
          isLoading={test.isPending}
          isDisabled={!complete}
          onClick={() => test.mutate(toMailRequest(draft))}
        />
        <Button variant="secondary" label={t("discard")} isDisabled={!dirty} onClick={discard} />
        <Button
          type="submit"
          variant="primary"
          label={t("save")}
          isLoading={save.isPending}
          isDisabled={!dirty || !complete || stale}
        />
      </SettingsSaveBar>
    </form>
  );
}
