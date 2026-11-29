/**
 * Helpers for packs that lay out their own figures: wrapped text, the
 * title on top, step reveal and the final bounding box.
 */
import { FIG_FONT, bounds, measure, shift, titlePrims } from "../figures/common.js";
import type { FigureLayout, FigureState, Ink, Primitive } from "../figures/types.js";
import { lineHeight, measureText } from "../layout/text.js";

export { FIG_FONT, measure };
export type { FigureLayout, FigureState, Ink, Primitive };

/** Centered, wrapped text lines starting at `y`; returns their height. */
export function wrappedText(
  out: Primitive[],
  cx: number,
  y: number,
  text: string,
  size: number,
  maxWidth: number,
  extra: Partial<{ color: Ink; weight: number; key: string; move: string }> = {},
): number {
  const { lines } = measureText(text, size, maxWidth);
  lines.forEach((line, i) =>
    out.push({
      t: "text",
      x: cx,
      y: y + i * lineHeight(size),
      text: line,
      size,
      baseline: "top",
      anchor: "middle",
      ...extra,
    }),
  );
  return lines.length * lineHeight(size);
}

/** Width and height of wrapped text. */
export function textBox(text: string, size: number, maxWidth: number): { w: number; h: number } {
  const m = measureText(text, size, maxWidth);
  return { w: m.width, h: m.lines.length * lineHeight(size) };
}

/**
 * Puts the title on top and moves everything to the origin. With a numeric
 * step state (`id=2`) only primitives whose `order` is at most that stage stay;
 * the box is sized for all of them, so revealing never resizes the figure.
 */
export function finishFigure(
  id: string,
  prims: (Primitive & { order?: number })[],
  title: string | undefined,
  state: FigureState,
): FigureLayout {
  const head: Primitive[] = [];
  const titleHeight = titlePrims(title, 0, head);
  const box = bounds(prims);
  const stage = /^\d+$/.test(state[id] ?? "") ? Number(state[id]) : undefined;
  const visible = prims
    .filter((p) => stage === undefined || (p.order ?? 0) <= stage)
    .map(({ order: _order, ...p }) => p as Primitive);
  const titleWidth = title ? measure(title, FIG_FONT.title) : 0;
  return {
    width: Math.ceil(Math.max(box.w, titleWidth)),
    height: Math.ceil(box.h + titleHeight),
    prims: [...head, ...shift(visible, -box.x, titleHeight - box.y)],
  };
}
