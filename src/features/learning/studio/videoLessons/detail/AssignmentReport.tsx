"use client";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Selector } from "@astryxdesign/core/Selector";
import type { Locale } from "@/i18n/routing";
import type { VideoStep } from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { SentenceFigures } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { useTimeLeft } from "@/features/learning/shared/content/useTimeLeft";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { AssignmentTiles, type AssignmentFigures } from "./AssignmentTiles";
import { LessonSentences, LessonVocabulary } from "./LessonContent";
import { WeakSentencesPanel } from "./WeakSentencesPanel";

type AssignmentChoice = { id: string; dueAt: string; classNames: readonly string[]; isCancelled?: boolean };

type Props = {
  assignment: AssignmentChoice & { opensAt: string; steps: readonly VideoStep[] };
  /** Every time the lesson was given, this one included. */
  choices: readonly AssignmentChoice[];
  onPick: (id: string) => void;
  now: string;
  /** This class works on an older version of the lesson. */
  isPinned?: boolean;
  /** The content this class was given. */
  lesson: VideoLessonDraft;
  figures: AssignmentFigures;
  sentences: readonly SentenceFigures[];
  /** Absent where nobody counts who saved which word. */
  savedCounts?: ReadonlyMap<string, number>;
  roster: ReactNode;
  /** What can still be changed about the assignment. */
  actions?: ReactNode;
};

/** How the class is doing on one assignment: who to remind and which sentences to teach again. */
export function AssignmentReport({
  assignment,
  choices,
  onPick,
  now,
  isPinned = false,
  lesson,
  figures,
  sentences,
  savedCounts,
  roster,
  actions,
}: Props) {
  const t = useTranslations("videoLessons.detail"),
    tSteps = useTranslations("videoLessons.steps"),
    locale = useLocale() as Locale,
    timeLeft = useTimeLeft();
  return (
    <>
      <div className="flex min-w-0 flex-col gap-3 pt-2 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold break-words">{formatList(assignment.classNames, locale)}</h2>
            {assignment.isCancelled ? <Badge variant="neutral" label={t("cancelled")} /> : null}
          </div>
          <p className="mt-1 text-sm text-fg-muted">
            {assignment.isCancelled
              ? t("cancelledNote")
              : t("window", {
                  opens: formatDateTime(assignment.opensAt, locale),
                  due: formatDateTime(assignment.dueAt, locale),
                  left: timeLeft(assignment.dueAt, now),
                })}
          </p>
          <p className="mt-1 text-sm text-fg-muted">
            {assignment.steps.map((step) => tSteps(`${step}.title`)).join(" · ")}
          </p>
          {isPinned ? <p className="mt-1 text-sm text-fg-muted">{t("pinnedNote")}</p> : null}
          {actions ? <div className="mt-3">{actions}</div> : null}
        </div>
        {choices.length > 1 ? (
          <div className="w-full md:w-80">
            <Selector
              label={t("pickAssignment")}
              value={assignment.id}
              onChange={onPick}
              options={choices.map((item) => ({
                value: item.id,
                label: t(item.isCancelled ? "cancelledOption" : "assignmentOption", {
                  name: formatList(item.classNames, locale),
                  due: formatDateTime(item.dueAt, locale),
                }),
              }))}
            />
          </div>
        ) : null}
      </div>
      <AssignmentTiles figures={figures} />
      {/* Two columns that each fill up on their own; on a phone the weak sentences come before the content. */}
      <div className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)] lg:items-start">
        <div className="contents min-w-0 gap-4 lg:flex lg:flex-col">
          {roster}
          <LessonSentences className="order-2 lg:order-none" lesson={lesson} figures={sentences} />
        </div>
        <div className="contents min-w-0 gap-4 lg:flex lg:flex-col">
          <WeakSentencesPanel lesson={lesson} figures={sentences} />
          <LessonVocabulary className="order-3 lg:order-none" lesson={lesson} savedCounts={savedCounts} />
        </div>
      </div>
    </>
  );
}
