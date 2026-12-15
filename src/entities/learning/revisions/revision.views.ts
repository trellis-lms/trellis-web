import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { RuntimeActor } from "../assessment/assessmentRuntime.types";
import { revisionRoot, releasedGrade, plainTextComparison } from "./revision.selectors";
import { REVISION_STATES } from "./revision.types";
/** Explicit learner projection: private grading notes and unreleased scores never cross this boundary. */
export function learnerRevisionViews(model: InstructorModel, actor: RuntimeActor) {
  if (!actor.available) return [];
  return model.gradingSubmissions.flatMap((s) => {
    if (
      (s.learnerUserId !== actor.userId && s.learnerUserId !== actor.institutionalLearnerId) ||
      s.actorId !== actor.userId ||
      !revisionRoot(model, s)
    )
      return [];
    const session = model.assessmentSessions.find((v) => v.id === s.sessionId),
      participant = session?.participants.find((p) => p.userId === s.learnerUserId);
    if (
      !session ||
      !participant ||
      participant.invalidated ||
      participant.restricted ||
      session?.state === "cancelled"
    )
      return [];
    const released = releasedGrade(model, s.id);
    const parent = s.revisionInfo && model.gradingSubmissions.find((p) => p.id === s.revisionInfo?.parentId);
    const request = parent?.revisionRequests?.find((r) => r.id === s.revisionInfo?.requestId);
    const root = revisionRoot(model, s);
    return [
      {
        id: s.id,
        revision: s.revision,
        title: session.settings.name,
        questionRevisionId: s.questionRevisionId,
        number: s.revisionInfo?.number ?? 1,
        submittedAt: s.submittedAt,
        response: s.response,
        state: s.revisionInfo?.state ?? REVISION_STATES.SUBMITTED,
        changeNote: s.revisionInfo?.changeNote ?? "",
        addressedTaskIds: s.revisionInfo?.addressedTaskIds ?? [],
        comparison: parent ? plainTextComparison(parent.response, s.response) : undefined,
        deadline: request?.deadline,
        tasks: request?.tasks ?? [],
        taskEvents:
          root?.taskEvents
            ?.filter((e) => e.submissionId === s.id)
            .map((e) => ({ taskId: e.taskId, state: e.state, note: e.note })) ?? [],
        feedback: released
          ? {
              gradeId: released.grade.id,
              feedback: released.grade.feedback,
              scores: { ...released.grade.scores },
              tasks: structuredClone(released.grade.tasks ?? []),
              rubric: structuredClone(model.gradingRubrics.find((r) => r.id === released.grade.rubricId)),
              requests: (s.revisionRequests ?? [])
                .filter((r) => r.gradeId === released.grade.id)
                .map((r) => ({ id: r.id, deadline: r.deadline, reason: r.reason, childId: r.childId })),
            }
          : undefined,
      },
    ];
  });
}
export type LearnerRevisionView = ReturnType<typeof learnerRevisionViews>[number];
