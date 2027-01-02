/**
 * Which backend domains the in-browser mock fakes, so each can go live on its own while the
 * rest stay mocked. Kept free of imports: the server side reads it without pulling in handlers.
 */
export const MOCK_DOMAIN = {
  AUTH: "auth",
  NOTIFICATION: "notification",
  CONFIG: "config",
  VIDEO: "video",
  MAINTENANCE: "maintenance",
  AUDIT: "audit",
  SEO: "seo",
  IDENTITY_ADMIN: "identityAdmin",
  /** Each person's own notifications. Mocked, the bell derives them from the sample store. */
  INBOX: "inbox",
  /** Question banks and exams. Mocked, they live in the sample store the class screens read. */
  ASSESSMENT: "assessment",
  CAPTION_SOURCES: "captionSources",
  TRANSLATION_PROVIDERS: "translationProviders",
  /** Classes, invite codes and rosters. Mocked, they live in the sample store the class screens read. */
  CLASSES: "classes",
  /** A student's own practice sets. Mocked, they live in the sample store. */
  PRACTICE: "practice",
  /** The mistakes notebook. Mocked, it is a fixed sample kept in this page's memory. */
  MISTAKES: "mistakes",
  /** Released papers replayed as games. Mocked, it is a fixed sample kept in this page's memory. */
  REVIEW_GAMES: "reviewGames",
  /** Stored pictures. Mocked, the bytes stay in this page's memory. */
  MEDIA: "media",
  /** Saved words, sentence cards and their review. Mocked, they live in the sample store. */
  REVIEW: "review",
  /** Exams given to students. Mocked, they live in the sample store the class screens read. */
  ROUNDS: "rounds",
  /** Video lessons and what classes do with them. Mocked, they live in the sample store. */
  VIDEO_LESSONS: "videoLessons",
  /** The two home pages. Mocked, they are summed up from the sample store. */
  HOME: "home",
  /** Which guides a user closed or switched on. Mocked, kept in this browser. */
  GUIDES: "guides",
  FEEDBACK: "feedback",
  MAIL_SETTINGS: "mailSettings",
} as const;
export type MockDomain = (typeof MOCK_DOMAIN)[keyof typeof MOCK_DOMAIN];
export const MOCK_DOMAINS: readonly MockDomain[] = Object.values(MOCK_DOMAIN);

const MOCK_ALL = "true";
const MOCK_NONE = "false";
const LIST_SEPARATOR = ",";

/**
 * Temporary, for reviewing a demo deployment: signs every visitor in as the sample admin. Only
 * with the auth mock, so it can never skip sign-in against a real backend.
 */
export function mockAutoSignIn(raw = process.env.NEXT_PUBLIC_MOCK_AUTO_SIGN_IN): boolean {
  return raw?.trim() === MOCK_ALL && mockedDomains().has(MOCK_DOMAIN.AUTH);
}

/**
 * Whether the inbox stays derived from the sample store. A mock sign-in carries no token the backend
 * would accept (its refusal would even sign the mock session out), so a mocked auth keeps it mocked.
 */
export function isInboxMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.INBOX) || domains.has(MOCK_DOMAIN.AUTH);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isAssessmentMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.ASSESSMENT) || domains.has(MOCK_DOMAIN.AUTH);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isClassesMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.CLASSES) || domains.has(MOCK_DOMAIN.AUTH);
}

/** A real round needs real classes and real exams, so either one mocked keeps rounds mocked. */
export function isRoundsMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.ROUNDS) || isClassesMocked(domains) || isAssessmentMocked(domains);
}

/** A live room plays a real exam with a real class, so either one mocked keeps rooms on sample data. */
export function isLiveChallengeMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return isClassesMocked(domains) || isAssessmentMocked(domains);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isPracticeMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.PRACTICE) || domains.has(MOCK_DOMAIN.AUTH);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isMistakesMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.MISTAKES) || domains.has(MOCK_DOMAIN.AUTH);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isReviewGamesMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.REVIEW_GAMES) || domains.has(MOCK_DOMAIN.AUTH);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isReviewMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.REVIEW) || domains.has(MOCK_DOMAIN.AUTH);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isVideoMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.VIDEO) || domains.has(MOCK_DOMAIN.AUTH);
}

/** A real lesson needs real classes and real transcripts, so either one mocked keeps lessons mocked. */
export function isVideoLessonsMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.VIDEO_LESSONS) || isClassesMocked(domains) || isVideoMocked(domains);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isHomeMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.HOME) || domains.has(MOCK_DOMAIN.AUTH);
}

/** Like the inbox: a mock sign-in carries no token the backend would accept. */
export function isGuidesMocked(domains: ReadonlySet<MockDomain> = mockedDomains()): boolean {
  return domains.has(MOCK_DOMAIN.GUIDES) || domains.has(MOCK_DOMAIN.AUTH);
}

/**
 * Parses `NEXT_PUBLIC_MOCK_DOMAINS`:
 *
 *   true                 every domain
 *   false, empty, unset  none; everything goes to the backend
 *   auth,notification          only the listed domains; unknown names are ignored
 *
 * The literal `process.env.NEXT_PUBLIC_MOCK_DOMAINS` is required: Next inlines a `NEXT_PUBLIC_`
 * value only where it is written out in full. This is the only place that reads it.
 */
export function mockedDomains(raw = process.env.NEXT_PUBLIC_MOCK_DOMAINS): ReadonlySet<MockDomain> {
  if (process.env.NODE_ENV === "production") return new Set();
  const value = raw?.trim();
  if (value === MOCK_ALL) return new Set(MOCK_DOMAINS);
  if (!value || value === MOCK_NONE) return new Set();
  const known = new Set<string>(MOCK_DOMAINS);
  return new Set(
    value
      .split(LIST_SEPARATOR)
      .map((entry) => entry.trim())
      .filter((entry): entry is MockDomain => known.has(entry)),
  );
}
