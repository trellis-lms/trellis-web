"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { CardSentence } from "@/entities/learning/review/review.types";
import { sentenceMastery } from "@/entities/learning/videoPractice/videoPractice.selectors";
import type { ExerciseAttempt } from "@/entities/learning/videoPractice/videoPractice.types";
import type { Locale } from "@/i18n/routing";
import { formatRelativeTime } from "@/shared/lib/format";
import { cn } from "@/ui/lib/cn";
import { MasteryMark } from "../../practice/MasteryMark";
import { formatMs } from "../../video/shared/video.format";

type Props = {
  sentence: CardSentence;
  /** Oldest first. */
  attempts: readonly ExerciseAttempt[];
  now: string;
  className?: string;
};

/** Where the sentence is from and how it has gone so far. None of it helps to guess the answer. */
export function SentenceFacts({ sentence, attempts, now, className }: Props) {
  const t = useTranslations("learnerReview.sentence.facts"),
    tMastery = useTranslations("videoPractice.mastery"),
    tDecks = useTranslations("learnerReview.decks"),
    locale = useLocale() as Locale;
  const mastery = sentenceMastery(attempts);
  const last = attempts.at(-1);
  return (
    <section aria-label={t("label")} className={cn("flex min-w-0 flex-col gap-4", className)}>
      <p className="text-sm font-semibold break-words">{sentence.videoTitle || tDecks("untitledVideo")}</p>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
        <Fact label={t("moment")}>
          <span className="tabular-nums">
            {t("range", { from: formatMs(sentence.startMs), to: formatMs(sentence.endMs) })}
          </span>
        </Fact>
        <Fact label={t("mastery")}>
          <span className="flex items-center gap-1.5">
            <span aria-hidden>
              <MasteryMark mastery={mastery} />
            </span>
            {tMastery(mastery)}
          </span>
        </Fact>
        <Fact label={t("practised")}>{t("times", { count: attempts.length })}</Fact>
        <Fact label={t("last")}>
          {last ? formatRelativeTime(last.at, locale, new Date(now)) : t("never")}
        </Fact>
      </dl>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words first-letter:uppercase">{children}</dd>
    </div>
  );
}
