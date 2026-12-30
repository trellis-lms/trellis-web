"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { authApi } from "@/entities/auth/auth.api";
import { AUTH_ERRORS } from "@/entities/auth/auth.constants";
import { ApiError } from "@/shared/api/apiError";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { takeReturnPath } from "@/shared/lib/returnPath";
import { keepingRedirect, signInRedirect } from "../redirectTarget";
import { AuthConfirmation } from "../components/AuthConfirmation";
import { AuthActionResult } from "./AuthActionResult";
import { SendMailAgain } from "./SendMailAgain";

export function VerifyEmailForm() {
  const t = useTranslations("auth");
  const params = useSearchParams();
  const [token, setToken] = useState(params.get("token") ?? "");
  // A link from the mail brings its code, which nobody needs to see or type.
  const [isFromLink] = useState(() => Boolean(params.get("token")));
  const [returnTo, setReturnTo] = useState<string | null>(null);
  const verification = useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: () => {
      setToken("");
      setReturnTo(signInRedirect(takeReturnPath()));
      window.history.replaceState(null, "", window.location.pathname);
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    verification.mutate(token.trim());
  }
  if (verification.isSuccess) {
    return (
      <AuthConfirmation
        title={t("verify.successTitle")}
        description={t("verify.success")}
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
  const isRefused = ApiError.is(verification.error, AUTH_ERRORS.ACTION_TOKEN_INVALID);
  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-5">
        {isFromLink ? null : (
          <TextInput
            label={t("fields.verificationToken")}
            value={token}
            onChange={setToken}
            autoComplete="off"
            type="password"
            size="lg"
          />
        )}
        <AuthActionResult error={verification.error} succeeded={false} successMessage="" />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          label={t("verify.submit")}
          isLoading={verification.isPending}
          isDisabled={!token.trim()}
          className="w-full"
        />
      </form>
      {isRefused ? (
        <section className="flex flex-col gap-3 border-t border-border pt-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-fg">{t("verify.newLinkTitle")}</h2>
            <p className="text-sm text-fg-muted">{t("verify.newLinkHint")}</p>
          </div>
          <SendMailAgain variant="verification" offersCodePage />
        </section>
      ) : null}
    </div>
  );
}
