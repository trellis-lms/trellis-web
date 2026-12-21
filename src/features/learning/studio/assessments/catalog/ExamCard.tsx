"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ClipboardCheck, Gamepad2 } from "@/ui/icons/lucide";
import type { ExamSummary } from "./examCatalog.utils";
import { tileTone } from "@/features/learning/shared/tileTone";

/** An exam on the catalog: what it is, how often it was handed out, and how much has come back. With `classId` it leads to that class's assign form. */
export function ExamCard({ summary, classId }: { summary: ExamSummary; classId?: string }) {
  const t = useTranslations("instructor.exams");
  const { exam, latest, games } = summary;
  return (
    <Link
      href={classId ? STUDIO_ROUTES.studioNewSessionFor(exam.id, classId) : STUDIO_ROUTES.studioExam(exam.id)}
      className="group flex h-full min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 transition-colors duration-fast hover:border-border-strong"
    >
      <span className="flex min-w-0 items-start gap-3">
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-control ${tileTone(exam.id)}`}
        >
          <Icon icon={games ? Gamepad2 : ClipboardCheck} size="md" color="primary" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words group-hover:underline">{latest.title}</span>
          <span className="mt-1 block text-xs text-fg-muted">
            {t("meta", { questions: summary.questionCount, points: summary.points, version: latest.number })}
          </span>
        </span>
      </span>
      {games ? <span className="text-xs font-medium text-fg-brand">{t("hasGames")}</span> : null}
      <span className="mt-auto space-y-2">
        <span className="flex justify-between gap-2 text-xs text-fg-muted">
          <span>
            {summary.rounds.length ? t("roundCount", { count: summary.rounds.length }) : t("notAssigned")}
          </span>
          {summary.participants ? (
            <span>{t("handedIn", { submitted: summary.submitted, total: summary.participants })}</span>
          ) : null}
        </span>
        {summary.participants ? (
          <ProgressBar
            label={t("progressLabel")}
            isLabelHidden
            value={summary.submitted}
            max={summary.participants}
            variant={summary.submitted === summary.participants ? "success" : "accent"}
          />
        ) : null}
        {summary.pending || summary.live ? (
          <span className="flex flex-wrap gap-x-3 text-xs">
            {summary.live ? (
              <span className="text-info">{t("liveCount", { count: summary.live })}</span>
            ) : null}
            {summary.pending ? (
              <span className="text-warning">{t("pendingCount", { count: summary.pending })}</span>
            ) : null}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
