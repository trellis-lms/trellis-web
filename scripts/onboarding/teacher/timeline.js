/**
 * When each step of the class and exam film plays, in seconds. Pure, so the score and the picture read the
 * same numbers.
 */
export const FPS = 30;
/** The last screen keeps running under the closing line. */
const END = 3.2;
/** Typing is heavier than a click, so it gets more of its caption's time. */
const weight = (step) => (step.typing ? 2 : 1);

/** `groups` names, per caption, how long it stays and which recorded steps it shows. */
export function timeline(recorded, groups) {
  const byId = new Map(recorded.map((step) => [step.id, step]));
  const steps = [];
  const captions = [];
  let at = 0;
  for (const [caption, { seconds, steps: ids }] of Object.entries(groups)) {
    const own = ids.map((id) => {
      const step = byId.get(id);
      if (!step) throw new Error(`Step "${id}" was not recorded.`);
      return step;
    });
    const share = seconds / own.reduce((sum, step) => sum + weight(step), 0);
    captions.push({ caption, from: at, to: at + seconds });
    for (const step of own) {
      steps.push({ ...step, at, length: share * weight(step) });
      at += share * weight(step);
    }
  }
  return { steps, captions, end: at, total: at + END };
}

/** What the score answers to: keys while a field fills, a tap on each click, a bell on the big moments. */
export function scoreEvents({ steps, captions, end, total }) {
  const release = captions.find((entry) => entry.caption === "release");
  return {
    total,
    end,
    calm: captions[0].to / 2,
    lift: [release.from, end],
    taps: steps.filter((step) => step.click && !step.typing).map((step) => step.at + step.length * CLICK_AT),
    typing: steps
      .filter((step) => step.typing)
      .flatMap((step) =>
        Array.from(
          { length: Math.floor((step.length * TYPED_BY) / 0.12) },
          (_, i) => step.at + 0.1 + i * 0.12,
        ),
      ),
    chimes: ["save", "released"].map((key) => captions.find((entry) => entry.caption === key).from + 0.2),
  };
}

/** Share of a step after which the click lands, and by which a typed field is full. */
export const CLICK_AT = 0.72;
export const TYPED_BY = 0.8;
