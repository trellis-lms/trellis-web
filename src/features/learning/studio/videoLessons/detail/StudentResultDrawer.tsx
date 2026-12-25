"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Icon } from "@astryxdesign/core/Icon";
import type {
  QuizStanding,
  RosterStatus,
  VideoStep,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import { sentencesDone } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft, VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { CircleUserRound, Info } from "@/ui/icons/lucide";
import {
  QUIZ_LABELS,
  RESULT_DRAWER_WIDTH,
  ROSTER_BADGES,
  SELF_RATING_BADGES,
} from "./videoLessonDetail.constants";

type Props = {
  student: { name: string; status: RosterStatus; quiz: QuizStanding };
  /** When the student last worked on it, already in words. */
  activity: string;
  lesson: VideoLessonDraft;
  steps: readonly VideoStep[];
  progress: VideoProgress | undefined;
  /** The words the student kept, already in words; absent when there are none. */
  savedWords?: string | undefined;
  /** Where the student's own page is, when there is one. */
  studentHref?: string;
  /** Stands in for the work while it is not known yet. */
  pending?: ReactNode;
  onClose: () => void;
};

/** What one student did, sentence by sentence. Their recordings are not here: they never leave the device. */
export function StudentResultDrawer({
  student,
  activity,
  lesson,
  steps,
  progress,
  savedWords,
  studentHref,
  pending,
  onClose,
}: Props) {
  const t = useTranslations("videoLessons.detail"),
    tSteps = useTranslations("videoLessons.steps"),
    tStatus = useTranslations("videoLessons.rosterStatus"),
    tRatings = useTranslations("videoStudy.shadowing.ratings");
  const quizLabel = QUIZ_LABELS[student.quiz];
  const total = lesson.keyCueIndexes.length;
  return (
    <Drawer
      isOpen
      onOpenChange={(open) => (open ? undefined : onClose())}
      label={student.name}
      width={RESULT_DRAWER_WIDTH}
    >
      <DrawerHeader title={student.name} onOpenChange={(open) => (open ? undefined : onClose())} />
      <div className="flex min-w-0 flex-col gap-5 px-4 pb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-fg-muted">
          <Badge variant={ROSTER_BADGES[student.status]} label={tStatus(student.status)} />
          <span>{activity}</span>
          {quizLabel ? <span>{t(quizLabel)}</span> : null}
        </div>
        {pending ?? (
          <>
            <dl className="grid grid-cols-3 gap-2">
              {steps.map((step) => (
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
                        <span className="shrink-0 font-mono text-xs text-fg-muted">
                          {formatMs(cue.startMs)}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
                        {spoken ? (
                          <span className="flex items-center gap-1.5">
                            <Badge
                              variant={SELF_RATING_BADGES[spoken.rating]}
                              label={tRatings(spoken.rating)}
                            />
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
            {savedWords ? (
              <p className="text-sm break-words">
                <span className="text-fg-muted">{t("result.savedWords")} </span>
                {savedWords}
              </p>
            ) : null}
            <p className="flex items-start gap-2 rounded-control bg-surface-sunken px-3 py-2 text-xs text-fg-muted">
              <Icon icon={Info} size="sm" />
              {t("result.audioNote")}
            </p>
          </>
        )}
        {studentHref ? (
          <span>
            <Button
              variant="secondary"
              size="sm"
              icon={<Icon icon={CircleUserRound} size="sm" />}
              label={t("result.toLearner")}
              href={studentHref}
            />
          </span>
        ) : null}
      </div>
    </Drawer>
  );
}
