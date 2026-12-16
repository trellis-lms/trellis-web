/*
 * Isometric geometry for the learning loop drawing. One unit along either ground axis moves two
 * units across the screen and one down, the 2:1 grid that pixel-art isometrics use, so every
 * shape lines up with the belt without a projection library.
 */
export type Point = readonly [x: number, y: number];

export type Footprint = { top: Point; right: Point; bottom: Point; left: Point };

const HALF = 0.5;

/** The four corners of a rhombus on the ground, centred on (cx, cy), with half-extents sx and sy along the two axes. */
export function footprint(cx: number, cy: number, sx: number, sy: number): Footprint {
  return {
    top: [cx - sx + sy, cy - (sx + sy) * HALF],
    right: [cx + sx + sy, cy + (sx - sy) * HALF],
    bottom: [cx + sx - sy, cy + (sx + sy) * HALF],
    left: [cx - sx - sy, cy - (sx - sy) * HALF],
  };
}

export function pointsAttr(points: readonly Point[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(" ");
}

/*
 * Maps flat artwork onto an isometric plane: a face of a box, or its top. The drawing inside is
 * written in ordinary x/y units and the matrix leans it onto the plane.
 */
export const LEFT_FACE_MATRIX = "matrix(1 0.5 0 1 0 0)";
export const TOP_PLANE_MATRIX = "matrix(1 0.5 -1 0.5 0 0)";
