"use client";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { useRouter } from "@/i18n/navigation";
import { formatDate } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ArrowLeft, ClipboardCheck, Copy, Eye, EyeOff, Gamepad2, PenLine, Send } from "@/ui/icons/lucide";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { RoundRow } from "../catalog/RoundRow";
import { ShareExamButton } from "../sharing/ShareExamButton";
import { ExamPaperQuestions } from "./ExamPaperQuestions";
import { averageShare } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { examSummary } from "../catalog/examCatalog.utils";
import { tileTone } from "@/features/learning/shared/tileTone";
import { TrailName } from "@/shared/navigation/TrailName";

// Key terms are a side list below the paper: loaded after it, so the page's first load does not carry them.
const AssignToClassDialog = dynamic(
  () => import("./AssignToClassDialog").then((module) => module.AssignToClassDialog),
  { loading: () => null },
);

/** One exam: hand it out, revise it, and follow every round it was given in. */
export function ExamDetailPage({ examId }: { examId: string }) {
  const t = useTranslations("instructor.exams"),
    tDetail = useTranslations("instructor.exams.detail"),
    tPaper = useTranslations("instructor.exams.paper"),
    tStatNotes = useTranslations("instructor.management.statNotes"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview(),
    router = useRouter();
  const [assigning, setAssigning] = useState(false),
    [explainAll, setExplainAll] = useState(false);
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
  // Rounds may pin older versions with other totals, so shares are averaged and read on this version's total.
  const share = averageShare(rounds.flatMap((round) => round.progress.papers));
  const average = share === null ? null : share * summary.points;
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
            <TrailName name={latest.title} />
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
                router.push(STUDIO_ROUTES.studioExamRevise(exam.id));
              }}
            />
          ) : null}
          {canWrite ? (
            <Button
              variant="secondary"
              icon={<Icon icon={Copy} size="sm" />}
              label={tDetail("useQuestions")}
              onClick={() => {
                preview.selectQuestionBank(latest.bankId);
                router.push(STUDIO_ROUTES.studioExamCopy(exam.id));
              }}
            />
          ) : null}
          {canWrite ? <ShareExamButton examId={exam.id} /> : null}
          {canWrite ? <span id={TOUR_TARGETS.ASSIGN}>{assignAction}</span> : null}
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
          <dd className="mt-1 text-2xl font-semibold text-fg-muted">
            {average === null ? (
              "—"
            ) : (
              <PaperScore score={average} maximum={summary.points} className="text-2xl" />
            )}
          </dd>
          <dd className="mt-1 text-xs text-fg-muted">{tStatNotes("average")}</dd>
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{tDetail("questionsTitle")}</h2>
          <Button
            size="sm"
            variant="secondary"
            icon={<Icon icon={explainAll ? EyeOff : Eye} size="sm" />}
            label={tPaper(explainAll ? "hideAllExplanations" : "showAllExplanations")}
            onClick={() => setExplainAll(!explainAll)}
          />
        </div>
        <ExamPaperQuestions
          key={String(explainAll)}
          questionRevisionIds={latest.questionRevisionIds}
          pointUnits={latest.pointUnits}
          allExplained={explainAll}
          className="rounded-card border border-border bg-surface px-5 sm:px-6"
        />
      </section>

      {assigning ? (
        <AssignToClassDialog
          examId={exam.id}
          title={latest.title}
          classes={classes}
          onClose={() => setAssigning(false)}
        />
      ) : null}
    </div>
  );
}
