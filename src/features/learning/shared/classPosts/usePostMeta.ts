"use client";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";

type Written = {
  authorName?: string | undefined;
  createdAt?: string;
  publishedAt?: string | undefined;
  editedAt?: string | undefined;
};

/** Who wrote a post and when, on one line; an edited post says so. */
export function usePostMeta() {
  const t = useTranslations("classPosts"),
    locale = useLocale() as Locale;
  return ({ authorName, createdAt = "", publishedAt, editedAt }: Written) =>
    [
      authorName,
      publishedAt
        ? formatDateTime(publishedAt, locale)
        : t("writtenOn", { date: formatDateTime(createdAt, locale) }),
      editedAt ? t("edited") : "",
    ]
      .filter(Boolean)
      .join(" · ");
}
