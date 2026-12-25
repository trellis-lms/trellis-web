"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { MISTAKE_SOURCES, MISTAKE_STATES } from "@/entities/learning/mistakes/mistakes.constants";
import { filterMistakes, practiceQueue } from "@/entities/learning/mistakes/mistakes.selectors";
import type {
  Mistake,
  MistakeAnswer,
  MistakeSource,
  QuestionMistake,
  SentenceMistake,
} from "@/entities/learning/mistakes/mistakes.types";
import {
  EXERCISE_CONTEXTS,
  EXERCISE_OUTCOMES,
} from "@/entities/learning/videoPractice/videoPractice.constants";
import { useInvalidatePracticeSets } from "@/entities/learning/selfStudy/selfStudy.queries";
import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import {
  MISTAKE_ENTRY_PARAM,
  MISTAKE_ORIGIN_PARAM,
  MISTAKE_SOURCE_PARAM,
} from "@/shared/constants/routes/learning.routes";
import { randomId } from "@/shared/lib/id";
import type { useMistakes } from "../useMistakes";

const RETRY_ID_PREFIX = "mistake-retry-";
const SOURCES: readonly MistakeSource[] = Object.values(MISTAKE_SOURCES);

/**
 * A round of retries. The questions are taken once, at the start: a question got right leaves the
 * notebook's "still wrong" list at once and must not leave the round with it.
 */
export function useMistakePractice({ preview, notebook }: NonNullable<ReturnType<typeof useMistakes>>) {
  const params = useSearchParams();
  const invalidatePracticeSets = useInvalidatePracticeSets();
  const source = params.get(MISTAKE_SOURCE_PARAM),
    origin = params.get(MISTAKE_ORIGIN_PARAM),
    entry = params.get(MISTAKE_ENTRY_PARAM);
  const [batch, setBatch] = useState<readonly Mistake[]>(() =>
    practiceQueue(notebook.entries, { source, origin, entry }),
  );
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set(batch.map((item) => item.id)));
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<ReadonlyMap<string, boolean>>(new Map());

  const scope = { source, origin };
  const left = filterMistakes(notebook.entries, {
    source: SOURCES.find((item) => item === source) ?? "",
    origin: origin ?? "",
    state: MISTAKE_STATES.OPEN,
    query: "",
  }).length;
  const next = practiceQueue(notebook.entries, scope, seen);
  const missed = batch.filter((item) => results.get(item.id) === false);

  function begin(items: readonly Mistake[]) {
    setBatch(items);
    setSeen(new Set([...seen, ...items.map((item) => item.id)]));
    setResults(new Map());
    setIndex(0);
    setRound(round + 1);
  }

  function settle(id: string, isRight: boolean, isStored: boolean) {
    if (isStored) setResults(new Map(results).set(id, isRight));
    return isStored;
  }

  return {
    current: batch[index],
    index,
    round,
    total: batch.length,
    fixed: [...results.values()].filter(Boolean).length,
    missed,
    left,
    nextCount: next.length,
    /** False when the answer could not be stored, so the screen can say so and be answered again. */
    answerQuestion: (item: QuestionMistake, answer: MistakeAnswer | null, isRight: boolean) => {
      const id = randomId(RETRY_ID_PREFIX);
      const result =
        item.source === MISTAKE_SOURCES.EXAM
          ? preview.retryMistake({
              clientRetryId: id,
              roundId: item.contextId,
              revisionId: item.questionId,
              answer,
            })
          : preview.recordSelfStudyRun({
              clientRunId: id,
              setId: item.contextId,
              score: null,
              outcomes: [{ questionId: item.questionId, isKnown: isRight }],
            });
      // A retry of an own set's question is practice of that set, so its screens read again.
      if (result.ok && item.source === MISTAKE_SOURCES.OWN_SET) void invalidatePracticeSets();
      return settle(item.id, isRight, result.ok);
    },
    answerSentence: (item: SentenceMistake, result: ExerciseResult) =>
      settle(
        item.id,
        result.outcome === EXERCISE_OUTCOMES.FINE,
        preview.recordExercise({
          id: randomId(RETRY_ID_PREFIX),
          sentence: item.sentence,
          context: EXERCISE_CONTEXTS.REVIEW,
          result,
        }).ok,
      ),
    advance: () => setIndex(index + 1),
    retryMissed: () => begin(missed),
    continueNext: () => begin(next),
  };
}
