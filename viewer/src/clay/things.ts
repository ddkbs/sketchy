/**
 * The parts of real things (a tree, a pot, a carrot): every closed shape is a
 * clay body, every line a round string of clay, so one picture never mixes
 * flat fills, outlines and volumes.
 */
import type { Ink, Primitive } from "../../../src/figures/types.js";
import { arrowHead, el } from "../draw.js";
import { bead, blob, CLAY, slab, slabPolygon } from "./objects.js";
import { roundedPolygon } from "./sketcher.js";
import { THING_HUES } from "./tokens.js";

/** Below this, a body would only be a smudge: the piece is flat. */
const SMALL = 8;

/** The clay a thing's ink stands for: white is dark stone, grey is pale. */
function clayOf(ink: Ink): string {
  if (/^s\d$/.test(ink)) return THING_HUES[Number(ink[1])]!;
  if (ink === "card") return "#4b4b59";
  if (ink === "muted") return "#cbc7d3";
  if (ink === "ink") return "#24242a";
  if (ink === "accent" || ink === "blue") return CLAY.bright;
  return CLAY.slate;
}

const lineColor = (ink: Ink) => (ink === "ink" || ink === "soft" ? "#8d8d9b" : clayOf(ink));

const string = (color: string, width: number) => ({
  fill: "none",
  stroke: color,
  "stroke-width": Math.max(2, width * 1.3),
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
});

/** Draws a filled part or a line; false for what has no body (an open outline). */
export function thingPart(g: SVGGElement, p: Primitive): boolean {
  if (p.t === "line") {
    const attrs = string(lineColor(p.stroke ?? "ink"), p.width ?? 1.5);
    g.appendChild(el("line", { x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, ...attrs }));
    if (p.arrow) {
      const head = arrowHead({ x: p.x1, y: p.y1 }, { x: p.x2, y: p.y2 }, 8);
      g.appendChild(
        el("polyline", { points: head.map((q) => `${q.x},${q.y}`).join(" "), ...attrs }),
      );
    }
    return true;
  }
  if (p.t === "poly" && !(p.closed && p.fill)) {
    const points = p.points.map(([x, y]) => `${x},${y}`).join(" ");
    const attrs = string(lineColor(p.stroke ?? "ink"), p.width ?? 1.5);
    g.appendChild(el(p.closed ? "polygon" : "polyline", { points, ...attrs }));
    return true;
  }
  // Rings and hoops (wheels, a glass rim) are round strings of clay.
  if ((p.t === "circle" || p.t === "ellipse") && !p.fill) {
    const [rx, ry] = p.t === "circle" ? [p.r, p.r] : [p.rx, p.ry];
    if (p.t === "ellipse" && p.dashed) return false;
    g.appendChild(el("ellipse", { cx: p.cx, cy: p.cy, rx, ry, ...string(lineColor("ink"), 1.4) }));
    return true;
  }
  if (p.t === "rect" && p.fill && !p.dashed) {
    const color = clayOf(p.fill);
    const radius = Math.min(14, Math.min(p.w, p.h) * 0.45);
    if (Math.min(p.w, p.h) >= SMALL) g.appendChild(slab(p.x, p.y, p.w, p.h, radius, color));
    else
      g.appendChild(
        el("rect", { x: p.x, y: p.y, width: p.w, height: p.h, rx: radius, fill: color }),
      );
    return true;
  }
  if (p.t === "poly" && p.fill) {
    const xs = p.points.map((q) => q[0]);
    const ys = p.points.map((q) => q[1]);
    const size = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (size >= SMALL) g.appendChild(slabPolygon(p.points, clayOf(p.fill)));
    else g.appendChild(el("path", { d: roundedPolygon(p.points, 2), fill: clayOf(p.fill) }));
    return true;
  }
  if ((p.t === "circle" || p.t === "ellipse") && p.fill) {
    const [rx, ry] = p.t === "circle" ? [p.r, p.r] : [p.rx, p.ry];
    const color = clayOf(p.fill);
    if (Math.min(rx, ry) * 2 < SMALL)
      g.appendChild(el("ellipse", { cx: p.cx, cy: p.cy, rx, ry, fill: color }));
    else g.appendChild(rx === ry ? bead(p.cx, p.cy, rx, color) : blob(p.cx, p.cy, rx, ry, color));
    return true;
  }
  return false;
}
