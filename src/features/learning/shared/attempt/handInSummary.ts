import { isAnswered, questionTypesOf, toRuntimeResponse } from "@/entities/examAttempts/examAttempts.paper";
import type { AttemptView } from "@/entities/examAttempts/examAttempts.types";

/** How many questions of a handed-in paper carry an answer, out of how many. */
export function answeredOf(view: AttemptView): { answered: number; total: number } {
  const types = questionTypesOf(view);
  const answered = view.answers.filter((answer) => {
    const type = types.get(answer.questionRevisionId);
    return (
      type !== undefined &&
      isAnswered(type, toRuntimeResponse(answer.questionRevisionId, type, answer.response))
    );
  }).length;
  return { answered, total: types.size };
}
