import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { GradingSubmission } from "@/entities/instructor/grading/grading.types";
import { REVISION_LIMITS, REVISION_STATES } from "./revision.types";
/** Validate the entire immutable parent graph before allowing a child into grading or results. */
export function revisionRoot(
  model: InstructorModel,
  submission: GradingSubmission,
): GradingSubmission | null {
  let current = submission;
  const seen = new Set<string>();
  while (current.revisionInfo) {
    if (seen.has(current.id) || seen.size >= REVISION_LIMITS.VERSIONS) return null;
    seen.add(current.id);
    const info = current.revisionInfo,
      parent = model.gradingSubmissions.find((s) => s.id === info.parentId);
    const request = parent?.revisionRequests?.find(
      (r) => r.id === info.requestId && r.childId === current.id,
    );
    if (
      !parent ||
      !request ||
      parent.learnerUserId !== current.learnerUserId ||
      parent.sessionId !== current.sessionId ||
      parent.cohortId !== current.cohortId ||
      parent.rubricId !== current.rubricId ||
      parent.assessmentId !== current.assessmentId ||
      parent.questionRevisionId !== current.questionRevisionId ||
      JSON.stringify(parent.source) !== JSON.stringify(current.source) ||
      info.authorId !== (current.actorId ?? current.learnerUserId) ||
      parent.actorId !== current.actorId ||
      info.number !== (parent.revisionInfo?.number ?? 1) + 1 ||
      info.rootId !== (parent.revisionInfo?.rootId ?? parent.id)
    )
      return null;
    current = parent;
  }
  return current;
}
export function latestSubmitted(model: InstructorModel, rootId: string) {
  const root = model.gradingSubmissions.find((s) => s.id === rootId);
  if (!root) return undefined;
  return model.gradingSubmissions
    .filter(
      (s) =>
        s.id === rootId ||
        (s.revisionInfo?.rootId === rootId &&
          s.revisionInfo.state === REVISION_STATES.SUBMITTED &&
          revisionRoot(model, s)?.id === rootId),
    )
    .sort((a, b) => (b.revisionInfo?.number ?? 1) - (a.revisionInfo?.number ?? 1))[0];
}
export function releasedGrade(model: InstructorModel, submissionId: string) {
  const submission = model.gradingSubmissions.find((s) => s.id === submissionId);
  if (!submission) return null;
  const session = model.assessmentSessions.find((s) => s.id === submission.sessionId);
  const participant = session?.participants.find((p) => p.userId === submission.learnerUserId);
  if (
    !session ||
    !participant ||
    participant.invalidated ||
    participant.restricted ||
    session.state === "cancelled"
  )
    return null;
  const root = revisionRoot(model, submission);
  if (!root) return null;
  const release = session.releases.findLast(
    (r) =>
      r.learnerId === participant.learnerId &&
      r.policyRevision === session.policyRevision &&
      r.channels.responses &&
      r.channels.score &&
      r.gradeRefs?.[root.id]?.submissionId === submission.id,
  );
  const ref = release?.gradeRefs?.[root.id],
    grade = submission.grades.find((g) => g.id === ref?.gradeId);
  return release && grade ? { grade, release, session, participant, root } : null;
}
export function plainTextComparison(before: string, after: string) {
  let start = 0,
    end = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  while (
    end < before.length - start &&
    end < after.length - start &&
    before[before.length - end - 1] === after[after.length - end - 1]
  )
    end++;
  return {
    prefix: before.slice(0, start),
    removed: before.slice(start, before.length - end),
    added: after.slice(start, after.length - end),
    suffix: end ? before.slice(before.length - end) : "",
  };
}
