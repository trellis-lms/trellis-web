import { cn } from "@/ui/lib/cn";

/*
 * A game surface keeps its colour in the background: large flat blocks in the four answer tints,
 * overlapping and drifting slowly, so the cards on top stay plain and easy to read. Flat shapes,
 * not a gradient, as the house style asks.
 */
const COLOR_BLOCKS = [
  "-top-16 -left-12 size-56 rounded-full bg-tint-amber",
  "-top-10 right-1/4 size-40 rotate-12 rounded-card bg-info-subtle",
  "-right-16 top-1/3 size-64 rounded-full bg-tint-rose",
  "-bottom-20 left-1/5 size-60 -rotate-6 rounded-card bg-tint-mint",
  "-bottom-12 -right-6 size-36 rotate-45 rounded-card bg-tint-amber",
] as const;

export function ColorBlocks() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {COLOR_BLOCKS.map((block) => (
        <span key={block} className={cn("absolute animate-float motion-reduce:animate-none", block)} />
      ))}
    </span>
  );
}
