import { REVIEW_CARD_TYPES } from "./review.constants";
import { dayQueue, learnerCards, normalizeAnswer } from "./review.selectors";
import { NO_TOPIC, WORD_TOPIC_ORDER } from "./review.topics.constants";
import type { ReviewCard, ReviewStore, TopicFilter, TopicGroup, WordTopic } from "./review.types";

export function isWordTopic(value: string | null): value is WordTopic {
  return WORD_TOPIC_ORDER.some((topic) => topic === value);
}

export function isTopicFilter(value: string | null): value is TopicFilter {
  return value === NO_TOPIC || isWordTopic(value);
}

/** Only words have a topic; a sentence stays with its video. */
export function cardInTopic(card: ReviewCard, topic: TopicFilter): boolean {
  return card.cardType === REVIEW_CARD_TYPES.WORD && (card.topic ?? NO_TOPIC) === topic;
}

/** The learner's words by topic, the fullest first. A topic with no word yet is left out. */
export function topicGroups(
  store: ReviewStore,
  learnerId: string,
  now: string,
  zone: string,
  language: string | null = null,
): TopicGroup[] {
  const cards = learnerCards(store, learnerId).filter((card) => !language || card.language === language);
  return WORD_TOPIC_ORDER.map((topic) => {
    const words = cards.filter((card) => cardInTopic(card, topic));
    return {
      topic,
      words,
      today: dayQueue(store, learnerId, now, { topic, zone, language }).length,
      languages: [...new Set(words.map((card) => card.language))].toSorted(),
    };
  })
    .filter((group) => group.words.length > 0)
    .toSorted((a, b) => b.words.length - a.words.length);
}

/** Ignores case and accents, so "du lich" finds "Du lịch". */
export function topicMatches(name: string, query: string): boolean {
  const needle = normalizeAnswer(query);
  return needle.length > 0 && normalizeAnswer(name).includes(needle);
}

/** The languages the learner has words in, for the language filter. */
export function wordLanguages(cards: readonly ReviewCard[]): string[] {
  return [...new Set(cards.map((card) => card.language))].toSorted();
}
