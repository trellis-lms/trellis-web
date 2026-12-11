"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { LEARNER_IDENTITIES } from "@/entities/learning/preview/learnerPreview.constants";
import { TUTOR_STATES } from "@/entities/learning/tutor/tutor.constants";
import { tutorExchangeReadable } from "@/entities/learning/tutor/tutor.preview";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import {
  learnerCanOpenCourse,
  learnerCanOpenLesson,
} from "@/entities/learning/preview/learnerPreview.selectors";
const HISTORY_ALL = "all";
export function TutorHistory() {
  const t = useTranslations("learnerTutor"),
    locale = useLocale(),
    preview = useLearnerPreview();
  const ownerId = LEARNER_IDENTITIES[preview.persona].id;
  const [filter, setFilter] = useState<string>(HISTORY_ALL);
  const [courseFilter, setCourseFilter] = useState<string>(HISTORY_ALL),
    [lessonFilter, setLessonFilter] = useState<string>(HISTORY_ALL);
  const enabled = preview.model.preferences[ownerId]?.tutorHistory;
  const retained = preview.model.tutorExchanges.filter((item) => item.ownerId === ownerId && item.retained);
  const latest = retained.filter(
    (item, index) =>
      retained.findLastIndex((other) => other.conversationId === item.conversationId) === index,
  );
  const courses = preview.model.courses.filter((item) =>
    learnerCanOpenCourse(preview.persona, preview.access, item),
  );
  const lessons = courses
    .filter((item) => item.slug === courseFilter)
    .flatMap((course) =>
      course.lessons.filter((lesson) =>
        learnerCanOpenLesson(preview.persona, preview.access, course, lesson.id),
      ),
    );
  const visible = latest.filter(
    (item) =>
      (filter === HISTORY_ALL || item.state === filter) &&
      (courseFilter === HISTORY_ALL || item.courseSlug === courseFilter) &&
      (lessonFilter === HISTORY_ALL || item.lessonId === lessonFilter),
  );
  return (
    <details className="border-t border-border pt-4">
      <summary className="cursor-pointer text-sm font-medium">{t("history.title")}</summary>
      <section className="mt-4 space-y-4">
        <p className="text-xs text-fg-muted">{t(enabled ? "historyOn" : "historyOff")}</p>
        {enabled ? (
          <>
            <section className="grid gap-4 sm:grid-cols-2">
              <Selector
                label={t("history.course")}
                value={courseFilter}
                onChange={(value) => {
                  setCourseFilter(value);
                  setLessonFilter(HISTORY_ALL);
                }}
                options={[
                  { value: HISTORY_ALL, label: t("history.allCourses") },
                  ...courses.map((item) => ({ value: item.slug, label: item.title })),
                ]}
              />
              <Selector
                label={t("history.lesson")}
                value={lessonFilter}
                onChange={setLessonFilter}
                isDisabled={courseFilter === HISTORY_ALL}
                options={[
                  { value: HISTORY_ALL, label: t("history.allLessons") },
                  ...lessons.map((item) => ({ value: item.id, label: item.title })),
                ]}
              />
            </section>
            <Selector
              label={t("history.filter")}
              value={filter}
              onChange={setFilter}
              options={[
                { value: HISTORY_ALL, label: t("history.all") },
                ...Object.values(TUTOR_STATES).map((value) => ({
                  value,
                  label: t(`history.states.${value}`),
                })),
              ]}
            />
            <ul className="divide-y divide-border">
              {visible.map((item) => {
                const readable = tutorExchangeReadable(preview.model, preview, item);
                const course = preview.model.courses.find((course) => course.slug === item.courseSlug);
                const lesson = course?.lessons.find((lesson) => lesson.id === item.lessonId);
                return (
                  <li
                    key={item.conversationId}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <section>
                      <h3 className="text-sm font-medium">
                        {readable ? lesson?.title : t("sourceUnavailable")}
                      </h3>
                      <p className="mt-1 text-xs text-fg-muted">{readable ? course?.title : t("redacted")}</p>
                      <p className="mt-1 text-xs text-fg-muted">
                        {formatDateTime(item.at, locale)} · {t(`history.states.${item.state}`)}
                      </p>
                    </section>
                    {readable ? (
                      <Button
                        size="sm"
                        label={t("history.open")}
                        href={R.tutorConversation(item.conversationId)}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {!visible.length ? <p className="text-sm text-fg-muted">{t("history.empty")}</p> : null}
          </>
        ) : null}
      </section>
    </details>
  );
}
