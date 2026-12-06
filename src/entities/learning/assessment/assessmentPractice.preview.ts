import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { RuntimeActor } from "./assessmentRuntime.types";
import { ASSESSMENT_SOURCE_KINDS } from "./assessmentDefinition.constants";
import {
  participantResult,
  allowedDisclosures,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
export function releasePracticeResult(
  model: InstructorModel,
  sessionId: string,
  actor: RuntimeActor,
): InstructorModel {
  const session = model.assessmentSessions.find(
    (s) =>
      s.id === sessionId &&
      (s.source.kind === ASSESSMENT_SOURCE_KINDS.PACK ||
        s.source.kind === ASSESSMENT_SOURCE_KINDS.PERSONAL ||
        (s.source.kind === ASSESSMENT_SOURCE_KINDS.WORKBOOK && Boolean(s.source.practiceOwnerId))),
  );
  const participant = session?.participants.find((p) => p.userId === actor.userId);
  const result = session && participant && participantResult(model, session, participant);
  if (
    !session ||
    !participant ||
    !result ||
    result.pending ||
    session.releases.some(
      (r) =>
        r.signature === result.signature &&
        r.learnerId === participant.learnerId &&
        r.policyRevision === session.policyRevision,
    )
  )
    return model;
  return {
    ...model,
    assessmentSessions: model.assessmentSessions.map((s) =>
      s === session
        ? {
            ...s,
            revision: s.revision + 1,
            releases: [
              ...s.releases,
              {
                learnerId: participant.learnerId,
                signature: result.signature,
                attemptId: result.attempt.id,
                gradeRefs: result.gradeRefs,
                policyRevision: session.policyRevision,
                channels: allowedDisclosures(model, session, participant),
                at: actor.now,
              },
            ],
          }
        : s,
    ),
  };
}
