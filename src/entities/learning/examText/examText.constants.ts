import type { ExamKeywordLocale } from "./examText.types";
/** Question types the exam text format can express; each value is also an i18n key segment. */
export const EXAM_QUESTION_TYPES = {
  SINGLE: "single",
  MULTIPLE: "multiple",
  TRUE_FALSE: "trueFalse",
  FILL_BLANK: "fillBlank",
  ESSAY: "essay",
} as const;

/** Problems the parser reports; each value is also an i18n key segment. */
/** Bytes a text file does not hold; their presence means the upload is not text. */
// Matching control characters is the point here.
// eslint-disable-next-line no-control-regex
export const EXAM_BINARY_CONTENT = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD]/;

export const EXAM_ISSUES = {
  NO_CORRECT: "noCorrect",
  NO_ANSWER: "noAnswer",
  FEW_CHOICES: "fewChoices",
  DUPLICATE_LETTER: "duplicateLetter",
  EMPTY_CHOICE: "emptyChoice",
  EMPTY_PROMPT: "emptyPrompt",
  MIXED_CHOICES: "mixedChoices",
  STRAY_LINE: "strayLine",
  ESSAY_MIXED: "essayMixed",
  BAD_POINTS: "badPoints",
} as const;

/** How a line is coloured in the editor. */
export const EXAM_TOKEN_TONES = {
  SECTION: "section",
  QUESTION: "question",
  POINTS: "points",
  CORRECT: "correct",
  LETTER: "letter",
  KEYWORD: "keyword",
  PLAIN: "plain",
} as const;

/**
 * The keywords of each locale. The parser accepts every set, so a teacher can paste an exam written
 * in any of them; new text written by the app uses the set of the question it is editing.
 */
/** The keyword set the editor writes for a UI locale; Vietnamese when there is none. */
export const examKeywordLocale = (locale: string): ExamKeywordLocale =>
  locale in EXAM_KEYWORD_SETS ? (locale as ExamKeywordLocale) : "vi";

export const EXAM_KEYWORD_SETS = {
  vi: { section: "Phần", question: "Câu", answer: "Đáp án", explanation: "Lời giải", essay: "Tự luận" },
  en: { section: "Part", question: "Question", answer: "Answer", explanation: "Explanation", essay: "Essay" },
  zh: { section: "部分", question: "题", answer: "答案", explanation: "解析", essay: "论述" },
} as const;

/** Extra spellings teachers use, accepted on read only. */
export const EXAM_KEYWORD_ALIASES = { explanation: ["Giải thích"], essay: ["论述题"] } as const;

export const EXAM_CORRECT_MARK = "*";
/** Choices are written indented under their question; the parser ignores the indent. */
export const EXAM_CHOICE_INDENT = "    ";
export const EXAM_CHOICE_LETTERS = ["A", "B", "C", "D", "E", "F"] as const;
export const EXAM_STATEMENT_LETTERS = ["a", "b", "c", "d", "e", "f"] as const;
export const EXAM_MIN_CHOICES = 2;
export const EXAM_DEFAULT_POINTS = 1;
/** What one question may be worth; the backend refuses anything outside. */
export const EXAM_POINT_RANGE = { MIN: 0.01, MAX: 100 } as const;
/** Points are kept to two decimals so an even split of 10 over 3 questions stays readable. */
export const EXAM_POINT_DECIMALS = 2;
/**
 * Pasted pictures are shrunk before they are kept: a phone photo of a worksheet is several
 * megabytes, and a picture on an exam paper never needs more than this edge.
 */
export const EXAM_IMAGE = {
  ACCEPT: "image/png,image/jpeg,image/webp,image/gif",
  TYPE_PREFIX: "image/",
  /** Larger than any screenshot or photo a teacher means to paste; past it the file is refused unread. */
  MAX_INPUT_BYTES: 15_000_000,
  MAX_EDGE: 1280,
  OUTPUT_TYPE: "image/webp",
  OUTPUT_QUALITY: 0.82,
} as const;

export const EXAM_UPLOAD = {
  ACCEPT: ".txt,.docx,text/plain",
  TEXT_EXTENSION: ".txt",
  MAX_BYTES: 1_000_000,
} as const;

/** Why a question cannot go into the question bank; each value is also an i18n key segment. */
export const EXAM_BANK_ISSUES = {
  UNSUPPORTED: "unsupported",
  INVALID: "invalid",
} as const;
/** The save-time failure that is not a backend error: some questions cannot be stored yet. */
export const EXAM_SAVE_ERRORS = { QUESTIONS: "examQuestions" } as const;
/** Prefix of the idempotency key that tags the bank questions created from one builder session. */
export const EXAM_CREATION_KEY_PREFIX = "exam-text";

/**
 * The formula palette: what each button shows (`sample`) and what it types (`insert`), with the caret
 * left `caretBack` characters from the end so the teacher types straight into the first gap.
 */
export const EXAM_FORMULA_PALETTE = [
  { key: "fraction", sample: "$\\frac{a}{b}$", insert: "$\\frac{}{}$", caretBack: 4 },
  { key: "root", sample: "$\\sqrt{x}$", insert: "$\\sqrt{}$", caretBack: 2 },
  { key: "nthRoot", sample: "$\\sqrt[n]{x}$", insert: "$\\sqrt[]{}$", caretBack: 4 },
  { key: "power", sample: "$x^{2}$", insert: "$^{}$", caretBack: 2 },
  { key: "index", sample: "$x_{1}$", insert: "$_{}$", caretBack: 2 },
  { key: "integral", sample: "$\\int_{a}^{b}$", insert: "$\\int_{}^{} \\, dx$", caretBack: 12 },
  { key: "sum", sample: "$\\sum_{i=1}^{n}$", insert: "$\\sum_{i=1}^{n} $", caretBack: 1 },
  { key: "limit", sample: "$\\lim_{x \\to 0}$", insert: "$\\lim_{x \\to } $", caretBack: 3 },
  { key: "vector", sample: "$\\vec{v}$", insert: "$\\vec{}$", caretBack: 2 },
  { key: "degree", sample: "$30^\\circ$", insert: "$^\\circ$", caretBack: 0 },
  { key: "pi", sample: "$\\pi$", insert: "$\\pi$", caretBack: 0 },
  { key: "infinity", sample: "$\\infty$", insert: "$\\infty$", caretBack: 0 },
  { key: "lessEqual", sample: "$\\le$", insert: "$\\le$", caretBack: 0 },
  { key: "greaterEqual", sample: "$\\ge$", insert: "$\\ge$", caretBack: 0 },
  { key: "notEqual", sample: "$\\neq$", insert: "$\\neq$", caretBack: 0 },
  { key: "plusMinus", sample: "$\\pm$", insert: "$\\pm$", caretBack: 0 },
  { key: "times", sample: "$\\times$", insert: "$\\times$", caretBack: 0 },
  { key: "divide", sample: "$\\div$", insert: "$\\div$", caretBack: 0 },
  { key: "alpha", sample: "$\\alpha$", insert: "$\\alpha$", caretBack: 0 },
  { key: "delta", sample: "$\\Delta$", insert: "$\\Delta$", caretBack: 0 },
] as const;
export type ExamFormulaKey = (typeof EXAM_FORMULA_PALETTE)[number]["key"];
