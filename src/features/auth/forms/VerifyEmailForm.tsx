"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { authApi } from "@/entities/auth/auth.api";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { AuthConfirmation } from "../components/AuthConfirmation";
import { AuthActionResult } from "./AuthActionResult";

export function VerifyEmailForm() {
  const t = useTranslations("auth");
  const params = useSearchParams();
  const [token, setToken] = useState(params.get("token") ?? "");
  const verification = useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: () => {
      setToken("");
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
            href={AUTH_ROUTES.login}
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
        label={t("fields.verificationToken")}
        value={token}
        onChange={setToken}
        autoComplete="off"
        type="password"
        size="lg"
      />
      <AuthActionResult error={verification.error} succeeded={false} successMessage="" />
      <Button
        type="submit"
        variant="primary"
        size="lg"
        label={t("verify.submit")}
        isLoading={verification.isPending}
        className="w-full"
      />
    </form>
  );
}
