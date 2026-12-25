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
 * moved; a new or edited one takes a fresh id, so only its own progress starts over.
 */
export function identifyContents(
  contents: readonly string[],
  previous: readonly SelfStudyQuestion[],
  mintId: (index: number) => string,
): SelfStudyQuestion[] {
  const free = [...previous];
  return contents.map((content, index) => {
    const at = free.findIndex((item) => item.content === content);
    const kept = at < 0 ? undefined : free.splice(at, 1)[0];
    return { id: kept?.id ?? mintId(index), content };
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
