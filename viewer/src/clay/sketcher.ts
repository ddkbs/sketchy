/**
 * The clean pen: the same calls rough.js answers, drawn as plain SVG with
 * very round corners and no wobble. Outlines in pen ink become quiet lines.
 */
import type { Options } from "roughjs/bin/core.js";
import { el, type Sketcher } from "../draw.js";
import { INK, INK_SOFT, MUTED, CARD } from "../palette.js";
import { EDGE, HAIR, LINE } from "./tokens.js";

type Attrs = Record<string, string | number | undefined>;

/** How a closed shape (an outline) or an open line takes the pen's options. */
export function paintAttrs(o: Options, closed: boolean): Attrs {
  const ink = o.stroke === INK || o.stroke === INK_SOFT;
  let stroke = o.stroke ?? "none";
  if (stroke === MUTED) stroke = closed ? HAIR : LINE;
  else if (ink) stroke = closed ? EDGE : o.stroke === INK ? "#9d9da8" : LINE;
  const width = o.strokeWidth ?? 1;
  const fill = o.fill && closed ? o.fill : "none";
  // Hatching has no place here: a soft tint of the same color says it.
  const tint = o.fillStyle !== undefined && o.fillStyle !== "solid" && fill !== CARD;
  return {
    stroke,
    "stroke-width": stroke === "none" ? undefined : closed ? Math.min(width, 1.5) : width,
    "stroke-dasharray": o.strokeLineDash ? "4 5" : undefined,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    fill,
    "fill-opacity": tint && fill !== "none" ? 0.28 : undefined,
  };
}

/** A closed outline with every corner rounded. */
export function roundedPolygon(points: [number, number][], radius: number): string {
  const n = points.length;
  if (n < 3) return "";
  const toward = (a: [number, number], b: [number, number], length: number) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = Math.min(length, d / 2) / d;
    return `${a[0] + (b[0] - a[0]) * t} ${a[1] + (b[1] - a[1]) * t}`;
  };
  let path = "";
  for (let i = 0; i < n; i++) {
    const prev = points[(i + n - 1) % n]!;
    const cur = points[i]!;
    const next = points[(i + 1) % n]!;
    path += `${i ? "L" : "M"} ${toward(cur, prev, radius)} Q ${cur[0]} ${cur[1]} ${toward(cur, next, radius)} `;
  }
  return `${path}Z`;
}

export function cornerRadius(width: number, height: number): number {
  return Math.min(14, Math.min(width, height) * 0.36);
}

export function cleanSketcher(): Sketcher {
  const wrap = (node: SVGElement) => el("g", {}, [node]);
  const points = (list: [number, number][]) => list.map(([x, y]) => `${x},${y}`).join(" ");
  return {
    path: (d, o = {}) => wrap(el("path", { d, ...paintAttrs(o, !!o.fill || /z\s*$/i.test(d)) })),
    rectangle: (x, y, width, height, o = {}) =>
      wrap(
        el("rect", {
          x,
          y,
          width: Math.max(0, width),
          height: Math.max(0, height),
          rx: cornerRadius(width, height),
          ...paintAttrs(o, true),
        }),
      ),
    ellipse: (cx, cy, width, height, o = {}) =>
      wrap(el("ellipse", { cx, cy, rx: width / 2, ry: height / 2, ...paintAttrs(o, true) })),
    circle: (cx, cy, diameter, o = {}) =>
      wrap(el("circle", { cx, cy, r: diameter / 2, ...paintAttrs(o, true) })),
    line: (x1, y1, x2, y2, o = {}) => wrap(el("line", { x1, y1, x2, y2, ...paintAttrs(o, false) })),
    linearPath: (list, o = {}) =>
      wrap(el("polyline", { points: points(list), ...paintAttrs(o, false) })),
    polygon: (list, o = {}) =>
      wrap(el("path", { d: roundedPolygon(list, 7), ...paintAttrs(o, true) })),
  };
}
