"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { AUTH_ERROR_OPTIONS, PASSWORD_LENGTH } from "@/entities/auth/auth.constants";
import { useReplaceTemporaryPassword } from "@/entities/auth/auth.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { fieldError } from "@/shared/lib/formStatus";
import { EventType, track } from "@/shared/lib/analytics";
import { useBackStep } from "../hooks/useBackStep";

const NEW_PASSWORD_AUTOCOMPLETE = "new-password";

type Props = {
  email: string;
  /** The temporary password just typed; it is kept in memory only. */
  temporaryPassword: string;
  onBack: () => void;
  onSignedIn?: () => void;
};

/** The step after signing in with a password somebody else set. */
export function ChooseOwnPassword({ email, temporaryPassword, onBack, onSignedIn }: Props) {
  const t = useTranslations("auth.temporaryPassword");
  const tAll = useTranslations();
  const replace = useReplaceTemporaryPassword();
  const goBack = useBackStep(onBack);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const passwordError =
    password.length < PASSWORD_LENGTH.MIN || password.length > PASSWORD_LENGTH.MAX
      ? t("length", PASSWORD_LENGTH)
      : password === temporaryPassword
        ? tAll("auth.errors.passwordUnchanged")
        : undefined;
  const repeatError = repeat !== password ? t("mismatch") : undefined;
  const serverError = replace.error ? getApiErrorMessage(replace.error, tAll, AUTH_ERROR_OPTIONS) : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (passwordError || repeatError || replace.isPending) return;
    // `mutateAsync`: starting the session may swap this form out, and a `mutate` callback would be lost.
    replace
      .mutateAsync({ email, currentPassword: temporaryPassword, newPassword: password })
      .then(() => {
        track({ type: EventType.LoginSucceeded });
        onSignedIn?.();
      })
      .catch(() => undefined);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{t("title")}</h2>
        <p className="text-sm text-fg-muted">{t("description", { email })}</p>
      </div>
      {/* For password managers, which save the new password under this address. */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <TextInput
        label={t("newPassword")}
        description={t("length", PASSWORD_LENGTH)}
        type="password"
        autoComplete={NEW_PASSWORD_AUTOCOMPLETE}
        size="lg"
        value={password}
        onChange={(value) => {
          setPassword(value);
          replace.reset();
        }}
        status={fieldError((submitted ? passwordError : undefined) ?? serverError)}
        statusVariant="detached"
      />
      <TextInput
        label={t("repeat")}
        type="password"
        autoComplete={NEW_PASSWORD_AUTOCOMPLETE}
        size="lg"
        value={repeat}
        onChange={setRepeat}
        status={fieldError(submitted ? repeatError : undefined)}
        statusVariant="detached"
      />
      <Button
        type="submit"
        variant="primary"
        size="lg"
        label={t("submit")}
        isLoading={replace.isPending}
        className="w-full"
      />
      <Button variant="ghost" label={t("back")} onClick={goBack} isDisabled={replace.isPending} />
    </form>
  );
}
