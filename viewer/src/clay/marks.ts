/** How a step marks things in the clay manner: round rings and soft tints in the accent. */
import type { Point, Rect } from "../../../src/scene/laid-out.js";
import type { StepMark } from "../../../src/scene/types.js";
import { arrowHead, el, roundedPath } from "../draw.js";
import { markColor } from "../steps.js";

const stroke = (color: string, width: number) => ({
  fill: "none",
  stroke: color,
  "stroke-width": width,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
});

export function mark(_pen: unknown, _seed: string, r: Rect, m: StepMark | undefined): SVGElement[] {
  const color = markColor(m);
  switch (m?.style) {
    case "circle":
      // A ring with fully round ends, close enough to stay inside the drawing.
      return [
        el("rect", {
          x: r.x - 10,
          y: r.y - 9,
          width: r.width + 20,
          height: r.height + 18,
          rx: (r.height + 18) / 2,
          ...stroke(color, 2),
        }),
      ];
    case "underline": {
      const y = r.y + r.height + 6;
      const inset = Math.min(r.width * 0.12, 16);
      return [
        el("line", {
          x1: r.x + inset,
          y1: y,
          x2: r.x + r.width - inset,
          y2: y,
          ...stroke(color, 3),
        }),
      ];
    }
    case "marker":
      return [
        el("rect", {
          x: r.x - 3,
          y: r.y - 3,
          width: r.width + 6,
          height: r.height + 6,
          rx: 12,
          fill: color,
          // Not `opacity`: the draw-in animation sets that to 1.
          "fill-opacity": 0.22,
        }),
      ];
    case "arrow": {
      const tip = { x: r.x - 3, y: r.y - 3 };
      const tail = { x: tip.x - 28, y: tip.y - 22 };
      return [
        el("line", { x1: tail.x, y1: tail.y, x2: tip.x, y2: tip.y, ...stroke(color, 2.5) }),
        el("polyline", {
          points: arrowHead(tail, tip, 10)
            .map((p) => `${p.x},${p.y}`)
            .join(" "),
          ...stroke(color, 2.5),
        }),
      ];
    }
    default: {
      const pad = 5;
      return [
        el("rect", {
          x: r.x - pad,
          y: r.y - pad,
          width: r.width + pad * 2,
          height: r.height + pad * 2,
          rx: Math.min(18, Math.min(r.width, r.height) / 2 + pad),
          ...stroke(color, 1.75),
          fill: color,
          "fill-opacity": 0.07,
        }),
      ];
    }
  }
}

export function edgeMark(
  _pen: unknown,
  _seed: string,
  points: Point[],
  m: StepMark | undefined,
): SVGElement {
  const wide = m?.style === "marker";
  return el("path", {
    d: roundedPath(points, 16),
    ...stroke(markColor(m), wide ? 9 : 2.25),
    "stroke-opacity": wide ? 0.3 : undefined,
  });
}
