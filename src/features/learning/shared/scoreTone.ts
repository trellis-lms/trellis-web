// Score bands for colouring a score, as a share of the paper's maximum.
const SCORE_BANDS = { GOOD: 0.8, FAIR: 0.5 } as const;

function pick<T>(score: number, maximum: number, bands: { good: T; fair: T; low: T; none: T }): T {
  if (maximum <= 0) return bands.none;
  const share = score / maximum;
  return share >= SCORE_BANDS.GOOD ? bands.good : share >= SCORE_BANDS.FAIR ? bands.fair : bands.low;
}

/** The text colour class of a score; a paper with no maximum is not coloured. */
export const scoreTone = (score: number, maximum: number) =>
  pick(score, maximum, { good: "text-success", fair: "text-warning", low: "text-danger", none: "text-fg" });

/** The fill of a thin score line, in the same bands as its text. */
export const scoreFill = (score: number, maximum: number) =>
  pick(score, maximum, { good: "bg-success", fair: "bg-warning", low: "bg-danger", none: "bg-border" });
