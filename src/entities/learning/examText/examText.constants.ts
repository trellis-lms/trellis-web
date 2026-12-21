/** Question types the exam text format can express; each value is also an i18n key segment. */
export const EXAM_QUESTION_TYPES = {
  SINGLE: "single",
  MULTIPLE: "multiple",
  TRUE_FALSE: "trueFalse",
  FILL_BLANK: "fillBlank",
} as const;

/** Problems the parser reports; each value is also an i18n key segment. */
export const EXAM_ISSUES = {
  NO_CORRECT: "noCorrect",
  NO_ANSWER: "noAnswer",
  FEW_CHOICES: "fewChoices",
  DUPLICATE_LETTER: "duplicateLetter",
  EMPTY_CHOICE: "emptyChoice",
  EMPTY_PROMPT: "emptyPrompt",
  MIXED_CHOICES: "mixedChoices",
  STRAY_LINE: "strayLine",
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
export const EXAM_KEYWORD_SETS = {
  vi: { section: "Phần", question: "Câu", answer: "Đáp án", explanation: "Lời giải" },
  en: { section: "Part", question: "Question", answer: "Answer", explanation: "Explanation" },
  zh: { section: "部分", question: "题", answer: "答案", explanation: "解析" },
} as const;

/** Extra spellings teachers use, accepted on read only. */
export const EXAM_KEYWORD_ALIASES = { explanation: ["Giải thích"] } as const;

export const EXAM_CORRECT_MARK = "*";
/** Choices are written indented under their question; the parser ignores the indent. */
export const EXAM_CHOICE_INDENT = "    ";
export const EXAM_CHOICE_LETTERS = ["A", "B", "C", "D", "E", "F"] as const;
export const EXAM_STATEMENT_LETTERS = ["a", "b", "c", "d", "e", "f"] as const;
export const EXAM_MIN_CHOICES = 2;
export const EXAM_DEFAULT_POINTS = 1;
/** Points are kept to two decimals so an even split of 10 over 3 questions stays readable. */
export const EXAM_POINT_DECIMALS = 2;
export const EXAM_FORMULA_SNIPPET = { OPEN: "$$ ", CLOSE: " $$" } as const;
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
