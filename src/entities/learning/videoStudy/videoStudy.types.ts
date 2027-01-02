import type { Locale } from "@/i18n/routing";
import type {
  ContentLanguage,
  DictationTokenState,
  FailureCode,
  SelfRating,
  TrackKind,
  TranscriptStatus,
} from "./videoStudy.constants";

export type VideoLicense = {
  /** Short name shown next to the credit, for example `CC BY 3.0`. */
  name: string;
  /** Where the licence for this exact work is stated. */
  evidenceUrl: string;
  /** Credit line the licence requires. */
  attribution: string;
};

export type VideoSource = {
  /** The 11-character YouTube id. */
  videoId: string;
  title: string;
  channel: string;
  /** The language spoken in the video, when known: a transcript in another language is a translation of it. */
  spokenLanguage?: ContentLanguage;
  durationSeconds: number;
  /** Length of the transcript excerpt held in the fixture, which is shorter than the video. */
  excerptStartMs: number;
  excerptEndMs: number;
  license: VideoLicense;
  sourceUrl: string;
};

export type CaptionTrack = {
  /** Stable key such as `en` or `en-auto`; the URL carries it. */
  id: string;
  language: ContentLanguage;
  kind: TrackKind;
  /** The captions' own language tag (`ja-JP`, `zh-TW`), only on a backend transcript. */
  sourceTag?: string;
};

export type TimedWord = { text: string; startMs: number; endMs: number };

/**
 * A stretch of a line that is read as one: a Chinese character, an English word, or the kanji of a
 * Japanese word without its kana. The pieces of a line joined together are its text, exactly.
 */
export type ReadingPiece = {
  text: string;
  /** Kana for Japanese; pinyin and zhuyin together for Chinese; IPA only on the English samples. */
  readings?: { kana?: string; pinyin?: string; zhuyin?: string; ipa?: string };
  /** The reading may be wrong, so it never marks an answer wrong. */
  isUncertain?: boolean;
};

export type TranscriptSegment = {
  startMs: number;
  endMs: number;
  text: string;
  /** Present when the track has word timings; otherwise the selectors estimate them. */
  words?: TimedWord[];
  /** How the line is read. Absent when nobody knows: it is never guessed. */
  pieces?: readonly ReadingPiece[] | undefined;
};

export type GlossaryEntry = Record<Locale, string>;

/** What the mock backend would return for one video: the tracks and one segment list per track. */
export type TranscriptView = {
  status: TranscriptStatus;
  source: VideoSource;
  tracks: CaptionTrack[];
  segmentsByTrack: Record<string, TranscriptSegment[]>;
  /** Lower-case word -> meaning in each UI language. A tiny hand-written list: there is no dictionary yet. */
  glossary: Record<string, GlossaryEntry>;
  /** Languages with a saved machine translation on the backend; empty for samples and local transcripts. */
  storedTranslations?: readonly string[];
};

export type VideoFailure = { videoId: string; status: "failed"; failureCode: FailureCode };

export type SavedWord = {
  id: string;
  word: string;
  /** The learner's own meaning, or the glossary one when the fixture had it. */
  meaning: string;
  /** How the word is said, as its card keeps it; left out where it is not known. */
  pronunciation?: readonly string[];
  sentence: string;
  startMs: number;
  endMs: number;
};

export type ShadowingAttempt = {
  segmentIndex: number;
  rating: SelfRating;
};

export type DictationToken = { text: string; state: DictationTokenState };
export type DictationResult = { tokens: DictationToken[]; accuracy: number };

export type ClozePart =
  | { kind: "text"; text: string }
  /** `start` and `end` are the UTF-16 offsets of the hidden word in the sentence. */
  | { kind: "blank"; answer: string; slot: number; start: number; end: number };
