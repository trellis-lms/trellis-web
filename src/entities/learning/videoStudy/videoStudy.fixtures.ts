/*
 * Sample content for the video-study mock. There is no `videoStudy.api.ts` and no mock handler:
 * nothing answers over HTTP yet. When the backend `video-transcripts` contract (plan TL-7, E1/E2)
 * lands, `videoStudy.queries.ts` replaces the lookups at the bottom of this file and the segment
 * arrays below stay only as test data.
 *
 * LICENSING (decision D3). Both videos are Blender open movies released under Creative Commons
 * Attribution licences, which allow reuse with credit. Only short excerpts of each transcript are
 * kept.
 *
 *   Sprite Fright
 *     video id   _cMxraX_5RE   https://www.youtube.com/watch?v=_cMxraX_5RE
 *     channel    Blender Studio
 *     licence    CC BY 4.0 ("(CC) Blender Foundation | studio.blender.org"), logos and trademarks
 *                excluded: https://studio.blender.org/films/sprite-fright/
 *     cues       the official (not auto-generated) English caption track of the upload, two scenes
 *                (00:17 - 01:10 and 02:57 - 03:56). The `es` track is a translation written for this
 *                mock. Lines with swearing or drinking are left out: the learners are school students.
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
 * English cues and are not YouTube output. English timings are the licensor's own, not estimated.
 *
 * GAPS. (1) No non-English-audio video with a verifiable reuse licence was found, so every
 * study track is English; Spanish and Vietnamese are translation tracks. (2) `en-auto` is a
 * presentational stand-in for a YouTube auto-generated track: it reuses the English manual cues
 * so the "auto" badge and word-by-word highlight can be reviewed. It is not ASR output.
 * (3) The caption service named in the plan was unreachable while the Sintel fixture was prepared,
 * which is why the licensor's subtitle files were used there instead.
 */
import {
  CONTENT_LANGUAGES,
  FAILURE_CODES,
  TRACK_KINDS,
  TRANSCRIPT_STATUSES,
  type FailureCode,
} from "./videoStudy.constants";
import { SINTEL_JA, SINTEL_ZH, SINTEL_ZH_TW, withIpa } from "./videoStudy.pronunciation.fixtures";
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

const SPRITE_EN: TranscriptSegment[] = withIpa([
  { startMs: 17375, endMs: 19458, text: "Hello, Mr. Snail!" },
  { startMs: 19458, endMs: 22333, text: "Aw, you cute little cornu aspersum." },
  { startMs: 22333, endMs: 25125, text: "Latin name bonus-points!" },
  {
    startMs: 44250,
    endMs: 48625,
    text: "C’mon, team! We mustn’t dilly-dally when there’s so much nature to see!",
  },
  {
    startMs: 48625,
    endMs: 53667,
    text: "I was thinking we should call our class project, “Fungis in a Forest!”",
  },
  { startMs: 53667, endMs: 56167, text: "Get it? Because we’re a group of fun guys." },
  { startMs: 57667, endMs: 62458, text: "Shush! That’s a yellow wagtail. And she’s in distress!" },
  { startMs: 62750, endMs: 66333, text: "There, there, my little motacilla flava." },
  { startMs: 67792, endMs: 70042, text: "Oh! Look at her go!" },
  { startMs: 177375, endMs: 179583, text: "They’re absolutely adorable." },
  { startMs: 182000, endMs: 185625, text: "And I bet we’ll make a fortune if we catch one of those things." },
  { startMs: 185625, endMs: 186958, text: "We'd be famous!" },
  { startMs: 186958, endMs: 188292, text: "Get on MTV." },
  { startMs: 188292, endMs: 189875, text: "I wonder what they taste like." },
  { startMs: 189875, endMs: 192500, text: "We really shouldn't disrupt their habitat." },
  { startMs: 192500, endMs: 195917, text: "Right. Sure, sure." },
  { startMs: 195917, endMs: 197500, text: "Greetings." },
  { startMs: 197500, endMs: 199000, text: "Welcome, friends." },
  { startMs: 199000, endMs: 201208, text: "I'll be right down." },
  { startMs: 206250, endMs: 208750, text: "Could I interest you in some peppermint tea?" },
  { startMs: 208750, endMs: 210667, text: "What are you guys?" },
  { startMs: 210667, endMs: 214417, text: "We are Sprites. We sprite balance to the forest." },
  { startMs: 214417, endMs: 219667, text: "We take care of the animals, plants, birds, moss..." },
  { startMs: 221000, endMs: 223917, text: "Guys? Guys, I..." },
  {
    startMs: 226583,
    endMs: 231542,
    text: "Hey, uh, little mushroom geezer, you cool with us camping here for the night?",
  },
  { startMs: 231542, endMs: 236333, text: "Absolutely. A friend of the forest is a friend of the sprites." },
]);

const SPRITE_ES: TranscriptSegment[] = [
  { startMs: 17375, endMs: 19458, text: "¡Hola, señor Caracol!" },
  { startMs: 19458, endMs: 22333, text: "Ay, qué monada de Cornu aspersum." },
  { startMs: 22333, endMs: 25125, text: "¡Puntos extra por el nombre en latín!" },
  {
    startMs: 44250,
    endMs: 48625,
    text: "¡Vamos, equipo! ¡No podemos entretenernos con tanta naturaleza por ver!",
  },
  {
    startMs: 48625,
    endMs: 53667,
    text: "Estaba pensando que podríamos llamar a nuestro trabajo de clase «¡Fungis en un bosque!».",
  },
  { startMs: 53667, endMs: 56167, text: "¿Lo pillas? Porque somos un grupo de tipos divertidos." },
  { startMs: 57667, endMs: 62458, text: "¡Chis! Es una lavandera boyera. ¡Y está en apuros!" },
  { startMs: 62750, endMs: 66333, text: "Ya está, ya está, mi pequeña Motacilla flava." },
  { startMs: 67792, endMs: 70042, text: "¡Oh! ¡Mira cómo vuela!" },
  { startMs: 177375, endMs: 179583, text: "Son absolutamente adorables." },
  {
    startMs: 182000,
    endMs: 185625,
    text: "Y apuesto a que ganaremos una fortuna si atrapamos una de esas cosas.",
  },
  { startMs: 185625, endMs: 186958, text: "¡Seríamos famosos!" },
  { startMs: 186958, endMs: 188292, text: "Saldríamos en MTV." },
  { startMs: 188292, endMs: 189875, text: "Me pregunto a qué sabrán." },
  { startMs: 189875, endMs: 192500, text: "De verdad que no deberíamos alterar su hábitat." },
  { startMs: 192500, endMs: 195917, text: "Vale. Claro, claro." },
  { startMs: 195917, endMs: 197500, text: "Saludos." },
  { startMs: 197500, endMs: 199000, text: "Bienvenidos, amigos." },
  { startMs: 199000, endMs: 201208, text: "Enseguida bajo." },
  { startMs: 206250, endMs: 208750, text: "¿Os apetece un poco de té de menta?" },
  { startMs: 208750, endMs: 210667, text: "¿Qué sois vosotros?" },
  { startMs: 210667, endMs: 214417, text: "Somos los Sprites. Damos equilibrio al bosque." },
  { startMs: 214417, endMs: 219667, text: "Cuidamos de los animales, las plantas, los pájaros, el musgo..." },
  { startMs: 221000, endMs: 223917, text: "¿Chicos? Chicos, yo..." },
  {
    startMs: 226583,
    endMs: 231542,
    text: "Eh, pequeño abuelo seta, ¿te parece bien que acampemos aquí esta noche?",
  },
  { startMs: 231542, endMs: 236333, text: "Por supuesto. Un amigo del bosque es un amigo de los Sprites." },
];

const SPRITE_VI: TranscriptSegment[] = [
  { startMs: 17375, endMs: 19458, text: "Chào ông Ốc Sên!" },
  { startMs: 19458, endMs: 22333, text: "Ôi, bạn Cornu aspersum bé nhỏ dễ thương quá." },
  { startMs: 22333, endMs: 25125, text: "Được cộng điểm vì gọi tên Latinh!" },
  {
    startMs: 44250,
    endMs: 48625,
    text: "Đi nào cả đội! Thiên nhiên còn bao nhiêu thứ để ngắm, đừng có lề mề!",
  },
  {
    startMs: 48625,
    endMs: 53667,
    text: "Tớ đang nghĩ bài tập nhóm của mình nên đặt tên là “Fungis trong rừng!”",
  },
  {
    startMs: 53667,
    endMs: 56167,
    text: "Hiểu không? Vì tụi mình là một nhóm “fun guys”, toàn người vui nhộn.",
  },
  { startMs: 57667, endMs: 62458, text: "Suỵt! Đó là chim chìa vôi vàng. Nó đang gặp nạn!" },
  { startMs: 62750, endMs: 66333, text: "Không sao, không sao đâu, bé Motacilla flava của tớ." },
  { startMs: 67792, endMs: 70042, text: "Ồ! Nhìn nó bay kìa!" },
  { startMs: 177375, endMs: 179583, text: "Chúng đáng yêu hết sức." },
  { startMs: 182000, endMs: 185625, text: "Tớ cá là tụi mình sẽ giàu to nếu bắt được một con." },
  { startMs: 185625, endMs: 186958, text: "Tụi mình sẽ nổi tiếng!" },
  { startMs: 186958, endMs: 188292, text: "Được lên MTV luôn." },
  { startMs: 188292, endMs: 189875, text: "Không biết ăn chúng có vị gì nhỉ." },
  { startMs: 189875, endMs: 192500, text: "Tụi mình thật sự không nên phá môi trường sống của chúng." },
  { startMs: 192500, endMs: 195917, text: "Ừ. Biết rồi, biết rồi." },
  { startMs: 195917, endMs: 197500, text: "Xin chào." },
  { startMs: 197500, endMs: 199000, text: "Chào mừng các bạn." },
  { startMs: 199000, endMs: 201208, text: "Ta xuống ngay đây." },
  { startMs: 206250, endMs: 208750, text: "Ta mời các bạn một chút trà bạc hà nhé?" },
  { startMs: 208750, endMs: 210667, text: "Các người là gì vậy?" },
  { startMs: 210667, endMs: 214417, text: "Bọn ta là Sprite. Bọn ta giữ cân bằng cho khu rừng." },
  { startMs: 214417, endMs: 219667, text: "Bọn ta chăm sóc muông thú, cây cỏ, chim chóc, rêu..." },
  { startMs: 221000, endMs: 223917, text: "Mấy cậu ơi? Mấy cậu, tớ..." },
  {
    startMs: 226583,
    endMs: 231542,
    text: "Này, ông nấm bé nhỏ, tụi cháu cắm trại ở đây đêm nay được không?",
  },
  { startMs: 231542, endMs: 236333, text: "Tất nhiên rồi. Bạn của rừng là bạn của các Sprite." },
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

const SPRITE_GLOSSARY: Record<string, GlossaryEntry> = {
  distress: glossary("sự hoảng sợ, gặp nạn", "great worry or danger", "困境；危难"),
  adorable: glossary("đáng yêu", "very sweet and easy to love", "可爱的"),
  fortune: glossary("gia tài, rất nhiều tiền", "a very large amount of money", "一大笔钱"),
  famous: glossary("nổi tiếng", "known by many people", "著名的"),
  wonder: glossary("tự hỏi", "to want to know something", "想知道"),
  disrupt: glossary("làm xáo trộn", "to stop something from going on normally", "扰乱"),
  habitat: glossary("môi trường sống", "the natural home of an animal or plant", "栖息地"),
  interest: glossary("mời, làm cho muốn", "to make someone want something", "使感兴趣"),
  peppermint: glossary("bạc hà cay", "a plant with a fresh, cool taste", "薄荷"),
  balance: glossary("sự cân bằng", "a state where different things are in the right amounts", "平衡"),
  mushroom: glossary("cây nấm", "a fungus with a stem and a round top", "蘑菇"),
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

const SPRITE_SOURCE: VideoSource = {
  videoId: "_cMxraX_5RE",
  title: "Sprite Fright - Blender Open Movie",
  channel: "Blender Studio",
  spokenLanguage: CONTENT_LANGUAGES.EN,
  durationSeconds: 630,
  excerptStartMs: 17_375,
  excerptEndMs: 236_333,
  license: {
    name: "CC BY 4.0",
    evidenceUrl: "https://studio.blender.org/films/sprite-fright/",
    attribution: "(CC) Blender Foundation | studio.blender.org",
  },
  sourceUrl: "https://www.youtube.com/watch?v=_cMxraX_5RE",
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

/** Sintel also has Chinese tracks, to show pinyin and zhuyin, and a Japanese one, to show kana. */
const SINTEL_TRACKS: CaptionTrack[] = [
  ...STUDY_TRACKS,
  { id: "zh", language: CONTENT_LANGUAGES.ZH, kind: TRACK_KINDS.MANUAL },
  { id: "zh-TW", language: CONTENT_LANGUAGES.ZH_TW, kind: TRACK_KINDS.MANUAL },
  { id: "ja", language: CONTENT_LANGUAGES.JA, kind: TRACK_KINDS.MANUAL },
];

/** The mock backend's answer for each known video. Unknown ids fail, see `failureForVideoId`. */
export const VIDEO_FIXTURES: readonly TranscriptView[] = [
  {
    status: TRANSCRIPT_STATUSES.READY,
    source: SPRITE_SOURCE,
    tracks: STUDY_TRACKS,
    segmentsByTrack: { en: SPRITE_EN, "en-auto": SPRITE_EN, es: SPRITE_ES, vi: SPRITE_VI },
    glossary: SPRITE_GLOSSARY,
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
      ja: SINTEL_JA,
    },
    glossary: SINTEL_GLOSSARY,
  },
];

/** Progress shown on the "recent videos" tiles: sentences shadowed so far. */
export type RecentVideo = { videoId: string; shadowedSegments: number };
export const RECENT_VIDEOS: readonly RecentVideo[] = [
  { videoId: SPRITE_SOURCE.videoId, shadowedSegments: 12 },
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
