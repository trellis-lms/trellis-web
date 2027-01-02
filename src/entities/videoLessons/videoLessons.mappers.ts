import {
  QUIZ_STANDINGS,
  ROSTER_STATUSES,
  VIDEO_STEPS,
  type CueFlag,
  CUE_FLAGS,
  type QuizStanding,
  type RosterStatus,
  type VideoStep,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  LESSON_FILTER_ALL,
  LESSON_FILTER_OVERDUE,
  LESSON_SORTS,
  LESSON_STATUSES,
  type LessonCardItem,
  type LessonFilter,
  type LessonSort,
  type LessonStatus,
  type LessonStatusFilter,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import type {
  VideoLessonDraft,
  VideoLessonWord,
  VideoProgress,
} from "@/entities/instructor/videoLessons/videoLessons.types";
import {
  PRACTICE_SELF_RATINGS,
  READING_STYLES,
  SELF_RATINGS,
  type ReadingStyle,
  type SelfRating,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { toReadingPiece } from "@/entities/learning/videoStudy/videoStudy.mapping";
import type { ReadingPiece } from "@/entities/learning/videoStudy/videoStudy.types";
import type {
  LessonContentBody,
  LessonContentDto,
  SentenceProgressDto,
  VideoLessonCardDto,
  VideoLessonQuery,
  WireLessonStatus,
  WireQuizState,
  WireRosterStatus,
  WireStep,
} from "./videoLessons.types";

const STEPS: Record<WireStep, VideoStep> = {
  WATCH: VIDEO_STEPS.WATCH,
  SHADOW: VIDEO_STEPS.SHADOW,
  DICTATION: VIDEO_STEPS.DICTATION,
};
const WIRE_STEPS: Record<VideoStep, WireStep> = { watch: "WATCH", shadow: "SHADOW", dictation: "DICTATION" };
const STATUSES: Record<WireLessonStatus, LessonStatus> = {
  DRAFT: LESSON_STATUSES.DRAFT,
  UNASSIGNED: LESSON_STATUSES.UNASSIGNED,
  ACTIVE: LESSON_STATUSES.ACTIVE,
  ENDED: LESSON_STATUSES.ENDED,
};
const WIRE_STATUSES: Record<LessonStatusFilter, VideoLessonQuery["status"]> = {
  [LESSON_FILTER_ALL]: undefined,
  [LESSON_STATUSES.DRAFT]: "DRAFT",
  [LESSON_STATUSES.UNASSIGNED]: "UNASSIGNED",
  [LESSON_STATUSES.ACTIVE]: "ACTIVE",
  [LESSON_STATUSES.ENDED]: "ENDED",
  [LESSON_FILTER_OVERDUE]: "OVERDUE",
};
const WIRE_SORTS: Record<LessonSort, NonNullable<VideoLessonQuery["sort"]>> = {
  [LESSON_SORTS.UPDATED]: "UPDATED",
  [LESSON_SORTS.DUE]: "DUE",
  [LESSON_SORTS.TITLE]: "TITLE",
};
const ROSTER: Record<WireRosterStatus, RosterStatus> = {
  OVERDUE: ROSTER_STATUSES.OVERDUE,
  NOT_STARTED: ROSTER_STATUSES.NOT_STARTED,
  STARTED: ROSTER_STATUSES.STARTED,
  QUIZ_MISSED: ROSTER_STATUSES.QUIZ_MISSED,
  COMPLETED_LATE: ROSTER_STATUSES.COMPLETED_LATE,
  COMPLETED: ROSTER_STATUSES.COMPLETED,
};
const QUIZ: Record<WireQuizState, QuizStanding> = {
  NONE: QUIZ_STANDINGS.NONE,
  WAITING: QUIZ_STANDINGS.WAITING,
  HANDED_IN: QUIZ_STANDINGS.HANDED_IN,
  MISSED: QUIZ_STANDINGS.MISSED,
};
const RATINGS: Record<NonNullable<SentenceProgressDto["selfRating"]>, SelfRating> = {
  [PRACTICE_SELF_RATINGS.HARD]: SELF_RATINGS.HARD,
  [PRACTICE_SELF_RATINGS.OK]: SELF_RATINGS.OK,
  [PRACTICE_SELF_RATINGS.GOOD]: SELF_RATINGS.GOOD,
};
const FLAGS: Record<NonNullable<LessonContentDto["cues"][number]["flag"]>, CueFlag> = {
  UNCLEAR: CUE_FLAGS.UNCLEAR,
  LONG: CUE_FLAGS.LONG,
};
const WIRE_FLAGS = { [CUE_FLAGS.UNCLEAR]: "UNCLEAR", [CUE_FLAGS.LONG]: "LONG" } as const;
const READINGS: Record<NonNullable<LessonContentDto["readingStyle"]>, ReadingStyle> = {
  PINYIN: READING_STYLES.PINYIN,
  ZHUYIN: READING_STYLES.ZHUYIN,
};
const WIRE_READINGS = { [READING_STYLES.PINYIN]: "PINYIN", [READING_STYLES.ZHUYIN]: "ZHUYIN" } as const;

export const toStep = (step: WireStep): VideoStep => STEPS[step];
export const toWireStep = (step: VideoStep): WireStep => WIRE_STEPS[step];
export const toLessonStatus = (status: WireLessonStatus): LessonStatus => STATUSES[status];
export const toRosterStatus = (status: WireRosterStatus): RosterStatus => ROSTER[status];
/** The statuses a roster can be filtered by, in the order the filter lists them. */
export const WIRE_ROSTER_STATUSES = Object.keys(ROSTER) as WireRosterStatus[];
/** An assignment without an exam sends no state at all. */
export const toQuizStanding = (state: WireQuizState | undefined): QuizStanding =>
  state ? QUIZ[state] : QUIZ_STANDINGS.NONE;

export function toLessonQuery(filter: LessonFilter): VideoLessonQuery {
  return {
    q: filter.query.trim() || undefined,
    status: WIRE_STATUSES[filter.status],
    language: filter.language === LESSON_FILTER_ALL ? undefined : filter.language,
    sort: WIRE_SORTS[filter.sort],
  };
}

export function toLessonCard(card: VideoLessonCardDto): LessonCardItem {
  return {
    id: card.id,
    title: card.title,
    videoId: card.videoId,
    durationSeconds: card.durationSeconds,
    channel: card.channelName,
    language: card.language,
    sentenceCount: card.keySentenceCount,
    wordCount: card.wordCount,
    status: toLessonStatus(card.status),
    completed: card.figures.completed,
    students: card.figures.students,
    overdue: card.overdue,
    dueAt: card.current?.dueAt,
    classNames: card.current?.classes.map((item) => item.name) ?? [],
  };
}

type WordDto = LessonContentDto["words"][number];

/** Words with the sentence they come from; before a lesson opens its sentences are not sent. */
export function toLessonWords(
  words: readonly WordDto[],
  cues: readonly { text: string }[] = [],
): VideoLessonWord[] {
  return words.map(({ id, word, meaning, cueIndex }) => ({
    id,
    word,
    meaning,
    sentence: cues[cueIndex]?.text ?? "",
  }));
}

/** The content as the lesson screens and the editor hold it. */
export function toLessonDraft(content: LessonContentDto): VideoLessonDraft {
  return {
    videoId: content.videoId,
    title: content.title,
    channel: content.channelName,
    durationSeconds: content.durationSeconds,
    language: content.language,
    cues: content.cues.map((cue) => ({
      startMs: cue.startMs,
      endMs: cue.endMs,
      text: cue.text,
      ...(cue.readingPieces.length ? { pieces: cue.readingPieces.map(toReadingPiece) } : {}),
    })),
    translations: content.cues.some((cue) => cue.translation)
      ? content.cues.map((cue) => cue.translation ?? "")
      : [],
    keyCueIndexes: content.keyCueIndexes,
    vocabulary: toLessonWords(content.words, content.cues),
    cueFlags: Object.fromEntries(
      content.cues.flatMap((cue, index) => (cue.flag ? [[String(index), FLAGS[cue.flag]] as const] : [])),
    ),
    ...(content.convertedFrom ? { convertedFrom: content.convertedFrom } : {}),
    ...(content.readingStyle ? { reading: READINGS[content.readingStyle] } : {}),
    ...(content.transcriptId ? { transcriptId: content.transcriptId } : {}),
    isStored: true,
  };
}

/** The server knows no IPA: those readings only exist on the samples. */
function toPieceBody({ text, readings, isUncertain }: ReadingPiece) {
  const { kana, pinyin, zhuyin } = readings ?? {};
  return {
    text,
    ...(kana || pinyin || zhuyin
      ? {
          readings: {
            ...(kana ? { kana } : {}),
            ...(pinyin ? { pinyin } : {}),
            ...(zhuyin ? { zhuyin } : {}),
          },
        }
      : {}),
    uncertain: isUncertain ?? false,
  };
}

/** The editor points a word at its sentence by text, the server by position; a key sentence wins a tie. */
function cueIndexOf(draft: VideoLessonDraft, sentence: string): number {
  const key = draft.keyCueIndexes.find((index) => draft.cues[index]?.text === sentence);
  return (
    key ??
    Math.max(
      0,
      draft.cues.findIndex((cue) => cue.text === sentence),
    )
  );
}

export function toLessonBody(draft: VideoLessonDraft): LessonContentBody {
  return {
    videoId: draft.videoId,
    title: draft.title,
    channelName: draft.channel,
    durationSeconds: draft.durationSeconds,
    language: draft.language,
    cues: draft.cues.map((cue, index) => {
      const flag = draft.cueFlags[String(index)];
      const translation = draft.translations[index];
      return {
        startMs: cue.startMs,
        endMs: cue.endMs,
        text: cue.text,
        ...(translation ? { translation } : {}),
        ...(cue.pieces?.length ? { readingPieces: cue.pieces.map(toPieceBody) } : {}),
        ...(flag ? { flag: WIRE_FLAGS[flag] } : {}),
      };
    }),
    keyCueIndexes: draft.keyCueIndexes,
    words: draft.vocabulary.map(({ id, word, meaning, sentence }) => ({
      id,
      word,
      meaning,
      cueIndex: cueIndexOf(draft, sentence),
    })),
    ...(draft.transcriptId ? { transcriptId: draft.transcriptId } : {}),
    ...(draft.convertedFrom ? { convertedFrom: draft.convertedFrom } : {}),
    ...(draft.reading ? { readingStyle: WIRE_READINGS[draft.reading] } : {}),
  };
}

/** What a student did, sentence by sentence, in the shape the lesson screens count from. */
export function toSentenceWork(
  sentences: readonly SentenceProgressDto[],
): Pick<VideoProgress, "watchedCueIndexes" | "spoken" | "written"> {
  return {
    watchedCueIndexes: sentences.filter((item) => item.watched).map((item) => item.cueIndex),
    spoken: Object.fromEntries(
      sentences.flatMap(({ cueIndex, selfRating, shadowTries }) =>
        selfRating ? [[String(cueIndex), { rating: RATINGS[selfRating], tries: shadowTries }]] : [],
      ),
    ),
    written: Object.fromEntries(
      sentences.flatMap(({ cueIndex, dictationBest, dictationTries }) =>
        // The server sends null, not a missing field, before the first try.
        dictationBest == null ? [] : [[String(cueIndex), { best: dictationBest, tries: dictationTries }]],
      ),
    ),
  };
}
