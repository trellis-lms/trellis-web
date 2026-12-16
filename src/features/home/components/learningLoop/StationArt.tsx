import type { ReactNode } from "react";
import { IsoBox } from "./IsoBox";
import { LEFT_FACE_MATRIX, TOP_PLANE_MATRIX } from "./iso";

/*
 * One small object per station, each drawn around (0, 0), the middle of its slab's top face, and
 * each shaped like the thing it stands for. Decorative: the whole drawing is one labelled image.
 */

const LINE = "fill-fg-subtle";
const LINE_ACTIVE = "fill-brand";

/** A thin standing panel; its drawing is laid on the broad face that looks down and to the left. */
function Panel({ sx, sy, h, children }: { sx: number; sy: number; h: number; children: ReactNode }) {
  return (
    <>
      <IsoBox sx={sx} sy={sy} h={h} />
      <g transform={`translate(${-sy} ${sy / 2}) ${LEFT_FACE_MATRIX}`}>{children}</g>
    </>
  );
}

/** A drawing laid flat on the top of a box that is `h` tall. */
function OnTop({ h, children }: { h: number; children: ReactNode }) {
  return <g transform={`translate(0 ${-h}) ${TOP_PLANE_MATRIX}`}>{children}</g>;
}

export function VideoArt() {
  return (
    <Panel sx={24} sy={3} h={34}>
      <rect x={-20} y={-31} width={40} height={24} rx={2} className="fill-surface-sunken" />
      <polygon points="-5,-26 -5,-12 8,-19" className={LINE_ACTIVE} />
      <rect x={-20} y={-4} width={40} height={2} rx={1} className="fill-border" />
      <rect x={-20} y={-4} width={16} height={2} rx={1} className={LINE_ACTIVE} />
    </Panel>
  );
}

const TRANSCRIPT_LINES = [
  { y: -27, width: 28, active: false },
  { y: -21, width: 32, active: true },
  { y: -15, width: 22, active: false },
  { y: -9, width: 30, active: false },
  { y: -3, width: 18, active: false },
] as const;

export function TranscriptArt() {
  return (
    <Panel sx={19} sy={2} h={34}>
      {TRANSCRIPT_LINES.map(({ y, width, active }) => (
        <rect
          key={y}
          x={-15}
          y={y}
          width={width}
          height={2.5}
          rx={1.25}
          className={active ? LINE_ACTIVE : LINE}
        />
      ))}
    </Panel>
  );
}

export function ShadowingArt() {
  return (
    <>
      <IsoBox x={12} sx={3} sy={3} h={14} />
      <ellipse cx={12} cy={-25} rx={6} ry={9} className="fill-brand stroke-fg-brand" strokeWidth={1.25} />
      <path d="M8,-28 h8 M8,-24 h8" className="stroke-on-brand" strokeWidth={1} fill="none" />
      <path d="M-27,-4 C-27,-34 -3,-34 -3,-4" className="stroke-fg-muted" strokeWidth={3} fill="none" />
      <rect x={-31} y={-14} width={7} height={13} rx={2.5} className="fill-surface-sunken stroke-fg-muted" />
      <rect x={-6} y={-14} width={7} height={13} rx={2.5} className="fill-surface-sunken stroke-fg-muted" />
    </>
  );
}

export function SaveArt() {
  return (
    <>
      <IsoBox sx={24} sy={16} h={3} />
      <OnTop h={3}>
        <rect x={-18} y={-9} width={26} height={3} rx={1.5} className={LINE} />
        <rect x={-18} y={-2} width={18} height={3} rx={1.5} className={LINE} />
        <rect x={-18} y={5} width={24} height={3} rx={1.5} className={LINE} />
        <polygon points="12,-16 20,-16 20,6 16,2 12,6" className={LINE_ACTIVE} />
      </OnTop>
    </>
  );
}

const CARDS = [
  { x: 0, y: 0, variant: "neutral" },
  { x: 2, y: -5, variant: "neutral" },
  { x: -1, y: -10, variant: "accent" },
] as const;

export function FlashcardsArt() {
  return (
    <>
      {CARDS.map(({ x, y, variant }) => (
        <IsoBox key={y} x={x} y={y} sx={20} sy={13} h={3} variant={variant} />
      ))}
      <g transform="translate(-1 -13)">
        <g transform={TOP_PLANE_MATRIX}>
          <rect x={-10} y={-4} width={18} height={3} rx={1.5} className="fill-on-brand" />
          <rect x={-10} y={2} width={12} height={3} rx={1.5} className="fill-on-brand" opacity={0.6} />
        </g>
      </g>
    </>
  );
}

export function MistakesArt() {
  return (
    <>
      <IsoBox sx={18} sy={25} h={7} />
      <OnTop h={7}>
        <rect x={-18} y={-25} width={5} height={50} className="fill-brand/30" />
        <rect x={-8} y={-17} width={20} height={3} rx={1.5} className={LINE} />
        <rect x={-8} y={-9} width={14} height={3} rx={1.5} className={LINE} />
        <path
          d="M-8,-1 q3,-3 6,0 t6,0 t6,0 t6,0"
          className="stroke-danger"
          strokeWidth={2.2}
          strokeLinecap="round"
          fill="none"
        />
        <circle cx={18} cy={-9} r={3} className="fill-danger" />
      </OnTop>
    </>
  );
}

const BARS = [
  { x: -20, height: 8, strong: false },
  { x: -12, height: 14, strong: false },
  { x: -4, height: 20, strong: true },
] as const;

export function ProgressArt() {
  return (
    <Panel sx={26} sy={3} h={36}>
      <rect x={-22} y={-33} width={44} height={28} rx={2} className="fill-surface-sunken" />
      {BARS.map(({ x, height, strong }) => (
        <rect
          key={x}
          x={x}
          y={-8 - height}
          width={5}
          height={height}
          rx={1}
          className={strong ? "fill-brand" : "fill-brand/50"}
        />
      ))}
      <path
        d="M14,-9 C8,-11 8,-19 12,-24 C12,-20 14,-20 15,-22 C19,-18 21,-11 14,-9Z"
        className="fill-warning-subtle stroke-warning"
        strokeWidth={1.25}
      />
    </Panel>
  );
}

export function TeacherArt() {
  return (
    <>
      <g transform="translate(8 -14)">
        <Panel sx={16} sy={2} h={30}>
          <rect x={-12} y={-25} width={24} height={2.5} rx={1.25} className={LINE_ACTIVE} />
          <rect x={-12} y={-19} width={18} height={2.5} rx={1.25} className={LINE} />
          <rect x={-12} y={-13} width={22} height={2.5} rx={1.25} className={LINE} />
        </Panel>
      </g>
      <IsoBox sx={26} sy={14} h={10} />
      <IsoBox x={-10} y={-10} sx={5} sy={4} h={3} variant="accent" />
      <IsoBox x={12} y={-10} sx={4} sy={3} h={2} />
    </>
  );
}

const SPARKLE = "M0,-8 L2,-2 L8,0 L2,2 L0,8 L-2,2 L-8,0 L-2,-2Z";
const SPARKLES = [
  { x: -20, y: -58, scale: 0.9 },
  { x: 18, y: -68, scale: 0.65 },
  { x: 2, y: -82, scale: 0.5 },
] as const;

/* The centre: three plates stacked with air between them, the top one in the accent colour, and sparkles over it. */
export function AiArt() {
  return (
    <>
      <IsoBox sx={40} sy={40} h={6} variant="slab" />
      <IsoBox y={-16} sx={33} sy={33} h={6} />
      <IsoBox y={-32} sx={26} sy={26} h={8} variant="accent" />
      {SPARKLES.map(({ x, y, scale }) => (
        <path key={x} d={SPARKLE} transform={`translate(${x} ${y}) scale(${scale})`} className="fill-brand" />
      ))}
    </>
  );
}
