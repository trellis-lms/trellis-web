import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { deliverySnapshot } from "./assessmentDelivery.selectors";
import { chooseAttemptOrder, type AttemptOrder, type OrderQuestion } from "./attemptOrder.selectors";

/**
 * The order stored on a new attempt, from the round's settings and the pinned paper. The settings
 * are read now: a change made later only reaches attempts that start afterwards.
 */
export function attemptOrderFor(
  model: InstructorModel,
  session: AssessmentSession,
  attemptId: string,
): Required<AttemptOrder> {
  const { shuffleQuestions, shuffleOptions, groupOrder } = session.settings.delivery;
  const questions = (deliverySnapshot(model, session)?.questionRevisionIds ?? []).flatMap((revisionId) => {
    const payload = resolveQuestionRevision(model, revisionId)?.revision.payload;
    return payload
      ? [
          {
            revisionId,
            kind: payload.kind,
            groupId: payload.groupId,
            skill: payload.skill,
            optionIds: payload.options.map((o) => o.id),
          } satisfies OrderQuestion,
        ]
      : [];
  });
  return chooseAttemptOrder(attemptId, { shuffleQuestions, shuffleOptions, groupOrder }, questions);
}
