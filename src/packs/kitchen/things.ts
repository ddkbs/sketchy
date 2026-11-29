import {
  bowlFill,
  defineThing,
  ellipseArc,
  numberProp,
  pts,
  type ThingPiece,
  type ThingProps,
} from "../stage/things.js";

/**
 * Kitchen things for stages: cookware with a fill level and a lid, a stove
 * and an oven that heat up, ingredients that crack, melt and get chopped.
 * Units are centimetres; every drawing is centred on 0,0.
 */

const PEN_COLORS = new Set(["yellow", "white", "blue", "red", "green", "orange", "purple", "gray"]);

/** A content or ingredient color from a prop; brown and the like fall back to orange. */
function colorOf(props: ThingProps, fallback: string): string {
  const raw = (props.color ?? fallback).toLowerCase();
  if (PEN_COLORS.has(raw)) return raw;
  if (raw === "brown" || raw === "golden") return "orange";
  if (raw === "black") return "gray";
  return fallback;
}

/** How full a container is, 0 to 1; a color alone fills it halfway. */
function fillOf(props: ThingProps): number {
  const fill = numberProp(props, "fill", props.color ? 0.5 : 0);
  return Math.max(0, Math.min(1, fill));
}

const on = (props: ThingProps, name: string) => /^(on|yes|true|1)$/.test(props[name] ?? "");

const state = (props: ThingProps) => (props.state ?? "").toLowerCase();

/** Pieces scattered in a small heap, the same every time. */
function heap(n: number, w: number, piece: (x: number, y: number, i: number) => string): string[] {
  return Array.from({ length: n }, (_, i) => {
    const x = ((i * 37) % 11) / 10 - 0.5;
    const row = Math.floor(i / 4);
    return piece(x * w, -row * 1.6 + ((i * 13) % 5) / 10, i);
  });
}

const CONTENT = "fill level 0..1 or a percentage, e.g. fill=60%";
const COLOR = "what is inside, e.g. color=yellow";
