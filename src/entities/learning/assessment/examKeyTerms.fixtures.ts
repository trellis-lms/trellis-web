import type { InstructorActor, InstructorModel } from "@/entities/instructor/model/instructor.types";
import { KEY_TERM_ACTIONS } from "./examKeyTerms.constants";
import { applyKeyTermCommand } from "./examKeyTerms.preview";
import type { KeyTermDraft } from "./examKeyTerms.types";

/** The key terms of the sample "Web fundamentals" exam; the sample student has already added them. */
export const WEB_KEY_TERMS: readonly KeyTermDraft[] = [
  {
    word: "element",
    meaning: "phần tử (trong HTML)",
    partOfSpeech: "noun",
    example: "A paragraph is an element that starts with a p tag.",
  },
  {
    word: "attribute",
    meaning: "thuộc tính",
    partOfSpeech: "noun",
    example: "The alt attribute describes an image for people who cannot see it.",
  },
  {
    word: "selector",
    meaning: "bộ chọn (trong CSS)",
    partOfSpeech: "noun",
    example: "This selector matches every link inside the menu.",
  },
  {
    word: "stylesheet",
    meaning: "bảng định kiểu",
    partOfSpeech: "noun",
    example: "Put the colours in one stylesheet so every page looks the same.",
  },
  {
    word: "query",
    meaning: "truy vấn",
    partOfSpeech: "noun",
    example: "The query returns the ten newest orders.",
  },
  {
    word: "responsive",
    meaning: "thích ứng với màn hình",
    partOfSpeech: "adj",
    example: "A responsive layout fits both a phone and a laptop.",
  },
  {
    word: "validate",
    meaning: "kiểm tra tính hợp lệ",
    partOfSpeech: "verb",
    example: "The form should validate the email before it is sent.",
  },
  { word: "schema", meaning: "lược đồ cơ sở dữ liệu", partOfSpeech: "noun", example: "" },
];

/**
 * The key terms of the sample "English writing" exam, not added by the sample student yet. "deadlines"
 * shares its base form with a card she already has, so adding them shows the join.
 */
export const WRITING_KEY_TERMS: readonly KeyTermDraft[] = [
  {
    word: "request",
    meaning: "lời đề nghị, yêu cầu",
    partOfSpeech: "noun",
    example: "Could you pass me the pen, please? is a polite request.",
  },
  {
    word: "polite",
    meaning: "lịch sự",
    partOfSpeech: "adj",
    example: "A polite email starts with a greeting.",
  },
  {
    word: "outline",
    meaning: "dàn ý",
    partOfSpeech: "noun",
    example: "Write a short outline before you start the first sentence.",
  },
  {
    word: "revise",
    meaning: "chỉnh sửa, xem lại",
    partOfSpeech: "verb",
    example: "I revise my writing once when it is finished.",
  },
  {
    word: "concise",
    meaning: "ngắn gọn, súc tích",
    partOfSpeech: "adj",
    example: "A concise answer says the main idea in one sentence.",
  },
  {
    word: "deadlines",
    meaning: "hạn chót",
    partOfSpeech: "noun",
    example: "Short plans help me meet my deadlines.",
  },
  { word: "linking word", meaning: "từ nối", partOfSpeech: null, example: "" },
];

/** Gives an exam its key terms through the teacher's own command, so the sample matches what the screen writes. */
export function withKeyTerms(
  model: InstructorModel,
  assessmentId: string,
  terms: readonly KeyTermDraft[],
  actor: InstructorActor,
): InstructorModel {
  return terms.reduce((current, term) => {
    const result = applyKeyTermCommand(current, { kind: KEY_TERM_ACTIONS.ADD, assessmentId, term }, actor);
    if (!result.ok) throw new Error(`Sample key term failed: ${result.error}`);
    return result.model;
  }, model);
}
