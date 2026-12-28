"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { LearnerHome } from "@/entities/learning/home/home.types";
import { HomeBlockNote } from "@/features/learning/shared/home/HomeBlockNote";
import { Link } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";

/** The learner's own study today: the streak, the minutes against their goal and the cards waiting. */
export function HomeStudyToday({
  home,
  onRetry,
  hasStudy,
}: {
  home: LearnerHome;
  onRetry: () => void;
  /** False while My learning is off: the streak, the cards and the goal setting are part of it. */
  hasStudy: boolean;
}) {
  const t = useTranslations("learnerClasses.home");
  const streak = home.streak.data,
    time = home.studyTime.data,
    review = home.review.data;
  const minutes = time?.minutesToday ?? 0,
    goal = time?.goalMinutes ?? 0;
  return (
    <section className="space-y-3 rounded-card border border-border bg-surface p-5">
      <h2 className="font-semibold">{t("todayTitle")}</h2>
      {!hasStudy ? null : streak ? (
        <p className="text-sm">
          <span className="block font-medium">{t("streak", { days: streak.days ?? 0 })}</span>
          <span className="block text-xs text-fg-muted">
            {t(streak.studiedToday ? "studied" : "notStudied")}
          </span>
        </p>
      ) : (
        <HomeBlockNote onRetry={onRetry} />
      )}
      {time ? (
        <div className="space-y-1">
          <span className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
            <span>{t("minutes", { minutes, goal })}</span>
            {hasStudy ? (
              <Link href={LEARNING_ROUTES.reviewSettings} className="font-medium underline">
                {t("changeGoal")}
              </Link>
            ) : null}
          </span>
          <ProgressBar
            label={t("minutesLabel")}
            isLabelHidden
            value={Math.min(minutes, goal)}
            max={Math.max(goal, 1)}
            variant={goal && minutes >= goal ? "success" : "accent"}
          />
        </div>
      ) : (
        <HomeBlockNote onRetry={onRetry} />
      )}
      {!hasStudy ? null : review ? (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-sm">
            <span className="block font-medium">{t("cardsDue", { count: review.due ?? 0 })}</span>
            <span className="block text-xs text-fg-muted">
              {t("cardsLearned", { count: review.learned ?? 0 })}
            </span>
          </p>
          {review.next.length ? (
            <ul className="space-y-1 text-sm text-fg-muted">
              {review.next.map((card) => (
                <li key={card.id} className="truncate">
                  {card.text}
                </li>
              ))}
            </ul>
          ) : null}
          {review.due ? (
            <Button
              size="sm"
              variant="primary"
              label={t("startReview")}
              href={LEARNING_ROUTES.reviewSession()}
            />
          ) : null}
        </div>
      ) : (
        <HomeBlockNote onRetry={onRetry} />
      )}
    </section>
  );
}
