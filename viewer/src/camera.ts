import type { Rect } from "../../src/scene/laid-out.js";

/**
 * A camera for steps that ask for it (`id:zoom`): the drawing's view box
 * glides onto what the step is about and back out when a step does not zoom.
 * Only on request; steps keep the whole drawing in view by default.
 */

type Box = { x: number; y: number; w: number; h: number };

const calm = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const parse = (v: string | null): Box | undefined => {
  const n = (v ?? "").split(/[\s,]+/).map(Number);
  return n.length === 4 && n.every(Number.isFinite)
    ? { x: n[0]!, y: n[1]!, w: n[2]!, h: n[3]! }
    : undefined;
};

/** The whole drawing's view box, remembered before the first zoom. */
function fullBox(svg: SVGSVGElement): Box {
  if (!svg.dataset.full) svg.dataset.full = svg.getAttribute("viewBox") ?? "";
  return parse(svg.dataset.full)!;
}

/** A box around `rects` with room to breathe, in the drawing's own proportions. */
export function frameAround(rects: Rect[], full: Box): Box {
  const x0 = Math.min(...rects.map((r) => r.x));
  const y0 = Math.min(...rects.map((r) => r.y));
  const x1 = Math.max(...rects.map((r) => r.x + r.width));
  const y1 = Math.max(...rects.map((r) => r.y + r.height));
  const pad = Math.max(16, 0.25 * Math.max(x1 - x0, y1 - y0));
  let w = x1 - x0 + pad * 2;
  let h = y1 - y0 + pad * 2;
  const ratio = full.w / full.h;
  if (w / h < ratio) w = h * ratio;
  else h = w / ratio;
  // Never closer than a third of the drawing, never wider than all of it.
  const scale = Math.min(1, Math.max(w / full.w, 1 / 3));
  w = full.w * scale;
  h = full.h * scale;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const x = Math.max(full.x, Math.min(cx - w / 2, full.x + full.w - w));
  const y = Math.max(full.y, Math.min(cy - h / 2, full.y + full.h - h));
  return { x, y, w, h };
}

let tween = 0;

/** Points the camera at `rects`, or back at the whole drawing without any. */
export function aimCamera(svg: SVGSVGElement, rects: Rect[], animate: boolean): void {
  const full = fullBox(svg);
  const to = rects.length ? frameAround(rects, full) : full;
  const from = parse(svg.getAttribute("viewBox")) ?? full;
  const set = (b: Box) =>
    svg.setAttribute("viewBox", [b.x, b.y, b.w, b.h].map((n) => Math.round(n * 10) / 10).join(" "));
  globalThis.cancelAnimationFrame?.(tween);
  const same = Math.abs(from.x - to.x) + Math.abs(from.y - to.y) + Math.abs(from.w - to.w) < 0.5;
  if (same) return;
  if (!animate || calm() || typeof requestAnimationFrame !== "function") return set(to);
  const start = performance.now();
  const frame = (now: number) => {
    const k = Math.min(1, (now - start) / 700);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const mix = (a: number, b: number) => a + (b - a) * e;
    set({ x: mix(from.x, to.x), y: mix(from.y, to.y), w: mix(from.w, to.w), h: mix(from.h, to.h) });
    if (k < 1) tween = requestAnimationFrame(frame);
  };
  tween = requestAnimationFrame(frame);
}
