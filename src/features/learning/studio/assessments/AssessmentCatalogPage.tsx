"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import {
  EXAM_CATALOG_TABS as TABS,
  STUDIO_ROUTES,
  type ExamCatalogTab,
} from "@/shared/constants/routes/studio.routes";
import { Library, PenLine } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { AttentionStrip } from "./catalog/AttentionStrip";
import { ExamCard } from "./catalog/ExamCard";
import { ExamRoundsList, ROUND_FOCUS } from "./catalog/ExamRoundsList";
import { teacherExams } from "./catalog/examCatalog.utils";

const ExamFromBankDialog = dynamic(() =>
  import("./catalog/ExamFromBankDialog").then((module) => module.ExamFromBankDialog),
);
const Settings = dynamic(() =>
  import("./AssessmentSettingsDialog").then((module) => module.AssessmentSettingsDialog),
);
const isTab = (value: string): value is ExamCatalogTab => Object.values<string>(TABS).includes(value);
type Focus = (typeof ROUND_FOCUS)[keyof typeof ROUND_FOCUS];

/** The teacher's exams: what needs attention, each exam as a card, every round, and exams inside courses. */
export function AssessmentCatalogPage({ initialTab }: { initialTab?: string }) {
  const t = useTranslations("instructor.exams"),
    tCourse = useTranslations("instructor.assessments"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const [tab, setTab] = useState<ExamCatalogTab>(initialTab && isTab(initialTab) ? initialTab : TABS.EXAMS),
    [focus, setFocus] = useState<Focus>(ROUND_FOCUS.ALL),
    [search, setSearch] = useState(""),
    [fromBank, setFromBank] = useState(false);
  const courses = preview.model.courses.filter(preview.canRead);
  const [selected, setSelected] = useState(courses[0]?.course.slug ?? "");
  const [edit, setEdit] = useState<{ courseSlug: string; assessmentId: string | null } | null>(null);
  if (!instructorCan(preview.persona, C.QUESTION_READ))
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;

  const exams = teacherExams(preview.model, preview.userId);
  const rounds = exams.flatMap((exam) => exam.rounds);
  const counts = {
    [ROUND_FOCUS.LIVE]: exams.reduce((sum, exam) => sum + exam.live, 0),
    [ROUND_FOCUS.PENDING]: rounds.reduce((sum, round) => sum + round.progress.pending, 0),
    [ROUND_FOCUS.READY]: rounds.reduce((sum, round) => sum + round.progress.ready, 0),
  };
  const course = courses.find((item) => item.course.slug === selected);
  const courseWritable =
    instructorCan(preview.persona, C.ASSESSMENT_WRITE) && Boolean(course?.versioning.draft);
  const canWrite = instructorCan(preview.persona, C.ASSESSMENT_WRITE);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {canWrite ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={<Icon icon={Library} size="sm" />}
              label={t("fromBank")}
              onClick={() => setFromBank(true)}
            />
            <Button
              variant="primary"
              icon={<Icon icon={PenLine} size="sm" />}
              label={t("compose")}
              href={STUDIO_ROUTES.studioAssessmentFromText}
            />
          </div>
        ) : null}
      </header>

      <AttentionStrip
        counts={counts}
        onSelect={(next) => {
          setFocus(next);
          setTab(TABS.ROUNDS);
        }}
      />

      <TabList
        value={tab}
        onChange={(value) => {
          if (isTab(value)) setTab(value);
        }}
        hasDivider
      >
        <Tab value={TABS.EXAMS} label={t("tabs.exams", { count: exams.length })} />
        <Tab value={TABS.ROUNDS} label={t("tabs.rounds", { count: rounds.length })} />
        {courses.length ? <Tab value={TABS.COURSES} label={t("tabs.courses")} /> : null}
      </TabList>

      {tab === TABS.EXAMS ? (
        exams.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {exams.map((summary) => (
              <li key={summary.exam.id} className="min-w-0">
                <ExamCard summary={summary} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t("emptyTitle")}
            description={t("emptyNote")}
            actions={
              canWrite ? (
                <Button
                  variant="primary"
                  label={t("compose")}
                  href={STUDIO_ROUTES.studioAssessmentFromText}
                />
              ) : undefined
            }
          />
        )
      ) : null}

      {tab === TABS.ROUNDS ? (
        <ExamRoundsList exams={exams} focus={focus} onFocus={setFocus} search={search} onSearch={setSearch} />
      ) : null}

      {tab === TABS.COURSES ? (
        <section className="min-w-0 space-y-4">
          <p className="text-sm text-fg-muted">{t("coursesNote")}</p>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Selector
              label={tCourse("course")}
              value={selected}
              onChange={setSelected}
              options={courses.map((item) => ({ value: item.course.slug, label: item.course.title }))}
            />
            {courseWritable ? (
              <Button
                variant="secondary"
                label={tCourse("create")}
                onClick={() => setEdit({ courseSlug: selected, assessmentId: null })}
              />
            ) : null}
          </div>
          {course?.versioning.assessments.length ? (
            <ul className="divide-y divide-border rounded-card border border-border bg-surface px-5">
              {course.versioning.assessments.map((item) => (
                <li key={item.id} className="flex min-w-0 flex-wrap items-center justify-between gap-4 py-4">
                  <div className="min-w-0 flex-1 basis-48">
                    <h2 className="font-semibold">{item.title}</h2>
                    <p className="mt-1 text-xs text-fg-muted">
                      {tCourse("questionCount", { count: item.questionRevisionIds.length })} ·{" "}
                      {tCourse("durationValue", {
                        minutes: item.settings?.durationMinutes ?? 30,
                        attempts: item.settings?.maxAttempts ?? 1,
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      label={tCourse("questions")}
                      href={STUDIO_ROUTES.studioAssessment(item.id)}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      label={tCourse("preview")}
                      href={STUDIO_ROUTES.studioAssessmentPreview(item.id)}
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      label={t("assign")}
                      href={STUDIO_ROUTES.studioNewSessionFor(item.id)}
                    />
                    {courseWritable ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        label={tCourse("settings")}
                        onClick={() => setEdit({ courseSlug: selected, assessmentId: item.id })}
                      />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={tCourse("empty")} description={tCourse("emptyNote")} />
          )}
        </section>
      ) : null}

      {fromBank ? <ExamFromBankDialog onClose={() => setFromBank(false)} /> : null}
      {edit ? <Settings {...edit} onClose={() => setEdit(null)} /> : null}
    </div>
  );
}
