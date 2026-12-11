"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { AUTH_ERROR_MESSAGES } from "@/entities/auth/auth.constants";
import { getApiErrorMessage } from "@/shared/api/errors";
import { CircleAlert, CircleCheck } from "@/ui/icons/lucide";

/** The outcome of an authentication action: the mapped server error, or the success message. */
export function AuthActionResult({
  error,
  succeeded,
  successMessage,
}: {
  error: unknown;
  succeeded: boolean;
  successMessage: string;
}) {
  const t = useTranslations();
  if (error) {
    return (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-control bg-danger-subtle px-3 py-2.5 text-sm text-danger"
      >
        <Icon icon={CircleAlert} size="sm" className="mt-0.5 shrink-0" />
        {getApiErrorMessage(error, t, { codeMessages: AUTH_ERROR_MESSAGES })}
      </p>
    );
  }
  if (succeeded) {
    return (
      <p
        role="status"
        className="flex items-start gap-2 rounded-control bg-success-subtle px-3 py-2.5 text-sm text-success"
      >
        <Icon icon={CircleCheck} size="sm" className="mt-0.5 shrink-0" />
        {successMessage}
      </p>
    );
  }
  return null;
}
