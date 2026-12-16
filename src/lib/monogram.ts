/**
 * DV monogram — original vector construction, shared by the SVG fallback and
 * the extruded three.js sculpture so both read as the same mark.
 *
 * Units: a 134 × 100 box, y pointing UP (three.js convention). The D is a
 * stem + a separate bowl; a heavy V stroke crosses in front of the bowl and a
 * hairline V stroke sits behind it — a didone-style contrast pair that lets
 * the mark come apart into distinct mechanical layers.
 */

export type Op =
  | ["M", number, number]
  | ["L", number, number]
  /** absolute arc: centre x, centre y, radius, start angle, end angle (radians), clockwise */
  | ["A", number, number, number, number, number, boolean]
  | ["Z"];

export type Contour = Op[];

export interface PieceDef {
  id: string;
  /** outer contour + optional holes */
  outer: Contour;
  holes?: Contour[];
  /** z centre and thickness, in mark units */
  z: number;
  depth: number;
  material: "titanium" | "chrome" | "graphite";
}

const H = Math.PI / 2;

export const MARK = { width: 134, height: 100, cx: 67, cy: 50 };

export const pieces: PieceDef[] = [
  {
    id: "stem",
    outer: [["M", 0, 0], ["L", 14, 0], ["L", 14, 100], ["L", 0, 100], ["Z"]],
    // slot that the luminous core bar glows through
    holes: [[["M", 5, 22], ["L", 5, 78], ["L", 9, 78], ["L", 9, 22], ["Z"]]],
    z: 0,
    depth: 12,
    material: "titanium",
  },
  {
    id: "bowl",
    outer: [
      ["M", 16, 0],
      ["L", 40, 0],
      ["A", 40, 50, 50, -H, H, false],
      ["L", 16, 100],
      ["L", 16, 84],
      ["L", 40, 84],
      ["A", 40, 50, 34, H, -H, true],
      ["L", 16, 16],
      ["Z"],
    ],
    z: 0,
    depth: 12,
    material: "chrome",
  },
  {
    id: "vHeavy",
    outer: [["M", 62, 100], ["L", 78, 100], ["L", 106, 0], ["L", 90, 0], ["Z"]],
    z: 10,
    depth: 9,
    material: "titanium",
  },
  {
    id: "vHair",
    outer: [["M", 126, 100], ["L", 134, 100], ["L", 106, 0], ["L", 98, 0], ["Z"]],
    z: 3,
    depth: 7,
    material: "chrome",
  },
  {
    id: "plate",
    // back plate: the D silhouette, inset, in dark graphite
    outer: [["M", 2, 4], ["L", 40, 4], ["A", 40, 50, 46, -H, H, false], ["L", 2, 96], ["Z"]],
    holes: [[["M", 22, 28], ["L", 40, 28], ["A", 40, 50, 22, -H, H, false], ["L", 22, 72], ["Z"]]],
    z: -11,
    depth: 3,
    material: "graphite",
  },
];

/** Luminous internals (built procedurally in 3D, drawn as strokes in SVG). */
export const core = {
  arc: { cx: 40, cy: 50, r: 42, from: -1.2, to: 1.2 },
  bar: { x: 7, y0: 24, y1: 76 },
  spine: { x0: 7, x1: 104, y: 50 },
  rivets: [
    [7, 8],
    [7, 92],
    [70, 93],
    [130, 93],
  ] as [number, number][],
};

/* ─── SVG output (y flipped) ──────────────────────────────────────────────── */
const fy = (y: number) => MARK.height - y;

function contourToD(c: Contour) {
  let d = "";
  let cur: [number, number] = [0, 0];
  for (const op of c) {
    if (op[0] === "M" || op[0] === "L") {
      d += `${op[0]}${op[1]} ${fy(op[2])} `;
      cur = [op[1], op[2]];
    } else if (op[0] === "A") {
      const [, cx, cy, r, a0, a1, cw] = op;
      const sx = cx + r * Math.cos(a0);
      const sy = cy + r * Math.sin(a0);
      const ex = cx + r * Math.cos(a1);
      const ey = cy + r * Math.sin(a1);
      if (Math.hypot(sx - cur[0], sy - cur[1]) > 0.01) d += `L${sx} ${fy(sy)} `;
      const sweep = Math.abs(a1 - a0);
      const large = sweep > Math.PI ? 1 : 0;
      // y is flipped: a counter-clockwise arc in y-up space keeps sweep-flag 0 on screen
      d += `A${r} ${r} 0 ${large} ${cw ? 1 : 0} ${ex} ${fy(ey)} `;
      cur = [ex, ey];
    } else d += "Z ";
  }
  return d.trim();
}

export function pieceToSvgPath(p: PieceDef) {
  return [contourToD(p.outer), ...(p.holes ?? []).map(contourToD)].join(" ");
}
