/*
 * Confetti for the moments a game wants to mark: a combo step and a new record. The library is
 * loaded on the first celebration, so a page that only lists games never downloads it. Colours are
 * read from the theme tokens at run time, so the burst follows light and dark mode.
 */

const CONFETTI_TOKENS = ["--brand", "--warning", "--success", "--info", "--danger"] as const;

export const CELEBRATIONS = { COMBO: "combo", RECORD: "record" } as const;
export type Celebration = (typeof CELEBRATIONS)[keyof typeof CELEBRATIONS];

/** A small puff for a combo step; a wide two-sided burst for a record. */
const SHAPES = {
  [CELEBRATIONS.COMBO]: [{ particleCount: 40, spread: 55, startVelocity: 28, origin: { x: 0.5, y: 0.4 } }],
  [CELEBRATIONS.RECORD]: [
    { particleCount: 110, spread: 70, angle: 60, startVelocity: 48, origin: { x: 0, y: 0.75 } },
    { particleCount: 110, spread: 70, angle: 120, startVelocity: 48, origin: { x: 1, y: 0.75 } },
  ],
} as const;

function themeColours(): string[] {
  const style = getComputedStyle(document.documentElement);
  return CONFETTI_TOKENS.map((name) => style.getPropertyValue(name).trim()).filter(Boolean);
}

/** Drawn on the page itself: the library's own worker is a blob script, which the page's policy refuses. */
async function loadConfetti() {
  const { create } = await import("canvas-confetti");
  return create(undefined, { resize: true, useWorker: false });
}
let confetti: Awaited<ReturnType<typeof loadConfetti>> | undefined;

export async function celebrate(kind: Celebration): Promise<void> {
  confetti ??= await loadConfetti();
  const colors = themeColours();
  for (const shape of SHAPES[kind]) confetti({ ...shape, colors, disableForReducedMotion: true });
}
