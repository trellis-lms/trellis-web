import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import { QUESTION_KINDS as Q } from "@/entities/learning/studio/studio.constants";
import { LIVE_LIMITS, LIVE_QUESTION_KINDS as K, LIVE_TRUTH_OPTIONS as T } from "./liveChallenge.constants";
import type { SampleQuestion } from "./liveChallenge.sample";

/** Only what one tap can answer: written answers and groups of statements are left out. */
function playable(payload: QuestionPayload): SampleQuestion | null {
  const { prompt, options, correctOptionId } = payload;
  if (payload.statementGroup) return null;
  if (payload.kind === Q.TRUE_FALSE)
    return {
      kind: K.TRUE_FALSE,
      prompt,
      options: options.length === 2 ? options : [T.TRUE, T.FALSE].map((id) => ({ id, text: id })),
      correct: [correctOptionId],
    };
  if (payload.kind === Q.SINGLE_CHOICE)
    return { kind: K.SINGLE, prompt, options, correct: [correctOptionId] };
  if (payload.kind === Q.MULTI_CHOICE)
    return { kind: K.MULTIPLE, prompt, options, correct: payload.correctOptionIds ?? [correctOptionId] };
  return null;
}

/** The questions of an exam's latest paper that a live room can ask, and how many it cannot. */
export function liveQuestionsOf(model: InstructorModel, assessmentId: string) {
  const ids =
    model.standaloneAssessments.find((exam) => exam.id === assessmentId)?.revisions.at(-1)
      ?.questionRevisionIds ?? [];
  const questions = ids
    .flatMap((id) => {
      const payload = resolveQuestionRevision(model, id)?.revision.payload;
      return (payload && playable(payload)) ?? [];
    })
    .slice(0, LIVE_LIMITS.MAX_QUESTIONS);
  return { questions, skippedCount: ids.length - questions.length };
}
