/**
 * What a saved word is about. One fixed list for every language, so "worry", "担心" and "걱정" are found
 * in the same place. Each value is also an i18n key segment (`learnerReview.topics.names`).
 */
export const WORD_TOPICS = {
  FEELINGS: "feelings",
  CHARACTER: "character",
  PEOPLE: "people",
  HOME: "home",
  FOOD: "food",
  CLOTHES: "clothes",
  HEALTH: "health",
  SCHOOL: "school",
  WORK: "work",
  MONEY: "money",
  TRAVEL: "travel",
  NATURE: "nature",
  ANIMALS: "animals",
  ARTS: "arts",
  SPORTS: "sports",
  TECHNOLOGY: "technology",
  LAW: "law",
  CULTURE: "culture",
} as const;

export const WORD_TOPIC_ORDER = Object.values(WORD_TOPICS);

/** The filter value for words nobody has put in a topic yet; never stored on a card. */
export const NO_TOPIC = "none";

/** Who put the word in its topic. A learner's own choice is never replaced by the automatic one. */
export const TOPIC_CHOICES = { AUTOMATIC: "automatic", LEARNER: "learner" } as const;

/** Offer at most this many likely topics for a word that was not clear enough to sort. */
export const MAX_TOPIC_SUGGESTIONS = 2;
