"use client";

import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { AUTH_ERROR_MESSAGES, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import { useLinkOAuth, useOAuthLink } from "@/entities/auth/auth.queries";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage, type ErrorMessageMap } from "@/shared/api/errors";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { EventType, track } from "@/shared/lib/analytics";
import { fieldError } from "@/shared/lib/formStatus";
import { AuthAlert } from "../components/AuthAlert";
import { AuthLink } from "../components/AuthLink";
import { useLeaveWhenSignedIn } from "../hooks/useLeaveWhenSignedIn";
import { keepingRedirect, signInRedirect } from "../redirectTarget";
import { GoogleSignInButton } from "./GoogleSignInButton";

const PASSWORD_AUTOCOMPLETE = "current-password";

const LINK_ERROR_MESSAGES: ErrorMessageMap = {
  ...AUTH_ERROR_MESSAGES,
  // Only the password was asked for, so only the password can be wrong.
  [AUTH_ERRORS.INVALID_CREDENTIALS]: "auth.link.wrongPassword",
  [AUTH_ERRORS.OAUTH_ACCOUNT_CONFLICT]: "auth.google.failures.accountConflict",
  [AUTH_ERRORS.OAUTH_EMAIL_NOT_VERIFIED]: "auth.google.failures.emailNotVerified",
  [AUTH_ERRORS.OAUTH_PROVIDER_UNAVAILABLE]: "auth.google.failures.unavailable",
  [AUTH_ERRORS.RATE_LIMITED]: "auth.google.failures.busy",
  [AUTH_ERRORS.OAUTH_LINK_CHANGED]: "auth.link.changed",
};
const LINK_ERROR_OPTIONS = { codeMessages: LINK_ERROR_MESSAGES, validationMessages: LINK_ERROR_MESSAGES };

const isLinkGone = (error: unknown) =>
  error instanceof ApiError && error.code === AUTH_ERRORS.OAUTH_LINK_TOKEN_INVALID;

/** Asks for the password of an existing account once, then connects Google and signs in. */
export function LinkAccountForm() {
  const t = useTranslations("auth.link");
  const tAll = useTranslations();
  const link = useOAuthLink();
  const connect = useLinkOAuth();
  // Kept from the submit on: signing in empties the query cache, the link's answer with it.
  const [returnTo, setReturnTo] = useState<string | null>(null);
  const redirect = signInRedirect(link.data?.redirect ?? returnTo);
  const isSignedIn = useLeaveWhenSignedIn(redirect);
  const [password, setPassword] = useState("");
  const [showFieldError, setShowFieldError] = useState(false);
  const passwordError = showFieldError && !password ? tAll("auth.login.passwordRequired") : undefined;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password) {
      setShowFieldError(true);
      return;
    }
    if (connect.isPending || !link.data) return;
    setReturnTo(redirect);
    // `mutateAsync`, as at password sign-in: starting the session can remount this form.
    connect
      .mutateAsync({ id: link.data.id, password })
      .then(() => track({ type: EventType.LoginSucceeded }))
      .catch((error: unknown) => {
        if (!(error instanceof ApiError) || error.code !== AUTH_ERRORS.OAUTH_LINK_CHANGED) return;
        // Show the account the newer request is for, and ask for its password afresh.
        setPassword("");
        void link.refetch();
      });
  };

  if (isSignedIn) return null;

  const back = (
    <AuthLink href={keepingRedirect(AUTH_ROUTES.login, redirect)} className="self-center text-sm">
      {tAll("auth.common.backToLogin")}
    </AuthLink>
  );

  if (isLinkGone(link.error) || isLinkGone(connect.error)) {
    return (
      <div className="flex flex-col gap-4">
        <AuthAlert>{t("expired")}</AuthAlert>
        <GoogleSignInButton redirect={redirect} isSeparated={false} />
        {back}
      </div>
    );
  }

  if (link.isError) {
    return (
      <div className="flex flex-col gap-4">
        <AuthAlert>{getApiErrorMessage(link.error, tAll, LINK_ERROR_OPTIONS)}</AuthAlert>
        <Button
          variant="secondary"
          label={tAll("common.actions.retry")}
          onClick={() => void link.refetch()}
          className="w-full"
        />
        {back}
      </div>
    );
  }

  if (!link.data) return <Skeleton className="h-64 w-full rounded-card" />;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm wrap-anywhere text-fg">{t("explanation", { email: link.data.email })}</p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <TextInput
            label={tAll("auth.login.password")}
            type="password"
            autoComplete={PASSWORD_AUTOCOMPLETE}
            size="lg"
            value={password}
            onChange={setPassword}
            status={fieldError(passwordError)}
            statusVariant="detached"
          />
          <AuthLink href={AUTH_ROUTES.forgotPassword} className="self-end text-sm">
            {tAll("auth.login.forgotLink")}
          </AuthLink>
        </div>
        {connect.error && !connect.isPending ? (
          <AuthAlert>{getApiErrorMessage(connect.error, tAll, LINK_ERROR_OPTIONS)}</AuthAlert>
        ) : null}
        <Button
          variant="primary"
          type="submit"
          size="lg"
          label={t("submit")}
          isLoading={connect.isPending}
          className="w-full"
        />
      </form>
      {back}
    </div>
  );
}
