"use client";

import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useOriginTitle } from "./useOriginTitle";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  MISTAKE_ANSWER_KINDS,
  MISTAKE_QUESTION_KINDS,
  MISTAKE_SOURCES,
  MISTAKE_STATES,
} from "@/entities/learning/mistakes/mistakes.constants";
import type { Mistake } from "@/entities/learning/mistakes/mistakes.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatClock, formatList, formatTimeAgo } from "@/shared/lib/format";
import { CircleCheck, CircleX, ExternalLink, Eye, EyeOff, RotateCcw } from "@/ui/icons/lucide";
import { useSessionLink } from "../review/shared/useSessionLink";
import { GivenAnswer, RightAnswer } from "./AnswerText";
import { mistakeKind, momentSeconds, SELF_RATED_KINDS, sentenceHref } from "./mistakes.ui";

/**
 * One thing got wrong: what was asked, what the student answered, and the way to try again. The right
 * answer waits behind a button, so the notebook can be read as a test first.
 */
export function MistakeRow({ entry, now }: { entry: Mistake; now: Date }) {
  const t = useTranslations("mistakes.row"),
    tKinds = useTranslations("mistakes.kinds"),
    locale = useLocale() as Locale,
    sessionLink = useSessionLink();
  const [isShown, setShown] = useState(false);
  const hasVideo = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  const isFixed = entry.state === MISTAKE_STATES.FIXED;
  const isVideo = entry.source === MISTAKE_SOURCES.VIDEO;
  const originTitle = useOriginTitle();
  const elsewhere = entry.origins.slice(1).map((origin) => originTitle(origin.title));
  const typed = isVideo && entry.answer?.kind === MISTAKE_ANSWER_KINDS.TEXT ? entry.answer.text : null;
  return (
    <li className="grid min-w-0 gap-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
          {isFixed ? <Badge variant="success" label={t("fixed")} /> : null}
          <span>{tKinds(mistakeKind(entry))}</span>
          <span aria-hidden>·</span>
          <span className={entry.misses > 1 && !isFixed ? "font-semibold text-danger" : undefined}>
            {t("misses", { count: entry.misses })}
          </span>
          <span aria-hidden>·</span>
          <span>
            {isFixed && entry.fixedAt
              ? t("fixedAt", { time: formatTimeAgo(entry.fixedAt, locale, now) })
              : formatTimeAgo(entry.lastMissedAt, locale, now)}
          </span>
        </p>
        {isVideo ? (
          <div className="min-w-0">
            <p className="font-medium">{t("sentenceAt", { time: formatClock(momentSeconds(entry)) })}</p>
            {entry.sentence.translation ? (
              <p className="mt-1 text-sm break-words text-fg-muted">
                {t("meaning", { text: entry.sentence.translation })}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="min-w-0 font-medium break-words whitespace-pre-wrap">
            <MathText text={entry.question.prompt} />
          </p>
        )}
        {entry.answer ? (
          <p className="flex min-w-0 items-start gap-2 text-sm">
            <Icon icon={CircleX} size="sm" className="mt-0.5 shrink-0 text-danger" />
            <span className="min-w-0 break-words">
              <span className="text-fg-muted">{t("yourAnswer")} </span>
              {isVideo ? typed : <GivenAnswer question={entry.question} answer={entry.answer} />}
            </span>
          </p>
        ) : isVideo && SELF_RATED_KINDS.includes(entry.kind) ? (
          <p className="text-sm text-fg-muted">{t("selfRated")}</p>
        ) : null}
        {isShown ? (
          <div className="flex min-w-0 flex-col gap-2 rounded-control bg-surface-sunken p-3 text-sm motion-safe:animate-fade-in">
            {!isVideo && entry.question.kind === MISTAKE_QUESTION_KINDS.ESSAY ? null : (
              <p className="flex min-w-0 items-start gap-2">
                <Icon icon={CircleCheck} size="sm" className="mt-0.5 shrink-0 text-success" />
                <span className="min-w-0 break-words">
                  <span className="text-fg-muted">{t("rightAnswer")} </span>
                  <span className="font-medium">
                    {isVideo ? entry.sentence.text : <RightAnswer question={entry.question} />}
                  </span>
                </span>
              </p>
            )}
            {isVideo ? null : (
              <p className="break-words whitespace-pre-wrap text-fg-muted">
                {entry.question.explanation ? (
                  <MathText text={entry.question.explanation} />
                ) : (
                  t("noExplanation")
                )}
              </p>
            )}
          </div>
        ) : null}
        {elsewhere.length ? (
          <p className="text-xs text-fg-muted">{t("alsoIn", { names: formatList(elsewhere, locale) })}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-start gap-2 lg:min-w-44 lg:flex-col lg:items-stretch">
        <Button
          size="sm"
          variant="secondary"
          label={t("retry")}
          icon={<Icon icon={RotateCcw} size="sm" />}
          {...sessionLink(LEARNING_ROUTES.mistakePractice({ entry: entry.id }))}
        />
        <Button
          size="sm"
          variant="ghost"
          label={t(isShown ? "hideAnswer" : "showAnswer")}
          aria-expanded={isShown}
          icon={<Icon icon={isShown ? EyeOff : Eye} size="sm" />}
          onClick={() => setShown(!isShown)}
        />
        {isVideo && hasVideo ? (
          <Button
            size="sm"
            variant="ghost"
            label={t("watch")}
            href={sentenceHref(entry)}
            target="_blank"
            icon={<Icon icon={ExternalLink} size="sm" />}
          />
        ) : null}
      </div>
    </li>
  );
}
