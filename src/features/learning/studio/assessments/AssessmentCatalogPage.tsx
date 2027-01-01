"use client";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { GUIDE_ROLES } from "@/entities/guides/guides.constants";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { FirstUse } from "@/features/learning/shared/onboarding/FirstUse";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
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
import { EXAM_AREA_VIEWS, ExamAreaSwitch } from "./sharing/ExamAreaSwitch";
import { teacherExams } from "./catalog/examCatalog.utils";

const ExamFromBankDialog = dynamic(
  () => import("./catalog/ExamFromBankDialog").then((module) => module.ExamFromBankDialog),
  { loading: () => null },
);
const FIRST_STEPS = ["write", "check", "assign"] as const;
const isTab = (value: string): value is ExamCatalogTab => Object.values<string>(TABS).includes(value);
type Focus = (typeof ROUND_FOCUS)[keyof typeof ROUND_FOCUS];

/** The teacher's exams: what needs attention, each exam as a card, and every round. */
export function AssessmentCatalogPage({ initialTab, classId }: { initialTab?: string; classId?: string }) {
  const t = useTranslations("instructor.exams"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const [tab, setTab] = useState<ExamCatalogTab>(initialTab && isTab(initialTab) ? initialTab : TABS.EXAMS),
    [focus, setFocus] = useState<Focus>(ROUND_FOCUS.ALL),
    [search, setSearch] = useState(""),
    [fromBank, setFromBank] = useState(false);
  if (!instructorCan(preview.persona, C.QUESTION_READ))
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;

  const exams = teacherExams(preview.model, preview.userId);
  const rounds = exams.flatMap((exam) => exam.rounds);
  const counts = {
    [ROUND_FOCUS.LIVE]: exams.reduce((sum, exam) => sum + exam.live, 0),
    [ROUND_FOCUS.PENDING]: rounds.reduce((sum, round) => sum + round.progress.pending, 0),
    [ROUND_FOCUS.READY]: rounds.reduce((sum, round) => sum + round.progress.ready, 0),
  };
  const canWrite = instructorCan(preview.persona, C.ASSESSMENT_WRITE);
  const forClass = preview.model.teachingCohorts.find(
    (cohort) => cohort.id === classId && cohort.instructorId === preview.userId && !cohort.personal.archived,
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {canWrite && exams.length ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={<Icon icon={Library} size="sm" />}
              label={t("fromBank")}
              onClick={() => setFromBank(true)}
            />
            <span id={TOUR_TARGETS.EXAM}>
              <Button
                variant="primary"
                icon={<Icon icon={PenLine} size="sm" />}
                label={t("compose")}
                href={STUDIO_ROUTES.studioAssessmentFromText}
              />
            </span>
          </div>
        ) : null}
      </header>

      <ExamAreaSwitch current={EXAM_AREA_VIEWS.MINE} />

      {forClass ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface-sunken p-4">
          <div className="min-w-0">
            <p className="font-semibold break-words">{t("forClassTitle", { name: forClass.name })}</p>
            <p className="mt-1 text-sm text-fg-muted">{t("forClassNote")}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            label={t("forClassClear")}
            href={STUDIO_ROUTES.studioAssessments}
          />
        </div>
      ) : null}

      {exams.length ? (
        <>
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
          </TabList>

          {tab === TABS.EXAMS ? (
            <PagedList items={exams} pageSize={LIST_PAGE_SIZES.CARDS}>
              {(pageExams) => (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {pageExams.map((summary) => (
                    <li key={summary.exam.id} className="min-w-0">
                      <ExamCard summary={summary} classId={forClass?.id} />
                    </li>
                  ))}
                </ul>
              )}
            </PagedList>
          ) : null}

          {tab === TABS.ROUNDS ? (
            <ExamRoundsList
              exams={exams}
              focus={focus}
              onFocus={setFocus}
              search={search}
              onSearch={setSearch}
            />
          ) : null}
        </>
      ) : (
        <FirstUse
          title={t("emptyTitle")}
          description={t("emptyNote")}
          action={
            canWrite ? (
              <span className="flex flex-wrap justify-center gap-2">
                <span id={TOUR_TARGETS.EXAM}>
                  <Button
                    variant="primary"
                    icon={<Icon icon={PenLine} size="sm" />}
                    label={t("compose")}
                    href={STUDIO_ROUTES.studioAssessmentFromText}
                  />
                </span>
                <Button
                  variant="secondary"
                  icon={<Icon icon={Library} size="sm" />}
                  label={t("fromBank")}
                  onClick={() => setFromBank(true)}
                />
                <TourLink role={GUIDE_ROLES.TEACHER} stepId={TOUR_STEP_IDS.EXAM} />
              </span>
            ) : undefined
          }
          steps={FIRST_STEPS.map((step) => ({
            key: step,
            title: t(`firstSteps.${step}.title`),
            note: t(`firstSteps.${step}.note`),
          }))}
        />
      )}

      {fromBank ? <ExamFromBankDialog onClose={() => setFromBank(false)} /> : null}
    </div>
  );
}
