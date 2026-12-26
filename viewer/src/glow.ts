import { INK, INK_SOFT, MUTED } from "./palette.js";

/**
 * Lighting things up: instead of a pen mark around an element, a step can
 * make the element's own lines glow in a pen color. The pot turns green for
 * a moment and stays tinted while its step lasts.
 *
 * The color goes straight onto the strokes (not through a stylesheet), so
 * SVG and PNG exports of a step show it too. Motion (the flash, a beat, a
 * shake, lines that redraw) only plays in the live viewer.
 */

export type GlowStyle = "glow" | "pulse" | "wiggle" | "trace";

export const GLOW_STYLES: readonly string[] = ["glow", "pulse", "wiggle", "trace"];

const calm = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const SHAPES = "path, line, rect, ellipse, circle, polyline, polygon";

/** Pen-colored strokes are the lines of a thing; colored fill strokes keep their color, unless there is no pen. */
function penStrokes(root: Element): SVGElement[] {
  // A manner may name the lines that light up.
  const outlines = [
    ...(root.matches(".clay-outline") ? [root as SVGElement] : []),
    ...root.querySelectorAll<SVGElement>(".clay-outline"),
  ];
  if (outlines.length) return outlines;
  const pens = new Set([INK, INK_SOFT, MUTED].map((c) => c.toLowerCase()));
  const nodes = root.matches(SHAPES)
    ? [root as SVGElement]
    : [...root.querySelectorAll<SVGElement>(SHAPES)];
  const stroked = nodes.filter((n) => {
    const stroke = n.getAttribute("data-ink") ?? n.getAttribute("stroke");
    return !!stroke && stroke !== "none";
  });
  const pen = stroked.filter((n) =>
    pens.has((n.getAttribute("data-ink") ?? n.getAttribute("stroke"))!.toLowerCase()),
  );
  // A thing drawn only in color (a moving average line) glows in all its strokes.
  return pen.length ? pen : stroked;
}

/** A soft halo in the glow color; strong while the step starts, faint while it lasts. */
const halo = (color: string, px: number) => `drop-shadow(0 0 ${px}px ${color})`;

/**
 * Lights up `target`: its pen lines take `color` and a faint halo. With
 * `animate`, the light flashes first and the style's motion plays.
 */
export function lightUp(
  target: SVGElement,
  color: string,
  style: GlowStyle = "glow",
  animate = false,
): number {
  const strokes = penStrokes(target);
  if (!strokes.length) return 0;
  for (const s of strokes) {
    if (!s.hasAttribute("data-ink")) s.setAttribute("data-ink", s.getAttribute("stroke")!);
    s.setAttribute("stroke", color);
  }
  target.classList.add("lit");
  target.style.filter = halo(color, 1.6);
  if (!animate || calm() || typeof target.animate !== "function") return strokes.length;

  target.animate(
    [
      { filter: halo(color, 0) },
      { filter: halo(color, 7), offset: 0.3 },
      { filter: halo(color, 1.6) },
    ],
    { duration: 900, easing: "ease-out" },
  );
  // A transform would replace one the element already has; those only flash.
  const free = !target.hasAttribute("transform");
  if (free && (style === "pulse" || style === "wiggle")) {
    target.style.transformBox = "fill-box";
    target.style.transformOrigin = "center";
  }
  if (free && style === "pulse")
    target.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.08)", offset: 0.35 },
        { transform: "scale(0.98)", offset: 0.7 },
        { transform: "scale(1)" },
      ],
      { duration: 650, easing: "ease-in-out", delay: 120 },
    );
  if (free && style === "wiggle")
    target.animate(
      [0, -4, 4, -3, 3, -1.5, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })),
      { duration: 700, easing: "ease-in-out", delay: 120 },
    );
  if (style === "trace") traceStrokes(strokes);
  return strokes.length;
}

/** The lines draw themselves again, as if the pen went over them. */
function traceStrokes(strokes: SVGElement[]): void {
  strokes.forEach((s, i) => {
    if (typeof s.animate !== "function") return;
    s.setAttribute("pathLength", "1");
    const run = s.animate(
      [
        { strokeDasharray: "1", strokeDashoffset: "1" },
        { strokeDasharray: "1", strokeDashoffset: "0" },
      ],
      { duration: 700, delay: 80 + Math.min(i, 12) * 40, easing: "ease-in-out", fill: "backwards" },
    );
    run.onfinish = () => s.removeAttribute("pathLength");
  });
}

type Remembered = Record<string, { color: string; style: GlowStyle }>;

/**
 * Lights up parts of a figure by key ("k[pot]", "t[2]") and remembers them on
 * the figure, so a repaint (a slider gliding, a stage changing) keeps them lit.
 * "*" stands for the whole figure. Returns the keys nothing was drawn for.
 */
export function lightFigure(figure: SVGGElement, lights: Remembered, animate = false): string[] {
  figure.dataset.glow = JSON.stringify(lights);
  return Object.entries(lights)
    .filter(([key, { color, style }]) => !lightKey(figure, key, color, style, animate))
    .map(([key]) => key);
}

/** After a figure repainted itself: lights its remembered parts again, without motion. */
export function relight(figure: SVGGElement): void {
  const raw = figure.dataset.glow;
  if (!raw) return;
  for (const [key, { color, style }] of Object.entries(JSON.parse(raw) as Remembered))
    lightKey(figure, key, color, style, false);
}

function lightKey(
  figure: SVGGElement,
  key: string,
  color: string,
  style: GlowStyle,
  animate: boolean,
): number {
  if (key === "*") return lightUp(figure, color, style, animate);
  let count = 0;
  for (const node of figure.querySelectorAll<SVGElement>("[data-key]"))
    if (node.getAttribute("data-key") === key) count += lightUp(node, color, style, animate);
  return count;
}

/** Puts every lit element back to its own ink. */
export function clearLight(root: Element): void {
  root.querySelectorAll<SVGElement>("[data-glow]").forEach((n) => delete n.dataset.glow);
  root.querySelectorAll<SVGElement>("[data-ink]").forEach((s) => {
    s.setAttribute("stroke", s.getAttribute("data-ink")!);
    s.removeAttribute("data-ink");
  });
  root.querySelectorAll<SVGElement>(".lit").forEach((n) => {
    n.classList.remove("lit");
    n.style.filter = "";
    n.getAnimations?.().forEach((a) => a.cancel());
  });
}
