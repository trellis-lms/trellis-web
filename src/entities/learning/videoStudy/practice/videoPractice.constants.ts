/** Practice history behaves like this; the page size matches the library's. */

/** Answers fetched per page of the recent-practice list (keyset: "load more" appends the next). */
export const PRACTICE_PAGE_SIZE = 10;

/** An answer is sent again at most this many times when its outcome is unknown (no reply, a server fault). */
export const PRACTICE_SEND_ATTEMPTS = 3;

/** A score at or above this is a segment the learner has got right. */
export const PRACTICE_PASS_SCORE = 100;

/** From this score up the answer is good, below it needs more practice (anything under is "keep going"). */
export const PRACTICE_GOOD_SCORE = 70;
