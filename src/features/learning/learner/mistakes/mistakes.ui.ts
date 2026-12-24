import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import { MISTAKE_SOURCES } from "@/entities/learning/mistakes/mistakes.constants";
import type { Mistake, MistakeOrigin, SentenceMistake } from "@/entities/learning/mistakes/mistakes.types";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { Clapperboard, ClipboardCheck, NotebookPen } from "@/ui/icons/lucide";

const MS_PER_SECOND = 1000;
const LETTER_A = 65;

export const optionLetter = (index: number) => String.fromCharCode(LETTER_A + index);

/** One icon and one tint per source, on the tiles, the group headers and the practice page alike. */
export const SOURCE_LOOK = {
  [MISTAKE_SOURCES.EXAM]: { icon: ClipboardCheck, tile: "bg-info-subtle" },
  [MISTAKE_SOURCES.VIDEO]: { icon: Clapperboard, tile: "bg-tint-rose" },
  [MISTAKE_SOURCES.OWN_SET]: { icon: NotebookPen, tile: "bg-tint-amber" },
} as const;

export const SOURCE_ORDER = Object.values(MISTAKE_SOURCES);

export const mistakeKind = (entry: Mistake) =>
  entry.source === MISTAKE_SOURCES.VIDEO ? entry.kind : entry.question.kind;

/** The exact moment of the video; it opens a new document, where the player's security headers apply. */
export function sentenceHref({ sentence }: SentenceMistake): string {
  return VIDEO_STUDY_ROUTES.study(sentence.ref.videoId, {
    track: sentence.language,
    transcript: sentence.transcriptId ?? undefined,
    startSeconds: sentence.startMs / MS_PER_SECOND,
  });
}

export const momentSeconds = ({ sentence }: SentenceMistake) => Math.floor(sentence.startMs / MS_PER_SECOND);

/** Where the misses came from; null for a video, whose rows each open their own moment. */
export function originHref({ target }: MistakeOrigin): string | null {
  if (target.kind === MISTAKE_SOURCES.EXAM) return LEARNING_ROUTES.result(target.attemptId);
  if (target.kind === MISTAKE_SOURCES.OWN_SET) return LEARNING_ROUTES.practiceSet(target.setId);
  return null;
}

/** The learner rated these themselves, so there is no typed answer to show. */
export const SELF_RATED_KINDS: readonly string[] = [EXERCISE_KINDS.LISTEN_REPEAT, EXERCISE_KINDS.SHADOWING];
