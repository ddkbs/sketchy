import {
  defineThing,
  ellipseArc,
  numberProp,
  pts,
  type Thing,
  type ThingPiece,
  type ThingProps,
} from "../stage/things.js";

/**
 * Workshop things for stages: furniture and containers, hand and power tools,
 * fasteners, materials, paint, an electronics bench and safety gear. Units are
 * centimetres; small parts (screws, LEDs) are drawn a little larger than life
 * so they stay readable. Every drawing stands on its lowest point.
 */

type P = [number, number];

/** Every workshop thing, in order; the tests and the docs read this list. */
export const WORKSHOP_THINGS: Thing[] = [];

function define(thing: Thing): void {
  WORKSHOP_THINGS.push(thing);
  defineThing(thing);
}

const PEN_COLORS = new Set(["yellow", "white", "blue", "red", "green", "orange", "purple", "gray"]);

/** A color prop in the pen colors; brown and the like fall back to orange. */
function colorOf(props: ThingProps, fallback: string, black = false): string {
  const raw = (props.color ?? fallback).toLowerCase();
  if (PEN_COLORS.has(raw)) return raw;
  if (raw === "black") return black ? "black" : "gray";
  if (raw === "brown" || raw === "golden" || raw === "copper") return "orange";
  if (raw === "grey" || raw === "silver") return "gray";
  return fallback;
}

const on = (props: ThingProps, name: string) => /^(on|yes|true|1)$/.test(props[name] ?? "");
const state = (props: ThingProps) => (props.state ?? "").toLowerCase();

/** How full a container is, 0 to 1; a color alone fills it halfway. */
function fillOf(props: ThingProps): number {
  const fill = numberProp(props, "fill", props.color ? 0.5 : 0);
  return Math.max(0, Math.min(1, fill));
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

// Small line builders, so computed shapes stay readable.
const num = (n: number) => String(Math.round(n * 100) / 100);
const rect = (x: number, y: number, w: number, h: number, o = "") =>
  `rect ${num(x)},${num(y)} ${num(w)} ${num(h)}${o ? ` ${o}` : ""}`;
const circle = (x: number, y: number, r: number, o = "") =>
  `circle ${num(x)},${num(y)} ${num(r)}${o ? ` ${o}` : ""}`;
const ellipse = (x: number, y: number, rx: number, ry: number, o = "") =>
  `ellipse ${num(x)},${num(y)} ${num(rx)} ${num(ry)}${o ? ` ${o}` : ""}`;
const shape = (points: P[], o = "") => `shape ${pts(points)}${o ? ` ${o}` : ""}`;
const blob = (points: P[], o = "") => `blob ${pts(points)}${o ? ` ${o}` : ""}`;
const line = (points: P[], o = "") => `line ${pts(points)}${o ? ` ${o}` : ""}`;
const curve = (points: P[], o = "") => `curve ${pts(points)}${o ? ` ${o}` : ""}`;

/** Points turned by `deg` degrees (clockwise on screen) about a centre. */
function turned(points: P[], deg: number, ox = 0, oy = 0): P[] {
  const a = (deg * Math.PI) / 180;
  return points.map(([x, y]) => [
    ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a),
    oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a),
  ]);
}

/** A ring of dashes with spokes around a point: it reads as spinning when it turns. */
function spinner(x: number, y: number, r: number): ThingPiece {
  const spokes = [0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    return line(
      [
        [x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35],
        [x + Math.cos(a) * r, y + Math.sin(a) * r],
      ],
      "width=1.4",
    );
  });
  return { lines: [circle(x, y, r, "--dashed"), ...spokes], fx: "spin" };
}

/** Two wisps of smoke rising from a point. */
function smokeAt(x: number, y: number, s = 1): ThingPiece[] {
  return [-1, 1].map((side) => ({
    lines: [
      curve(
        [
          [x + side * 0.6 * s, y],
          [x + side * 2 * s, y - 3 * s],
          [x - side * 1 * s, y - 6 * s],
          [x + side * 1.6 * s, y - 9 * s],
        ],
        "color=gray width=2",
      ),
    ],
    fx: "smoke" as const,
  }));
}

/** A cord: a gentle curve between two points that hangs a little. */
const cord = (a: P, b: P, sag: number, o = ""): string =>
  curve([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag], b], o);

/** Wood tones: end grain and top. */
const WOOD = "orange";
const WOOD_TOP = "yellow";
