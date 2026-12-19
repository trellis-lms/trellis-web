import { footprint, pointsAttr } from "./iso";

const STROKE_WIDTH = 1.25;

/** Three faces of a box, lit from the upper left: top lightest, right darkest. */
const TONES = {
  slab: {
    top: "fill-surface-hover stroke-border-strong",
    left: "fill-surface-sunken stroke-border-strong",
    right: "fill-border stroke-border-strong",
  },
  neutral: {
    top: "fill-surface stroke-border-strong",
    left: "fill-surface-hover stroke-border-strong",
    right: "fill-surface-sunken stroke-border-strong",
  },
  accent: {
    top: "fill-brand stroke-fg-brand",
    left: "fill-brand/70 stroke-fg-brand",
    right: "fill-brand/50 stroke-fg-brand",
  },
} as const;

export type IsoTone = keyof typeof TONES;

export type IsoBoxProps = {
  /** Centre of the footprint on the ground. */
  x?: number;
  y?: number;
  /** Half-extents along the two ground axes. */
  sx: number;
  sy: number;
  /** Height in screen units. */
  h: number;
  variant?: IsoTone;
};

export function IsoBox({ x = 0, y = 0, sx, sy, h, variant = "neutral" }: IsoBoxProps) {
  const base = footprint(x, y, sx, sy);
  const roof = footprint(x, y - h, sx, sy);
  const classes = TONES[variant];
  return (
    <g strokeWidth={STROKE_WIDTH} strokeLinejoin="round">
      <polygon
        className={classes.left}
        points={pointsAttr([base.left, base.bottom, roof.bottom, roof.left])}
      />
      <polygon
        className={classes.right}
        points={pointsAttr([base.bottom, base.right, roof.right, roof.bottom])}
      />
      <polygon className={classes.top} points={pointsAttr([roof.top, roof.right, roof.bottom, roof.left])} />
    </g>
  );
}
