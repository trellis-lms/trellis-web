"use client";
import { useCancelAssignment, useChangeAssignmentDue } from "@/entities/videoLessons/videoLessons.queries";
import type { VideoAssignmentDto } from "@/entities/videoLessons/videoLessons.types";
import { AssignmentActions } from "../detail/AssignmentActions";
import type { ChangeOutcome } from "../detail/assignmentChange.types";
import { useLessonErrorText } from "./useLessonErrorText";

/** The two changes of an assignment, sent to the server. */
export function LiveAssignmentActions({ assignment }: { assignment: VideoAssignmentDto }) {
  const errorText = useLessonErrorText();
  const change = useChangeAssignmentDue(),
    cancel = useCancelAssignment();
  const outcomeOf = (sent: Promise<unknown>): Promise<ChangeOutcome> =>
    sent.then(
      () => ({ ok: true }),
      (error: unknown) => ({ ok: false, reason: errorText(error) }),
    );

  return (
    <AssignmentActions
      title={assignment.title}
      opensAt={assignment.opensAt}
      dueAt={assignment.dueAt}
      started={assignment.started}
      students={assignment.students}
      onChangeDue={(dueAt) => outcomeOf(change.mutateAsync({ id: assignment.id, dueAt }))}
      onCancel={() => outcomeOf(cancel.mutateAsync(assignment.id))}
    />
  );
}
