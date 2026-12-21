/** Tile colours an exam or a class can get; picked from its id so it keeps the same one on every visit. */
const TILE_TONES = ["bg-info-subtle", "bg-tint-mint", "bg-tint-amber", "bg-tint-rose"] as const;

export function tileTone(id: string): (typeof TILE_TONES)[number] {
  const hash = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return TILE_TONES[hash % TILE_TONES.length] ?? TILE_TONES[0];
}
