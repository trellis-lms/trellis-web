/** A phone, upright or turned: narrow, or a short screen under a finger. */
export const PHONE_QUERY = "(max-width: 767px), (pointer: coarse) and (max-height: 500px)";

/**
 * A phone held upright, with height to spare: the study screen then stands still, the player on
 * top and everything under it scrolling in a box of its own. A turned phone scrolls as a page.
 */
export const FIXED_STUDY_QUERY = "(max-width: 767px) and (min-height: 501px)";
