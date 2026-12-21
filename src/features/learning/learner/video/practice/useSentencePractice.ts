"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { VIDEO_EXERCISE_KINDS } from "@/entities/learning/videoPractice/exerciseRegistry";
import {
  EXERCISE_CONTEXTS,
  FULL_SCORE,
  MASTERY,
} from "@/entities/learning/videoPractice/videoPractice.constants";
import { sentenceCardId } from "@/entities/learning/videoPractice/videoPractice.preview";
import {
  attemptsBySentence,
  buildPracticeSet,
  practiceSentenceOf,
  sentenceKey,
  sentenceMastery,
} from "@/entities/learning/videoPractice/videoPractice.selectors";
import type {
  ExerciseResult,
  Mastery,
  PracticeSentence,
  PracticeSetItem,
} from "@/entities/learning/videoPractice/videoPractice.types";
import {
  CONTENT_LANGUAGES,
  SELF_RATINGS,
  type SelfRating,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { randomId } from "@/shared/lib/id";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { usePracticeAnswers } from "./usePracticeAnswers";

const ATTEMPT_PREFIX = "attempt-";
/** A self-rating as a score, so it sits on the same 0..100 scale as the typed exercises. */
const RATING_SCORES: Record<SelfRating, number> = {
  [SELF_RATINGS.HARD]: 30,
  [SELF_RATINGS.OK]: 70,
  [SELF_RATINGS.GOOD]: FULL_SCORE,
};
const NO_MASTERY: readonly Mastery[] = [];

type Input = {
  videoId: string;
  videoTitle: string;
  transcriptId: string | undefined;
  isSpokenInVideo: boolean;
  language: string;
  segments: readonly TranscriptSegment[];
  translations: readonly TranscriptSegment[] | undefined;
};

/** What the learner's answers on this video add up to, and how a new one is recorded. */
export function useSentencePractice(input: Input) {
  const { videoId, videoTitle, transcriptId, isSpokenInVideo, language, segments, translations } = input;
  const t = useTranslations("videoPractice");
  const showToast = useAppToast();
  const preview = useOptionalInstructorPreview();
  const sendAnswer = usePracticeAnswers({ videoId, transcriptId, language });
  // An uploaded file has no language: its answers can neither be sent nor asked again out loud.
  const isLanguageKnown = language !== CONTENT_LANGUAGES.UNKNOWN;
  const store = isLanguageKnown ? preview?.model : undefined;
  const learnerId = preview?.learnerIdentity.id ?? "";

  const mastery = useMemo(() => {
    if (!store) return NO_MASTERY;
    const attempts = attemptsBySentence(store, learnerId, videoId);
    return segments.map((segment) => sentenceMastery(attempts.get(sentenceKey(segment.text)) ?? []));
  }, [store, learnerId, videoId, segments]);

  function toSentence(segment: TranscriptSegment, index: number, translation?: string): PracticeSentence {
    return practiceSentenceOf({
      videoId,
      videoTitle,
      transcriptId: transcriptId ?? null,
      isSpokenInVideo,
      language,
      segment,
      index,
      translation: translation ?? translations?.[index]?.text ?? "",
    });
  }

  function record(sentence: PracticeSentence, result: ExerciseResult) {
    if (!isLanguageKnown) return;
    const { wireKind } = VIDEO_EXERCISE_KINDS[result.kind];
    if (wireKind) {
      sendAnswer({
        kind: wireKind,
        segment: sentence,
        answers: result.selfRating ? [result.selfRating] : [...result.typed],
        correctCount: result.correctCount,
        totalCount: result.totalCount,
        score: result.score ?? RATING_SCORES[result.selfRating ?? SELF_RATINGS.HARD],
      });
    }
    const saved = preview?.recordExercise({
      id: randomId(ATTEMPT_PREFIX),
      sentence,
      context: EXERCISE_CONTEXTS.SELF_STUDY,
      result,
    });
    if (saved && !saved.ok) showToast({ body: t("notSaved"), tone: TOAST_TONES.ERROR });
  }

  return {
    /** False where there is nothing to remember answers with: the exercises work, progress is not shown. */
    isTracked: store !== undefined,
    mastery,
    knownCount: mastery.filter((item) => item === MASTERY.KNOWN).length,
    learningCount: mastery.filter((item) => item === MASTERY.LEARNING).length,
    now: preview?.classNow ?? "",
    toSentence,
    record,
    hasCard: (sentence: PracticeSentence) => {
      const id = sentenceCardId(learnerId, sentence);
      return store?.reviewCards.some((card) => card.id === id) ?? false;
    },
    setCard: (sentence: PracticeSentence, saved: boolean) => {
      if (isLanguageKnown) preview?.setSentenceSaved(sentence, saved);
    },
    buildRound: (): PracticeSetItem[] =>
      store && preview ? buildPracticeSet(store, learnerId, videoId, segments, preview.classNow) : [],
  };
}
export type SentencePractice = ReturnType<typeof useSentencePractice>;
