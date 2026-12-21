import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { SINTEL_ZH, SINTEL_ZH_TW } from "@/entities/learning/videoStudy/videoStudy.pronunciation.fixtures";
import { READING_STYLES, type ReadingStyle } from "./videoLessons.constants";
import type { VideoLessonDraft } from "./videoLessons.types";

const HAN = /\p{Script=Han}/u;
const hanOf = (text: string) => [...text].filter((character) => HAN.test(character));

/** Simplified and traditional are two languages in the contract; a lesson can switch between them. */
export const CHINESE_SCRIPTS: readonly string[] = [CONTENT_LANGUAGES.ZH, CONTENT_LANGUAGES.ZH_TW];
export const isChineseLesson = (language: string) => CHINESE_SCRIPTS.includes(language);

/** The reading each script is usually taught with. */
export const defaultReading = (language: string): ReadingStyle =>
  language === CONTENT_LANGUAGES.ZH_TW ? READING_STYLES.ZHUYIN : READING_STYLES.PINYIN;

/*
 * The mock has no conversion or dictionary service. It knows the characters of the two published
 * Chinese tracks of the sample film, which line up one to one; any other character stays as it is and
 * has no reading.
 */
const toTraditional = new Map<string, string>();
const toSimplified = new Map<string, string>();
const readings: Record<ReadingStyle, Map<string, string>> = { pinyin: new Map(), zhuyin: new Map() };
/** The same character can be said differently in another sentence, so a known sentence keeps its own readings. */
const sentenceReadings: Record<ReadingStyle, Map<string, readonly string[]>> = {
  pinyin: new Map(),
  zhuyin: new Map(),
};

SINTEL_ZH.forEach((simplified, index) => {
  const traditional = SINTEL_ZH_TW[index];
  if (!traditional) return;
  const [short, long] = [hanOf(simplified.text), hanOf(traditional.text)];
  short.forEach((character, at) => {
    const other = long[at];
    if (!other) return;
    toTraditional.set(character, other);
    toSimplified.set(other, character);
    for (const [style, source] of [
      [READING_STYLES.PINYIN, simplified],
      [READING_STYLES.ZHUYIN, traditional],
    ] as const) {
      const reading = source.pronunciation?.[at];
      if (reading) for (const key of [character, other]) readings[style].set(key, reading);
      if (source.pronunciation)
        for (const text of [simplified.text, traditional.text])
          sentenceReadings[style].set(text, source.pronunciation);
    }
  });
});

/** One reading per Chinese character of a sentence, empty where the sample does not know it. */
export function readingsOf(text: string, style: ReadingStyle = READING_STYLES.PINYIN): string[] {
  const known = sentenceReadings[style].get(text);
  return known ? [...known] : hanOf(text).map((character) => readings[style].get(character) ?? "");
}

function convert(text: string, language: string): string {
  const map = language === CONTENT_LANGUAGES.ZH_TW ? toTraditional : toSimplified;
  return [...text].map((character) => map.get(character) ?? character).join("");
}

export function withReading(draft: VideoLessonDraft, reading: ReadingStyle): VideoLessonDraft {
  return {
    ...draft,
    reading,
    cues: draft.cues.map((cue) => ({ ...cue, pronunciation: readingsOf(cue.text, reading) })),
  };
}

/** The whole lesson in the other script. Switching back to the captions' own script drops the "converted" mark. */
export function withScript(draft: VideoLessonDraft, language: string): VideoLessonDraft {
  if (language === draft.language) return draft;
  const { convertedFrom, ...rest } = draft;
  const original = convertedFrom ?? draft.language;
  const converted: VideoLessonDraft = {
    ...rest,
    language,
    ...(original === language ? {} : { convertedFrom: original }),
    cues: draft.cues.map((cue) => ({ ...cue, text: convert(cue.text, language) })),
    vocabulary: draft.vocabulary.map((word) => ({
      ...word,
      word: convert(word.word, language),
      sentence: convert(word.sentence, language),
    })),
  };
  // Without a choice of their own, the teacher gets the reading that script is taught with.
  return draft.reading ? converted : withReading(converted, defaultReading(language));
}
