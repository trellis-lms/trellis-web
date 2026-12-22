"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { deliverySnapshot } from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { ExamPaperDialog } from "../../assessments/detail/ExamPaperDialog";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import {
  ArrowLeft,
  BarChart3,
  CalendarCheck,
  CalendarClock,
  FileText,
  Link2,
  Settings,
  Timer,
  Users,
} from "@/ui/icons/lucide";
import {
  SESSION_AUDIENCES as AU,
  SESSION_STATES as S,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import type {
  AssessmentSession,
  SessionAction,
  SessionSection,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { settingsAnchor } from "../settings/SettingsSection";

const SECTION_ICONS: Record<SessionSection, LucideIcon> = {
  overview: Users,
  settings: Settings,
  results: FileText,
  insights: BarChart3,
};

export const SESSION_STATE_BADGES = {
  [S.DRAFT]: "neutral",
  [S.SCHEDULED]: "info",
  [S.OPEN]: "success",
  [S.CLOSED]: "warning",
  [S.CANCELLED]: "error",
  [S.ARCHIVED]: "neutral",
} as const;

/** The session hub's left column: what this session is, where to go, and its lifecycle. */
/** Keeps the chosen tab on screen where the tabs scroll sideways, without scrolling the page. */
function revealInRow(tab: HTMLAnchorElement | null) {
  const row = tab?.closest("ul");
  if (!tab || !row) return;
  const hidden = tab.getBoundingClientRect().right - row.getBoundingClientRect().right;
  if (hidden > 0) row.scrollLeft += hidden;
}

export function SessionRail({
  session,
  section,
  sections,
  sourceTitle,
  actions,
  onAction,
  onShare,
}: {
  session: AssessmentSession;
  section: SessionSection;
  sections: SessionSection[];
  sourceTitle: string;
  actions: SessionAction[];
  onAction: (action: SessionAction) => void;
  onShare: () => void;
}) {
  const t = useTranslations("instructor.sessions"),
    tHub = useTranslations("instructor.sessions.hub"),
    tExams = useTranslations("instructor.exams"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const { settings } = session;
  const [paperOpen, setPaperOpen] = useState(false);
  // A round that is over for good has nothing left to share or change.
  const isFinal = session.state === S.CANCELLED || session.state === S.ARCHIVED;
  // The round's own copy of the paper: what its students received, even if the exam changed since.
  const snapshot = deliverySnapshot(preview.model, session);
  const exam = preview.model.standaloneAssessments.find((item) => item.id === session.assessmentId);
  const cohorts =
    settings.audience === AU.COHORTS
      ? preview.model.teachingCohorts.filter((c) => settings.audienceIds.includes(c.id))
      : [];
  return (
    // On a phone the rail dissolves into the page's grid so the chosen tab's content comes right
    // under the tabs, ahead of the round's side cards.
    <aside className="contents min-w-0 lg:sticky lg:top-4 lg:block lg:space-y-4 lg:self-start">
      <Button
        size="sm"
        variant="ghost"
        className="justify-self-start"
        icon={<Icon icon={ArrowLeft} size="sm" />}
        label={exam ? sourceTitle : tExams("allRounds")}
        href={exam ? STUDIO_ROUTES.studioExam(exam.id) : STUDIO_ROUTES.studioExamRounds}
      />
      <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-4">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={SESSION_STATE_BADGES[session.state]} label={t(`states.${session.state}`)} />
            <Badge variant="blue" label={t(settings.mode)} />
          </div>
          <h1 className="text-lg leading-snug font-semibold break-words">{settings.name}</h1>
          {sourceTitle === settings.name ? null : (
            <p className="text-xs break-words text-fg-muted">{sourceTitle}</p>
          )}
        </header>
        <dl className="space-y-2 text-xs">
          <div className="flex items-start gap-2">
            <Icon icon={CalendarClock} size="sm" color="secondary" />
            <dd className="min-w-0">
              {settings.opensAt || settings.closesAt
                ? tHub("window", {
                    opens: settings.opensAt ? formatDateTime(settings.opensAt, locale) : "…",
                    closes: settings.closesAt ? formatDateTime(settings.closesAt, locale) : "…",
                  })
                : tHub("noWindow")}
            </dd>
          </div>
          {settings.dueAt ? (
            <div className="flex items-start gap-2">
              <Icon icon={CalendarCheck} size="sm" color="secondary" />
              {/* Late work is still taken until the close, so the due date is what students are told. */}
              <dd className="min-w-0 font-medium">
                {tHub("due", { at: formatDateTime(settings.dueAt, locale) })}
              </dd>
            </div>
          ) : null}
          <div className="flex items-start gap-2">
            <Icon icon={Timer} size="sm" color="secondary" />
            <dd>
              {settings.durationMinutes === null
                ? tHub("untimed")
                : tHub("minutes", { count: settings.durationMinutes })}
              {" · "}
              {settings.maxAttempts === null
                ? tHub("unlimitedAttempts")
                : tHub("attempts", { count: settings.maxAttempts })}
            </dd>
          </div>
        </dl>
        {isFinal ? null : (
          <Button
            size="sm"
            variant="secondary"
            icon={<Icon icon={Link2} size="sm" />}
            label={t("share")}
            onClick={onShare}
          />
        )}
      </section>

      <nav aria-label={t("section")} className="min-w-0 rounded-card border border-border bg-surface p-2">
        <ul className="scrollbar-none flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {sections.map((value) => (
            <li key={value} className="shrink-0">
              <Link
                href={STUDIO_ROUTES.studioSession(session.id, value)}
                aria-current={value === section ? "page" : undefined}
                ref={value === section ? revealInRow : undefined}
                className={`flex items-center gap-3 rounded-control px-3 py-2 text-sm whitespace-nowrap transition-colors duration-fast ${
                  value === section
                    ? "bg-info-subtle font-medium text-fg-brand"
                    : "text-fg-muted hover:bg-surface-hover hover:text-fg"
                }`}
              >
                <Icon icon={SECTION_ICONS[value]} size="sm" />
                {tHub(`nav.${value}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="min-w-0 space-y-4 max-lg:order-last">
        {actions.length ? (
          <section className="space-y-2 rounded-card border border-border bg-surface p-4">
            <h2 className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
              {tHub("lifecycle")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {actions.map((kind) => (
                <Button
                  key={kind}
                  size="sm"
                  variant="secondary"
                  label={t(`actions.${kind}`)}
                  onClick={() => onAction(kind)}
                />
              ))}
            </div>
          </section>
        ) : null}

        <section className="space-y-3 rounded-card border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
              {tHub("assignedTo")}
            </h2>
            {isFinal ? null : (
              <Link
                href={`${STUDIO_ROUTES.studioSession(session.id, "settings")}#${settingsAnchor("general")}`}
                className="text-xs font-medium text-fg-brand hover:underline"
              >
                {tHub("edit")}
              </Link>
            )}
          </div>
          {cohorts.length ? (
            <ul className="flex flex-wrap gap-2">
              {cohorts.map((c) => (
                <li key={c.id} className="rounded-control bg-surface-sunken px-2.5 py-1 text-xs">
                  {c.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">{t(settings.audience)}</p>
          )}
          <p className="text-xs text-fg-muted">
            {tHub("participants", { count: session.participants.length })}
          </p>
        </section>

        <section className="space-y-3 rounded-card border border-border bg-surface p-4">
          <h2 className="text-xs font-semibold tracking-wide text-fg-muted uppercase">{tHub("content")}</h2>
          <p className="text-sm break-words">{sourceTitle}</p>
          <Button
            size="sm"
            variant="ghost"
            icon={<Icon icon={FileText} size="sm" />}
            label={tHub("viewContent")}
            onClick={() => setPaperOpen(true)}
          />
          {paperOpen && snapshot ? (
            <ExamPaperDialog
              title={snapshot.title}
              questionRevisionIds={snapshot.questionRevisionIds}
              pointUnits={snapshot.pointUnits}
              onClose={() => setPaperOpen(false)}
            />
          ) : null}
        </section>
      </div>
    </aside>
  );
}
