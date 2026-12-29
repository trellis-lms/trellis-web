"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { MAIL_TEST_SENT } from "@/entities/adminMail/mailSettings.constants";
import type { MailSettings } from "@/entities/adminMail/mailSettings.types";
import { formatDateTime } from "@/shared/lib/format";

/** Whether account mail can go out, and what is known about the saved server. */
export function MailStatus({ settings }: { settings: MailSettings }) {
  const t = useTranslations("adminEmail.status");
  const locale = useLocale();
  const failed = settings.lastTestOutcome && settings.lastTestOutcome !== MAIL_TEST_SENT;
  const state = !settings.configured
    ? // A development server sends through its own catcher until something is saved.
      {
        key: settings.mailAvailable ? ("development" as const) : ("notSetUp" as const),
        variant: "warning" as const,
      }
    : failed
      ? { key: "failing" as const, variant: "error" as const }
      : settings.lastTestOutcome
        ? { key: "working" as const, variant: "success" as const }
        : { key: "untested" as const, variant: "neutral" as const };

  return (
    <section
      aria-label={t("label")}
      className="flex min-w-0 flex-col gap-2 rounded-card border border-border bg-surface p-4 text-sm"
    >
      <span className="self-start">
        <Badge variant={state.variant} label={t(`states.${state.key}`)} />
      </span>
      {settings.lastTestAt && settings.lastTestOutcome ? (
        <p className="text-fg-muted">
          {t("lastTest", {
            time: formatDateTime(settings.lastTestAt, locale),
            result: t(`results.${settings.lastTestOutcome}`),
          })}
        </p>
      ) : null}
      {settings.updatedAt ? (
        <p className="text-fg-muted">
          {t("saved", {
            time: formatDateTime(settings.updatedAt, locale),
            author: settings.updatedByName ?? t("unknownAuthor"),
          })}
        </p>
      ) : null}
    </section>
  );
}
