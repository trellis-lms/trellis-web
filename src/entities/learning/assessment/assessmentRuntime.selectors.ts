import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { participantReleaseProjection } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { deliverySnapshot, deliveryMaximum } from "./assessmentDelivery.selectors";
import { runtimeParticipant, runtimeOwnsAttempt, canRuntimeParticipate } from "./assessmentRuntime.preview";
import { ATTEMPT_STATES as S } from "./assessmentRuntime.constants";
import type { RuntimeActor } from "./assessmentRuntime.types";
import { optionsInOrder, questionsInOrder } from "./attemptOrder.selectors";

/** Explicit projection: keys, rubrics, grader reasons and other learners never enter this DTO. */
export function learnerDeliveries(model: InstructorModel, actor: RuntimeActor) {
  if (!actor.available) return [];
  return model.assessmentSessions.flatMap((session) => {
    const p = runtimeParticipant(session, actor),
      snapshot = deliverySnapshot(model, session);
    if (!p || !snapshot || (!session.publishedAt && session.state === SESSION_STATES.DRAFT)) return [];
    const history = model.assessmentAttempts
      .filter((a) => runtimeOwnsAttempt(a, session, actor))
      .map((attempt) => {
        const state = attempt.state ?? S.SUBMITTED;
        const released = participantReleaseProjection(model, session, {
          ...p,
          attemptId: attempt.id,
          invalidated: state === S.INVALIDATED || (p.invalidated && p.attemptId === attempt.id),
        });
        const maximum = deliveryMaximum(model, session);
        const active =
          (session.state === SESSION_STATES.OPEN || session.state === SESSION_STATES.SCHEDULED) &&
          state === S.ACTIVE &&
          canRuntimeParticipate(model, session, p, actor) &&
          (!attempt.expiresAt || Date.parse(actor.now) < Date.parse(attempt.expiresAt));
        return {
          id: attempt.id,
          revision: attempt.revision ?? 1,
          state:
            state === S.ACTIVE && attempt.expiresAt && Date.parse(actor.now) >= Date.parse(attempt.expiresAt)
              ? S.EXPIRED
              : state,
          startedAt: attempt.startedAt,
          expiresAt: attempt.expiresAt,
          submittedAt: attempt.submittedAt,
          leaveCount: attempt.integrityEvents?.length ?? 0,
          ...(attempt.submitKind ? { submitKind: attempt.submitKind } : {}),
          ...(attempt.receipt ? { receipt: attempt.receipt.id } : {}),
          ...(active
            ? {
                responses: attempt.answers.map((a) => ({
                  revisionId: a.revisionId,
                  selectedOptionIds: [...a.selectedOptionIds],
                  text: a.text,
                  ...(a.pairs ? { pairs: structuredClone(a.pairs) } : {}),
                  ...(a.orderedIds ? { orderedIds: [...a.orderedIds] } : {}),
                })),
                // The order stored at start: numbers, letters, the navigator and the hand-in review follow it.
                questions: questionsInOrder(
                  attempt,
                  snapshot.questionRevisionIds.map((revisionId) => ({ revisionId })),
                ).flatMap(({ revisionId: id }) => {
                  const payload = resolveQuestionRevision(model, id)?.revision.payload;
                  return payload
                    ? [
                        {
                          revisionId: id,
                          kind: payload.kind,
                          prompt: payload.prompt,
                          ...(payload.passage ? { passage: payload.passage } : {}),
                          ...(payload.matching
                            ? {
                                matching: {
                                  left: structuredClone(payload.matching.left),
                                  right: structuredClone(payload.matching.right),
                                },
                              }
                            : {}),
                          ...(payload.ordering
                            ? { ordering: { items: structuredClone(payload.ordering.items) } }
                            : {}),
                          options: optionsInOrder(attempt, id, payload.options).map((o) => ({
                            id: o.id,
                            text: o.text,
                          })),
                        },
                      ]
                    : [];
                }),
              }
            : {}),
          ...(released?.score !== undefined ? { score: released.score, maximum } : {}),
          ...(released?.responses ? { releasedResponses: released.responses } : {}),
          ...(released?.answers ? { answers: released.answers } : {}),
          ...(released?.explanations ? { explanations: released.explanations } : {}),
          ...(released?.outcomes ? { outcomes: released.outcomes } : {}),
        };
      });
    return [
      {
        id: session.id,
        assessmentId: session.assessmentId,
        revision: session.revision,
        name: session.settings.name,
        title: snapshot.title,
        classId: session.classId,
        className: model.teachingCohorts.find((c) => c.id === session.classId)?.name,
        teacherName: model.teachingCohorts.find((c) => c.id === (session.classId ?? p.cohortId))
          ?.instructorName,
        purpose: session.settings.purpose,
        questionCount: snapshot.questionRevisionIds.length,
        maximum: deliveryMaximum(model, session),
        mode: session.settings.mode,
        state: session.state,
        opensAt: session.settings.opensAt,
        publishedAt: session.publishedAt ?? "",
        closesAt: session.settings.closesAt,
        dueAt: session.settings.dueAt,
        lateSubmission: session.settings.lateSubmission,
        durationMinutes: session.settings.durationMinutes,
        maxAttempts: session.settings.maxAttempts,
        requireFullScreen: session.settings.requireFullScreen,
        autoSubmitAfterLeaves: session.settings.autoSubmitAfterLeaves,
        // The class clock the answers are judged on; the exam page counts real time forward from it.
        now: actor.now,
        restricted: p.restricted || p.invalidated,
        history,
      },
    ];
  });
}
export type LearnerDelivery = ReturnType<typeof learnerDeliveries>[number];
