"use client";
import { useLocale, useTranslations } from "next-intl";
import { useCallback } from "react";
import { ROUND_ERROR_CODES, ROUND_ERROR_MESSAGES } from "@/entities/examRounds/examRounds.constants";
import { lockedFieldsOf, violationsOf } from "@/entities/examRounds/examRounds.problem";
import type { Locale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { formatList } from "@/shared/lib/format";

/** A refusal in the viewer's words, naming the settings it is about. */
export function useRoundErrorText() {
  const t = useTranslations("examRounds"),
    tRoot = useTranslations(),
    locale = useLocale() as Locale;
  return useCallback(
    (error: unknown) => {
      const message = getApiErrorMessage(error, tRoot, {
        codeMessages: ROUND_ERROR_MESSAGES,
        validationMessages: ROUND_ERROR_MESSAGES,
      });
      const locked = lockedFieldsOf(error);
      if (locked.length)
        return `${message} ${t("errors.lockedFields", {
          fields: formatList(
            locked.map((field) => t(`fields.${field}`)),
            locale,
          ),
        })}`;
      if (!ApiError.is(error, ROUND_ERROR_CODES.INVALID)) return message;
      const problems = violationsOf(error).map(({ field, code }) =>
        t("problemLine", { field: t(`fields.${field}`), problem: t(`problems.${code ?? "other"}`) }),
      );
      return [message, ...problems].join(" ");
    },
    [t, tRoot, locale],
  );
}
