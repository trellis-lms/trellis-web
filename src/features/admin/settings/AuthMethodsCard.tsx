"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { AUTH_ERROR_MESSAGES, PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import type { AuthMethodSettings } from "@/entities/authSettings/authSettings.api";
import {
  AUTH_METHOD_REASON_MAX_LENGTH,
  AUTH_SETTINGS_ERROR_MESSAGES,
} from "@/entities/authSettings/authSettings.constants";
import {
  useAuthMethodSettings,
  useUpdateAuthMethodSettings,
} from "@/entities/authSettings/authSettings.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { formatDateTime } from "@/shared/lib/format";

/** Sign-in methods the backend enforces, edited against the real admin API (not the preview model). */
export function AuthMethodsCard() {
  const { can } = useCan();
  const canRead = can(PERMISSIONS.SETTINGS_READ);
  const query = useAuthMethodSettings(canRead);
  if (!canRead) return null;
  if (query.isPending) return <Skeleton className="h-40 w-full rounded-card" />;
  if (query.isError) {
    return <ErrorLine error={query.error} />;
  }
  // Remounting on the revision resets the draft to what the server now holds.
  return (
    <AuthMethodsForm
      key={query.data.revision}
      settings={query.data}
      canWrite={can(PERMISSIONS.SETTINGS_WRITE)}
    />
  );
}

function ErrorLine({ error }: { error: unknown }) {
  const t = useTranslations();
  return (
    <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
      {getApiErrorMessage(error, t, {
        codeMessages: { ...AUTH_ERROR_MESSAGES, ...AUTH_SETTINGS_ERROR_MESSAGES },
        validationMessages: AUTH_SETTINGS_ERROR_MESSAGES,
      })}
    </p>
  );
}

function AuthMethodsForm({ settings, canWrite }: { settings: AuthMethodSettings; canWrite: boolean }) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const update = useUpdateAuthMethodSettings();
  const feedback = useMutationFeedback({
    success: t("form.success"),
    error: {
      codeMessages: { ...AUTH_ERROR_MESSAGES, ...AUTH_SETTINGS_ERROR_MESSAGES },
      validationMessages: AUTH_SETTINGS_ERROR_MESSAGES,
    },
  });
  const [password, setPassword] = useState(settings.authMethods.password);
  const [google, setGoogle] = useState(settings.authMethods.google);
  const [reason, setReason] = useState("");
  const lastMethod = !password && !google;
  const changed = password !== settings.authMethods.password || google !== settings.authMethods.google;
  const canSave = canWrite && changed && !lastMethod && reason.trim().length > 0 && !update.isPending;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    update.mutate({ password, google, reason: reason.trim(), expectedRevision: settings.revision }, feedback);
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-4 rounded-control border border-border bg-surface p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{t("authMethods.title")}</h2>
        <p className="text-sm text-fg-muted">{t("authMethods.description")}</p>
      </div>
      <Switch
        label={t("settingLabels.authPasswordLogin")}
        value={password}
        onChange={setPassword}
        // The server refuses to turn passwords off; the switch only ever turns them back on.
        isDisabled={!canWrite || update.isPending || password}
      />
      <p className="text-xs text-fg-muted">{t("settingDescriptions.authPasswordLogin")}</p>
      <Switch
        label={t("settingLabels.authGoogleLogin")}
        value={google}
        onChange={setGoogle}
        isDisabled={!canWrite || update.isPending || (!settings.googleConfigured && !google)}
      />
      <p className="text-xs text-fg-muted">
        {settings.googleConfigured
          ? t("settingDescriptions.authGoogleLogin")
          : t("authMethods.googleNotConfigured")}
      </p>
      {lastMethod ? (
        <p role="alert" className="rounded-control bg-warning-subtle p-3 text-sm">
          {t("errors.lastAuthMethod")}
        </p>
      ) : null}
      {canWrite ? (
        <>
          <TextInput
            label={t("authMethods.reason")}
            value={reason}
            onChange={(value) => setReason(value.slice(0, AUTH_METHOD_REASON_MAX_LENGTH))}
            isDisabled={update.isPending}
          />
          <div>
            <Button
              variant="primary"
              type="submit"
              label={t("authMethods.save")}
              isDisabled={!canSave}
              isLoading={update.isPending}
            />
          </div>
        </>
      ) : null}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">{t("authMethods.history")}</h3>
        <ol className="flex flex-col divide-y divide-border">
          {settings.history.map((entry) => (
            <li key={entry.revision} className="flex flex-col gap-1 py-2 text-sm">
              <strong>
                {t("authMethods.historyEntry", {
                  revision: entry.revision,
                  password: t(entry.password ? "workspace.enabled" : "workspace.disabled"),
                  google: t(entry.google ? "workspace.enabled" : "workspace.disabled"),
                })}
              </strong>
              <span className="text-fg-muted">{entry.reason}</span>
              <time className="text-xs text-fg-muted" dateTime={entry.changedAt}>
                {formatDateTime(entry.changedAt, locale)}
              </time>
            </li>
          ))}
        </ol>
      </div>
    </form>
  );
}
