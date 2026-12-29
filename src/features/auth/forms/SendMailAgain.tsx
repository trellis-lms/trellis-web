"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { authApi } from "@/entities/auth/auth.api";
import { carryEmail } from "@/entities/auth/auth.carriedEmail";
import type { Locale } from "@/i18n/routing";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { AuthLink } from "../components/AuthLink";
import { useCooldown } from "../hooks/useCooldown";
import { AuthActionResult } from "./AuthActionResult";

/** The backend sends at most one such mail a minute to an address and silently skips the rest. */
const WAIT_SECONDS = 60;

const MAILS = {
  verification: { send: authApi.resendVerification, button: "sendLink", sent: "linkSent" },
  reset: { send: authApi.forgotPassword, button: "sendCode", sent: "codeSent" },
} as const;

/**
 * Asks for the verification mail or the reset code again. The answer never says whether the address
 * has an account. Without `email` it asks for one.
 *
 * The verification mail carries a code instead of a link once an address was registered twice, so a
 * screen with no other way to the code page asks for one with `offersCodePage`.
 */
export function SendMailAgain({
  variant,
  email,
  startsWaiting = false,
  offersCodePage = false,
}: {
  variant: keyof typeof MAILS;
  email?: string;
  /** A mail has just gone out, so the wait starts at once. */
  startsWaiting?: boolean;
  offersCodePage?: boolean;
}) {
  const t = useTranslations("auth");
  const locale = useLocale() as Locale;
  const { send, button, sent } = MAILS[variant];
  const [typedEmail, setTypedEmail] = useState("");
  const address = email ?? typedEmail.trim();
  const cooldown = useCooldown(WAIT_SECONDS, startsWaiting);
  const request = useMutation({
    mutationFn: (to: string) => send(to, locale),
    onSuccess: (_, to) => {
      carryEmail(to);
      cooldown.restart();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (address && cooldown.remaining === 0) request.mutate(address);
  }

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-3">
      {email === undefined ? (
        <TextInput
          label={t("login.email")}
          value={typedEmail}
          onChange={setTypedEmail}
          autoComplete="email"
          type="email"
          size="lg"
        />
      ) : null}
      <AuthActionResult
        error={request.error}
        succeeded={request.isSuccess}
        successMessage={t(`resend.${sent}`)}
      />
      {offersCodePage && request.isSuccess ? (
        <AuthLink href={AUTH_ROUTES.resetPassword} className="self-start text-sm">
          {t("register.enterCode")}
        </AuthLink>
      ) : null}
      <Button
        type="submit"
        variant="secondary"
        size="lg"
        label={
          cooldown.remaining > 0 ? t("resend.wait", { seconds: cooldown.remaining }) : t(`resend.${button}`)
        }
        isLoading={request.isPending}
        isDisabled={!address || cooldown.remaining > 0}
        className="w-full"
      />
    </form>
  );
}
