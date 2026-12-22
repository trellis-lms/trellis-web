"use client";
import dynamic from "next/dynamic";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { LEARNER_ROUND_STATUSES as STATUS } from "@/entities/learning/assessment/learnerRounds.constants";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { CountedScoreBadge } from "@/features/learning/shared/assessment/CountedScoreBadge";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { tileTone } from "@/features/learning/shared/tileTone";
import { LearnerRoundRow } from "../assignments/LearnerRoundRow";
import { JoinClassForm } from "../classes/JoinClassForm";
import { StudentStatTiles } from "../classes/StudentStatTiles";
import { isOpenRound } from "../classes/studentClasses.utils";
import { useStudentClasses } from "../classes/useStudentClasses";
import { isStudentGuideOpen } from "./studentStartGuide.steps";

// Only a student with steps left sees it.
const StudentStartGuide = dynamic(() => import("./StudentStartGuide").then((m) => m.StudentStartGuide));

const TO_DO_LIMIT = 5;
const UPCOMING_LIMIT = 3;
const RESULTS_LIMIT = 4;

/** The student's home: what to do next, what is coming, the latest results and their classes. */
export function StudentHome() {
  const t = useTranslations("learnerClasses"),
    locale = useLocale() as Locale,
    user = useAuthenticatedUser(),
    { available, preview, classes, rounds, results, figures } = useStudentClasses();
  const linkBack = useReturnLink();
  if (!available || !preview)
    return <EmptyState title={t("home.title")} description={t("detail.unavailable")} />;
  const name = user?.displayName ?? preview.learnerIdentity.name;
  const open = rounds.filter(isOpenRound);
  const upcoming = rounds.filter((round) => round.status === STATUS.UPCOMING);
  const recent = results.slice(0, RESULTS_LIMIT);
  const guideOpen = isStudentGuideOpen(preview, classes.length);
  // A student with no class and no hand-in has only zeros to count; the guide stands in for them.
  const showTiles = !guideOpen || classes.length > 0 || results.length > 0;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 items-center gap-4">
        <Avatar name={name} size="lg" />
        <span className="min-w-0">
          <span className="block text-sm text-fg-brand">{t("home.greeting", { name })}</span>
          <h1 className="text-2xl font-semibold">{t("home.title")}</h1>
          <span className="mt-1 block text-sm text-fg-muted">
            {t("home.meta", { classes: classes.length, due: open.length })}
          </span>
        </span>
      </header>

      {guideOpen ? <StudentStartGuide preview={preview} classCount={classes.length} /> : null}

      {showTiles ? <StudentStatTiles figures={figures} /> : null}

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="min-w-0 space-y-3">
            <span className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-lg font-semibold">{t("home.toDoTitle")}</h2>
              <Button
                size="sm"
                variant="ghost"
                label={t("home.seeAssignments")}
                href={LEARNING_ROUTES.assignments}
              />
            </span>
            {open.length ? (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {open.slice(0, TO_DO_LIMIT).map((round) => (
                  <LearnerRoundRow key={round.id} round={round} />
                ))}
              </ul>
            ) : (
              <p className="rounded-card border border-border bg-surface p-5 text-sm text-fg-muted">
                {t("home.toDoEmpty")}
              </p>
            )}
          </section>

          {upcoming.length ? (
            <section className="min-w-0 space-y-3">
              <h2 className="text-lg font-semibold">{t("home.upcomingTitle")}</h2>
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {upcoming.slice(0, UPCOMING_LIMIT).map((round) => (
                  <LearnerRoundRow key={round.id} round={round} />
                ))}
              </ul>
            </section>
          ) : null}

          <section className="min-w-0 space-y-3">
            <span className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-lg font-semibold">{t("home.resultsTitle")}</h2>
              <Button size="sm" variant="ghost" label={t("home.seeResults")} href={LEARNING_ROUTES.results} />
            </span>
            {recent.length ? (
              <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
                {recent.map((result) => {
                  const scored = result.score !== undefined && result.maximum !== undefined;
                  return (
                    <li key={result.attemptId} className="min-w-0">
                      <Link
                        href={linkBack(LEARNING_ROUTES.result(result.attemptId))}
                        className="flex h-full min-w-0 flex-col gap-2 rounded-card border border-border bg-surface p-4 transition-colors duration-fast hover:border-border-strong"
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block font-semibold break-words">{result.name}</span>
                            <span className="block text-xs text-fg-muted">
                              {result.className ? `${result.className} · ` : ""}
                              {formatDateTime(result.submittedAt, locale)}
                            </span>
                          </span>
                          {scored ? (
                            <span
                              className={`shrink-0 text-xl font-semibold ${scoreTone(result.score ?? 0, result.maximum ?? 0)}`}
                            >
                              {t("scoreValue", { score: result.score ?? 0, maximum: result.maximum ?? 0 })}
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-control bg-warning-subtle px-2 py-1 text-xs">
                              {t("home.waiting")}
                            </span>
                          )}
                        </span>
                        {result.isCounted && result.hasRetakes ? (
                          <span className="self-start">
                            <CountedScoreBadge />
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-card border border-border bg-surface p-5 text-sm text-fg-muted">
                {t("home.resultsEmpty")}
              </p>
            )}
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className="space-y-3 rounded-card border border-border bg-surface p-5">
            <span className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{t("home.classesTitle")}</h2>
              <Button
                size="sm"
                variant="ghost"
                label={t("home.seeClasses")}
                href={LEARNING_ROUTES.myClasses}
              />
            </span>
            {classes.length ? null : <p className="text-sm text-fg-muted">{t("list.emptyHint")}</p>}
            <ul className="space-y-1">
              {classes.map((item) => (
                <li key={item.group.id}>
                  <Link
                    href={linkBack(LEARNING_ROUTES.classDetail(item.group.id))}
                    className="flex min-w-0 items-center gap-3 rounded-control p-2 transition-colors duration-fast hover:bg-surface-hover"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-9 shrink-0 items-center justify-center rounded-control text-xs font-semibold ${tileTone(item.group.id)}`}
                    >
                      {item.group.name.slice(0, 2).toLocaleUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium break-words">{item.group.name}</span>
                      <span className="block truncate text-xs text-fg-muted">
                        {t("card.teacher", { name: item.group.instructorName })}
                      </span>
                    </span>
                    {item.figures.toDo ? (
                      <span className="shrink-0 rounded-control bg-info-subtle px-2 py-1 text-xs">
                        {t("card.toDoBadge", { count: item.figures.toDo })}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <JoinClassForm />
        </aside>
      </div>
    </div>
  );
}
