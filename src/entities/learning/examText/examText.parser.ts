import {
  EXAM_CORRECT_MARK,
  EXAM_DEFAULT_POINTS,
  EXAM_POINT_RANGE,
  EXAM_ISSUES as I,
  EXAM_KEYWORD_ALIASES,
  EXAM_KEYWORD_SETS,
  EXAM_MIN_CHOICES,
  EXAM_POINT_DECIMALS,
  EXAM_QUESTION_TYPES as Q,
  EXAM_TOKEN_TONES as T,
} from "./examText.constants";
import { isImageOnlyLine } from "./examImage";
import type {
  ExamChoice,
  ExamChoiceKind,
  ExamDraft,
  ExamIssue,
  ExamKeywordLocale,
  ExamQuestion,
  ExamSection,
  ExamToken,
} from "./examText.types";

/*
 * The teacher-facing exam format: "Phần" starts a section, "Câu 1." a question ("Câu 1 [2]." gives
 * it 2 points), "A." to "F." are choices and "a)" to "f)" true/false statements, several of them may
 * share a line, and "*" marks what is correct. "Đáp án:" makes a fill-in-the-blank question and
 * "Lời giải" starts the explanation. A line that only says "Tự luận" makes an essay question, which
 * has no choices and is graded by hand. Unlike contentImport's strict import grammar this one is
 * forgiving, because a person types it live: a line it cannot place becomes an issue on that line,
 * never a lost question.
 */

const LOCALES = Object.keys(EXAM_KEYWORD_SETS) as ExamKeywordLocale[];
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const alternatives = (values: readonly string[]) => values.map(escape).join("|");
const all = (field: keyof (typeof EXAM_KEYWORD_SETS)[ExamKeywordLocale], extra: readonly string[] = []) => [
  ...LOCALES.map((locale) => EXAM_KEYWORD_SETS[locale][field]),
  ...extra,
];

const SECTION = new RegExp(`^(${alternatives(all("section"))})(?=[\\s\\d:.]|$)`, "iu");
const QUESTION = new RegExp(
  `^(${alternatives(all("question"))})\\s*(\\d+)\\s*(?:\\[\\s*(\\d+(?:[.,]\\d+)?)\\s*\\])?\\s*[.:]\\s*(.*)$`,
  "iu",
);
const ANSWER = new RegExp(`^(${alternatives(all("answer"))})\\s*:\\s*(.*)$`, "iu");
const EXPLANATION = new RegExp(
  `^(${alternatives(all("explanation", EXAM_KEYWORD_ALIASES.explanation))})\\s*:?\\s*(.*)$`,
  "iu",
);
const ESSAY = new RegExp(`^(${alternatives(all("essay", EXAM_KEYWORD_ALIASES.essay))})\\s*[.:：]?$`, "iu");
const MARK = escape(EXAM_CORRECT_MARK);
const LETTER_START = new RegExp(`^${MARK}?[A-F]\\.(?=\\s)`);
const STATEMENT_START = new RegExp(`^${MARK}?[a-f]\\)`);
const LETTER_MARKERS = new RegExp(`(^|\\s)(${MARK}?)([A-F])\\.(?=\\s)`, "g");
const STATEMENT_MARKERS = new RegExp(`(^|\\s)(${MARK}?)([a-f])\\)`, "g");

type Marker = { at: number; end: number; isCorrect: boolean; letter: string };

function markers(line: string, kind: ExamChoiceKind): Marker[] {
  const pattern = kind === "letter" ? LETTER_MARKERS : STATEMENT_MARKERS;
  return [...line.matchAll(pattern)].map((match) => {
    const at = match.index + (match[1]?.length ?? 0);
    return {
      at,
      end: match.index + match[0].length,
      isCorrect: match[2] === EXAM_CORRECT_MARK,
      letter: match[3] ?? "",
    };
  });
}

function splitChoices(line: string, kind: ExamChoiceKind): ExamChoice[] {
  const found = markers(line, kind);
  return found.map((marker, index) => ({
    letter: marker.letter,
    isCorrect: marker.isCorrect,
    text: line.slice(marker.end, found[index + 1]?.at ?? line.length).trim(),
  }));
}

function choiceKindOf(line: string): ExamChoiceKind | null {
  if (LETTER_START.test(line)) return "letter";
  if (STATEMENT_START.test(line)) return "statement";
  return null;
}

function keywordLocale(word: string): ExamKeywordLocale {
  const lower = word.toLowerCase();
  return LOCALES.find((locale) => EXAM_KEYWORD_SETS[locale].question.toLowerCase() === lower) ?? "vi";
}

export function roundPoints(value: number): number {
  const factor = 10 ** EXAM_POINT_DECIMALS;
  return Math.round(value * factor) / factor;
}

/** Splits one line into coloured runs for the editor; the runs always join back to the line. */
export function tokenizeExamLine(line: string): ExamToken[] {
  const lead = line.length - line.trimStart().length;
  const indent: ExamToken[] = lead ? [{ text: line.slice(0, lead), tone: T.PLAIN }] : [];
  const body = line.slice(lead);
  if (SECTION.test(body)) return [...indent, { text: body, tone: T.SECTION }];
  if (ESSAY.test(body)) return [...indent, { text: body, tone: T.KEYWORD }];
  const question = QUESTION.exec(body);
  if (question) {
    const rest = question[4] ?? "";
    const head = body.slice(0, body.length - rest.length);
    const bracket = head.indexOf("[");
    const headTokens: ExamToken[] =
      bracket < 0
        ? [{ text: head, tone: T.QUESTION }]
        : [
            { text: head.slice(0, bracket), tone: T.QUESTION },
            { text: head.slice(bracket, head.indexOf("]") + 1), tone: T.POINTS },
            { text: head.slice(head.indexOf("]") + 1), tone: T.QUESTION },
          ];
    return [...indent, ...headTokens, ...(rest ? [{ text: rest, tone: T.PLAIN }] : [])];
  }
  for (const pattern of [ANSWER, EXPLANATION]) {
    const match = pattern.exec(body);
    if (match) {
      const rest = match[2] ?? "";
      return [
        ...indent,
        { text: body.slice(0, body.length - rest.length), tone: T.KEYWORD },
        ...(rest ? [{ text: rest, tone: T.PLAIN }] : []),
      ];
    }
  }
  const kind = choiceKindOf(body);
  if (!kind) return [...indent, { text: body, tone: T.PLAIN }];
  const tokens: ExamToken[] = [...indent];
  let cursor = 0;
  for (const marker of markers(body, kind)) {
    if (marker.at > cursor) tokens.push({ text: body.slice(cursor, marker.at), tone: T.PLAIN });
    tokens.push({ text: body.slice(marker.at, marker.end), tone: marker.isCorrect ? T.CORRECT : T.LETTER });
    cursor = marker.end;
  }
  if (cursor < body.length) tokens.push({ text: body.slice(cursor), tone: T.PLAIN });
  return tokens;
}

type Mode = "prompt" | "choices" | "answer" | "explanation";

const issueAt = (code: ExamIssue["code"], line: number, questionKey: string | null): ExamIssue => ({
  code,
  line,
  endLine: line,
  questionKey,
});

/** Joins the repeats of one problem that only blank lines separate, so a single cause reads as one. */
function mergeNeighbours(issues: readonly ExamIssue[], lines: readonly string[]): ExamIssue[] {
  const merged: ExamIssue[] = [];
  for (const issue of issues) {
    const previous = merged.findLast((item) => item.code === issue.code);
    if (previous && lines.slice(previous.endLine + 1, issue.line).every((line) => !line.trim()))
      previous.endLine = issue.endLine;
    else merged.push({ ...issue });
  }
  return merged;
}

function finishQuestion(question: ExamQuestion): ExamQuestion {
  const issue = (code: ExamIssue["code"]) =>
    question.issues.push(issueAt(code, question.startLine, question.key));
  if (!question.prompt.trim()) issue(I.EMPTY_PROMPT);
  const { points } = question;
  if (points < EXAM_POINT_RANGE.MIN || points > EXAM_POINT_RANGE.MAX || roundPoints(points) !== points)
    issue(I.BAD_POINTS);
  const correct = question.choices.filter((choice) => choice.isCorrect).length;
  if (question.type === Q.ESSAY) {
    if (question.choiceKind || question.answer !== null) issue(I.ESSAY_MIXED);
  } else if (question.choiceKind === "letter") {
    question.type = correct > 1 ? Q.MULTIPLE : Q.SINGLE;
    if (!correct) issue(I.NO_CORRECT);
  } else if (question.choiceKind === "statement") question.type = Q.TRUE_FALSE;
  else if (question.answer !== null) {
    question.type = Q.FILL_BLANK;
    if (!question.answer.trim()) issue(I.NO_ANSWER);
  } else issue(I.NO_ANSWER);
  if (question.choiceKind && question.choices.length < EXAM_MIN_CHOICES) issue(I.FEW_CHOICES);
  if (question.choices.some((choice) => !choice.text)) issue(I.EMPTY_CHOICE);
  const letters = question.choices.map((choice) => choice.letter);
  if (new Set(letters).size !== letters.length) issue(I.DUPLICATE_LETTER);
  return question;
}

export function parseExamText(source: string): ExamDraft {
  const lines = source.split(/\r?\n/);
  const sections: ExamSection[] = [];
  const questions: ExamQuestion[] = [];
  const stray: ExamIssue[] = [];
  let current: ExamQuestion | null = null;
  let mode: Mode = "prompt";

  const close = () => {
    if (current) {
      const question = finishQuestion(current);
      question.issues = mergeNeighbours(question.issues, lines);
      questions.push(question);
    }
    current = null;
  };
  const sectionForQuestion = () => {
    const last = sections.at(-1);
    if (last) return last;
    const implicit: ExamSection = { index: 0, title: null, line: null, questions: [], points: 0 };
    sections.push(implicit);
    return implicit;
  };

  for (const [line, raw] of lines.entries()) {
    const text = raw.trim();
    if (!text) continue;
    if (SECTION.test(text)) {
      close();
      sections.push({ index: sections.length, title: text, line, questions: [], points: 0 });
      continue;
    }
    const header = QUESTION.exec(text);
    if (header) {
      close();
      const section = sectionForQuestion();
      const points = header[3] ? Number(header[3].replace(",", ".")) : EXAM_DEFAULT_POINTS;
      current = {
        key: `q${line}`,
        index: questions.length,
        number: Number(header[2]),
        points,
        prompt: header[4] ?? "",
        type: null,
        choiceKind: null,
        choices: [],
        answer: null,
        explanation: null,
        keywords: keywordLocale(header[1] ?? ""),
        sectionIndex: section.index,
        startLine: line,
        endLine: line,
        issues: [],
      };
      mode = "prompt";
      continue;
    }
    const question: ExamQuestion | null = current;
    if (!question) {
      stray.push(issueAt(I.STRAY_LINE, line, null));
      continue;
    }
    question.endLine = line;
    if (mode !== "explanation" && ESSAY.test(text)) {
      question.type = Q.ESSAY;
      continue;
    }
    const answer = ANSWER.exec(text);
    if (answer) {
      question.answer = answer[2] ?? "";
      mode = "answer";
      continue;
    }
    const explanation = EXPLANATION.exec(text);
    if (explanation) {
      question.explanation = explanation[2] ?? "";
      mode = "explanation";
      continue;
    }
    if (mode === "explanation") {
      question.explanation = question.explanation ? `${question.explanation}\n${text}` : text;
      continue;
    }
    const kind = choiceKindOf(text);
    if (kind) {
      if (question.choiceKind && question.choiceKind !== kind)
        question.issues.push(issueAt(I.MIXED_CHOICES, line, question.key));
      question.choiceKind ??= kind;
      question.choices.push(...splitChoices(text, kind));
      mode = "choices";
      continue;
    }
    const last = question.choices.at(-1);
    if (mode === "choices" && last && isImageOnlyLine(text)) {
      last.text = `${last.text} ${text}`.trim();
      continue;
    }
    if (mode === "prompt") question.prompt = question.prompt ? `${question.prompt}\n${text}` : text;
    else question.issues.push(issueAt(I.STRAY_LINE, line, question.key));
  }
  close();

  for (const question of questions) sections[question.sectionIndex]?.questions.push(question);
  for (const section of sections)
    section.points = roundPoints(section.questions.reduce((sum, item) => sum + item.points, 0));
  const issues = [...mergeNeighbours(stray, lines), ...questions.flatMap((question) => question.issues)].sort(
    (a, b) => a.line - b.line,
  );
  return {
    sections,
    questions,
    issues,
    totalPoints: roundPoints(questions.reduce((sum, item) => sum + item.points, 0)),
    lineCount: lines.length,
  };
}
