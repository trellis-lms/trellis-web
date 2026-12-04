"use client";
import { useLocale, useTranslations } from "next-intl";
import { PARTICIPATION } from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  participationStatus,
  participantResult,
  sessionMaximum,
  canManageSession,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import { INSTRUCTOR_NOW } from "@/entities/instructor/model/instructor.constants";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { formatDateTime } from "@/shared/lib/format";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

const DISTRIBUTION_MIN_RESULTS = 2,
  MID_PERCENT = 50,
  HIGH_PERCENT = 80;

const BANDS = ["belowHalf", "middleBand", "upperBand"] as const;
export function SessionInsights({ session }: { session: AssessmentSession }) {
  const tActivity = useTranslations("instructor.activity.actions");
  const t = useTranslations("instructor.sessions"),
    preview = useInstructorPreview(),
    locale = useLocale();
  const counts = Object.values(PARTICIPATION).map((status) => ({
    status,
    count: session.participants.filter((p) => participationStatus(preview.model, session, p) === status)
      .length,
  }));
  const maximum = sessionMaximum(preview.model, session);
  const scores = canManageSession(preview.persona)
    ? session.participants
        .filter((p) => !p.invalidated && !p.restricted)
        .flatMap((p) => {
          const result = participantResult(preview.model, session, p);
          return result && !result.pending && maximum > 0 ? [(result.score / maximum) * 100] : [];
        })
    : [];
  const distribution = [
    scores.filter((s) => s < MID_PERCENT).length,
    scores.filter((s) => s >= MID_PERCENT && s < HIGH_PERCENT).length,
    scores.filter((s) => s >= HIGH_PERCENT).length,
  ];
  const events = preview.model.activity.filter(
    (a) => a.courseSlug === session.courseSlug && a.resourceId === session.id,
  );
  return (
    <section className="min-w-0 space-y-5">
      <p className="text-xs text-fg-muted">
        {t("freshness", { at: formatDateTime(INSTRUCTOR_NOW, locale) })}
      </p>
      <p className="text-sm text-fg-muted">{t("denominator", { count: session.participants.length })}</p>
      <dl className="grid grid-cols-2 gap-3 rounded-card border border-border bg-surface p-4 sm:grid-cols-3">
        {counts.map((c) => (
          <section key={c.status}>
            <dt className="text-xs text-fg-muted">{t(`participation.${c.status}`)}</dt>
            <dd className="mt-1 text-xl font-semibold">{c.count}</dd>
          </section>
        ))}
      </dl>
      <section className="space-y-3 rounded-card border border-border bg-surface p-4">
        <h2 className="font-semibold">{t("distribution")}</h2>
        <p className="text-sm text-fg-muted">{t("scorePolicy")}</p>
        {scores.length < DISTRIBUTION_MIN_RESULTS ? (
          <p className="text-sm">{t("insufficient")}</p>
        ) : (
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{t("distribution")}</caption>
            <thead>
              <tr className="border-b border-border">
                <th className="py-2">{t("score")}</th>
                <th className="py-2 text-right">{t("count")}</th>
              </tr>
            </thead>
            <tbody>
              {BANDS.map((band, i) => (
                <tr key={band} className="border-b border-border last:border-0">
                  <th scope="row" className="py-2 font-normal">
                    {t(band)}
                  </th>
                  <td className="py-2 text-right">{distribution[i]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="rounded-card border border-border bg-surface p-4">
        <h2 className="font-semibold">{t("activity")}</h2>
        {events.length ? (
          <ol className="mt-3 divide-y divide-border">
            {events.map((e) => (
              <li key={e.id} className="min-w-0 space-y-1 py-3 text-sm">
                <p className="font-medium">{tActivity(e.action)}</p>
                <p className="text-xs text-fg-muted">
                  {e.actor} · {formatDateTime(e.at, locale)}
                </p>
                <p className="break-words whitespace-pre-wrap">{e.reason}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-fg-muted">{t("noActivity")}</p>
        )}
      </section>
      <p className="text-xs leading-relaxed text-fg-muted">{t("policyNote")}</p>
    </section>
  );
}
