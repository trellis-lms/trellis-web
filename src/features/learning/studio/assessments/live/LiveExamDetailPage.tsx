"use client";
import { TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { toPayload } from "@/entities/questionBank/questionBank.mappers";
import { useExam, useExamRevisions } from "@/entities/questionBank/questionBank.queries";
import type { Locale } from "@/i18n/routing";
import { isRoundsMocked } from "@/mocks/domains";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { TrailName } from "@/shared/navigation/TrailName";
import { ArrowLeft, Copy, Eye, EyeOff, PenLine, Send } from "@/ui/icons/lucide";
import { copySourceOf } from "./copySource";
import { ShareExamButton } from "../sharing/ShareExamButton";
import { PaperQuestionList } from "../detail/PaperQuestionList";

const LiveCopyDialog = dynamic(() => import("./LiveCopyDialog").then((module) => module.LiveCopyDialog), {
  loading: () => null,
});

/** One exam on the server: its saved versions, the paper of each, revising and copying from it. */
export function LiveExamDetailPage({ examId }: { examId: string }) {
  const t = useTranslations("instructor.exams"),
    tDetail = useTranslations("instructor.exams.detail"),
    tPaper = useTranslations("instructor.exams.paper"),
    tLive = useTranslations("instructor.live"),
    tRounds = useTranslations("examRounds.list");
  const canAssign = !isRoundsMocked();
  const locale = useLocale() as Locale;
  const [chosen, setChosen] = useState<number>();
  const [explainAll, setExplainAll] = useState(false);
  const [copying, setCopying] = useState(false);
  const latest = useExam(examId);
  const shown = useExam(examId, chosen);
  const revisions = useExamRevisions(examId);
  const back = (
    <span className="self-start">
      <Button
        size="sm"
        variant="ghost"
        icon={<Icon icon={ArrowLeft} size="sm" />}
        label={t("title")}
        href={STUDIO_ROUTES.studioAssessments}
      />
    </span>
  );
  if (latest.isError)
    return (
      <div className="space-y-4">
        {back}
        <EmptyState title={tDetail("notFound")} description={tDetail("notFoundNote")} />
      </div>
    );
  const exam = shown.data ?? latest.data;
  if (!exam || !latest.data) return back;

  const newest = latest.data.revision ?? 1;
  const items = exam.sections.flatMap((section) => section.items);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <TrailName name={exam.title} />
          <h1 className="text-2xl font-semibold break-words">{exam.title}</h1>
          <p className="mt-1 text-sm text-fg-muted">
            {t("meta", {
              questions: exam.questionCount ?? items.length,
              points: exam.totalPoints,
              version: exam.revision ?? 1,
            })}
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            {tDetail("updated", { date: formatDateTime(exam.savedAt, locale) })}
          </p>
          {canAssign ? null : <p className="mt-2 text-sm text-fg-muted">{tLive("assignLater")}</p>}
        </div>
        <div className="flex flex-wrap gap-2 md:justify-end">
          {canAssign ? (
            <>
              <span id={TOUR_TARGETS.ASSIGN}>
                <Button
                  variant="primary"
                  icon={<Icon icon={Send} size="sm" />}
                  label={tRounds("assign")}
                  href={STUDIO_ROUTES.studioNewSessionFor(examId)}
                />
              </span>
              <Button
                variant="secondary"
                label={tRounds("title")}
                href={STUDIO_ROUTES.studioSessionsOfExam(examId)}
              />
            </>
          ) : null}
          <Button
            variant={canAssign ? "secondary" : "primary"}
            icon={<Icon icon={PenLine} size="sm" />}
            label={tDetail("revise")}
            href={STUDIO_ROUTES.studioExamRevise(examId)}
          />
          <Button
            variant="secondary"
            icon={<Icon icon={Copy} size="sm" />}
            label={tLive("copy.action")}
            onClick={() => setCopying(true)}
          />
          <ShareExamButton examId={examId} />
        </div>
      </header>

      <section className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">{tDetail("questionsTitle")}</h2>
          <div className="flex w-full min-w-0 flex-wrap items-end gap-2 sm:w-auto">
            <div className="w-full min-w-0 sm:w-80">
              <Selector
                label={tLive("history")}
                value={String(chosen ?? newest)}
                options={(revisions.data ?? []).map((revision) => ({
                  value: String(revision.revision),
                  label: [
                    tLive("revision", { number: revision.revision ?? 1 }),
                    revision.revision === newest ? tLive("latest") : null,
                    formatDateTime(revision.savedAt, locale),
                  ]
                    .filter(Boolean)
                    .join(" · "),
                }))}
                onChange={(value) => setChosen(Number(value) === newest ? undefined : Number(value))}
              />
            </div>
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon icon={explainAll ? EyeOff : Eye} size="sm" />}
              label={tPaper(explainAll ? "hideAllExplanations" : "showAllExplanations")}
              onClick={() => setExplainAll(!explainAll)}
            />
          </div>
        </div>
        {exam.sections.map((section, index) => (
          <div key={`${exam.revision}:${index}`} className="space-y-2">
            {section.title ? <h3 className="font-semibold break-words">{section.title}</h3> : null}
            <PaperQuestionList
              key={String(explainAll)}
              firstNumber={
                exam.sections.slice(0, index).reduce((sum, before) => sum + before.items.length, 0) + 1
              }
              items={section.items.map((item) => ({
                id: item.question.revisionId,
                payload: toPayload(item.question),
                points: item.points,
                note:
                  (item.currentRevision ?? 0) > (item.question.revision ?? 0) && !chosen
                    ? tLive("outdated")
                    : undefined,
              }))}
              showKey
              allExplained={explainAll}
              className="rounded-card border border-border bg-surface px-5 sm:px-6"
            />
          </div>
        ))}
      </section>

      {copying ? (
        <LiveCopyDialog source={copySourceOf(latest.data)} onClose={() => setCopying(false)} />
      ) : null}
    </div>
  );
}
