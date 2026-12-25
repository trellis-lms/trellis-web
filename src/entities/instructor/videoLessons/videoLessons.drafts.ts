import type { Locale } from "@/i18n/routing";
import { lemmaOf } from "@/entities/learning/review/review.lemma";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { wordsOf } from "@/entities/learning/videoStudy/videoStudy.selectors";
import type { TranscriptSegment, TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import { VIDEO_LESSON_LIMITS } from "./videoLessons.constants";
import type { VideoLessonDraft, VideoLessonWord } from "./videoLessons.types";

/** The meaning track the sample teacher and class read; a lesson has none when nobody wrote it. */
const MEANING_TRACK_ID = "vi";
const WORD_ID_PREFIX = "word-";

/** A lesson draft from the transcript the mock backend holds for a video. No sentence is picked yet. */
export function draftFromTranscript(
  view: TranscriptView,
  language: string = CONTENT_LANGUAGES.EN,
): VideoLessonDraft {
  return {
    videoId: view.source.videoId,
    title: view.source.title,
    channel: view.source.channel,
    durationSeconds: view.source.durationSeconds,
    language,
    // A manual track's id is its language code.
    cues: view.segmentsByTrack[language] ?? [],
    translations: (view.segmentsByTrack[MEANING_TRACK_ID] ?? []).map((segment) => segment.text),
    keyCueIndexes: [],
    vocabulary: [],
    cueFlags: {},
  };
}

/** A draft from a caption file the teacher uploaded for a video the mock does not know. */
export function draftFromCaptions(
  videoId: string,
  language: string,
  cues: TranscriptSegment[],
): VideoLessonDraft {
  const last = cues.at(-1);
  return {
    videoId,
    title: "",
    channel: "",
    durationSeconds: last ? Math.ceil(last.endMs / 1000) : 0,
    language,
    cues,
    translations: [],
    keyCueIndexes: [],
    vocabulary: [],
    cueFlags: {},
  };
}

export function newWordId(existing: readonly VideoLessonWord[]): string {
  const taken = new Set(existing.map((word) => word.id));
  let next = existing.length + 1;
  while (taken.has(`${WORD_ID_PREFIX}${next}`)) next += 1;
  return `${WORD_ID_PREFIX}${next}`;
}

/** The meaning of a word of the lesson in the teacher's language, when something knows it. */
export type MeaningLookup = (word: string) => string | undefined;

/** Meanings from a sample video's hand-written glossary. */
export function glossaryLookup(glossary: TranscriptView["glossary"], locale: Locale): MeaningLookup {
  return (word) => glossary[word.toLocaleLowerCase()]?.[locale];
}

/**
 * Meanings from the words a server translation picked. A word is found by its form or by its lemma, as
 * a sentence may hold "harbours" where the translation explained "harbour"; the first meaning wins.
 */
export function wordsLookup(
  words: readonly { word: string; meaning: string }[],
  language: string,
): MeaningLookup {
  const meanings = new Map<string, string>();
  for (const { word, meaning } of words)
    for (const key of [word.toLocaleLowerCase(), lemmaOf(word, language)])
      if (!meanings.has(key)) meanings.set(key, meaning);
  return (word) => meanings.get(word.toLocaleLowerCase()) ?? meanings.get(lemmaOf(word, language));
}

/**
 * Words of the key sentences that `meaningOf` explains, for the teacher to keep, edit or drop. Words
 * already in the list are skipped, in any form ("passions" adds nothing to "passion").
 */
export function suggestVocabulary(draft: VideoLessonDraft, meaningOf: MeaningLookup): VideoLessonWord[] {
  const known = new Set(draft.vocabulary.map((word) => lemmaOf(word.word, draft.language)));
  const added: VideoLessonWord[] = [];
  for (const index of draft.keyCueIndexes) {
    const sentence = draft.cues[index]?.text ?? "";
    for (const word of wordsOf(sentence, draft.language)) {
      const meaning = meaningOf(word);
      const lemma = lemmaOf(word, draft.language);
      if (!meaning || known.has(lemma)) continue;
      known.add(lemma);
      added.push({
        id: newWordId([...draft.vocabulary, ...added]),
        word: word.toLocaleLowerCase(),
        meaning,
        sentence,
      });
    }
  }
  return added.slice(0, Math.max(0, VIDEO_LESSON_LIMITS.WORDS - draft.vocabulary.length));
}
