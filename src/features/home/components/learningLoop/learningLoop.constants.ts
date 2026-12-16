import type { Point } from "./iso";

/** The seven stops of the loop, in the order a learner meets them. The teacher feeds the loop from the side. */
export const LOOP_STATION_KEYS = [
  "watch",
  "transcript",
  "shadowing",
  "save",
  "flashcards",
  "mistakes",
  "progress",
] as const;
export type LoopStationKey = (typeof LOOP_STATION_KEYS)[number];
export type LoopArtKey = LoopStationKey | "teacher";

export type LoopStop = { key: LoopArtKey; at: Point };

export const BELT_WIDTH = 16;
/** The belt ticks every few units, like the slats of a conveyor. */
export const BELT_SLAT_DASH = "1 7";
export const ARC_DASH = "3 7";
export const GRID_STEP = 24;
/*
 * Text sizes in drawing units. The drawing is scaled to its container, so the same size is smaller
 * on a narrow screen: the units grow as the screen shrinks to keep labels near 9 to 12 px.
 */
export const LABEL_SIZES = { phone: 30, tablet: 22, wide: 15 } as const;
export const NOTE_SIZES = { phone: 26, tablet: 18, wide: 12 } as const;
export const LABEL_LINE_HEIGHT = 1.1;
export const DOT_RADIUS = 3;
/** Slab under every station: half-extent on the ground and its thickness. */
export const SLAB_EXTENT = 24;
export const SLAB_THICKNESS = 8;
/** Stations and packets are drawn small and enlarged here, so one number keeps them in proportion to the belt. */
export const STATION_SCALE = 1.3;
export const PACKET_SCALE = 0.8;
/** Packets that ride the belt, each started a share of the lap apart (`travel-offset-<n>`). */
export const PACKET_DELAYS = [
  "travel-offset-0",
  "travel-offset-1",
  "travel-offset-2",
  "travel-offset-3",
] as const;

/* Wide drawing (desktop): a U whose arms and bottom keep the 2:1 isometric slope. */
export const WIDE = {
  width: 1200,
  /** The drawing starts below its first row of empty space: the top 50 units hold nothing. */
  top: 50,
  height: 462,
  belt: "M40 80 L400 260 Q600 360 800 260 L1160 80",
  /** The teacher's branch runs down-left into the left arm. */
  branch: "M392 162 L292 212",
  centre: [600, 170] as Point,
  stops: [
    { key: "watch", at: [88, 169] },
    { key: "transcript", at: [238, 244] },
    { key: "shadowing", at: [450, 344] },
    { key: "save", at: [600, 368] },
    { key: "flashcards", at: [750, 344] },
    { key: "mistakes", at: [962, 244] },
    { key: "progress", at: [1112, 169] },
    { key: "teacher", at: [400, 150] },
  ] satisfies LoopStop[],
  /** Faint dashed arcs from the upper stations to the centre. */
  arcs: ["M88 125 Q260 20 546 138", "M1112 125 Q940 20 654 138", "M446 112 Q480 92 530 126"],
} as const;
