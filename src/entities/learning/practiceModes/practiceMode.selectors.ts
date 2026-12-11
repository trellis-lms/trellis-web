import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { PrepSource } from "../personalization/examPrep.types";
import { prepEvidence, questionEvidence } from "../personalization/examPrep.evidence";
import { originItems } from "../personalization/examPrep.sources";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { ATTEMPT_STATES, SESSION_ASSISTANCE } from "../assessment/assessmentRuntime.constants";
import { personalPracticeAllowed } from "../personalization/examPrep.access";
import { PREP_LIMITS } from "../personalization/examPrep.constants";
import { PRACTICE_MODES as M, PRACTICE_MILESTONES as A } from "./practiceMode.constants";
import type { PracticeModeInput, PracticeMode, PracticeMilestone } from "./practiceMode.types";
export function modeItems(
  model: InstructorModel,
  source: PrepSource,
  mode: PracticeMode,
  input: PracticeModeInput,
) {
  if (source.kind === "bank" && !model.questionBanks.some((b) => b.id === source.bankId && !b.archived))
    return [];
  const refs = originItems(model, source, input.actor) ?? [],
    evidence = prepEvidence({ content: model, learning: input.learning }, input.actor);
  return refs
    .flatMap((ref) => {
      if (ref.kind !== "question") return [];
      const entry = resolveQuestionRevision(model, ref.revisionId);
      if (!entry || entry.revision.payload.kind === QUESTION_KINDS.ESSAY) return [];
      const info = questionEvidence(evidence, ref.revisionId);
      return mode !== M.RECOVERY || (info.lastWrong && !info.delayed)
        ? [
            {
              revisionId: ref.revisionId,
              wrongAt: info.lastWrong?.at,
              lastAt: info.last?.at,
              title: entry.revision.payload.prompt,
            },
          ]
        : [];
    })
    .sort((a, b) =>
      mode === M.RECOVERY
        ? (a.wrongAt ?? "").localeCompare(b.wrongAt ?? "")
        : (a.lastAt ?? "").localeCompare(b.lastAt ?? ""),
    );
}
export function practiceMilestonesFor(model: InstructorModel, attemptId: string, input: PracticeModeInput) {
  const attempt = model.assessmentAttempts.find(
      (a) => a.id === attemptId && a.actorId === input.actor.userId && a.state === ATTEMPT_STATES.SUBMITTED,
    ),
    session = model.assessmentSessions.find((s) => s.id === attempt?.sessionId);
  if (
    !attempt ||
    !session?.practiceGame ||
    session.source.kind !== "personalPractice" ||
    !personalPracticeAllowed(model, session.source, input.actor) ||
    session.settings.assistance !== SESSION_ASSISTANCE.DISABLED
  )
    return [];
  const evidence = prepEvidence({ content: model, learning: input.learning }, input.actor),
    current = evidence.filter((e) => e.attemptId === attemptId),
    ids = session.source.questionRevisionIds;
  const allCorrect = current.length === ids.length && current.every((e) => e.correct),
    prior = evidence.some(
      (e) =>
        e.attemptId !== attemptId &&
        Date.parse(e.at) <= Date.parse(attempt.startedAt ?? "") &&
        ids.includes(e.revisionId),
    );
  const result: PracticeMilestone["kind"][] = [];
  if (session.practiceGame.mode !== M.RECOVERY && allCorrect && !prior) result.push(A.INDEPENDENT);
  if (
    session.practiceGame.mode === M.RECOVERY &&
    current.some(
      (e) =>
        questionEvidence(
          evidence.filter((item) => Date.parse(item.at) <= Date.parse(attempt.submittedAt ?? "")),
          e.revisionId,
        ).delayed?.attemptId === attemptId,
    )
  )
    result.push(A.DELAYED);
  return result;
}
export function recoveryIsDelayed(items: ReturnType<typeof modeItems>, now: string) {
  return (
    items.length > 0 &&
    items.every(
      (i) =>
        i.wrongAt &&
        Date.parse(now) - Date.parse(i.wrongAt) >= PREP_LIMITS.DELAY_HOURS * 60 * PREP_LIMITS.MINUTE_MS,
    )
  );
}
