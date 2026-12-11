/**
 * TEMPORARY. The video routes have no sign-in yet, so practice answers are recorded under this mock
 * user. The backend honours it only when `trellis.video.practice.accept-client-user-id` is on, which
 * only the dev profile does; elsewhere the answer falls back to the browser's learner key.
 *
 * Remove with the login phase of TL-7: the backend then takes the user from the session and the
 * request carries no user id at all.
 */
export const MOCK_PRACTICE_USER_ID = "1";
