"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { formatDate } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ArrowLeft, ClipboardCheck, Copy, Gamepad2, PenLine, Send } from "@/ui/icons/lucide";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { RoundRow } from "../catalog/RoundRow";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { examSummary } from "../catalog/examCatalog.utils";
import { tileTone } from "@/features/learning/shared/tileTone";

const AssignToClassDialog = dynamic(() =>
  import("./AssignToClassDialog").then((module) => module.AssignToClassDialog),
);
const UseQuestionsDialog = dynamic(() =>
  import("./UseQuestionsDialog").then((module) => module.UseQuestionsDialog),
);
const ExamFromBankDialog = dynamic(() =>
  import("../catalog/ExamFromBankDialog").then((module) => module.ExamFromBankDialog),
);

/** One exam: hand it out, revise it, and follow every round it was given in. */
export function ExamDetailPage({ examId }: { examId: string }) {
  const t = useTranslations("instructor.exams"),
    tDetail = useTranslations("instructor.exams.detail"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const [revising, setRevising] = useState(false),
    [assigning, setAssigning] = useState(false),
    [usingQuestions, setUsingQuestions] = useState(false);
  const exam = preview.model.standaloneAssessments.find(
    (item) => item.id === examId && item.ownerId === preview.userId,
  );
  const summary = exam ? examSummary(preview.model, exam) : null;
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
  if (!exam || !summary)
    return (
      <div className="space-y-4">
        {back}
        <EmptyState title={tDetail("notFound")} description={tDetail("notFoundNote")} />
      </div>
    );

  const { latest, games, rounds } = summary;
  const canWrite = instructorCan(preview.persona, C.ASSESSMENT_WRITE);
  const classes = preview.model.teachingCohorts.filter(
    (cohort) => cohort.instructorId === preview.userId && !cohort.personal.archived,
  );
  // Writing an exam never needs a class; only handing it out does.
  const assignAction = classes.length ? (
    <Button
      variant="primary"
      icon={<Icon icon={Send} size="sm" />}
      label={t("assign")}
      onClick={() => setAssigning(true)}
    />
  ) : (
    <Button variant="secondary" label={tDetail("createClass")} href={STUDIO_ROUTES.studioCohorts} />
  );
  const scored = rounds.filter((round) => round.progress.average !== null);
  const average = scored.length
    ? scored.reduce((sum, round) => sum + (round.progress.average ?? 0), 0) / scored.length
    : null;
  const stats = [
    { key: "rounds", value: String(rounds.length) },
    { key: "handedIn", value: `${summary.submitted}/${summary.participants}` },
    { key: "pending", value: String(summary.pending) },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className={`flex size-14 shrink-0 items-center justify-center rounded-card ${tileTone(exam.id)}`}
          >
            <Icon icon={games ? Gamepad2 : ClipboardCheck} size="lg" color="primary" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold break-words">{latest.title}</h1>
            <p className="mt-1 text-sm text-fg-muted">
              {t("meta", {
                questions: summary.questionCount,
                points: summary.points,
                version: latest.number,
              })}
            </p>
            <p className="mt-1 text-xs text-fg-muted">
              {tDetail("updated", { date: formatDate(latest.at, locale) })}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:justify-end">
          {games ? (
            <Button
              variant="secondary"
              icon={<Icon icon={Gamepad2} size="sm" />}
              label={tDetail("games")}
              href={STUDIO_ROUTES.studioAssessmentFromSample(games.key)}
            />
          ) : null}
          {canWrite ? (
            <Button
              variant="secondary"
              icon={<Icon icon={PenLine} size="sm" />}
              label={tDetail("revise")}
              onClick={() => {
                preview.selectQuestionBank(latest.bankId);
                setRevising(true);
              }}
            />
          ) : null}
          {canWrite ? (
            <Button
              variant="secondary"
              icon={<Icon icon={Copy} size="sm" />}
              label={tDetail("useQuestions")}
              onClick={() => setUsingQuestions(true)}
            />
          ) : null}
          {canWrite ? assignAction : null}
        </div>
        {canWrite && !classes.length ? (
          <p className="text-sm text-fg-muted md:basis-full">{tDetail("noClass")}</p>
        ) : null}
      </header>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.key} className="rounded-card border border-border bg-surface p-4">
            <dt className="text-xs text-fg-muted">{tDetail(`stats.${stat.key}`)}</dt>
            <dd className="mt-1 text-2xl font-semibold">{stat.value}</dd>
          </div>
        ))}
        <div className="rounded-card border border-border bg-surface p-4">
          <dt className="text-xs text-fg-muted">{tDetail("stats.average")}</dt>
          <dd
            className={`mt-1 text-2xl font-semibold ${average === null ? "text-fg-muted" : scoreTone(average, summary.points)}`}
          >
            {average === null ? "—" : tDetail("averageValue", { score: average, maximum: summary.points })}
          </dd>
        </div>
      </dl>

      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold">{tDetail("roundsTitle")}</h2>
        {rounds.length ? (
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {[...rounds].reverse().map((round) => (
              <RoundRow key={round.session.id} round={round} />
            ))}
          </ul>
        ) : (
          <EmptyState
            title={tDetail("noRounds")}
            description={tDetail("noRoundsNote")}
            actions={canWrite ? assignAction : undefined}
          />
        )}
      </section>

      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold">{tDetail("questionsTitle")}</h2>
        <ol className="divide-y divide-border rounded-card border border-border bg-surface">
          {latest.questionRevisionIds.map((id, index) => {
            const prompt = resolveQuestionRevision(preview.model, id)?.revision.payload.prompt;
            return (
              <li key={id} className="flex min-w-0 items-start gap-3 px-4 py-3 text-sm">
                <span className="w-6 shrink-0 font-semibold text-fg-muted">{index + 1}</span>
                <span className="min-w-0 flex-1 break-words">{prompt ?? tDetail("missingQuestion")}</span>
                <span className="shrink-0 text-xs text-fg-muted">
                  {tDetail("points", { points: scorePoints(latest.pointUnits[id] ?? 0) })}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {assigning ? (
        <AssignToClassDialog
          examId={exam.id}
          title={latest.title}
          classes={classes}
          onClose={() => setAssigning(false)}
        />
      ) : null}
      {usingQuestions ? <UseQuestionsDialog exam={exam} onClose={() => setUsingQuestions(false)} /> : null}
      {revising ? <ExamFromBankDialog editing={exam} onClose={() => setRevising(false)} /> : null}
    </div>
  );
}
