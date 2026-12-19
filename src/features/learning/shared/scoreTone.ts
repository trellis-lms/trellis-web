// Score bands for colouring a score, as a share of the paper's maximum.
const SCORE_BANDS = { GOOD: 0.8, FAIR: 0.5 } as const;

/** The text colour class of a score; a paper with no maximum is not coloured. */
export function scoreTone(score: number, maximum: number) {
  if (maximum <= 0) return "text-fg";
  const share = score / maximum;
  return share >= SCORE_BANDS.GOOD
    ? "text-success"
    : share >= SCORE_BANDS.FAIR
      ? "text-warning"
      : "text-danger";
}
