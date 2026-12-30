"use client";

import { fieldError } from "@/shared/lib/formStatus";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { AUTH_ERROR_OPTIONS, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import { useLogin } from "@/entities/auth/auth.queries";
import { SESSION_NOTICES, useSessionNotice } from "@/entities/auth/auth.notice";
import { CircleAlert } from "@/ui/icons/lucide";
import { Icon } from "@astryxdesign/core/Icon";
import { AuthAlert } from "../components/AuthAlert";
import { AuthLink } from "../components/AuthLink";
import { useLeaveWhenSignedIn } from "../hooks/useLeaveWhenSignedIn";
import { useOAuthReturn } from "../hooks/useOAuthReturn";
import { LegalNotice } from "@/features/legal/shared/LegalNotice";
import { keepingRedirect, signInRedirect } from "../redirectTarget";
import { ChooseOwnPassword } from "./ChooseOwnPassword";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { SendMailAgain } from "./SendMailAgain";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { useAuthMethods } from "@/entities/appConfig/appConfig.queries";
import { EventType, track } from "@/shared/lib/analytics";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { rememberReturnPath } from "@/shared/lib/returnPath";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";

const EMAIL_AUTOCOMPLETE = "username";
const PASSWORD_AUTOCOMPLETE = "current-password";

/** Uses `useSearchParams`: render inside `<Suspense>`. */
export function LoginForm() {
  const t = useTranslations("auth.login");
  const tGoogle = useTranslations("auth.google");
  const tAll = useTranslations();
  const searchParams = useSearchParams();
  const login = useLogin();
  const authMethods = useAuthMethods();
  const notice = useSessionNotice();
  const oauth = useOAuthReturn();
  const redirect = signInRedirect(searchParams.get(REDIRECT_PARAM));
  // Already signed in (or just signed in): the page has nothing to offer, so move on. Held while a
  // Google sign-in is finishing, which replaces whatever an older session left behind.
  const isSignedIn = useLeaveWhenSignedIn(redirect, oauth.isCompleting);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showFieldErrors, setShowFieldErrors] = useState(false);

  // Derived during render, never synced into state with an effect.
  const emailError = showFieldErrors && !email.trim() ? t("emailRequired") : undefined;
  const passwordError = showFieldErrors && !password ? t("passwordRequired") : undefined;
  const submitError = login.error ? getApiErrorMessage(login.error, tAll, AUTH_ERROR_OPTIONS) : undefined;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setShowFieldErrors(true);
      return;
    }
    // `mutateAsync`, not `mutate` callbacks: the answer already carries the user, so the mock
    // workspace wraps this page the instant the session starts, remounting the form, and a
    // callback of the unmounted observer would never run. The error shows through `login.error`.
    login
      .mutateAsync({ email: email.trim(), password })
      .then(() => track({ type: EventType.LoginSucceeded }))
      .catch((error: unknown) => {
        // They go to their mail now, and come back by a page that does not know where they were going.
        if (ApiError.is(error, AUTH_ERRORS.EMAIL_NOT_VERIFIED)) rememberReturnPath(redirect);
      });
  };

  if (oauth.isCompleting) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <p className="text-sm text-fg-muted">{tGoogle("completing")}</p>
        <Skeleton className="h-64 w-full rounded-card" />
      </div>
    );
  }
  if (isSignedIn) return null;

  if (ApiError.is(login.error, AUTH_ERRORS.PASSWORD_CHANGE_REQUIRED) && login.variables) {
    return (
      <ChooseOwnPassword
        email={login.variables.email}
        temporaryPassword={login.variables.password}
        onBack={() => {
          setPassword("");
          login.reset();
        }}
      />
    );
  }

  if (!authMethods.password) {
    return (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-control bg-warning-subtle px-3 py-2.5 text-sm text-fg"
      >
        <Icon icon={CircleAlert} size="sm" className="mt-0.5 shrink-0" />
        {t("noMethodsEnabled")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {notice === SESSION_NOTICES.REPLACED || notice === SESSION_NOTICES.ENDED ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-control bg-warning-subtle px-3 py-2.5 text-sm text-fg"
        >
          <Icon icon={CircleAlert} size="sm" className="mt-0.5 shrink-0" />
          <span className="flex flex-col gap-1">
            <span className="font-semibold">
              {tAll(
                notice === SESSION_NOTICES.ENDED ? "auth.session.endedTitle" : "auth.session.replacedTitle",
              )}
            </span>
            <span>
              {tAll(
                notice === SESSION_NOTICES.ENDED ? "auth.session.endedBody" : "auth.session.replacedBody",
              )}
            </span>
          </span>
        </div>
      ) : null}
      {oauth.failure ? <AuthAlert>{tGoogle(`failures.${oauth.failure}`)}</AuthAlert> : null}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextInput
          label={t("email")}
          type="email"
          autoComplete={EMAIL_AUTOCOMPLETE}
          size="lg"
          value={email}
          onChange={setEmail}
          status={fieldError(emailError)}
          statusVariant="detached"
        />
        <div className="flex flex-col gap-2">
          <TextInput
            label={t("password")}
            type="password"
            autoComplete={PASSWORD_AUTOCOMPLETE}
            size="lg"
            value={password}
            onChange={setPassword}
            status={fieldError(passwordError)}
            statusVariant="detached"
          />
          <AuthLink href={AUTH_ROUTES.forgotPassword} className="self-end text-sm">
            {t("forgotLink")}
          </AuthLink>
        </div>
        {submitError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-control bg-danger-subtle px-3 py-2.5 text-sm text-danger"
          >
            <Icon icon={CircleAlert} size="sm" className="mt-0.5 shrink-0" />
            {submitError}
          </p>
        ) : null}
        <Button
          variant="primary"
          type="submit"
          size="lg"
          isLoading={login.isPending}
          label={t("submit")}
          className="w-full"
        />
      </form>

      {/* Outside the sign-in form, being a form of its own, and for the address just refused. */}
      {ApiError.is(login.error, AUTH_ERRORS.EMAIL_NOT_VERIFIED) && login.variables ? (
        <SendMailAgain key={login.variables.email} variant="verification" email={login.variables.email} />
      ) : null}

      <GoogleSignInButton redirect={redirect} />

      {/* The link renders nothing when sign-up is closed, so the question must go with it. */}
      {isReleaseRouteAvailable(AUTH_ROUTES.register) ? (
        <p className="pt-3 text-center text-sm text-fg-muted">
          {t("noAccount")}{" "}
          <AuthLink href={keepingRedirect(AUTH_ROUTES.register, redirect)}>{t("createAccount")}</AuthLink>
        </p>
      ) : null}
      <LegalNotice />
    </div>
  );
}
