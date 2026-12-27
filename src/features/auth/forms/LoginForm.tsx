"use client";

import { useLandingHref } from "@/features/shell/useEntryHref";
import { fieldError } from "@/shared/lib/formStatus";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent } from "react";
import { AUTH_ERROR_MESSAGES } from "@/entities/auth/auth.constants";
import { useLogin, useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { SESSION_NOTICES, useSessionNotice } from "@/entities/auth/auth.notice";
import { useRouter } from "@/i18n/navigation";
import { CircleAlert } from "@/ui/icons/lucide";
import { Icon } from "@astryxdesign/core/Icon";
import { AuthLink } from "../components/AuthLink";
import { getApiErrorMessage } from "@/shared/api/errors";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { useAuthMethods } from "@/entities/appConfig/appConfig.queries";
import { EventType, track } from "@/shared/lib/analytics";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { safeRedirectPath } from "@/shared/lib/url";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";

const EMAIL_AUTOCOMPLETE = "username";
const PASSWORD_AUTOCOMPLETE = "current-password";

/** Uses `useSearchParams`: render inside `<Suspense>`. */
export function LoginForm() {
  const t = useTranslations("auth.login");
  const tAll = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useLogin();
  const authMethods = useAuthMethods();
  const { signedIn, hydrated } = useSession();
  const me = useMe();
  const landing = useLandingHref();
  const notice = useSessionNotice();

  // Already signed in (or just signed in): the page has nothing to offer, so move on. Done here and
  // not in the proxy: the cookie can outlive a session the backend ended, which would loop between
  // the proxy and the sign-in redirect; the browser's own session hint is what the app trusts.
  const destination = safeRedirectPath(searchParams.get(REDIRECT_PARAM));
  const target = destination && isReleaseRouteAvailable(destination) ? destination : landing;
  const isLeaving = hydrated && signedIn && Boolean(me.data);
  // Navigation is an external system: a legitimate effect, not derived state.
  useEffect(() => {
    if (isLeaving) router.replace(target);
  }, [isLeaving, router, target]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showFieldErrors, setShowFieldErrors] = useState(false);
  const [googleNotice, setGoogleNotice] = useState(false);

  // Derived during render, never synced into state with an effect.
  const emailError = showFieldErrors && !email.trim() ? t("emailRequired") : undefined;
  const passwordError = showFieldErrors && !password ? t("passwordRequired") : undefined;
  const submitError = login.error
    ? getApiErrorMessage(login.error, tAll, { codeMessages: AUTH_ERROR_MESSAGES })
    : undefined;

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
      .catch(() => undefined);
  };

  if (hydrated && signedIn) return null;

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

      {authMethods.google ? (
        <div className="flex flex-col gap-3">
          {/* Google sign-in goes through Keycloak OIDC (`kc_idp_hint=google`, TL-13); callback wiring is pending. */}
          <Button
            variant="secondary"
            type="button"
            size="lg"
            label={t("continueWithGoogle")}
            onClick={() => setGoogleNotice(true)}
            className="w-full"
          />
          {googleNotice ? (
            <p role="status" className="rounded-control bg-info-subtle px-3 py-2.5 text-sm text-fg-brand">
              {t("googleUnavailable")}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* The link renders nothing when sign-up is closed, so the question must go with it. */}
      {isReleaseRouteAvailable(AUTH_ROUTES.register) ? (
        <p className="pt-3 text-center text-sm text-fg-muted">
          {t("noAccount")} <AuthLink href={AUTH_ROUTES.register}>{t("createAccount")}</AuthLink>
        </p>
      ) : null}
    </div>
  );
}
