"use client";
import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useMe } from "@/entities/auth/auth.queries";
import { QUIZ_STANDINGS as QUIZ } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { isAssignmentComplete } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import {
  VIDEO_ASSIGNMENT_CANCELLED,
  VIDEO_LESSON_ERROR_MESSAGES,
} from "@/entities/videoLessons/videoLessons.constants";
import {
  toLessonDraft,
  toLessonWords,
  toQuizStanding,
  toStep,
} from "@/entities/videoLessons/videoLessons.mappers";
import { useMyVideoAssignment } from "@/entities/videoLessons/videoLessons.queries";
import type { MyVideoAssignmentDto } from "@/entities/videoLessons/videoLessons.types";
import {
  progressWith,
  ratedWork,
  watchedWork,
  wordWork,
  writtenWork,
} from "@/entities/videoLessons/videoLessons.work";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { CancelledLesson } from "../CancelledLesson";
import { LessonWorkspace } from "../LessonWorkspace";
import { useLessonWork } from "./useLessonWork";

const HEADER_HEIGHT = 64;
const BODY_HEIGHT = 420;
const UNSAVED_STATUS = "warning";

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** A video lesson the student's class was given, kept by the server. */
export function LiveVideoAssignment({ assignmentId }: { assignmentId: string }) {
  const t = useTranslations("videoLessons.student"),
    tLive = useTranslations("videoLessons.live"),
    tRoot = useTranslations();
  const me = useMe(),
    assignment = useMyVideoAssignment(assignmentId);
  // Both also when an older copy is still cached: the teacher may have cancelled it since.
  const isCancelled = ApiError.is(assignment.error) && assignment.error.code === VIDEO_ASSIGNMENT_CANCELLED;
  const isGone = ApiError.is(assignment.error) && assignment.error.status === HTTP_STATUS.NOT_FOUND;
  if (isCancelled) return <CancelledLesson />;
  if (assignment.data && me.data && !isGone)
    return <Lesson key={assignmentId} assignment={assignment.data} learnerId={me.data.id} />;
  const error = assignment.error ?? me.error;
  if (!error)
    return (
      <div role="status" aria-label={tLive("loading")} className="flex flex-col gap-4">
        <Skeleton height={HEADER_HEIGHT} />
        <Skeleton height={BODY_HEIGHT} />
      </div>
    );
  if (ApiError.is(error) && error.status === HTTP_STATUS.NOT_FOUND)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toAssignments")} href={LEARNING_ROUTES.assignments} />}
      />
    );
  return (
    <ErrorState
      title={tLive("loadFailed")}
      description={getApiErrorMessage(error, tRoot, { codeMessages: VIDEO_LESSON_ERROR_MESSAGES })}
      retryLabel={tLive("retry")}
      onRetry={() => {
        void assignment.refetch();
        void me.refetch();
      }}
    />
  );
}

/** Before a lesson opens the server sends its words but not its sentences. */
const closedLesson = ({ title, words }: MyVideoAssignmentDto): VideoLessonDraft => ({
  videoId: "",
  title,
  channel: "",
  durationSeconds: 0,
  language: "",
  cues: [],
  translations: [],
  keyCueIndexes: [],
  vocabulary: toLessonWords(words),
  cueFlags: {},
  isStored: true,
});

function Lesson({ assignment, learnerId }: { assignment: MyVideoAssignmentDto; learnerId: string }) {
  const t = useTranslations("videoLessons.student"),
    showToast = useAppToast();
  const [now] = useState(() => new Date().toISOString());
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  const { pending, isStuck, add } = useLessonWork(assignment.id, learnerId, () =>
    showToast({ body: t("refused"), tone: TOAST_TONES.ERROR }),
  );
  const lesson = assignment.content ? toLessonDraft(assignment.content) : closedLesson(assignment);
  const steps = assignment.steps.map(toStep);
  const progress = progressWith(assignment, learnerId, pending);
  const { quiz, late } = assignment.progress;
  const standing = toQuizStanding(quiz?.state);
  const isStepsComplete = assignment.open && isAssignmentComplete({ steps }, lesson, progress);
  const isComplete = isStepsComplete && (standing === QUIZ.NONE || standing === QUIZ.HANDED_IN);

  return (
    <LessonWorkspace
      id={assignment.id}
      lesson={lesson}
      className={assignment.className}
      keySentenceCount={assignment.keySentenceCount}
      steps={steps}
      opensAt={assignment.opensAt}
      dueAt={assignment.dueAt}
      now={now}
      isOpen={assignment.open}
      progress={progress}
      outcome={{
        isStepsComplete,
        isComplete,
        isLate: isComplete && late,
        isQuizMissed: isStepsComplete && standing === QUIZ.MISSED,
      }}
      quiz={quiz && standing !== QUIZ.NONE ? { id: quiz.roundId, name: quiz.name } : undefined}
      notice={
        pending.length && (isStuck || !isOnline) ? (
          <div role="status">
            <Banner
              status={UNSAVED_STATUS}
              title={t(isOnline ? "unsaved" : "unsavedOffline", { count: pending.length })}
            />
          </div>
        ) : null
      }
      onWatched={(cueIndex) => {
        if (!progress.watchedCueIndexes.includes(cueIndex)) add(watchedWork(cueIndex));
      }}
      onRated={(cueIndex, rating) => {
        add(ratedWork(cueIndex, rating));
        return true;
      }}
      onWritten={(cueIndex, result) => {
        const work = writtenWork(cueIndex, result);
        if (work) add(work);
      }}
      onToggleWord={(wordId) => add(wordWork(wordId, !progress.savedWordIds.includes(wordId)))}
    />
  );
}
