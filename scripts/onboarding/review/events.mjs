/** Writes where the review film clicks, types and answers, for score.py: `node events.mjs <pictures dir>`. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CHIMES, CLICKS, CUES, PASTE_FIRST, PASTE_STEP, QUESTIONS, TITLE_TYPED } from "./timeline.js";

const OUT = process.argv[2];
const [from, to] = TITLE_TYPED;
const typing = [
  ...Array.from({ length: Math.ceil((to - from) / 0.1) }, (_, i) => from + i * 0.1),
  ...Array.from({ length: QUESTIONS }, (_, i) => PASTE_FIRST + i * PASTE_STEP),
];
mkdirSync(OUT, { recursive: true });
writeFileSync(
  join(OUT, "events.json"),
  JSON.stringify({
    total: CUES.total,
    end: CUES.end,
    calm: CUES.paste - 0.1,
    lift: [CUES.progress - 0.4, CUES.mistakes + 0.4],
    taps: Object.values(CLICKS),
    chimes: CHIMES,
    typing,
  }),
);
