"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import dynamic from "next/dynamic";
import { useState } from "react";
import { toLessonDraft } from "@/entities/videoLessons/videoLessons.mappers";
import { useAssignmentsOfLesson, useVideoLesson } from "@/entities/videoLessons/videoLessons.queries";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LessonPage } from "../detail/LessonPage";
import { LessonQueryState } from "./LessonQueryState";
import { LiveAssignmentReport } from "./LiveAssignmentReport";

// Loaded on its own so pages that never need it stay light.
const LiveAssignDialog = dynamic(
  () => import("./LiveAssignDialog").then((module) => module.LiveAssignDialog),
  { loading: () => null },
);

type Props = {
  lessonId: string;
  /** Straight from saving: the teacher asked to assign, so the dialog is already open. */
  opensAssign: boolean;
};

/** One lesson of the server: how the class is doing with it and what it is made of. */
export function LiveLessonDetail({ lessonId, opensAssign }: Props) {
  const router = useRouter();
  const isClassesOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  const lesson = useVideoLesson(lessonId),
    assignments = useAssignmentsOfLesson(lessonId);
  const [assigning, setAssigning] = useState(opensAssign),
    [pickedId, setPickedId] = useState<string | null>(null);
  const content = lesson.data?.saved ?? lesson.data?.draft;
  if (!lesson.data || !content || !assignments.data)
    return (
      <LessonQueryState
        error={lesson.error ?? assignments.error}
        onRetry={() => {
          void lesson.refetch();
          void assignments.refetch();
        }}
      />
    );
  const { id, saved, draft, updatedAt } = lesson.data;
  // A cancelled assignment stays in the picker but is not what the page opens on.
  const current =
    assignments.data.find((item) => item.id === pickedId) ??
    assignments.data.find((item) => !item.cancelledAt) ??
    assignments.data[0];
  const header = {
    ...toLessonDraft(content),
    id,
    updatedAt,
    isDraft: !saved,
    hasUnsavedEdits: draft !== undefined,
  };

  return (
    <>
      <LessonPage
        lesson={header}
        onAssign={() => setAssigning(true)}
        report={
          current ? (
            <LiveAssignmentReport
              // A new assignment starts with its drawer and dialog closed.
              key={current.id}
              assignment={current}
              assignments={assignments.data}
              onPick={setPickedId}
            />
          ) : null
        }
      />
      {assigning && saved && isClassesOpen ? (
        <LiveAssignDialog
          lessonId={id}
          title={header.title}
          keySentenceCount={header.keyCueIndexes.length}
          onClose={() => {
            setAssigning(false);
            // Otherwise a reload would open the dialog again.
            if (opensAssign) router.replace(STUDIO_ROUTES.studioVideoLesson(id));
          }}
        />
      ) : null}
    </>
  );
}
