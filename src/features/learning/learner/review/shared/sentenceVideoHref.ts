import type { ReviewCard } from "@/entities/learning/review/review.types";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";

const MS_PER_SECOND = 1000;

/** The moment of the learner's own video a sentence card was made from. */
export function sentenceVideoHref(card: ReviewCard): string | null {
  if (!card.sentence) return null;
  const { videoId, transcriptId, startMs } = card.sentence;
  return VIDEO_STUDY_ROUTES.study(videoId, {
    track: card.language,
    transcript: transcriptId ?? undefined,
    startSeconds: startMs / MS_PER_SECOND,
  });
}
