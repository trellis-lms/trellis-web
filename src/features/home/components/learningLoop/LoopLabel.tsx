import { cn } from "@/ui/lib/cn";
import { LABEL_LINE_HEIGHT } from "./learningLoop.constants";

type Sizes = { readonly phone: number; readonly tablet: number; readonly wide: number };

/** Cap height as a share of the font size, to find the baseline under a given top edge. */
const ASCENT = 0.8;

/*
 * Each size is its own `<text>` and CSS shows one: the drawing scales with its container, so a
 * label that is 15 units tall on a desktop would be 4 px on a phone. Narrow screens get bigger
 * units and break a label at its middle space; wide ones keep a single line.
 */
const VARIANTS = [
  { size: "phone", visibility: "sm:hidden", isWrapped: true },
  { size: "tablet", visibility: "max-sm:hidden md:hidden", isWrapped: true },
  { size: "wide", visibility: "max-md:hidden", isWrapped: false },
] as const;

function linesOf(text: string, isWrapped: boolean): string[] {
  const words = text.split(" ");
  if (!isWrapped || words.length < 2) return [text];
  const split = Math.ceil(words.length / 2);
  return [words.slice(0, split).join(" "), words.slice(split).join(" ")];
}

export type LoopLabelProps = {
  x: number;
  /** Where the top of the first line sits. */
  top: number;
  text: string;
  sizes: Sizes;
  className: string;
  /** Keep the label on one line on every screen. */
  isSingleLine?: boolean;
  /** Extra distance below `top`, per screen size, for a line that follows a bigger one. */
  lead?: Sizes;
  /** Leave the label out on phones, where there is no room for it beside the belt. */
  isHiddenOnPhone?: boolean;
};

/** A label under (or beside) a station, centred on `x`. */
export function LoopLabel({
  x,
  top,
  text,
  sizes,
  className,
  isSingleLine = false,
  lead,
  isHiddenOnPhone = false,
}: LoopLabelProps) {
  return (
    <>
      {VARIANTS.map(({ size, visibility, isWrapped }) => {
        const fontSize = sizes[size];
        return (
          <text
            key={size}
            x={x}
            y={top + (lead?.[size] ?? 0) + fontSize * ASCENT}
            textAnchor="middle"
            fontSize={fontSize}
            className={cn(className, visibility, isHiddenOnPhone && size === "phone" && "hidden")}
          >
            {linesOf(text, isWrapped && !isSingleLine).map((line, index) => (
              <tspan key={line} x={x} dy={index === 0 ? 0 : fontSize * LABEL_LINE_HEIGHT}>
                {line}
              </tspan>
            ))}
          </text>
        );
      })}
    </>
  );
}
