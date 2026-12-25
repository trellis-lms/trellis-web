"use client";
import { useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import { VIDEO_LESSON_ERROR_MESSAGES } from "@/entities/videoLessons/videoLessons.constants";
import { alreadyGivenOf } from "@/entities/videoLessons/videoLessons.problem";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { formatDateTime, formatList } from "@/shared/lib/format";

/** A refusal in the teacher's words, naming the classes it is about when the server did. */
export function useLessonErrorText() {
  const t = useTranslations("videoLessons.errors"),
    tRoot = useTranslations(),
    locale = useLocale() as Locale;
  return useCallback(
    (error: unknown) => {
      const given = alreadyGivenOf(error);
      if (given?.classNames.length && given.dueAt)
        return t("alreadyGivenTo", {
          classes: formatList(given.classNames, locale),
          due: formatDateTime(given.dueAt, locale),
        });
      return getApiErrorMessage(error, tRoot, { codeMessages: VIDEO_LESSON_ERROR_MESSAGES });
    },
    [t, tRoot, locale],
  );
}
