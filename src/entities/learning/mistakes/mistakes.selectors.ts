import { isTextCorrect } from "@/entities/learning/examText/examText.games";
import { MISTAKE_ANSWER_KINDS as ANSWER, MISTAKE_QUESTION_KINDS as KIND } from "./mistakes.constants";
import type { Mistake, MistakeAnswer, MistakeGroup, MistakeQuestion } from "./mistakes.types";

/**
 * A page's entries by place, in the order the server sent them: by the latest place, or by
 * `originKey` when the list is narrowed to it.
 */
export function groupMistakes(entries: readonly Mistake[], originKey?: string): MistakeGroup[] {
  const groups = new Map<string, MistakeGroup>();
  for (const entry of entries) {
    const origin = entry.origins.find((item) => item.key === originKey) ?? entry.origins[0];
    if (!origin) continue;
    const group = groups.get(origin.key);
    if (group) group.entries.push(entry);
    else groups.set(origin.key, { origin, entries: [entry] });
  }
  return [...groups.values()];
}

/**
 * Grades a question of an own set, which its student marks themselves; exam questions are graded by
 * the server. For statements the option ids are the ones judged true. An essay is never right here.
 */
export function isMistakeAnswerRight(question: MistakeQuestion, answer: MistakeAnswer | null): boolean {
  if (!answer || question.kind === KIND.ESSAY) return false;
  if (question.kind === KIND.FILL_BLANK)
    return answer.kind === ANSWER.TEXT && question.accepted.some((item) => isTextCorrect(answer.text, item));
  if (answer.kind !== ANSWER.OPTIONS) return false;
  const correct = question.options.filter((option) => option.isCorrect).map((option) => option.id);
  const chosen = new Set(answer.optionIds);
  return chosen.size === correct.length && correct.every((id) => chosen.has(id));
}
