import type { PublicVideo } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_CAPTIONS as C,
  PUBLIC_VIDEO_KINDS as K,
  PUBLIC_VIDEO_LENGTHS as L,
  PUBLIC_VIDEO_LEVELS as V,
  PUBLIC_VIDEO_TOPICS as T,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";

/** Invented videos and channels for the mock backend. */
export type MockPublicVideo = PublicVideo & {
  hidden: boolean;
  reason?: string;
  changedAt?: string;
};

type Row = [language: string, title: string, channel: string];

const ROWS: readonly Row[] = [
  ["en", "A morning at the neighbourhood market", "Example Street Stories"],
  ["it", "Una passeggiata tra i mercati di quartiere", "Canale Esempio"],
  ["zh", "周末在公园散步", "示例频道"],
  ["ja", "朝ごはんを作りながら話そう", "サンプル台所"],
  ["en", "How a small library keeps its doors open", "Sample Town News"],
  ["ko", "처음 가 보는 동네 카페", "예시 채널"],
  ["vi", "Một ngày ở vườn rau sau nhà", "Kênh Ví Dụ"],
  ["it", "Come preparare la pasta fatta in casa", "Cucina di Prova"],
  ["en", "Talking about the weather without small words", "Plain Talk Sample"],
  ["fr", "Le voyage d'une lettre", "Chaîne Exemple"],
  ["zh", "騎腳踏車去上學", "範例頻道"],
  ["en", "Five questions for a gardener", "Example Street Stories"],
  ["it", "Intervista a un apicoltore", "Canale Esempio"],
  ["en", "The fox and the lantern", "Paper Kite Animations"],
];

const KINDS = [K.VLOG, K.NEWS, K.TALK, K.LESSON, K.INTERVIEW, K.STORY] as const;
const TOPICS = [T.FOOD, T.NATURE, T.TRAVEL, T.SCHOOL, T.CULTURE, T.ANIMALS] as const;
const LEVELS = [V.A2, V.B1, V.B2, V.A1, V.C1] as const;
const DURATIONS = [190, 720, 2_100, 320, 95] as const;
const MEDIUM_FROM_SECONDS = 600;
const LONG_FROM_SECONDS = 1_800;

const lengthOf = (seconds: number) => {
  if (seconds < MEDIUM_FROM_SECONDS) return L.SHORT;
  return seconds < LONG_FROM_SECONDS ? L.MEDIUM : L.LONG;
};

export const mockPublicVideos: MockPublicVideo[] = ROWS.map(([language, title, channelName], index) => {
  const number = String(index + 1).padStart(3, "0");
  const durationSeconds = DURATIONS[index % DURATIONS.length] ?? MEDIUM_FROM_SECONDS;
  // The last one has not been sorted yet.
  const isSorted = index < ROWS.length - 1;
  return {
    videoId: `mockvid_${number}`,
    transcriptId: `mock-public-${number}`,
    title,
    channelName,
    language,
    // One whose spoken language nobody could tell.
    spokenLanguage: isSorted ? language : undefined,
    durationSeconds,
    lengthBand: lengthOf(durationSeconds),
    captionKind: index % 3 === 0 ? C.GENERATED : C.MANUAL,
    captionKindKnown: true,
    learners: (ROWS.length - index) * 7,
    kind: isSorted ? KINDS[index % KINDS.length] : undefined,
    topic: isSorted ? TOPICS[index % TOPICS.length] : undefined,
    level: isSorted ? LEVELS[index % LEVELS.length] : undefined,
    hidden: false,
  };
});
