import { normalizeExamText } from "@/entities/learning/examText/examText.normalize";
import type { ExamQuestion } from "@/entities/learning/examText/examText.types";
import type { SelfStudyQuestion } from "./selfStudy.types";

/** What makes a question itself: its number, points and explanation may change without resetting it. */
export const contentOf = (question: ExamQuestion) =>
  JSON.stringify([
    question.prompt,
    question.choices.map((choice) => [choice.text, choice.isCorrect]),
    question.answer,
  ]);

/**
 * Ids for question contents, in their order. A content left as it was keeps its id wherever it
 * moved; a new or edited one takes a fresh id, so only its own progress starts over. Contents saved
 * before text was normalised still match, and are handed back as saved so the server sees no change.
 */
export function identifyContents(
  contents: readonly string[],
  previous: readonly SelfStudyQuestion[],
  mintId: (index: number) => string,
): SelfStudyQuestion[] {
  const free = previous.map((item) => ({ item, normalized: normalizeExamText(item.content) }));
  return contents.map((content, index) => {
    const wanted = normalizeExamText(content);
    const at = free.findIndex((candidate) => candidate.normalized === wanted);
    const kept = at < 0 ? undefined : free.splice(at, 1)[0]?.item;
    return { id: kept?.id ?? mintId(index), content: kept?.content ?? content };
  });
}

/** The questions of a text with their ids, in the text's order. */
export function identifyQuestions(
  questions: readonly ExamQuestion[],
  previous: readonly SelfStudyQuestion[],
  mintId: (index: number) => string,
): (SelfStudyQuestion & { prompt: string })[] {
  const identified = identifyContents(questions.map(contentOf), previous, mintId);
  return questions.flatMap((question, index) => {
    const item = identified[index];
    return item ? [{ ...item, prompt: question.prompt }] : [];
  });
}
