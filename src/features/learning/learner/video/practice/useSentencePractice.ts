"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useVideoSaved } from "@/entities/learning/review/review.queries";
import { EXERCISE_CONTEXTS, MASTERY } from "@/entities/learning/videoPractice/videoPractice.constants";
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
import { selfRatedFields } from "@/entities/learning/videoStudy/practice/videoPractice.utils";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { isReviewMocked, isVideoMocked } from "@/mocks/domains";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { randomId } from "@/shared/lib/id";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { usePracticeAnswers } from "./usePracticeAnswers";

const ATTEMPT_PREFIX = "attempt-";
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
  // An uploaded file has no language: its answers can neither be sent nor asked again out loud.
  const isLanguageKnown = language !== CONTENT_LANGUAGES.UNKNOWN;
  // On the backend a missed sentence becomes a card there; the sample store makes its own.
  const isReviewLive = !isReviewMocked();
  const savedOnServer = useVideoSaved(videoId, isReviewLive && isLanguageKnown);
  const answers = usePracticeAnswers({
    videoId,
    videoTitle,
    transcriptId,
    language,
    onSentenceCard: () => showToast({ body: t("result.cardMade") }),
  });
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
    const fields = selfRatedFields(result);
    if (fields) answers.record({ fields, segment: sentence, translation: sentence.translation });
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
    /** Whether this video's lines are held by the server, which typed answers need. */
    canType: transcriptId !== undefined || isVideoMocked(),
    checkerFor: (sentence: PracticeSentence) => answers.checkerFor(sentence, sentence.translation),
    hasCard: (sentence: PracticeSentence) => {
      if (isReviewLive)
        return savedOnServer.data?.sentences.some((card) => card.startMs === sentence.startMs) ?? false;
      const id = sentenceCardId(learnerId, sentence);
      return store?.reviewCards.some((card) => card.id === id) ?? false;
    },
    /** The sample store's sentence card; on the backend saving the sentence is already the card. */
    setCard: (sentence: PracticeSentence, saved: boolean) => {
      if (isLanguageKnown && !isReviewLive) preview?.setSentenceSaved(sentence, saved);
    },
    buildRound: (): PracticeSetItem[] =>
      store && preview ? buildPracticeSet(store, learnerId, videoId, segments, preview.classNow) : [],
  };
}
export type SentencePractice = ReturnType<typeof useSentencePractice>;
