"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { authApi } from "@/entities/auth/auth.api";
import { forgetCarriedEmail, useCarriedEmail } from "@/entities/auth/auth.carriedEmail";
import { endSession } from "@/entities/auth/auth.session";
import { AUTH_ERRORS } from "@/entities/auth/auth.constants";
import { ApiError } from "@/shared/api/apiError";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { takeReturnPath } from "@/shared/lib/returnPath";
import { keepingRedirect, signInRedirect } from "../redirectTarget";
import { useAuthMethods } from "@/entities/appConfig/appConfig.queries";
import { AuthConfirmation } from "../components/AuthConfirmation";
import { AuthLink } from "../components/AuthLink";
import { AuthActionResult } from "./AuthActionResult";

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const authMethods = useAuthMethods();
  const carriedEmail = useCarriedEmail();
  const [typedEmail, setEmail] = useState<string | null>(null);
  const email = typedEmail ?? carriedEmail;
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [returnTo, setReturnTo] = useState<string | null>(null);
  const reset = useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => {
      forgetCarriedEmail();
      endSession();
      setReturnTo(signInRedirect(takeReturnPath()));
    },
  });

  if (!authMethods.password) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="rounded-control bg-info-subtle px-3 py-2.5 text-sm text-fg-brand">
          {t("login.passwordDisabledNotice")}
        </p>
        <AuthLink href={AUTH_ROUTES.login}>{t("common.backToLogin")}</AuthLink>
      </div>
    );
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    reset.mutate({ email: email.trim(), code: code.trim(), newPassword });
  }
  if (reset.isSuccess) {
    return (
      <AuthConfirmation
        title={t("reset.successTitle")}
        description={t("reset.success")}
        action={
          <Button
            variant="primary"
            href={keepingRedirect(AUTH_ROUTES.login, returnTo)}
            label={t("common.backToLogin")}
            className="w-full"
          />
        }
      />
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TextInput
        label={t("login.email")}
        value={email}
        onChange={setEmail}
        autoComplete="email"
        type="email"
        size="lg"
      />
      <TextInput
        label={t("fields.code")}
        value={code}
        onChange={setCode}
        autoComplete="one-time-code"
        size="lg"
      />
      <TextInput
        label={t("fields.newPassword")}
        description={t("reset.passwordHint")}
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
        type="password"
        size="lg"
      />
      <AuthActionResult error={reset.error} succeeded={false} successMessage="" />
      {ApiError.is(reset.error, AUTH_ERRORS.ACTION_TOKEN_INVALID) ? (
        <AuthLink href={AUTH_ROUTES.forgotPassword} className="self-start text-sm">
          {t("reset.newCode")}
        </AuthLink>
      ) : null}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        label={t("reset.submit")}
        isLoading={reset.isPending}
        isDisabled={!email.trim() || !code.trim() || !newPassword}
        className="w-full"
      />
      {/* Here and not in the page's footer: the success card has its own way back to sign-in. */}
      <AuthLink href={AUTH_ROUTES.login} className="self-center text-sm">
        {t("common.backToLogin")}
      </AuthLink>
    </form>
  );
}
