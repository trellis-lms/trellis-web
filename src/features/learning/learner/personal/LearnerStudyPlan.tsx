"use client";
import { PersonalPrepWorkspace } from "../../shared/personalPrep/PersonalPrepWorkspace";
import { courseStudySessions } from "@/entities/learning/personalization/examPrep.tasks";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  DAILY_MINUTES,
  STUDY_DAYS,
  PLAN_ACTIONS as A,
} from "@/entities/learning/personalization/personalization.constants";
import type { StudyDay } from "@/entities/learning/personalization/personalization.types";
import {
  recommendLessons,
  practiceLessonAvailable,
} from "@/entities/learning/personalization/personalization.selectors";
import { LEARNER_IDENTITIES, LEARNER_PERSONAS } from "@/entities/learning/preview/learnerPreview.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLearnerAction } from "../shared/useLearnerAction";
import { LearnerActionNotice } from "../shared/LearnerActionNotice";
import { LearningPreferencesForm } from "./LearningPreferencesForm";
import { LearnerRecommendations } from "./LearnerRecommendations";
export function LearnerStudyPlan() {
  const t = useTranslations("personalPrep"),
    preview = useLearnerPreview();
  return (
    <section className="min-w-0 space-y-6">
      <PersonalPrepWorkspace key={preview.persona} />
      <details className="space-y-4 rounded-card border border-border p-4">
        <summary className="cursor-pointer font-semibold">{t("coursePlan")}</summary>
        <CourseStudyPlan />
      </details>
    </section>
  );
}
function CourseStudyPlan() {
  const t = useTranslations("learnerJourney"),
    preview = useLearnerPreview(),
    action = useLearnerAction();
  const choices = recommendLessons(
    preview.model,
    preview.persona,
    preview.access,
    preview.personalizationMode,
  );
  const [selected, setSelected] = useState(
      choices[0] ? `${choices[0].courseSlug}:${choices[0].lessonId}` : "",
    ),
    [day, setDay] = useState<StudyDay>(STUDY_DAYS[0]),
    [minutes, setMinutes] = useState<number>(DAILY_MINUTES[1]),
    [remove, setRemove] = useState<string | null>(null),
    [saved, setSaved] = useState(false);
  const ownerId = LEARNER_IDENTITIES[preview.persona].id;
  const sessions = courseStudySessions(preview.model).filter((item) => item.ownerId === ownerId);
  const chosen = choices.find((item) => `${item.courseSlug}:${item.lessonId}` === selected);
  if (preview.persona === LEARNER_PERSONAS.NONE)
    return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return (
    <section className="min-w-0 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">{t("plan.title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("plan.note")}</p>
      </header>
      <LearningPreferencesForm />
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{t("plan.mySchedule")}</h2>
        <p className="text-sm text-fg-muted">{t("plan.scheduleNote")}</p>
        <section className="grid min-w-0 gap-4 md:grid-cols-3">
          <Selector
            label={t("plan.lesson")}
            value={selected}
            onChange={setSelected}
            options={choices.map((item) => ({
              value: `${item.courseSlug}:${item.lessonId}`,
              label: item.title,
            }))}
          />
          <Selector
            label={t("plan.day")}
            value={day}
            onChange={(value) => {
              const next = STUDY_DAYS.find((item) => item === value);
              if (next) setDay(next);
            }}
            options={STUDY_DAYS.map((value) => ({ value, label: t(`plan.days.${value}`) }))}
          />
          <Selector
            label={t("plan.duration")}
            value={String(minutes)}
            onChange={(value) => {
              const next = DAILY_MINUTES.find((item) => String(item) === value);
              if (next) setMinutes(next);
            }}
            options={DAILY_MINUTES.map((value) => ({
              value: String(value),
              label: t("minutes", { count: value }),
            }))}
          />
        </section>
        <Button
          label={t("plan.add")}
          size="sm"
          isDisabled={!chosen}
          isLoading={action.pending}
          onClick={() => {
            if (chosen)
              void action
                .run({ kind: A.ADD, courseSlug: chosen.courseSlug, lessonId: chosen.lessonId, day, minutes })
                .then((result) => setSaved(Boolean(result?.ok)));
          }}
        />
        <LearnerActionNotice error={action.error} saved={saved} />
        {!sessions.length ? (
          <p className="text-sm text-fg-muted">{t("plan.empty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {sessions.map((item) => {
              const course = preview.model.courses.find((course) => course.slug === item.courseSlug);
              const readable =
                course &&
                practiceLessonAvailable(
                  preview.model,
                  preview.persona,
                  preview.access,
                  course,
                  item.lessonId,
                );
              const lesson = readable
                ? course.lessons.find((lesson) => lesson.id === item.lessonId)
                : undefined;
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <section className="min-w-0">
                    <h3 className="font-medium break-words">{lesson?.title ?? t("unavailable")}</h3>
                    <p className="mt-1 text-sm text-fg-muted">
                      {t("plan.session", { day: t(`plan.days.${item.day}`), minutes: item.minutes })}
                    </p>
                  </section>
                  <section className="flex flex-wrap gap-2">
                    {readable ? (
                      <Button
                        size="sm"
                        label={t("openLesson")}
                        href={R.lesson(item.courseSlug, item.lessonId)}
                      />
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      label={t("remove")}
                      onClick={() => {
                        setRemove(item.id);
                        action.clearError();
                      }}
                    />
                  </section>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <LearnerRecommendations />
      <Dialog
        isOpen={Boolean(remove)}
        onOpenChange={(open) => {
          if (!open && !action.pending) setRemove(null);
        }}
        purpose="form"
      >
        <DialogHeader title={t("plan.removeTitle")} />
        <p className="my-4 text-sm text-fg-muted">{t("plan.removeNote")}</p>
        <LearnerActionNotice error={action.error} />
        <section className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="destructive"
            label={t("remove")}
            isLoading={action.pending}
            onClick={() => {
              if (remove)
                void action.run({ kind: A.REMOVE, id: remove }).then((result) => {
                  if (result?.ok) {
                    setRemove(null);
                    setSaved(true);
                  }
                });
            }}
          />
          <Button label={t("cancel")} isDisabled={action.pending} onClick={() => setRemove(null)} />
        </section>
      </Dialog>
    </section>
  );
}
