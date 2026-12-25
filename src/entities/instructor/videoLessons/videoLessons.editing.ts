import { lemmaOf } from "@/entities/learning/review/review.lemma";
import { ipaPieces } from "@/entities/learning/videoStudy/videoStudy.pronunciation.fixtures";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { wordsOf } from "@/entities/learning/videoStudy/videoStudy.selectors";
import type { TranscriptSegment, TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import type { Locale } from "@/i18n/routing";
import { isChineseLesson, piecesOf } from "./videoLessons.chinese";
import { CUE_FLAGS, LONG_CUE_WORDS, SUGGESTED_KEY_SENTENCES, type CueFlag } from "./videoLessons.constants";
import { glossaryLookup, suggestVocabulary } from "./videoLessons.drafts";
import type { VideoLessonDraft } from "./videoLessons.types";

/** One caption with everything that belongs to it, so an edit never has to keep four lists in step. */
type CueRow = { cue: TranscriptSegment; translation: string; isKey: boolean; flag: CueFlag | undefined };

const GLOSSARY_WEIGHT = 3;
const MIN_KEY_WORDS = 2;
const SPACE = " ";
const SENTENCE_BREAK = /[.!?。！？…,，]\s*/g;

function rowsOf(draft: VideoLessonDraft): CueRow[] {
  const keys = new Set(draft.keyCueIndexes);
  return draft.cues.map((cue, index) => ({
    cue,
    translation: draft.translations[index] ?? "",
    isKey: keys.has(index),
    flag: draft.cueFlags[String(index)],
  }));
}

function withRows(draft: VideoLessonDraft, rows: readonly CueRow[]): VideoLessonDraft {
  return {
    ...draft,
    cues: rows.map((row) => row.cue),
    translations: rows.some((row) => row.translation) ? rows.map((row) => row.translation) : [],
    keyCueIndexes: rows.flatMap((row, index) => (row.isKey ? [index] : [])),
    cueFlags: Object.fromEntries(
      rows.flatMap((row, index) => (row.flag ? [[String(index), row.flag] as const] : [])),
    ),
  };
}

const lengthFlag = (text: string, language: string): CueFlag | undefined =>
  wordsOf(text, language).length > LONG_CUE_WORDS ? CUE_FLAGS.LONG : undefined;

/** A changed sentence needs new readings; words nobody knows the reading of get none, never a guess. */
function cueWithText(draft: VideoLessonDraft, cue: TranscriptSegment, text: string): TranscriptSegment {
  const { words: _words, pieces, ...rest } = cue;
  if (text === cue.text) return cue;
  if (!pieces || draft.isStored) return { ...rest, text };
  if (isChineseLesson(draft.language)) return { ...rest, text, pieces: piecesOf(text, draft.reading) };
  return draft.language === CONTENT_LANGUAGES.EN
    ? { ...rest, text, pieces: ipaPieces(text) }
    : { ...rest, text };
}

/** Words point at their sentence by its text, so they follow it to whichever new text still has the word. */
function relinkWords(
  draft: VideoLessonDraft,
  before: readonly string[],
  after: readonly string[],
): VideoLessonDraft {
  const old = new Set(before);
  return {
    ...draft,
    vocabulary: draft.vocabulary.map((word) =>
      old.has(word.sentence)
        ? {
            ...word,
            sentence:
              after.find((text) => text.toLocaleLowerCase().includes(word.word.toLocaleLowerCase())) ??
              after[0] ??
              "",
          }
        : word,
    ),
  };
}

function replaceRows(
  draft: VideoLessonDraft,
  index: number,
  count: number,
  next: readonly CueRow[],
): VideoLessonDraft {
  const rows = rowsOf(draft);
  const before = rows.slice(index, index + count).map((row) => row.cue.text);
  rows.splice(index, count, ...next);
  return relinkWords(
    withRows(draft, rows),
    before,
    next.map((row) => row.cue.text),
  );
}

export function toggleKeyCue(draft: VideoLessonDraft, index: number): VideoLessonDraft {
  return withRows(
    draft,
    rowsOf(draft).map((row, at) => (at === index ? { ...row, isKey: !row.isKey } : row)),
  );
}

/** The teacher has looked at the sentence and it is fine as it is. */
export function clearCueFlag(draft: VideoLessonDraft, index: number): VideoLessonDraft {
  return withRows(
    draft,
    rowsOf(draft).map((row, at) => (at === index ? { ...row, flag: undefined } : row)),
  );
}

export function editCue(
  draft: VideoLessonDraft,
  index: number,
  change: { text: string; translation: string },
): VideoLessonDraft {
  const row = rowsOf(draft)[index];
  const text = change.text.trim();
  if (!row || !text) return draft;
  return replaceRows(draft, index, 1, [
    {
      ...row,
      cue: cueWithText(draft, row.cue, text),
      translation: change.translation.trim(),
      flag: lengthFlag(text, draft.language),
    },
  ]);
}

export function mergeWithNext(draft: VideoLessonDraft, index: number): VideoLessonDraft {
  const [row, next] = rowsOf(draft).slice(index, index + 2);
  if (!row || !next) return draft;
  const text = [row.cue.text, next.cue.text].join(isChineseLesson(draft.language) ? "" : SPACE);
  return replaceRows(draft, index, 2, [
    {
      cue: { ...cueWithText(draft, row.cue, text), endMs: next.cue.endMs },
      translation: [row.translation, next.translation].filter(Boolean).join(SPACE),
      isKey: row.isKey || next.isKey,
      flag: lengthFlag(text, draft.language),
    },
  ]);
}

/** Where to cut a sentence nobody pointed into: after the punctuation closest to its middle, else between two words. */
export function naturalSplit(text: string): number {
  const middle = text.length / 2;
  const inside = (position: number) =>
    text.slice(0, position).trim().length > 0 && text.slice(position).trim().length > 0;
  const nearest = (positions: number[]) =>
    positions.filter(inside).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
  return (
    nearest([...text.matchAll(SENTENCE_BREAK)].map((match) => match.index + match[0].length)) ??
    nearest([...text.matchAll(/\s+/g)].map((match) => match.index)) ??
    Math.ceil(middle)
  );
}

/**
 * Cuts one sentence in two at a character. The time is shared by length, which is close enough to
 * play from; the meaning stays with the first half, for the teacher to move the rest.
 */
export function splitCue(draft: VideoLessonDraft, index: number, position: number): VideoLessonDraft {
  const row = rowsOf(draft)[index];
  if (!row) return draft;
  const first = row.cue.text.slice(0, position).trim();
  const second = row.cue.text.slice(position).trim();
  if (!first || !second) return draft;
  const { startMs, endMs } = row.cue;
  const cutMs = Math.round(startMs + ((endMs - startMs) * first.length) / (first.length + second.length));
  return replaceRows(draft, index, 1, [
    {
      ...row,
      cue: { ...cueWithText(draft, row.cue, first), endMs: cutMs },
      flag: lengthFlag(first, draft.language),
    },
    {
      cue: { ...cueWithText(draft, row.cue, second), startMs: cutMs },
      translation: "",
      isKey: false,
      flag: lengthFlag(second, draft.language),
    },
  ]);
}

/** Sentences worth learning: long enough to practise, short enough to remember, with words the glossary knows. */
function suggestKeyCues(draft: VideoLessonDraft, glossary: TranscriptView["glossary"]): number[] {
  return draft.cues
    .map((cue, index) => {
      const words = wordsOf(cue.text, draft.language);
      const known = words.filter((word) => glossary[word.toLocaleLowerCase()]).length;
      return { index, length: words.length, score: known * GLOSSARY_WEIGHT + words.length };
    })
    .filter((item) => item.length >= MIN_KEY_WORDS && !draft.cueFlags[String(item.index)])
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, SUGGESTED_KEY_SENTENCES)
    .map((item) => item.index)
    .sort((a, b) => a - b);
}

/** What the teacher finds on opening a new lesson: doubtful captions marked, sentences and words picked. */
export function withSuggestions(
  draft: VideoLessonDraft,
  glossary: TranscriptView["glossary"],
  locale: Locale,
  unclearStarts: readonly number[],
): VideoLessonDraft {
  const flagged = withRows(
    draft,
    rowsOf(draft).map((row) => ({
      ...row,
      flag: unclearStarts.includes(row.cue.startMs)
        ? CUE_FLAGS.UNCLEAR
        : lengthFlag(row.cue.text, draft.language),
    })),
  );
  const picked = { ...flagged, keyCueIndexes: suggestKeyCues(flagged, glossary) };
  return { ...picked, vocabulary: suggestVocabulary(picked, glossaryLookup(glossary, locale)) };
}

/** The key sentence a word comes from, for a word the teacher types by hand. */
export function sentenceWith(draft: VideoLessonDraft, word: string): string | undefined {
  const lemma = lemmaOf(word, draft.language);
  const has = (text: string) =>
    text.toLocaleLowerCase().includes(word.trim().toLocaleLowerCase()) ||
    wordsOf(text, draft.language).some((item) => lemmaOf(item, draft.language) === lemma);
  const texts = [
    ...draft.keyCueIndexes.map((index) => draft.cues[index]?.text ?? ""),
    ...draft.cues.map((cue) => cue.text),
  ];
  return word.trim() ? texts.find(has) : undefined;
}
