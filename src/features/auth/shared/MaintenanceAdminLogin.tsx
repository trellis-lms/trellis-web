"use client";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useLogin } from "@/entities/auth/auth.queries";
import { AUTH_ERROR_OPTIONS, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import { ApiError } from "@/shared/api/apiError";
import { ChooseOwnPassword } from "../forms/ChooseOwnPassword";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { useRouter } from "@/i18n/navigation";
const USERNAME_AUTOCOMPLETE = "username";
const PASSWORD_AUTOCOMPLETE = "current-password";
export function MaintenanceAdminLogin() {
  const t = useTranslations("adminAccess.maintenance"),
    tAuth = useTranslations("auth.login"),
    all = useTranslations();
  const router = useRouter(),
    login = useLogin();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password || login.isPending) return;
    // `mutateAsync`: starting the session swaps this page out, and a `mutate` callback would be lost.
    login
      .mutateAsync({ email: email.trim(), password })
      .then(() => router.replace(ADMIN_ROUTES.maintenance))
      .catch(() => undefined);
  }
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-8">
      <section className="w-full max-w-md rounded-card border border-border bg-surface p-5 sm:p-6">
        <h1 className="text-xl font-semibold">{t("adminLogin")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">{t("recoveryHint")}</p>
        {ApiError.is(login.error, AUTH_ERRORS.PASSWORD_CHANGE_REQUIRED) && login.variables ? (
          <div className="mt-5">
            <ChooseOwnPassword
              email={login.variables.email}
              temporaryPassword={login.variables.password}
              onBack={() => {
                setPassword("");
                login.reset();
              }}
              onSignedIn={() => router.replace(ADMIN_ROUTES.maintenance)}
            />
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <TextInput
              label={tAuth("email")}
              type="email"
              autoComplete={USERNAME_AUTOCOMPLETE}
              value={email}
              onChange={setEmail}
              isRequired
              isDisabled={login.isPending}
            />
            <TextInput
              label={tAuth("password")}
              type="password"
              autoComplete={PASSWORD_AUTOCOMPLETE}
              value={password}
              onChange={setPassword}
              isRequired
              isDisabled={login.isPending}
            />
            {login.error ? (
              <p role="alert" className="text-sm text-danger">
                {getApiErrorMessage(login.error, all, AUTH_ERROR_OPTIONS)}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                label={tAuth("submit")}
                isDisabled={!email.trim() || !password}
                isLoading={login.isPending}
              />
              <Button variant="ghost" label={t("backToNotice")} href={SITE_ROUTES.maintenance} />
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
