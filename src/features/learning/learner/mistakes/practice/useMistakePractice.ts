"use client";

import { useRef, useState } from "react";
import type { RetryMistakeBody } from "@/entities/learning/mistakes/mistakes.api";
import { mistakesApi } from "@/entities/learning/mistakes/mistakes.api";
import {
  MISTAKE_ANSWER_KINDS,
  MISTAKE_PAGE_SIZE_MAX,
  MISTAKE_PRACTICE_SIZE,
  MISTAKE_QUESTION_KINDS,
  MISTAKE_SORTS,
  MISTAKE_STATES,
} from "@/entities/learning/mistakes/mistakes.constants";
import { useInvalidateMistakes, useMistakeList } from "@/entities/learning/mistakes/mistakes.queries";
import type {
  Mistake,
  MistakeAnswer,
  MistakeScope,
  QuestionMistake,
  SentenceMistake,
} from "@/entities/learning/mistakes/mistakes.types";
import { selfStudyApi } from "@/entities/learning/selfStudy/selfStudy.api";
import { PRACTICE_RUN_MODES } from "@/entities/learning/selfStudy/selfStudy.constants";
import type { PracticeCheckBody, PracticeReply } from "@/entities/learning/selfStudy/selfStudy.types";
import { useInvalidatePracticeSets } from "@/entities/learning/selfStudy/selfStudy.queries";
import { EXERCISE_OUTCOMES } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { CheckAnswer, ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import { videoPracticeHistoryApi } from "@/entities/learning/videoStudy/practice/videoPractice.api";
import {
  practiceAnswerBody,
  selfRatedFields,
  typedFields,
} from "@/entities/learning/videoStudy/practice/videoPractice.utils";
import { PRACTICE_CONTEXTS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { CHECK_TIMEOUT_MS } from "@/shared/hooks/useCheckRequest";
import { randomId } from "@/shared/lib/id";

const RETRY_ID_PREFIX = "mistake-retry-";

const timeout = () => AbortSignal.timeout(CHECK_TIMEOUT_MS);

/** An own set's choice ids are the options' places, from "1". */
function toCheckBody(question: QuestionMistake["question"], answer: MistakeAnswer): PracticeCheckBody {
  if (answer.kind === MISTAKE_ANSWER_KINDS.TEXT) return { typed: answer.text };
  const chosen = new Set(answer.optionIds);
  return {
    choiceIds: question.options.flatMap((option, index) =>
      chosen.has(option.id) ? [String(index + 1)] : [],
    ),
  };
}

function lineOf({ sentence }: SentenceMistake) {
  return {
    videoId: sentence.videoId,
    videoTitle: sentence.videoTitle,
    transcriptId: sentence.transcriptId ?? undefined,
    language: sentence.language,
    text: sentence.text,
    startMs: sentence.startMs,
    endMs: sentence.endMs,
    translation: sentence.translation,
  };
}

/** What an answer to a question was; `isRight` is read only for an essay, which its student rates. */
export type QuestionReply = { answer: MistakeAnswer | null; isRight?: boolean };

/**
 * A round of retries. The questions are taken once, at the start: a question got right leaves the
 * notebook's "still wrong" list at once and must not leave the round with it.
 */
export function useMistakePractice(first: readonly Mistake[], scope: MistakeScope) {
  const invalidate = useInvalidateMistakes();
  const invalidatePracticeSets = useInvalidatePracticeSets();
  const [batch, setBatch] = useState(first);
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set(first.map((item) => item.id)));
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<ReadonlyMap<string, boolean>>(new Map());
  // One id per distinct answer: a resend counts once, and a changed answer is a new one.
  const ids = useRef(new Map<string, string>());

  const isOver = index >= batch.length;
  // Enough of the most missed to fill another round once the questions already asked are left out.
  const after = useMistakeList(
    {
      ...scope,
      state: MISTAKE_STATES.OPEN,
      q: "",
      sort: MISTAKE_SORTS.MOST_MISSED,
      page: 0,
      size: Math.min(seen.size + MISTAKE_PRACTICE_SIZE, MISTAKE_PAGE_SIZE_MAX),
    },
    isOver,
  );
  const next = (after.data?.items ?? []).filter((item) => !seen.has(item.id)).slice(0, MISTAKE_PRACTICE_SIZE);
  const missed = batch.filter((item) => results.get(item.id) === false);

  function idFor(entryId: string, content: unknown) {
    const key = `${round}:${entryId}:${JSON.stringify(content)}`;
    const id = ids.current.get(key) ?? randomId(RETRY_ID_PREFIX);
    ids.current.set(key, id);
    return id;
  }

  function note(id: string, isRight: boolean) {
    setResults((previous) => new Map(previous).set(id, isRight));
  }

  function begin(items: readonly Mistake[]) {
    ids.current.clear();
    setBatch(items);
    setSeen(new Set([...seen, ...items.map((item) => item.id)]));
    setResults(new Map());
    setIndex(0);
    setRound(round + 1);
  }

  return {
    current: batch[index],
    index,
    round,
    total: batch.length,
    fixed: [...results.values()].filter(Boolean).length,
    missed,
    left: after.data?.open ?? missed.length,
    nextCount: next.length,
    /** The verdict, or null when the answer could not be stored and the question stays open. */
    async answerQuestion(item: QuestionMistake, { answer, isRight }: QuestionReply) {
      try {
        let verdict: boolean;
        if (item.source === "exam") {
          const body: Omit<RetryMistakeBody, "clientRetryId"> =
            answer === null
              ? {}
              : answer.kind === "text"
                ? { text: answer.text }
                : { optionIds: [...answer.optionIds] };
          const result = await mistakesApi.retry(
            item.id,
            { ...body, clientRetryId: idFor(item.id, body) },
            timeout(),
          );
          verdict = result.correct;
        } else {
          const { setId, questionId } = item;
          if (!setId || !questionId) return null;
          // An essay's verdict is the learner's own; a keyed question given up is sent empty and marked wrong.
          let reply: PracticeReply =
            item.question.kind === MISTAKE_QUESTION_KINDS.ESSAY
              ? { questionId, isKnown: isRight ?? false }
              : { questionId };
          verdict = isRight ?? false;
          if (answer) {
            const body = toCheckBody(item.question, answer);
            const checked = await selfStudyApi.check(setId, questionId, body, timeout());
            verdict = checked.mark === "CORRECT";
            reply = { questionId, ...body };
          }
          const run = { mode: PRACTICE_RUN_MODES.QUIZ, answers: [reply] };
          await selfStudyApi.recordRun(setId, { clientRunId: idFor(item.id, run), ...run }, timeout());
          // A retry of an own set's question is practice of that set, so its screens read again.
          void invalidatePracticeSets();
        }
        void invalidate();
        note(item.id, verdict);
        return verdict;
      } catch {
        return null;
      }
    },
    /** The checker of a sentence's typed answers; the server stores the answer as it marks it. */
    checkerFor:
      (item: SentenceMistake): CheckAnswer =>
      async (answer, { signal, idempotencyKey }) => {
        const body = practiceAnswerBody(lineOf(item), typedFields(answer), PRACTICE_CONTEXTS.REVIEW);
        const saved = await videoPracticeHistoryApi.record(body, idempotencyKey, { signal });
        void invalidate();
        return saved.grading;
      },
    async answerSentence(item: SentenceMistake, result: ExerciseResult) {
      const fields = selfRatedFields(result);
      // A typed answer was stored when it was checked.
      if (fields) {
        try {
          await videoPracticeHistoryApi.record(
            practiceAnswerBody(lineOf(item), fields, PRACTICE_CONTEXTS.REVIEW),
            idFor(item.id, fields),
          );
        } catch {
          return false;
        }
        void invalidate();
      }
      note(item.id, result.outcome === EXERCISE_OUTCOMES.FINE);
      return true;
    },
    /** A sentence given up on sends nothing: it stays in the notebook as it is. */
    skip: (item: SentenceMistake) => note(item.id, false),
    advance: () => setIndex(index + 1),
    retryMissed: () => begin(missed),
    continueNext: () => begin(next),
  };
}
