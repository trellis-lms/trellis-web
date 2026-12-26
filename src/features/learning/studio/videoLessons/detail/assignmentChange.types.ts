/** How a change of an assignment ended; the reason is already in the reader's language. */
export type ChangeOutcome = { ok: true } | { ok: false; reason: string };
