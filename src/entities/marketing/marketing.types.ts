import type { CourseArt, CourseLanguage, CourseLevel } from "@/entities/learning/learning.constants";

/**
 * Landing-page content. It is a domain of its own: these figures are claims the product makes
 * about itself, not read models of courses, and they change for different reasons.
 */

export type MarketingStat = {
  key: "learners" | "courses" | "educators" | "rating";
  /** The figure the hero counts up to. */
  value: number;
  decimals: number;
  /** Printed right after the number, e.g. `+` or `/5`. */
  suffix: string;
};

export type MarketingFeature = {
  key: "structured" | "aiPractice" | "progress" | "teach";
};

export type FeaturedCourse = {
  slug: string;
  title: string;
  level: CourseLevel;
  /** Course length as the catalogue advertises it. */
  weeks: number;
  /** Total video length, shown on the thumbnail the way a video site shows it. */
  durationMinutes: number;
  /**
   * The two-to-four word line printed over the thumbnail. Course content, like the title, so it
   * stays in the course's own language and out of i18n.
   */
  thumbnailHook: string;
  /** 0-5, one decimal. */
  rating: number;
  /** Already abbreviated, e.g. `2.1k`: the index supplies it, the UI does not round. */
  ratingCount: string;
  art: CourseArt;
  language: CourseLanguage;
  /** Shown under the title the way a course catalogue credits its teacher. */
  instructor: string;
  /** One line for the quick view that opens when a card is hovered for a moment. */
  summary: string;
  lessonCount: number;
  /** Marks the small badge over the thumbnail; at most a few courses carry it. */
  isBestseller?: boolean;
};

export type HeroHighlight = {
  key: "progress" | "tutor";
};

/** Catalogue filters. A topic groups courses the way the catalogue page offers them. */
export type CatalogTopic = "language" | "business" | "academic" | "data";

export type CatalogCourse = FeaturedCourse & {
  topic: CatalogTopic;
  /** Already abbreviated, like `ratingCount`. */
  learners: string;
};

/** The four steps the educators page walks through, in order. */
export type EducatorStep = { key: "design" | "publish" | "teach" | "measure" };

export type EducatorProof = { key: "setup" | "reach" | "insight" };
