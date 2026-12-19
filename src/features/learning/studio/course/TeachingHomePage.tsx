"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { canReadSubmission } from "@/entities/instructor/grading/grading.preview";
import { canReadSession } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { dayKey } from "@/shared/lib/format";
import { Link } from "@/i18n/navigation";

const QUICK_ACTIONS = [
  { key: "course", href: STUDIO_ROUTES.studioNewCourse },
  { key: "class", href: STUDIO_ROUTES.studioCohorts },
  { key: "test", href: STUDIO_ROUTES.studioNewSession },
] as const;

/** The same personal workspace powers the dashboard and its destination lists. */
export function TeachingHomePage() {
  const t = useTranslations("teaching.home");
  const preview = useOptionalInstructorPreview();
  const courses = preview?.model.courses.filter(preview.canRead) ?? [];
  const waiting =
    preview?.model.gradingSubmissions.filter(
      (item) =>
        !item.grades.length && canReadSubmission(preview.model, preview.persona, item, preview.userId),
    ) ?? [];
  const today = preview ? dayKey(preview.classNow) : null;
  const sessions =
    preview?.model.assessmentSessions.filter(
      (item) =>
        canReadSession(preview.model, preview.persona, item, preview.userId) &&
        (item.state === SESSION_STATES.SCHEDULED || item.state === SESSION_STATES.OPEN) &&
        Boolean(item.settings.opensAt) &&
        dayKey(item.settings.opensAt) === today,
    ) ?? [];
  const summaries = [
    { key: "courses" as const, count: courses.length, href: STUDIO_ROUTES.studio },
    { key: "grading" as const, count: waiting.length, href: STUDIO_ROUTES.studioExamRounds },
    { key: "sessions" as const, count: sessions.length, href: STUDIO_ROUTES.studioExamRounds },
  ] as const;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="rounded-card bg-info-subtle p-5 md:p-6">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((action) => (
            <Button
              key={action.key}
              href={action.href}
              label={t(`create.${action.key}`)}
              variant="secondary"
            />
          ))}
        </div>
      </header>
      {courses.length === 0 && waiting.length === 0 && sessions.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : null}
      <section className="grid gap-4 md:grid-cols-3">
        {summaries.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className="rounded-card border border-border p-5 hover:bg-surface-hover"
          >
            <h2 className="text-sm text-fg-muted">{t(item.key)}</h2>
            <p className="mt-2 text-3xl font-semibold">{item.count}</p>
          </Link>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("today")}</h2>
        {sessions.length ? (
          <ul className="divide-y divide-border">
            {sessions.map((session) => (
              <li key={session.id}>
                <Link
                  className="block py-3 text-sm font-medium text-fg-brand"
                  href={STUDIO_ROUTES.studioSession(session.id)}
                >
                  {session.settings.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-muted">{t("noSessions")}</p>
        )}
      </section>
    </div>
  );
}
