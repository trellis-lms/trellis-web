import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import { isTextCorrect, TRUTH } from "@/entities/learning/examText/examText.games";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import type { ExamQuestion } from "@/entities/learning/examText/examText.types";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import type { LearnerDelivery } from "../assessment/assessmentRuntime.selectors";
import { identifyQuestions } from "../selfStudy/selfStudy.questions";
import { EXERCISE_OUTCOMES } from "../videoPractice/videoPractice.constants";
import { shortHash } from "../videoPractice/videoPractice.preview";
import type { ExerciseAttempt, ExerciseKind } from "../videoPractice/videoPractice.types";
import {
  MISTAKE_ANSWER_KINDS as ANSWER,
  MISTAKE_PRACTICE_SIZE,
  MISTAKE_QUESTION_KINDS as KIND,
  MISTAKE_SORTS,
  MISTAKE_SOURCES as SOURCE,
  MISTAKE_STATES as STATE,
} from "./mistakes.constants";
import type {
  Mistake,
  MistakeAnswer,
  MistakeFilter,
  MistakeGroup,
  MistakeNotebook,
  MistakeOrigin,
  MistakeQuestion,
  MistakeQuestionKind,
  MistakeSort,
  MistakeSource,
  MistakeState,
  QuestionMistake,
  SentenceMistake,
} from "./mistakes.types";

type MistakeEvent = {
  isRight: boolean;
  at: string;
  answer: MistakeAnswer | null;
  /** Where it happened; null for a retry, which adds no place to the entry. */
  origin: Omit<MistakeOrigin, "at"> | null;
};

// Instants are compared as numbers: stored ones come with and without milliseconds.
const byTime = (a: string, b: string) => Date.parse(a) - Date.parse(b);

/** What a series of events says, or null when it has no miss in a place that can be named. */
function historyOf(events: readonly MistakeEvent[]) {
  // The sort is stable, so events of one instant keep the order they were given in.
  const ordered = events.toSorted((a, b) => byTime(a.at, b.at));
  const lastIndex = ordered.findLastIndex((event) => !event.isRight);
  const last = ordered[lastIndex];
  if (!last) return null;
  const misses = ordered.filter((event) => !event.isRight);
  const places = new Map<string, MistakeOrigin>();
  for (const { origin, at } of misses.toReversed())
    if (origin && !places.has(origin.key)) places.set(origin.key, { ...origin, at });
  const [first, ...rest] = places.values();
  if (!first) return null;
  const fix = ordered.slice(lastIndex + 1).find((event) => event.isRight);
  return {
    state: fix ? STATE.FIXED : STATE.OPEN,
    misses: misses.length,
    lastMissedAt: last.at,
    fixedAt: fix?.at ?? null,
    origins: [first, ...rest] as const,
    answer: last.answer,
  };
}

const retryEvents = (
  store: InstructorModel,
  learnerId: string,
  isFor: (roundId: string, revisionId: string) => boolean,
): MistakeEvent[] =>
  store.mistakeRetries
    .filter((retry) => retry.learnerId === learnerId && isFor(retry.roundId, retry.revisionId))
    .map((retry) => ({ isRight: retry.isRight, at: retry.at, answer: retry.answer, origin: null }));

type ReleasedAttempt = LearnerDelivery["history"][number];
type ReleasedAnswer = NonNullable<ReleasedAttempt["answers"]>[number];
type ReleasedResponse = NonNullable<ReleasedAttempt["releasedResponses"]>[number];

/** Bank kinds with a short key that can be asked again. */
const EXAM_KINDS: Partial<Record<string, MistakeQuestionKind>> = {
  [QUESTION_KINDS.SINGLE_CHOICE]: KIND.SINGLE,
  [QUESTION_KINDS.MULTI_CHOICE]: KIND.MULTIPLE,
  [QUESTION_KINDS.TRUE_FALSE]: KIND.TRUE_FALSE,
  [QUESTION_KINDS.SHORT_ANSWER]: KIND.FILL_BLANK,
};
const RESULT_ONLY_KINDS: ReadonlySet<string> = new Set([QUESTION_KINDS.MATCHING, QUESTION_KINDS.ORDERING]);

function examQuestion(
  store: InstructorModel,
  answer: ReleasedAnswer,
  explanation: string | null,
): MistakeQuestion | null {
  let kind = answer.kind ? EXAM_KINDS[answer.kind] : undefined;
  if (!kind || !answer.prompt) return null;
  if (
    kind === KIND.MULTIPLE &&
    resolveQuestionRevision(store, answer.revisionId)?.revision.payload.statementGroup
  )
    kind = KIND.STATEMENTS;
  if (kind === KIND.FILL_BLANK && !answer.accepted.length) return null;
  const isTrue = answer.options.includes(TRUTH.TRUE);
  const options =
    kind === KIND.TRUE_FALSE
      ? [
          { id: TRUTH.TRUE, text: "", isCorrect: isTrue },
          { id: TRUTH.FALSE, text: "", isCorrect: !isTrue },
        ]
      : kind === KIND.FILL_BLANK
        ? []
        : (answer.choices ?? []).map((choice) => ({
            id: choice.id,
            text: choice.text,
            isCorrect: answer.options.includes(choice.id),
          }));
  return {
    kind,
    prompt: answer.prompt,
    options,
    accepted: kind === KIND.FILL_BLANK ? [...answer.accepted] : [],
    explanation,
  };
}

function studentAnswer(kind: MistakeQuestionKind, response: ReleasedResponse | undefined) {
  if (!response) return null;
  if (kind === KIND.FILL_BLANK)
    return response.text.trim() ? { kind: ANSWER.TEXT, text: response.text } : null;
  return response.options.length ? { kind: ANSWER.OPTIONS, optionIds: [...response.options] } : null;
}

type ExamCandidate = { question: MistakeQuestion; askedAt: string; events: MistakeEvent[] };

function examMistakes(store: InstructorModel, learnerId: string, deliveries: readonly LearnerDelivery[]) {
  const candidates = new Map<string, ExamCandidate>();
  const withheld = new Set<string>();
  const resultOnly = new Set<string>();
  for (const delivery of deliveries) {
    const isFormerClass = Boolean(
      store.teachingCohorts
        .find((cohort) => cohort.id === delivery.classId)
        ?.personal?.formerMembers.some((member) => member.id === learnerId),
    );
    for (const attempt of delivery.history) {
      const at = attempt.submittedAt;
      if (!at) continue;
      const answers = new Map((attempt.answers ?? []).map((item) => [item.revisionId, item]));
      const responses = new Map((attempt.releasedResponses ?? []).map((item) => [item.revisionId, item]));
      const explanations = new Map((attempt.explanations ?? []).map((item) => [item.revisionId, item.text]));
      // A full score leaves nothing hidden that could be wrong.
      const isFullScore =
        attempt.score !== undefined && attempt.maximum !== undefined && attempt.score >= attempt.maximum;
      const origin = {
        key: `${SOURCE.EXAM}:${delivery.id}`,
        source: SOURCE.EXAM,
        title: delivery.name,
        note: delivery.className ?? "",
        isFormerClass,
        target: { kind: SOURCE.EXAM, attemptId: attempt.id },
      };
      for (const outcome of attempt.outcomes ?? []) {
        const id = outcome.revisionId;
        const answer = answers.get(id);
        const bankKind = resolveQuestionRevision(store, id)?.revision.payload.kind;
        if (!bankKind || bankKind === QUESTION_KINDS.ESSAY) continue;
        const isWrong = outcome.points === undefined ? !isFullScore : outcome.points < outcome.maximum;
        if (RESULT_ONLY_KINDS.has(bankKind)) {
          if (isWrong) resultOnly.add(id);
          continue;
        }
        const question =
          answer && outcome.points !== undefined
            ? examQuestion(store, answer, explanations.get(id) || null)
            : null;
        if (!question) {
          if (isWrong) withheld.add(id);
          continue;
        }
        const candidate = candidates.get(id) ?? { question, askedAt: at, events: [] };
        if (byTime(at, candidate.askedAt) >= 0) Object.assign(candidate, { question, askedAt: at });
        candidate.events.push({
          isRight: !isWrong,
          at,
          answer: studentAnswer(question.kind, responses.get(id)),
          origin,
        });
        candidates.set(id, candidate);
      }
    }
  }
  const entries: QuestionMistake[] = [...candidates].flatMap(([revisionId, { question, events }]) => {
    const history = historyOf([
      ...events,
      ...retryEvents(store, learnerId, (_, asked) => asked === revisionId),
    ]);
    if (!history) return [];
    return [
      {
        ...history,
        id: `${SOURCE.EXAM}:${revisionId}`,
        source: SOURCE.EXAM,
        question,
        questionId: revisionId,
        contextId: history.origins[0].key.slice(SOURCE.EXAM.length + 1),
      },
    ];
  });
  for (const entry of entries) withheld.delete(entry.questionId);
  return { entries, withheld: withheld.size, resultOnly: resultOnly.size };
}

function videoMistakes(store: InstructorModel, learnerId: string): SentenceMistake[] {
  const groups = new Map<string, ExerciseAttempt[]>();
  for (const attempt of store.exerciseAttempts) {
    if (attempt.learnerId !== learnerId) continue;
    const { videoId, textKey } = attempt.sentenceRef;
    const id = `${SOURCE.VIDEO}:${videoId}-${shortHash(textKey)}`;
    const group = groups.get(id);
    if (group) group.push(attempt);
    else groups.set(id, [attempt]);
  }
  return [...groups].flatMap(([id, attempts]) => {
    const ordered = attempts.toSorted((a, b) => byTime(a.at, b.at));
    const missed = ordered.findLast((attempt) => attempt.outcome === EXERCISE_OUTCOMES.MISSED);
    const latest = ordered.at(-1);
    if (!missed || !latest) return [];
    const { videoId } = latest.sentenceRef;
    const { language, transcriptId, videoTitle } = latest.sentence;
    const history = historyOf(
      attempts
        // A shaky answer neither counts against the sentence nor clears it.
        .filter((attempt) => attempt.outcome !== EXERCISE_OUTCOMES.SHAKY)
        .map((attempt) => ({
          isRight: attempt.outcome === EXERCISE_OUTCOMES.FINE,
          at: attempt.at,
          answer: attempt.answer === null ? null : { kind: ANSWER.TEXT, text: attempt.answer },
          origin: {
            key: `${SOURCE.VIDEO}:${videoId}`,
            source: SOURCE.VIDEO,
            title: videoTitle,
            note: "",
            isFormerClass: false,
            target: { kind: SOURCE.VIDEO, videoId, track: language, transcriptId },
          },
        })),
    );
    if (!history) return [];
    return [
      {
        ...history,
        id,
        source: SOURCE.VIDEO,
        kind: missed.kind,
        sentence: {
          ...latest.sentence,
          ref: latest.sentenceRef,
          startMs: latest.sentenceRef.startMs,
          endMs: latest.sentenceRef.endMs,
        },
      },
    ];
  });
}

/** In the exam text format a true/false question is a group of statements. */
const OWN_KINDS: Record<NonNullable<ExamQuestion["type"]>, MistakeQuestionKind> = {
  [Q.SINGLE]: KIND.SINGLE,
  [Q.MULTIPLE]: KIND.MULTIPLE,
  [Q.TRUE_FALSE]: KIND.STATEMENTS,
  [Q.FILL_BLANK]: KIND.FILL_BLANK,
  [Q.ESSAY]: KIND.ESSAY,
};

function ownSetMistakes(store: InstructorModel, learnerId: string): QuestionMistake[] {
  return store.selfStudySets
    .filter((set) => set.learnerId === learnerId)
    .flatMap((set) => {
      const parsed = parseExamText(set.text).questions;
      const ids = identifyQuestions(parsed, set.questions, (index) => `unsaved-${index}`);
      // Runs are stored newest first; reversed, runs of one instant read in the order they happened.
      const runs = store.selfStudyRuns
        .filter((run) => run.setId === set.id && run.learnerId === learnerId)
        .toReversed();
      const origin = {
        key: `${SOURCE.OWN_SET}:${set.id}`,
        source: SOURCE.OWN_SET,
        title: set.title,
        note: set.subject,
        isFormerClass: false,
        target: { kind: SOURCE.OWN_SET, setId: set.id },
      };
      return parsed.flatMap((question, index): QuestionMistake[] => {
        const questionId = ids[index]?.id;
        if (!questionId || !question.type || question.issues.length) return [];
        const events = runs.flatMap((run) =>
          run.outcomes
            .filter((outcome) => outcome.questionId === questionId)
            .map((outcome) => ({ isRight: outcome.isKnown, at: run.at, answer: null, origin })),
        );
        const history = historyOf([
          ...events,
          ...retryEvents(store, learnerId, (roundId, asked) => roundId === set.id && asked === questionId),
        ]);
        if (!history) return [];
        const kind = OWN_KINDS[question.type];
        return [
          {
            ...history,
            id: `${SOURCE.OWN_SET}:${set.id}:${questionId}`,
            source: SOURCE.OWN_SET,
            questionId,
            contextId: set.id,
            question: {
              kind,
              prompt: question.prompt,
              options: question.choices.map((choice) => ({
                id: choice.letter,
                text: choice.text,
                isCorrect: choice.isCorrect,
              })),
              accepted: kind === KIND.FILL_BLANK && question.answer !== null ? [question.answer] : [],
              explanation: question.explanation,
            },
          },
        ];
      });
    });
}

const byRecent = (a: Mistake, b: Mistake) => byTime(b.lastMissedAt, a.lastMissedAt);
const byMisses = (a: Mistake, b: Mistake) => b.misses - a.misses || byRecent(a, b);

/** Everything the student got wrong, the latest miss first, read from the shared store. */
export function mistakeNotebook(
  store: InstructorModel,
  learnerId: string,
  deliveries: readonly LearnerDelivery[],
): MistakeNotebook {
  const exam = examMistakes(store, learnerId, deliveries);
  return {
    entries: [
      ...exam.entries,
      ...videoMistakes(store, learnerId),
      ...ownSetMistakes(store, learnerId),
    ].toSorted(byRecent),
    withheld: exam.withheld,
    resultOnly: exam.resultOnly,
  };
}

const hasOrigin = (entry: Mistake, key: string) => entry.origins.some((origin) => origin.key === key);

export function filterMistakes(entries: readonly Mistake[], filter: MistakeFilter): Mistake[] {
  const needle = filter.query.trim().toLocaleLowerCase();
  return entries.filter((entry) => {
    if (filter.source && entry.source !== filter.source) return false;
    if (filter.state && entry.state !== filter.state) return false;
    if (filter.origin && !hasOrigin(entry, filter.origin)) return false;
    if (!needle) return true;
    const texts =
      entry.source === SOURCE.VIDEO
        ? [entry.sentence.text, entry.sentence.translation]
        : [entry.question.prompt];
    return [...entry.origins.map((origin) => origin.title), ...texts].some((text) =>
      text.toLocaleLowerCase().includes(needle),
    );
  });
}

/** Groups by the latest place, or by `originKey`; a group stands where its first entry would. */
export function groupMistakes(
  entries: readonly Mistake[],
  sort: MistakeSort,
  originKey?: string,
): MistakeGroup[] {
  const groups = new Map<string, MistakeGroup>();
  for (const entry of entries.toSorted(sort === MISTAKE_SORTS.MOST_MISSED ? byMisses : byRecent)) {
    const origin = entry.origins.find((item) => item.key === originKey) ?? entry.origins[0];
    const group = groups.get(origin.key);
    if (group) group.entries.push(entry);
    else groups.set(origin.key, { origin, entries: [entry] });
  }
  return [...groups.values()];
}

export function mistakeTotals(entries: readonly Mistake[]) {
  const none = (): Record<MistakeState, number> => ({ open: 0, fixed: 0 });
  const totals = none();
  const bySource: Record<MistakeSource, Record<MistakeState, number>> = {
    exam: none(),
    video: none(),
    ownSet: none(),
  };
  for (const entry of entries) {
    totals[entry.state] += 1;
    bySource[entry.source][entry.state] += 1;
  }
  return { ...totals, bySource };
}

export function mistakeKindCounts(
  entries: readonly Mistake[],
): { kind: MistakeQuestionKind | ExerciseKind; misses: number }[] {
  const counts = new Map<MistakeQuestionKind | ExerciseKind, number>();
  for (const entry of entries) {
    const kind = entry.source === SOURCE.VIDEO ? entry.kind : entry.question.kind;
    counts.set(kind, (counts.get(kind) ?? 0) + entry.misses);
  }
  return [...counts].map(([kind, misses]) => ({ kind, misses })).toSorted((a, b) => b.misses - a.misses);
}

/** Every place with a mistake, once, the latest miss first. */
export function mistakeOrigins(entries: readonly Mistake[]): MistakeOrigin[] {
  const origins = new Map<string, MistakeOrigin>();
  for (const origin of entries.flatMap((entry) => entry.origins).toSorted((a, b) => byTime(b.at, a.at)))
    if (!origins.has(origin.key)) origins.set(origin.key, origin);
  return [...origins.values()];
}

export function recentlyFixed(entries: readonly Mistake[], limit: number): Mistake[] {
  return entries
    .filter((entry) => entry.fixedAt !== null)
    .toSorted((a, b) => byTime(b.fixedAt ?? "", a.fixedAt ?? ""))
    .slice(0, limit);
}

/** What one practice round asks; a named entry is asked alone, fixed or not. */
export function practiceQueue(
  entries: readonly Mistake[],
  scope: { source?: string | null; origin?: string | null; entry?: string | null },
  excludeIds?: ReadonlySet<string>,
): Mistake[] {
  const left = entries.filter((item) => !excludeIds?.has(item.id));
  if (scope.entry) return left.filter((item) => item.id === scope.entry);
  return left
    .filter(
      (item) =>
        item.state === STATE.OPEN &&
        (!scope.source || item.source === scope.source) &&
        (!scope.origin || hasOrigin(item, scope.origin)),
    )
    .toSorted(byMisses)
    .slice(0, MISTAKE_PRACTICE_SIZE);
}

/**
 * Grades an answer given again. For statements the option ids are the ones judged true. An essay is
 * rated by the student, so it is never right here.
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
