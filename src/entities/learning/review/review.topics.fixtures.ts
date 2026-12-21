/*
 * Which topic the sample words belong to. It stands in for the backend, which will sort a word by its
 * meaning and the sentence it was saved from; here the answer is simply written down. Words left out
 * of the sample stay without a topic, as an unclear word will.
 *
 * Every page that can save a word loads this file, so the sample words themselves stay out of it.
 */
import { DEFAULT_REVIEW_LANGUAGE } from "./review.constants";
import { TOPIC_CHOICES, WORD_TOPICS as T } from "./review.topics.constants";
import type { ReviewCard, WordTopic } from "./review.types";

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

const OTHER_LANGUAGE_WORDS: Readonly<Record<string, WordTopic>> = {
  "zh:担心": T.FEELINGS,
  "zh:护照": T.TRAVEL,
  "zh:面条": T.FOOD,
  "zh:便宜": T.MONEY,
  "ja:切符": T.TRAVEL,
  "ja:嬉しい": T.FEELINGS,
  "ja:卵": T.FOOD,
  "ko:걱정": T.FEELINGS,
  "ko:여행": T.TRAVEL,
  "ko:김치": T.FOOD,
  "fr:avocat": T.FOOD,
  "fr:vol": T.TRAVEL,
};

const topicByWord = new Map<string, WordTopic>([
  ...Object.entries(TOPIC_WORDS).flatMap(([topic, words]) =>
    words.map((word): [string, WordTopic] => [`${DEFAULT_REVIEW_LANGUAGE}:${word}`, topic as WordTopic]),
  ),
  ...Object.entries(OTHER_LANGUAGE_WORDS),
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
