"use client";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import type { SessionParticipant } from "@/entities/instructor/sessions/assessmentSession.types";
import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";

/**
 * Tells two people of the same name apart when they came in through the link: the email they left,
 * else when they handed in, else when they started. Nothing for a class member, who is known by the
 * roster.
 */
export function ParticipantContact({
  participant,
  attempt,
}: {
  participant: SessionParticipant;
  attempt: ReviewAttempt | null | undefined;
}) {
  const t = useTranslations("instructor.sessions"),
    locale = useLocale() as Locale;
  if (!participant.via) return null;
  if (participant.email) return <span className="break-all">{participant.email}</span>;
  if (attempt?.submittedAt)
    return <span>{t("handedInAt", { time: formatDateTime(attempt.submittedAt, locale) })}</span>;
  return attempt?.startedAt ? (
    <span>{t("startedAtTime", { time: formatDateTime(attempt.startedAt, locale) })}</span>
  ) : null;
}
