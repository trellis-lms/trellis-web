"use client";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import type { RosterStanding } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { sentencesDone } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoAssignment, VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { CircleUserRound, Info } from "@/ui/icons/lucide";
import {
  QUIZ_LABELS,
  RESULT_DRAWER_WIDTH,
  ROSTER_BADGES,
  SELF_RATING_BADGES,
} from "./videoLessonDetail.constants";

type Props = {
  row: RosterStanding;
  lesson: VideoLesson;
  assignment: VideoAssignment;
  onClose: () => void;
};

/** What one student did, sentence by sentence. Their recordings are not here: they never leave the device. */
export function StudentResultDrawer({ row, lesson, assignment, onClose }: Props) {
  const t = useTranslations("videoLessons.detail"),
    tSteps = useTranslations("videoLessons.steps"),
    tStatus = useTranslations("videoLessons.rosterStatus"),
    tRatings = useTranslations("videoStudy.shadowing.ratings"),
    locale = useLocale() as Locale;
  const { progress } = row;
  const quizLabel = QUIZ_LABELS[row.quiz];
  const total = lesson.keyCueIndexes.length;
  const savedWords = lesson.vocabulary.filter((word) => progress?.savedWordIds.includes(word.id));
  return (
    <Drawer
      isOpen
      onOpenChange={(open) => (open ? undefined : onClose())}
      label={row.learner.name}
      width={RESULT_DRAWER_WIDTH}
    >
      <DrawerHeader title={row.learner.name} onOpenChange={(open) => (open ? undefined : onClose())} />
      <div className="flex min-w-0 flex-col gap-5 px-4 pb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-fg-muted">
          <Badge variant={ROSTER_BADGES[row.status]} label={tStatus(row.status)} />
          <span>
            {progress
              ? t("lastActive", { date: formatDateTime(progress.updatedAt, locale) })
              : t("notOpened")}
          </span>
          {quizLabel ? <span>{t(quizLabel)}</span> : null}
        </div>
        <dl className="grid grid-cols-3 gap-2">
          {assignment.steps.map((step) => (
            <div key={step} className="flex flex-col-reverse rounded-control bg-surface-sunken px-3 py-2">
              <dt className="text-xs text-fg-muted">{tSteps(`${step}.title`)}</dt>
              <dd className="text-lg font-semibold tabular-nums">
                {sentencesDone(step, lesson, progress)}/{total}
              </dd>
            </div>
          ))}
        </dl>
        <section className="min-w-0" aria-labelledby="student-sentences">
          <h3 id="student-sentences" className="text-sm font-semibold">
            {t("result.sentences")}
          </h3>
          <ol className="mt-2 divide-y divide-border">
            {lesson.keyCueIndexes.map((cueIndex) => {
              const cue = lesson.cues[cueIndex];
              const spoken = progress?.spoken[String(cueIndex)];
              const written = progress?.written[String(cueIndex)];
              if (!cue) return null;
              return (
                <li key={cueIndex} className="flex min-w-0 flex-col gap-1.5 py-3">
                  <span className="flex min-w-0 items-start gap-3">
                    <span className="min-w-0 flex-1 text-sm break-words">{cue.text}</span>
                    <span className="shrink-0 font-mono text-xs text-fg-muted">{formatMs(cue.startMs)}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
                    {spoken ? (
                      <span className="flex items-center gap-1.5">
                        <Badge variant={SELF_RATING_BADGES[spoken.rating]} label={tRatings(spoken.rating)} />
                        {t("result.spoken", { tries: spoken.tries })}
                      </span>
                    ) : null}
                    {written ? (
                      <span>{t("result.written", { score: written.best, tries: written.tries })}</span>
                    ) : null}
                    {spoken || written ? null : t("result.untouched")}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
        {savedWords.length ? (
          <p className="text-sm break-words">
            <span className="text-fg-muted">{t("result.savedWords")} </span>
            {formatList(
              savedWords.map((word) => word.word),
              locale,
            )}
          </p>
        ) : null}
        <p className="flex items-start gap-2 rounded-control bg-surface-sunken px-3 py-2 text-xs text-fg-muted">
          <Icon icon={Info} size="sm" />
          {t("result.audioNote")}
        </p>
        <span>
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon icon={CircleUserRound} size="sm" />}
            label={t("result.toLearner")}
            href={STUDIO_ROUTES.studioLearner(row.learner.id)}
          />
        </span>
      </div>
    </Drawer>
  );
}
