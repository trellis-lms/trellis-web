"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { usePersonalPrep } from "./PersonalPrepContext";
import { PREP_TASK_STATES as S } from "@/entities/learning/personalization/examPrep.constants";
import { localDate } from "@/entities/learning/personalization/examPrep.time";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { buildUrl } from "@/shared/lib/url";
export function PersonalToday() {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    locale = useLocale(),
    goals = prep.goals.filter((g) => !g.archived).sort((a, b) => a.examAt.localeCompare(b.examAt));
  const active = prep.tasks.find(
      (task) =>
        goals.some((g) => g.id === task.goalId) && (task.state === S.ACTIVE || task.state === S.PAUSED),
    ),
    next =
      active ??
      prep.tasks
        .filter((task) => task.state === S.PENDING && task.date && goals.some((g) => g.id === task.goalId))
        .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))[0];
  const dueMinutes = prep.tasks
    .filter(
      (task) =>
        task.state !== S.DONE &&
        task.date &&
        goals.some(
          (g) => g.id === task.goalId && task.date && task.date <= localDate(prep.getNow(), g.timezone),
        ),
    )
    .reduce((n, task) => n + task.estimatedMinutes, 0);
  return (
    <section className="min-w-0 space-y-3 rounded-card border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">{t("today")}</h2>
      <p className="text-sm text-fg-muted">{t("todayWorkload", { minutes: dueMinutes })}</p>
      {!goals.length ? (
        <p className="text-sm">{t("noGoals")}</p>
      ) : (
        <ul className="space-y-2">
          {goals.slice(0, 3).map((g) => (
            <li key={g.id} className="text-sm break-words">
              {g.subject} · {formatDateTime(g.examAt, locale, undefined, g.timezone)} · {g.timezone}
            </li>
          ))}
        </ul>
      )}
      <Button
        variant="primary"
        label={t(active ? "resume" : next ? "nextTask" : "openPlan")}
        href={next ? buildUrl("", R.studyPlan, undefined, { task: next.id }) : R.studyPlan}
      />
    </section>
  );
}
