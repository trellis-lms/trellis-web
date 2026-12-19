import { classroomMember } from "../classroom/classroom.access";
import type { PackSources } from "../studyPacks/studyPack.types";
import { workbookView } from "../workbooks/workbook.selectors";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { participantReleaseProjection } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { deliverySnapshot, deliveryMaximum } from "./assessmentDelivery.selectors";
import { runtimeParticipant, runtimeOwnsAttempt, canRuntimeParticipate } from "./assessmentRuntime.preview";
import { ATTEMPT_STATES as S } from "./assessmentRuntime.constants";
import type { RuntimeActor } from "./assessmentRuntime.types";

/** Explicit projection: keys, rubrics, grader reasons and other learners never enter this DTO. */
export function learnerDeliveries(
  model: InstructorModel,
  baseActor: RuntimeActor,
  workbookNow?: string,
  sources?: PackSources,
) {
  if (!baseActor.available) return [];
  return model.assessmentSessions.flatMap((session) => {
    if (session.source.kind === "classroom") {
      const source = session.source;
      const room = source.parentSessionId && classroomMember(model, source.parentSessionId, baseActor);
      if (
        !room ||
        !room.data.joinedIds.includes(baseActor.userId) ||
        !room.data.rounds.some((r) => r.id === source.roundId && r.sessionId === session.id)
      )
        return [];
    }
    const actor =
      (session.source.kind === "workbook" || session.source.kind === "classroom") && workbookNow
        ? { ...baseActor, now: workbookNow }
        : baseActor;
    const p = runtimeParticipant(session, actor),
      snapshot = deliverySnapshot(model, session);
    if (!p || !snapshot || (!session.publishedAt && session.state === SESSION_STATES.DRAFT)) return [];
    const history = model.assessmentAttempts
      .filter((a) => runtimeOwnsAttempt(a, session, actor))
      .map((attempt) => {
        const state = attempt.state ?? S.SUBMITTED;
        const released =
          (session.source.kind !== "studyPack" &&
            session.source.kind !== "personalPractice" &&
            !(session.source.kind === "workbook" && session.source.practiceOwnerId)) ||
          canRuntimeParticipate(model, session, p, actor)
            ? participantReleaseProjection(model, session, {
                ...p,
                attemptId: attempt.id,
                invalidated: state === S.INVALIDATED || (p.invalidated && p.attemptId === attempt.id),
              })
            : null;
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
          ...(attempt.receipt ? { receipt: attempt.receipt.id } : {}),
          ...(active
            ? {
                responses: attempt.answers.map((a) => ({
                  revisionId: a.revisionId,
                  selectedOptionIds: [...a.selectedOptionIds],
                  text: a.text,
                  ...(a.pairs ? { pairs: structuredClone(a.pairs) } : {}),
                  ...(a.orderedIds ? { orderedIds: [...a.orderedIds] } : {}),
                  ...(actor.personalization && a.confidence ? { confidence: a.confidence } : {}),
                })),
                questions: snapshot.questionRevisionIds.flatMap((id) => {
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
                          options: payload.options.map((o) => ({ id: o.id, text: o.text })),
                        },
                      ]
                    : [];
                }),
              }
            : {}),
          ...(attempt.workbook ? { workbook: structuredClone(attempt.workbook) } : {}),
          ...(released?.score !== undefined ? { score: released.score, maximum } : {}),
          ...(released?.responses ? { releasedResponses: released.responses } : {}),
          ...(released?.answers ? { answers: released.answers } : {}),
          ...(released?.explanations ? { explanations: released.explanations } : {}),
          ...(released?.outcomes ? { outcomes: released.outcomes } : {}),
        };
      });
    return [
      {
        workbook:
          session.source.kind === "workbook"
            ? workbookView(
                model,
                session.source.workbookId,
                session.source.revisionId,
                session.source.practiceOwnerId !== undefined ||
                  Boolean(participantReleaseProjection(model, session, p)?.explanations),
                sources,
              )
            : undefined,
        personalPractice:
          session.source.kind === "classroom" ||
          session.source.kind === "studyPack" ||
          session.source.kind === "personalPractice" ||
          (session.source.kind === "workbook" && Boolean(session.source.practiceOwnerId)),
        confidenceAllowed:
          actor.personalization === true &&
          (session.source.kind === "studyPack" || session.source.kind === "personalPractice"),
        pack:
          session.source.kind === "studyPack"
            ? {
                packId: session.source.packId,
                revisionId: session.source.revisionId,
                sample: session.source.sample,
              }
            : undefined,
        id: session.id,
        sourceKind: session.source.kind,
        revision: session.revision,
        name: session.settings.name,
        title: snapshot.title,
        classId: session.classId,
        className: model.teachingCohorts.find((c) => c.id === session.classId)?.name,
        mode: session.settings.mode,
        state: session.state,
        opensAt: session.settings.opensAt,
        closesAt: session.settings.closesAt,
        dueAt: session.settings.dueAt,
        lateSubmission: session.settings.lateSubmission,
        durationMinutes: session.settings.durationMinutes,
        maxAttempts: session.settings.maxAttempts,
        restricted: p.restricted || p.invalidated,
        history,
      },
    ];
  });
}
export type LearnerDelivery = ReturnType<typeof learnerDeliveries>[number];
