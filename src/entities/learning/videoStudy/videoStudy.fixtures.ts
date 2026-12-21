/*
 * Sample content for the video-study mock. There is no `videoStudy.api.ts` and no mock handler:
 * nothing answers over HTTP yet. When the backend `video-transcripts` contract (plan TL-7, E1/E2)
 * lands, `videoStudy.queries.ts` replaces the lookups at the bottom of this file and the segment
 * arrays below stay only as test data.
 *
 * LICENSING (decision D3). Both videos are Blender Foundation open movies released under the
 * Creative Commons Attribution 3.0 licence, which allows reuse with credit. Only a 2-3 minute
 * excerpt of each transcript is kept.
 *
 *   Tears of Steel
 *     video id   R6MlUcmOul8   https://www.youtube.com/watch?v=R6MlUcmOul8
 *     channel    Blender
 *     licence    CC BY 3.0 ("(CC) Blender Foundation | mango.blender.org"); the video description
 *                states the film and all raw material are under the Creative Commons 3.0 Attribution
 *                licence, and https://mango.blender.org repeats it.
 *     cues       the official English and Spanish subtitle files published with the film
 *                (download.blender.org/demo/movies/ToS/subtitles/TOS-en.srt, TOS-es.srt),
 *                excerpt 03:11 - 05:59, one cue left out for language.
 *
 *   Sintel
 *     video id   eRsGyueVLvQ   https://www.youtube.com/watch?v=eRsGyueVLvQ
 *     channel    Blender
 *     licence    CC BY 3.0: https://durian.blender.org/sharing/ ("The results of the Durian Open
 *                Movie project are being licensed under the Creative Commons Attribution 3.0 license").
 *     cues       the official English and Spanish subtitle files
 *                (durian.blender.org/wp-content/content/subtitles/sintel_en.srt, sintel_es.srt),
 *                excerpt 01:47 - 03:52.
 *
 * The `vi` tracks are Vietnamese translations written for this mock; they reuse the timings of the
 * English cues and are not YouTube output. Timings are the licensor's own, not estimated.
 *
 * GAPS. (1) No non-English-audio video with a verifiable reuse licence was found, so every
 * study track is English; Spanish and Vietnamese are translation tracks. (2) `en-auto` is a
 * presentational stand-in for a YouTube auto-generated track: it reuses the English manual cues
 * so the "auto" badge and word-by-word highlight can be reviewed. It is not ASR output.
 * (3) The caption service named in the plan was unreachable while this fixture was prepared, which
 * is why the licensor's subtitle files were used instead.
 */
import {
  CONTENT_LANGUAGES,
  FAILURE_CODES,
  TRACK_KINDS,
  TRANSCRIPT_STATUSES,
  type FailureCode,
} from "./videoStudy.constants";
import { SINTEL_ZH, SINTEL_ZH_TW, withIpa } from "./videoStudy.pronunciation.fixtures";
import type {
  CaptionTrack,
  GlossaryEntry,
  TranscriptSegment,
  TranscriptView,
  VideoSource,
} from "./videoStudy.types";

const BLENDER_CHANNEL = "Blender";
const BLENDER_ATTRIBUTION = "(CC) Blender Foundation";
const MS_PER_SECOND = 1000;

const TEARS_EN: TranscriptSegment[] = withIpa([
  { startMs: 191000, endMs: 192000, text: "Are you ready?" },
  { startMs: 193000, endMs: 195000, text: "Of course you're ready, you're a rockstar." },
  { startMs: 197000, endMs: 198000, text: "How's it looking, Barley?" },
  { startMs: 199000, endMs: 201000, text: "We should have about ten minutes..." },
  { startMs: 201500, endMs: 203000, text: "Well that's perfect." },
  { startMs: 203500, endMs: 206500, text: "We're on in one! All systems go! Yeah you, go!" },
  { startMs: 213000, endMs: 217000, text: "I love it! Come on, go!" },
  { startMs: 223000, endMs: 224000, text: "That's nice." },
  { startMs: 224500, endMs: 225700, text: "Nothing to worry about." },
  { startMs: 226000, endMs: 227000, text: "Thom." },
  { startMs: 231000, endMs: 233000, text: "There she is." },
  { startMs: 233500, endMs: 234500, text: "Now." },
  { startMs: 235000, endMs: 236000, text: "You love her." },
  { startMs: 237000, endMs: 238500, text: "She is your passion!" },
  { startMs: 240000, endMs: 241000, text: "Be tender to her." },
  { startMs: 241500, endMs: 244500, text: "Be honest! Eh- be tender." },
  { startMs: 245000, endMs: 248000, text: "Remind her what love is." },
  { startMs: 292000, endMs: 295000, text: "...and, action!" },
  { startMs: 296500, endMs: 298000, text: "Memory overwrite in progress!" },
  { startMs: 299000, endMs: 301000, text: "You're a jerk, Thom!" },
  { startMs: 302500, endMs: 305000, text: "Ohp- Sorry! Sorry." },
  { startMs: 316000, endMs: 317000, text: "Look Celia." },
  { startMs: 318000, endMs: 320000, text: "We have to follow our passions." },
  { startMs: 321000, endMs: 323000, text: "You have your robotics..." },
  { startMs: 325000, endMs: 328000, text: "...and I just want to be awesome in space." },
  { startMs: 339000, endMs: 341000, text: "Okay, they're coming. Two minutes left!" },
  { startMs: 343000, endMs: 344000, text: "Speed it up, Thom!" },
  { startMs: 345000, endMs: 346000, text: "Vivacissimo!" },
  {
    startMs: 347000,
    endMs: 350000,
    text: "Why don't you just admit that you're freaked out by my robot hand?",
  },
  { startMs: 356000, endMs: 359000, text: "Listen Celia, I was young..." },
]);

const TEARS_ES: TranscriptSegment[] = [
  { startMs: 191000, endMs: 192000, text: "¿Estás listo?" },
  { startMs: 193000, endMs: 195000, text: "Claro que estás listo. ¡Eres una estrella!" },
  { startMs: 197000, endMs: 198000, text: "¿Cómo lo ves, Barley?" },
  { startMs: 199000, endMs: 201000, text: "Debemos tener unos diez minutos..." },
  { startMs: 201500, endMs: 203000, text: "Bueno, perfecto." },
  { startMs: 203500, endMs: 206500, text: "¡Empezamos en uno! ¡Todos los sistemas encendidos! Sí, tú. ¡Vé!" },
  { startMs: 213000, endMs: 217000, text: "¡Me encanta! ¡Vamos!" },
  { startMs: 223000, endMs: 224000, text: "Está muy bien." },
  { startMs: 224500, endMs: 225700, text: "Nada de qué preocuparse." },
  { startMs: 226000, endMs: 227000, text: "Thom." },
  { startMs: 231000, endMs: 233000, text: "Allí está ella." },
  { startMs: 233500, endMs: 234500, text: "Ahora." },
  { startMs: 235000, endMs: 236000, text: "Tú la amas." },
  { startMs: 237000, endMs: 238500, text: "¡Ella es tu pasión!" },
  { startMs: 240000, endMs: 241000, text: "Sé tierno con ella." },
  { startMs: 241500, endMs: 244500, text: "¡Sé honesto! Eh- sé tierno." },
  { startMs: 245000, endMs: 248000, text: "Recuérdale lo que es el amor." },
  { startMs: 292000, endMs: 295000, text: "...y, acción!" },
  { startMs: 296500, endMs: 298000, text: "¡Sobreescritura de la memoria en progreso!" },
  { startMs: 299000, endMs: 301000, text: "¡Eres un imbécil, Thom!" },
  { startMs: 302500, endMs: 305000, text: "Ups- ¡Perdón! Perdón." },
  { startMs: 316000, endMs: 317000, text: "Mira Celia." },
  { startMs: 318000, endMs: 320000, text: "Debemos seguir nuestras pasiones." },
  { startMs: 321000, endMs: 323000, text: "Tú tienes tu robótica..." },
  { startMs: 325000, endMs: 328000, text: "...y yo sólo quiero ser el fantástico en el espacio." },
  { startMs: 339000, endMs: 341000, text: "Están en camino. ¡Quedan dos minutos!" },
  { startMs: 343000, endMs: 344000, text: "¡Apresúrate, Thom!" },
  { startMs: 345000, endMs: 346000, text: "¡Vivacissimo!" },
  { startMs: 347000, endMs: 350000, text: "¡¿Por qué no admites que te da miedo mi brazo robot?!" },
  { startMs: 356000, endMs: 359000, text: "Escucha Celia, yo era joven..." },
];

const TEARS_VI: TranscriptSegment[] = [
  { startMs: 191000, endMs: 192000, text: "Sẵn sàng chưa?" },
  { startMs: 193000, endMs: 195000, text: "Tất nhiên là sẵn sàng rồi, cậu là ngôi sao mà." },
  { startMs: 197000, endMs: 198000, text: "Trông thế nào, Barley?" },
  { startMs: 199000, endMs: 201000, text: "Chúng ta còn khoảng mười phút..." },
  { startMs: 201500, endMs: 203000, text: "Vậy thì tuyệt." },
  {
    startMs: 203500,
    endMs: 206500,
    text: "Còn một phút nữa là lên sóng! Mọi hệ thống sẵn sàng! Phải, đúng là cậu đấy, đi đi!",
  },
  { startMs: 213000, endMs: 217000, text: "Tuyệt quá! Nào, đi thôi!" },
  { startMs: 223000, endMs: 224000, text: "Ổn rồi." },
  { startMs: 224500, endMs: 225700, text: "Không có gì phải lo." },
  { startMs: 226000, endMs: 227000, text: "Thom." },
  { startMs: 231000, endMs: 233000, text: "Cô ấy kia rồi." },
  { startMs: 233500, endMs: 234500, text: "Bây giờ." },
  { startMs: 235000, endMs: 236000, text: "Cậu yêu cô ấy." },
  { startMs: 237000, endMs: 238500, text: "Cô ấy là niềm đam mê của cậu!" },
  { startMs: 240000, endMs: 241000, text: "Hãy dịu dàng với cô ấy." },
  { startMs: 241500, endMs: 244500, text: "Hãy thành thật! Ờ... hãy dịu dàng." },
  { startMs: 245000, endMs: 248000, text: "Hãy nhắc cô ấy tình yêu là gì." },
  { startMs: 292000, endMs: 295000, text: "...và, bắt đầu!" },
  { startMs: 296500, endMs: 298000, text: "Đang ghi đè bộ nhớ!" },
  { startMs: 299000, endMs: 301000, text: "Anh đúng là đồ khốn, Thom!" },
  { startMs: 302500, endMs: 305000, text: "Ối! Xin lỗi! Xin lỗi." },
  { startMs: 316000, endMs: 317000, text: "Nghe này, Celia." },
  { startMs: 318000, endMs: 320000, text: "Chúng ta phải theo đuổi đam mê của mình." },
  { startMs: 321000, endMs: 323000, text: "Em có ngành robot của em..." },
  { startMs: 325000, endMs: 328000, text: "...còn anh chỉ muốn trở nên tuyệt vời ngoài không gian." },
  { startMs: 339000, endMs: 341000, text: "Được rồi, họ đang đến. Còn hai phút!" },
  { startMs: 343000, endMs: 344000, text: "Nhanh lên, Thom!" },
  { startMs: 345000, endMs: 346000, text: "Thật nhanh!" },
  { startMs: 347000, endMs: 350000, text: "Sao anh không thừa nhận là anh sợ bàn tay robot của em?" },
  { startMs: 356000, endMs: 359000, text: "Nghe này Celia, hồi đó anh còn trẻ..." },
];

const SINTEL_EN: TranscriptSegment[] = withIpa([
  { startMs: 107250, endMs: 110500, text: "This blade has a dark past." },
  { startMs: 111800, endMs: 115800, text: "It has shed much innocent blood." },
  { startMs: 118000, endMs: 121450, text: "You're a fool for traveling alone, so completely unprepared." },
  { startMs: 121750, endMs: 124800, text: "You're lucky your blood's still flowing." },
  { startMs: 125250, endMs: 126300, text: "Thank you." },
  { startMs: 127500, endMs: 129000, text: "So..." },
  { startMs: 129400, endMs: 133800, text: "What brings you to the land of the gatekeepers?" },
  { startMs: 135000, endMs: 137500, text: "I'm searching for someone." },
  { startMs: 138000, endMs: 142200, text: "Someone very dear? A kindred spirit?" },
  { startMs: 143400, endMs: 145000, text: "A dragon." },
  { startMs: 148850, endMs: 151750, text: "A dangerous quest for a lone hunter." },
  { startMs: 152950, endMs: 155870, text: "I've been alone for as long as I can remember." },
  { startMs: 207250, endMs: 210500, text: "We're almost done. Shhh..." },
  { startMs: 210750, endMs: 213500, text: "Hey, sit still." },
  { startMs: 228250, endMs: 232250, text: "Good night, Scales." },
]);

const SINTEL_ES: TranscriptSegment[] = [
  { startMs: 107250, endMs: 110500, text: "Esta hoja tiene un pasado oscuro." },
  { startMs: 111800, endMs: 115800, text: "Ha derramado mucha sangre inocente." },
  { startMs: 118000, endMs: 121450, text: "Eres una tonta por viajar sola, sin ninguna preparación." },
  { startMs: 121750, endMs: 124800, text: "Tienes suerte de que aún corra sangre por tus venas." },
  { startMs: 125250, endMs: 126300, text: "Gracias." },
  { startMs: 127500, endMs: 129000, text: "Entonces..." },
  { startMs: 129400, endMs: 133800, text: "Qué te trae a la tierra de los guardianes?" },
  { startMs: 135000, endMs: 137500, text: "Estoy buscando a alguien." },
  { startMs: 138000, endMs: 142200, text: "Alguien muy querido? Un alma gemela?" },
  { startMs: 143400, endMs: 145000, text: "Un dragón." },
  { startMs: 148850, endMs: 151750, text: "Una aventura peligrosa para una cazadora solitaria." },
  { startMs: 152950, endMs: 155870, text: "He estado sola desde que tengo memoria." },
  { startMs: 207250, endMs: 210500, text: "Ya casi terminamos. Shhh..." },
  { startMs: 210750, endMs: 213500, text: "Hey, quédate quieto." },
  { startMs: 228250, endMs: 232250, text: "Buenas noches, Scales." },
];

const SINTEL_VI: TranscriptSegment[] = [
  { startMs: 107250, endMs: 110500, text: "Lưỡi kiếm này có một quá khứ đen tối." },
  { startMs: 111800, endMs: 115800, text: "Nó đã đổ rất nhiều máu vô tội." },
  { startMs: 118000, endMs: 121450, text: "Cô thật ngốc khi đi một mình mà chẳng chuẩn bị gì." },
  { startMs: 121750, endMs: 124800, text: "Cô còn may là máu vẫn đang chảy trong người." },
  { startMs: 125250, endMs: 126300, text: "Cảm ơn." },
  { startMs: 127500, endMs: 129000, text: "Vậy..." },
  { startMs: 129400, endMs: 133800, text: "Điều gì đưa cô đến vùng đất của những người gác cổng?" },
  { startMs: 135000, endMs: 137500, text: "Tôi đang tìm một người." },
  { startMs: 138000, endMs: 142200, text: "Một người rất thân thiết? Một tâm hồn đồng điệu?" },
  { startMs: 143400, endMs: 145000, text: "Một con rồng." },
  { startMs: 148850, endMs: 151750, text: "Một chuyến đi nguy hiểm cho một thợ săn đơn độc." },
  { startMs: 152950, endMs: 155870, text: "Tôi đã cô đơn lâu đến mức không nhớ nổi." },
  { startMs: 207250, endMs: 210500, text: "Sắp xong rồi. Suỵt..." },
  { startMs: 210750, endMs: 213500, text: "Này, ngồi yên nào." },
  { startMs: 228250, endMs: 232250, text: "Chúc ngủ ngon, Scales." },
];

const glossary = (vi: string, en: string, zh: string): GlossaryEntry => ({ vi, en, zh });

const TEARS_GLOSSARY: Record<string, GlossaryEntry> = {
  passion: glossary("niềm đam mê", "a strong enthusiasm for something", "热情"),
  passions: glossary("những đam mê", "strong enthusiasms for things", "热情"),
  tender: glossary("dịu dàng, nhẹ nhàng", "gentle and caring", "温柔的"),
  honest: glossary("thành thật", "telling the truth", "诚实的"),
  robotics: glossary("ngành robot", "the study and building of robots", "机器人技术"),
};

const SINTEL_GLOSSARY: Record<string, GlossaryEntry> = {
  blade: glossary("lưỡi kiếm", "the sharp part of a sword or knife", "刀刃"),
  blood: glossary("máu", "the red liquid in the body", "血"),
  dragon: glossary("con rồng", "a large mythical flying reptile", "龙"),
  hunter: glossary("thợ săn", "a person who hunts animals", "猎人"),
  unprepared: glossary("không chuẩn bị", "not ready for what may happen", "没有准备的"),
  黑暗: glossary("đen tối", "dark", "没有光；不光明"),
  过去: glossary("quá khứ", "the past", "以前的时间"),
  无辜: glossary("vô tội", "innocent", "没有罪的"),
  幸运: glossary("may mắn", "lucky", "运气好"),
  土地: glossary("vùng đất", "land", "地方；田地"),
  孤单: glossary("đơn độc", "lonely", "一个人，没有伴"),
  猎人: glossary("thợ săn", "hunter", "打猎的人"),
  危险: glossary("nguy hiểm", "dangerous", "不安全"),
};

const TEARS_SOURCE: VideoSource = {
  videoId: "R6MlUcmOul8",
  title: "Tears of Steel - Blender VFX Open Movie",
  channel: BLENDER_CHANNEL,
  spokenLanguage: CONTENT_LANGUAGES.EN,
  durationSeconds: 734,
  excerptStartMs: 191_000,
  excerptEndMs: 359_000,
  license: {
    name: "CC BY 3.0",
    evidenceUrl: "https://mango.blender.org/",
    attribution: BLENDER_ATTRIBUTION,
  },
  sourceUrl: "https://www.youtube.com/watch?v=R6MlUcmOul8",
};

const SINTEL_SOURCE: VideoSource = {
  videoId: "eRsGyueVLvQ",
  title: "Sintel - Open Movie by Blender Foundation",
  channel: BLENDER_CHANNEL,
  spokenLanguage: CONTENT_LANGUAGES.EN,
  durationSeconds: 888,
  excerptStartMs: 107_250,
  excerptEndMs: 232_250,
  license: {
    name: "CC BY 3.0",
    evidenceUrl: "https://durian.blender.org/sharing/",
    attribution: BLENDER_ATTRIBUTION,
  },
  sourceUrl: "https://www.youtube.com/watch?v=eRsGyueVLvQ",
};

const STUDY_TRACKS: CaptionTrack[] = [
  { id: "en", language: CONTENT_LANGUAGES.EN, kind: TRACK_KINDS.MANUAL },
  { id: "en-auto", language: CONTENT_LANGUAGES.EN, kind: TRACK_KINDS.GENERATED },
  { id: "es", language: CONTENT_LANGUAGES.ES, kind: TRACK_KINDS.MANUAL },
  { id: "vi", language: CONTENT_LANGUAGES.VI, kind: TRACK_KINDS.TRANSLATED },
];

/** Sintel also has two Chinese tracks, to show pinyin and zhuyin. */
const SINTEL_TRACKS: CaptionTrack[] = [
  ...STUDY_TRACKS,
  { id: "zh", language: CONTENT_LANGUAGES.ZH, kind: TRACK_KINDS.MANUAL },
  { id: "zh-TW", language: CONTENT_LANGUAGES.ZH_TW, kind: TRACK_KINDS.MANUAL },
];

/** The mock backend's answer for each known video. Unknown ids fail, see `failureForVideoId`. */
export const VIDEO_FIXTURES: readonly TranscriptView[] = [
  {
    status: TRANSCRIPT_STATUSES.READY,
    source: TEARS_SOURCE,
    tracks: STUDY_TRACKS,
    segmentsByTrack: { en: TEARS_EN, "en-auto": TEARS_EN, es: TEARS_ES, vi: TEARS_VI },
    glossary: TEARS_GLOSSARY,
  },
  {
    status: TRANSCRIPT_STATUSES.READY,
    source: SINTEL_SOURCE,
    tracks: SINTEL_TRACKS,
    segmentsByTrack: {
      en: SINTEL_EN,
      "en-auto": SINTEL_EN,
      es: SINTEL_ES,
      vi: SINTEL_VI,
      zh: SINTEL_ZH,
      "zh-TW": SINTEL_ZH_TW,
    },
    glossary: SINTEL_GLOSSARY,
  },
];

/** Progress shown on the "recent videos" tiles: sentences shadowed so far. */
export type RecentVideo = { videoId: string; shadowedSegments: number };
export const RECENT_VIDEOS: readonly RecentVideo[] = [
  { videoId: TEARS_SOURCE.videoId, shadowedSegments: 12 },
  { videoId: SINTEL_SOURCE.videoId, shadowedSegments: 4 },
];

/** A fixture a visitor can study by pasting its id, for the library's one-click examples. */
export const EXAMPLE_VIDEO_IDS: readonly string[] = VIDEO_FIXTURES.map((fixture) => fixture.source.videoId);

export function findVideoFixture(videoId: string): TranscriptView | undefined {
  return VIDEO_FIXTURES.find((fixture) => fixture.source.videoId === videoId);
}

const MOCK_FAILURES: readonly FailureCode[] = [
  FAILURE_CODES.NO_CAPTIONS,
  FAILURE_CODES.VIDEO_UNAVAILABLE,
  FAILURE_CODES.LOGIN_REQUIRED,
  FAILURE_CODES.UPSTREAM_BLOCKED,
];

/**
 * Mock behaviour only: a video the fixtures do not know fails with a code chosen from its id,
 * so every failed state can be reached by pasting different ids. The real service reports the cause.
 */
export function failureForVideoId(videoId: string): FailureCode {
  let sum = 0;
  for (const character of videoId) sum += character.charCodeAt(0);
  return MOCK_FAILURES[sum % MOCK_FAILURES.length] ?? FAILURE_CODES.NO_CAPTIONS;
}

/** A long synthetic transcript to measure rendering; one line per three seconds. */
export function buildStressSegments(count: number): TranscriptSegment[] {
  const stepMs = 3 * MS_PER_SECOND;
  return Array.from({ length: count }, (_, index) => ({
    startMs: index * stepMs,
    endMs: index * stepMs + 2_500,
    text: `Synthetic sentence number ${index + 1} keeps the transcript long enough to measure scrolling.`,
  }));
}
