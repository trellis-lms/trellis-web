/** Times in seconds. Picture (Film.js) and sound (events.mjs) both read them, so they stay together. */
export const FPS = 30;

export const CUES = {
  library: 0,
  title: 2.4,
  paste: 5,
  save: 13.4,
  cards: 16,
  race: 25,
  progress: 34,
  mistakes: 41.2,
  boxes: 45.8,
  list: 50.4,
  end: 54,
  total: 57,
};

/** One question lands in the editor every `PASTE_STEP` seconds. */
export const PASTE_FIRST = CUES.paste + 0.5;
export const PASTE_STEP = 0.55;
export const QUESTIONS = 10;
export const TITLE_FRAMES = 12;
export const TITLE_TYPED = [CUES.title + 0.4, CUES.title + 2.2];

export const CLICKS = {
  create: 1.6,
  save: CUES.save + 0.7,
  flip: CUES.cards + 1.2,
  known: CUES.cards + 2.7,
  flipMissed: CUES.cards + 4.2,
  missed: CUES.cards + 5.7,
  start: CUES.race + 1,
  right: CUES.race + 3,
  wrong: CUES.race + 5,
  again: CUES.progress + 5.2,
  answer: CUES.mistakes + 1.8,
};

/** Moments an answer is accepted. */
export const CHIMES = [CLICKS.save + 0.2, CLICKS.right + 0.1, CUES.race + 6.8];
