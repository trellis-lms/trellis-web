"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import { AUTH_ERRORS, AUTH_ERROR_MESSAGES, PERMISSIONS } from "@/entities/auth/auth.constants";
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
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { SettingsRow } from "@/ui/layout/SettingsRow";
import { SettingsSaveBar } from "@/ui/layout/SettingsSaveBar";
import { SettingsSectionHeader } from "@/ui/layout/SettingsSectionHeader";
import { SignInHistory } from "./SignInHistory";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { FormSkeleton } from "@/ui/loading/SkeletonShapes";

const ERROR_MESSAGES = {
  codeMessages: { ...AUTH_ERROR_MESSAGES, ...AUTH_SETTINGS_ERROR_MESSAGES },
  validationMessages: AUTH_SETTINGS_ERROR_MESSAGES,
};

export function AdminSignInPage() {
  return (
    <RequirePermission permission={PERMISSIONS.SETTINGS_READ}>
      <SignInSettings />
    </RequirePermission>
  );
}

function SignInSettings() {
  const t = useTranslations();
  const query = useAuthMethodSettings(true);

  return (
    <div className="flex min-w-0 flex-col">
      <SettingsSectionHeader
        title={t("adminAccess.authMethods.title")}
        description={t("adminAccess.authMethods.description")}
      />
      {query.data ? (
        <SignInForm settings={query.data} reload={() => void query.refetch()} />
      ) : query.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm text-danger">{getApiErrorMessage(query.error, t, ERROR_MESSAGES)}</p>
          <Button
            variant="secondary"
            label={t("common.actions.retry")}
            onClick={() => void query.refetch()}
          />
        </div>
      ) : (
        <LoadingRegion>
          <FormSkeleton />
        </LoadingRegion>
      )}
    </div>
  );
}

/** The switches as edited, and the revision they were edited from. */
type Draft = { password: boolean; google: boolean; selfTeaching: boolean; revision: number };

function SignInForm({ settings, reload }: { settings: AuthMethodSettings; reload: () => void }) {
  const t = useTranslations("adminAccess");
  const tRoot = useTranslations();
  const { can } = useCan();
  const update = useUpdateAuthMethodSettings();
  const feedback = useMutationFeedback({ success: t("authMethods.saved"), error: ERROR_MESSAGES });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [reason, setReason] = useState("");

  const canWrite = can(PERMISSIONS.SETTINGS_WRITE);
  const { password, google, selfTeaching } = draft ?? {
    ...settings.authMethods,
    selfTeaching: settings.selfTeaching,
  };
  // Someone else saved after this draft was started: keep what was typed until the person reloads.
  const isStale = draft !== null && draft.revision !== settings.revision;
  const changed =
    password !== settings.authMethods.password ||
    google !== settings.authMethods.google ||
    selfTeaching !== settings.selfTeaching;
  const lastMethod = !password && !google;
  const canSave =
    canWrite && changed && !isStale && !lastMethod && reason.trim().length > 0 && !update.isPending;

  function edit(next: Partial<Omit<Draft, "revision">>) {
    setDraft({ password, google, selfTeaching, revision: draft?.revision ?? settings.revision, ...next });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || draft === null) return;
    update.mutate(
      { password, google, selfTeaching, reason: reason.trim(), expectedRevision: draft.revision },
      {
        onSuccess: (result) => {
          setDraft(null);
          setReason("");
          feedback.onSuccess(result);
        },
        onError: (error) => {
          feedback.onError(error);
          if (error instanceof ApiError && error.code === AUTH_ERRORS.AUTH_SETTINGS_CONFLICT) reload();
        },
      },
    );
  }

  return (
    <>
      <form onSubmit={submit} noValidate className="flex min-w-0 flex-col">
        <SettingsRow
          label={t("settingLabels.authPasswordLogin")}
          description={t("settingDescriptions.authPasswordLogin")}
        >
          <Switch
            label={t("settingLabels.authPasswordLogin")}
            isLabelHidden
            value={password}
            onChange={(value) => edit({ password: value })}
            // The server refuses to turn passwords off; the switch only ever turns them back on.
            isDisabled={!canWrite || update.isPending || password}
          />
        </SettingsRow>
        <SettingsRow
          label={t("settingLabels.authGoogleLogin")}
          description={
            <>
              {t("settingDescriptions.authGoogleLogin")}
              {settings.googleConfigured ? null : (
                <span className="mt-1 block">{t("authMethods.googleNotConfigured")}</span>
              )}
            </>
          }
        >
          <Switch
            label={t("settingLabels.authGoogleLogin")}
            isLabelHidden
            value={google}
            onChange={(value) => edit({ google: value })}
            isDisabled={!canWrite || update.isPending || (!settings.googleConfigured && !google)}
          />
        </SettingsRow>
        <SettingsRow
          label={t("settingLabels.selfTeaching")}
          description={t("settingDescriptions.selfTeaching")}
        >
          <Switch
            label={t("settingLabels.selfTeaching")}
            isLabelHidden
            value={selfTeaching}
            onChange={(value) => edit({ selfTeaching: value })}
            isDisabled={!canWrite || update.isPending}
          />
        </SettingsRow>
        {lastMethod ? (
          <p role="alert" className="mt-4 rounded-control bg-warning-subtle p-3 text-sm">
            {t("errors.lastAuthMethod")}
          </p>
        ) : null}
        {canWrite ? (
          <div className="pt-4">
            <TextInput
              label={t("authMethods.reason")}
              description={t("authMethods.reasonHint")}
              width="100%"
              value={reason}
              onChange={(value) => setReason(value.slice(0, AUTH_METHOD_REASON_MAX_LENGTH))}
              isDisabled={update.isPending}
            />
          </div>
        ) : null}
        <SettingsSaveBar
          note={!canWrite ? t("authMethods.readOnly") : changed ? t("authMethods.unsaved") : undefined}
        >
          {canWrite ? (
            <Button
              variant="primary"
              type="submit"
              label={t("authMethods.save")}
              isDisabled={!canSave}
              isLoading={update.isPending}
            />
          ) : null}
        </SettingsSaveBar>
        {isStale ? (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface p-3"
          >
            <p className="text-sm text-danger">{tRoot("auth.errors.authSettingsConflict")}</p>
            <Button
              size="sm"
              variant="secondary"
              label={t("authMethods.loadCurrent")}
              onClick={() => setDraft(null)}
            />
          </div>
        ) : null}
      </form>
      <SignInHistory entries={settings.history} />
    </>
  );
}
