import { Icon } from "@astryxdesign/core/Icon";
import { Circle, Heart, Sparkles, Square, Star, Triangle, Zap } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

/*
 * Flat confetti behind a game surface: the same shapes as the answer tiles, scattered and gently
 * floating. Decoration only (aria-hidden, no pointer events), so the content above stays the one
 * thing to read; the house style rules out gradients and glows, so shape and colour carry the mood.
 */
const PIECES = [
  { icon: Star, at: "top-4 left-6", size: "size-8", turn: "rotate-12" },
  { icon: Circle, at: "top-1/3 left-1/12", size: "size-5", turn: "" },
  { icon: Triangle, at: "bottom-6 left-1/5", size: "size-9", turn: "-rotate-12" },
  { icon: Heart, at: "top-6 left-2/5", size: "size-6", turn: "-rotate-6" },
  { icon: Square, at: "bottom-1/4 left-1/2", size: "size-5", turn: "rotate-45" },
  { icon: Sparkles, at: "top-1/4 right-1/3", size: "size-7", turn: "" },
  { icon: Zap, at: "bottom-8 right-1/4", size: "size-8", turn: "rotate-12" },
  { icon: Star, at: "top-1/2 right-1/12", size: "size-6", turn: "-rotate-12" },
  { icon: Circle, at: "top-5 right-8", size: "size-9", turn: "" },
  { icon: Triangle, at: "bottom-1/3 right-2/5", size: "size-4", turn: "rotate-6" },
] as const;

/** Colour sets: each piece takes the next colour, so neighbours never match. */
const PALETTES = {
  /** On the brand colour: light tints that read as confetti on blue. */
  onBrand: ["text-tint-amber", "text-tint-rose", "text-tint-mint", "text-on-brand"],
  /** On a light surface: the full-strength accents, faded so text on top stays readable. */
  onSurface: ["text-warning", "text-danger", "text-success", "text-info"],
} as const;
const FADE: Record<keyof typeof PALETTES, string> = { onBrand: "opacity-60", onSurface: "opacity-30" };
export type BackdropPalette = keyof typeof PALETTES;
export const BACKDROPS = { ON_BRAND: "onBrand", ON_SURFACE: "onSurface" } as const satisfies Record<
  string,
  BackdropPalette
>;

export function GameBackdrop({
  palette,
  density = PIECES.length,
}: {
  palette: BackdropPalette;
  density?: number;
}) {
  const colours = PALETTES[palette];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {PIECES.slice(0, density).map((piece, index) => (
        <span
          key={`${piece.at}-${piece.size}`}
          className={cn(
            "absolute animate-float motion-reduce:animate-none",
            piece.at,
            piece.turn,
            colours[index % colours.length],
            FADE[palette],
          )}
        >
          <Icon icon={piece.icon} size="lg" className={cn("fill-current", piece.size)} />
        </span>
      ))}
    </span>
  );
}
