"use client";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";

/** Whether the student can see this result yet, from the round's release log. */
export function ReleaseStateBadge({ releasedAt }: { releasedAt: string | undefined }) {
  const t = useTranslations("instructor.sessions"),
    locale = useLocale() as Locale;
  return releasedAt ? (
    <Badge variant="success" label={t("releasedAt", { time: formatDateTime(releasedAt, locale) })} />
  ) : (
    <Badge variant="neutral" label={t("notReleased")} />
  );
}
