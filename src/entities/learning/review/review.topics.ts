import { REVIEW_CARD_TYPES, STATE_BUCKETS, TOPIC_SORTS } from "./review.constants";
import { dayQueue, learnerCards } from "./review.selectors";
import { normalizeAnswer } from "@/shared/lib/normalizeAnswer";
import { bucketCounts } from "./review.stats";
import { NO_TOPIC, WORD_TOPIC_ORDER } from "./review.topics.constants";
import type { ReviewCard, ReviewStore, TopicFilter, TopicGroup, TopicSort, WordTopic } from "./review.types";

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

/** The learner's words by topic. A topic with no word yet is left out. */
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
      known: bucketCounts(words)[STATE_BUCKETS.MATURE],
      latestAt: words.reduce((latest, card) => (card.createdAt > latest ? card.createdAt : latest), ""),
      languages: [...new Set(words.map((card) => card.language))].toSorted(),
    };
  }).filter((group) => group.words.length > 0);
}

/** Ties always fall back to the name, so the order never looks random. */
export function sortTopicGroups(
  groups: readonly TopicGroup[],
  sort: TopicSort,
  nameOf: (topic: WordTopic) => string,
  locale: string,
): TopicGroup[] {
  const order: Record<TopicSort, (a: TopicGroup, b: TopicGroup) => number> = {
    [TOPIC_SORTS.WORDS]: (a, b) => (b.count ?? b.words.length) - (a.count ?? a.words.length),
    [TOPIC_SORTS.DUE]: (a, b) => b.today - a.today,
    [TOPIC_SORTS.RECENT]: (a, b) => b.latestAt.localeCompare(a.latestAt),
    [TOPIC_SORTS.NAME]: () => 0,
  };
  return groups.toSorted(
    (a, b) => order[sort](a, b) || nameOf(a.topic).localeCompare(nameOf(b.topic), locale),
  );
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
