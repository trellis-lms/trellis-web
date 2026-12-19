"use client";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { Clapperboard } from "@/ui/icons/lucide";
import type { ReviewCard } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { formatDateTime } from "@/shared/lib/format";

/** Words kept from video lessons: the sentence each came from, when it comes back, and the lesson. */
export function SavedVideoWords({ cards, now }: { cards: ReviewCard[]; now: string }) {
  const t = useTranslations("learnerReview.words"),
    tReview = useTranslations("learnerReview"),
    locale = useLocale() as Locale;
  // With nothing saved, the review card above already says how to start; a second empty state repeats it.
  if (!cards.length) return null;
  return (
    <section className="min-w-0 space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
      </div>
      <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
        {cards.map(({ word, lesson, assignmentId, dueAt, lastRating }) => (
          <li
            key={`${lesson.id}:${word.id}`}
            className="flex min-w-0 flex-col gap-2 rounded-card border border-border bg-surface p-4"
          >
            <p className="min-w-0 break-words">
              <span className="text-lg font-semibold">{word.word}</span>
              {word.meaning ? <span className="text-sm text-fg-muted"> · {word.meaning}</span> : null}
            </p>
            <p className="text-xs text-fg-muted">
              {dueAt <= now ? t("dueNow") : t("dueAt", { date: formatDateTime(dueAt, locale) })}
              {lastRating ? ` · ${tReview(`ratings.${lastRating}`)}` : ""}
            </p>
            {word.sentence ? (
              <p className="rounded-control bg-canvas px-3 py-2 text-sm break-words text-fg-muted">
                {word.sentence}
              </p>
            ) : null}
            {/* The lesson page carries the video player's security headers, which only a new document picks up. */}
            <a
              href={getPathname({ href: LEARNING_ROUTES.videoAssignment(assignmentId), locale })}
              className="mt-auto flex min-w-0 items-center gap-2 text-xs font-medium text-fg-brand hover:underline"
            >
              <Icon icon={Clapperboard} size="sm" color="secondary" />
              <span className="truncate">{lesson.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
