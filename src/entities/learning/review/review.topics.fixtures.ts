/*
 * Which topic the sample words belong to. It stands in for the backend, which will sort a word by its
 * meaning and the sentence it was saved from; here the answer is simply written down. Words left out
 * of the sample stay without a topic, as an unclear word will.
 */
import { DEFAULT_REVIEW_LANGUAGE } from "./review.constants";
import { TOPIC_CHOICES, WORD_TOPICS as T } from "./review.topics.constants";
import type { ReviewCard, WordTopic } from "./review.types";

type SampleLanguageWord = {
  language: string;
  surface: string;
  pronunciation: readonly string[];
  meaning: string;
  partOfSpeech: string;
  sentence: string;
  topic: WordTopic;
  /** Days until it is asked again; null for a word never answered. */
  dueInDays: number | null;
};

const TOPIC_WORDS: Partial<Record<WordTopic, readonly string[]>> = {
  [T.FEELINGS]: ["worry", "passion", "mourn", "cherish", "nightmare", "inspire", "hesitate", "reluctant"],
  [T.CHARACTER]: [
    "genuine",
    "resilient",
    "courage",
    "humble",
    "diligent",
    "reckless",
    "reliable",
    "flexible",
    "polite",
  ],
  [T.PEOPLE]: ["betray", "conflict", "rumor", "whisper"],
  [T.SCHOOL]: ["scholar", "outline", "revise", "concise", "linking word"],
  [T.WORK]: ["deadline", "priority", "negotiate", "estimate"],
  [T.MONEY]: ["bargain", "merchant", "prosper", "scarce"],
  [T.TRAVEL]: ["journey", "voyage", "wander", "commute"],
  [T.NATURE]: ["meadow", "harvest", "vast", "shelter", "fierce"],
  [T.ARTS]: ["rockstar", "vivid", "compelling"],
  [T.TECHNOLOGY]: ["element", "attribute", "selector", "stylesheet", "query", "responsive", "schema"],
  [T.CULTURE]: ["ancient", "oath", "pilgrim", "quest", "treasure", "lantern"],
};

const SUGGESTIONS: Record<string, readonly WordTopic[]> = {
  tender: [T.FEELINGS, T.CHARACTER],
  fragile: [T.HOME, T.FEELINGS],
  thrive: [T.MONEY, T.NATURE],
  obstacle: [T.TRAVEL, T.WORK],
  outcome: [T.LAW, T.SPORTS],
  request: [T.TECHNOLOGY, T.WORK],
  validate: [T.TECHNOLOGY, T.WORK],
  sustain: [T.HEALTH, T.CHARACTER],
};

export const SAMPLE_LANGUAGE_WORDS: readonly SampleLanguageWord[] = [
  {
    language: "zh",
    surface: "担心",
    pronunciation: ["dān xīn"],
    meaning: "lo lắng",
    partOfSpeech: "verb",
    sentence: "别担心，一切都会好的。",
    topic: T.FEELINGS,
    dueInDays: 0,
  },
  {
    language: "zh",
    surface: "护照",
    pronunciation: ["hù zhào"],
    meaning: "hộ chiếu",
    partOfSpeech: "noun",
    sentence: "出国旅行要带护照。",
    topic: T.TRAVEL,
    dueInDays: 4,
  },
  {
    language: "zh",
    surface: "面条",
    pronunciation: ["miàn tiáo"],
    meaning: "mì sợi",
    partOfSpeech: "noun",
    sentence: "我中午吃了一碗面条。",
    topic: T.FOOD,
    dueInDays: 0,
  },
  {
    language: "zh",
    surface: "便宜",
    pronunciation: ["pián yi"],
    meaning: "rẻ",
    partOfSpeech: "adj",
    sentence: "这家店的东西很便宜。",
    topic: T.MONEY,
    dueInDays: null,
  },
  {
    language: "ja",
    surface: "切符",
    pronunciation: ["kippu"],
    meaning: "vé tàu xe",
    partOfSpeech: "noun",
    sentence: "駅で切符を買いました。",
    topic: T.TRAVEL,
    dueInDays: 0,
  },
  {
    language: "ja",
    surface: "嬉しい",
    pronunciation: ["ureshii"],
    meaning: "vui mừng",
    partOfSpeech: "adj",
    sentence: "会えてとても嬉しいです。",
    topic: T.FEELINGS,
    dueInDays: 9,
  },
  {
    language: "ja",
    surface: "卵",
    pronunciation: ["tamago"],
    meaning: "trứng",
    partOfSpeech: "noun",
    sentence: "朝ごはんに卵を食べた。",
    topic: T.FOOD,
    dueInDays: 2,
  },
  {
    language: "ko",
    surface: "걱정",
    pronunciation: ["geokjeong"],
    meaning: "nỗi lo",
    partOfSpeech: "noun",
    sentence: "걱정이 많아서 잠을 못 잤어요.",
    topic: T.FEELINGS,
    dueInDays: 1,
  },
  {
    language: "ko",
    surface: "여행",
    pronunciation: ["yeohaeng"],
    meaning: "chuyến du lịch",
    partOfSpeech: "noun",
    sentence: "여름에 제주도로 여행을 갔어요.",
    topic: T.TRAVEL,
    dueInDays: null,
  },
  {
    language: "ko",
    surface: "김치",
    pronunciation: ["gimchi"],
    meaning: "kim chi",
    partOfSpeech: "noun",
    sentence: "김치는 맵지만 맛있어요.",
    topic: T.FOOD,
    dueInDays: 12,
  },
  {
    language: "fr",
    surface: "avocat",
    pronunciation: ["a.vɔ.ka"],
    meaning: "quả bơ",
    partOfSpeech: "noun",
    sentence: "J'ai mis de l'avocat dans la salade.",
    topic: T.FOOD,
    dueInDays: 0,
  },
  {
    language: "fr",
    surface: "vol",
    pronunciation: ["vɔl"],
    meaning: "chuyến bay",
    partOfSpeech: "noun",
    sentence: "Le vol pour Hanoï est retardé.",
    topic: T.TRAVEL,
    dueInDays: 6,
  },
];

const topicByWord = new Map<string, WordTopic>([
  ...Object.entries(TOPIC_WORDS).flatMap(([topic, words]) =>
    words.map((word): [string, WordTopic] => [`${DEFAULT_REVIEW_LANGUAGE}:${word}`, topic as WordTopic]),
  ),
  ...SAMPLE_LANGUAGE_WORDS.map(({ language, surface, topic }): [string, WordTopic] => [
    `${language}:${surface}`,
    topic,
  ]),
]);

export function sampleTopicOf(
  lemma: string,
  language: string,
): Pick<ReviewCard, "topic" | "topicChoice" | "topicSuggestions"> {
  return {
    topic: topicByWord.get(`${language}:${lemma}`) ?? null,
    topicChoice: TOPIC_CHOICES.AUTOMATIC,
    topicSuggestions: language === DEFAULT_REVIEW_LANGUAGE ? [...(SUGGESTIONS[lemma] ?? [])] : [],
  };
}
