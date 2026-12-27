import {
  isGuidesMocked,
  isHomeMocked,
  isMistakesMocked,
  isReviewGamesMocked,
  isPracticeMocked,
  MOCK_DOMAIN,
  mockAutoSignIn,
  mockedDomains,
} from "./domains";

/**
 * Installs the mock backend for the domains `NEXT_PUBLIC_MOCK_DOMAINS` names, and resolves at
 * once when it names none, so callers can always await it. Handlers are imported lazily so a
 * build with mocks off never loads them on first paint.
 */
export async function startMockBackend(): Promise<void> {
  const domains = mockedDomains();
  if (domains.size === 0 || typeof window === "undefined") return;
  const [{ installMockFetch }, { routeGroups }] = await Promise.all([import("./router"), import("./routes")]);
  // A mocked sign-in alone must not send the home or practice screens to the backend with no token.
  const served = new Set(domains);
  if (isPracticeMocked(domains)) served.add(MOCK_DOMAIN.PRACTICE);
  if (isMistakesMocked(domains)) served.add(MOCK_DOMAIN.MISTAKES);
  if (isReviewGamesMocked(domains)) served.add(MOCK_DOMAIN.REVIEW_GAMES);
  if (isHomeMocked(domains)) served.add(MOCK_DOMAIN.HOME);
  if (isGuidesMocked(domains)) served.add(MOCK_DOMAIN.GUIDES);
  installMockFetch([...served].flatMap((domain) => routeGroups[domain]));
  if (mockAutoSignIn()) {
    const { signInSampleAdmin } = await import("./autoSignIn");
    signInSampleAdmin();
  }
}
