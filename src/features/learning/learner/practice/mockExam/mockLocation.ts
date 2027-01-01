import { EXAM_MODES } from "@/features/learning/shared/examText/examBuilder.constants";

// The mode and the open exam are kept in the address, so a reload lands back on the paper.
const PARAMS = { VIEW: "view", EXAM: "exam" } as const;

export function readMockLocation(): { isMock: boolean; examId: string | null } {
  const query = new URLSearchParams(window.location.search);
  return { isMock: query.get(PARAMS.VIEW) === EXAM_MODES.MOCK, examId: query.get(PARAMS.EXAM) };
}

export function writeMockLocation(isMock: boolean, examId: string | null) {
  const url = new URL(window.location.href);
  if (isMock) url.searchParams.set(PARAMS.VIEW, EXAM_MODES.MOCK);
  else url.searchParams.delete(PARAMS.VIEW);
  if (isMock && examId) url.searchParams.set(PARAMS.EXAM, examId);
  else url.searchParams.delete(PARAMS.EXAM);
  // Null state lets the router take the new address in.
  window.history.replaceState(null, "", url);
}

/** `href` opened in the mock exam mode. */
export const inMockMode = (href: string) => `${href}?${PARAMS.VIEW}=${EXAM_MODES.MOCK}`;
