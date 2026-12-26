import { bounds } from "../../src/figures/common.js";
import { layoutFigure, stateAt, stateNames } from "../../src/figures/index.js";
import type { LaidOutScene, Rect } from "../../src/scene/laid-out.js";
import type { StepMark } from "../../src/scene/types.js";
import { arrowHead, opts, penIn, roundedPath } from "./draw.js";
import { aimCamera } from "./camera.js";
import { clearLight, GLOW_STYLES, lightFigure, lightUp, type GlowStyle } from "./glow.js";
import { drawing } from "./manner.js";
import { MARK, MARKER, MARK_DEFAULT, usePens } from "./palette.js";
import type { RenderedScene } from "./render.js";

/**
 * Applies one step: elements that matter stay sharp and light up (their own
 * lines glow, beat, shake or redraw in a pen color, or a pen mark goes around
 * them), everything else fades. `undefined` shows the whole scene.
 */
export function applyStep(
  scene: LaidOutScene,
  rendered: RenderedScene,
  index: number | undefined,
  animate = false,
): void {
  usePens(scene.theme);
  rendered.step = index;
  // Figures show the values the steps so far assigned.
  const state = stateAt(scene.steps, index);
  const keys = index === undefined ? [] : (scene.steps[index]?.highlight ?? []);
  rendered.figures.forEach((view) => {
    view.interaction?.focus?.(keys, animate);
    view.setState(state, animate);
  });
  drawHighlights(scene, rendered, index, animate);
}

/** Dims and circles for one step; also redrawn when a slider moves what is circled. */
export function drawHighlights(
  scene: LaidOutScene,
  rendered: RenderedScene,
  index: number | undefined,
  animate = false,
): void {
  usePens(scene.theme);
  const { elements, overlay, pen } = rendered;
  overlay.replaceChildren();
  clearLight(rendered.svg);
  if (index === undefined) {
    elements.forEach((g) => g.classList.remove("dim"));
    aimCamera(rendered.svg, [], animate);
    return;
  }
  const step = scene.steps[index];
  if (!step) return;
  // Only steps that ask for it move the camera; the others show the whole drawing.
  const zoomed = step.highlight.filter((id) => step.marks?.[id]?.style === "zoom");
  aimCamera(
    rendered.svg,
    zoomed.map((id) => rectOf(scene, rendered, id)).filter((r): r is Rect => !!r),
    animate,
  );
  const active = activeIds(scene, step.highlight);
  // A step that sets a drawing's stage or sliders is about that drawing.
  for (const f of scene.figures ?? []) {
    if (Object.keys(step.set ?? {}).some((k) => k === f.id || stateNames(f).includes(k)))
      active.add(f.id);
  }
  elements.forEach((g, id) => g.classList.toggle("dim", !active.has(id)));

  const explicit = new Set(step.highlight);
  const marks = step.marks ?? {};
  const circle = (id: string, r: Rect, key = id) =>
    markRect(rendered, `hl-${id}-${index}`, r, marks[key]).forEach((m) => overlay.appendChild(m));
  // Without a pen mark, the element itself lights up; a picture has no lines, so it gets a box.
  const mark = (id: string, r: Rect) => {
    const light = glowOf(marks[id]);
    const g = elements.get(id);
    if (!light || !g || !lightUp(g, light.color, light.style, animate)) circle(id, r);
  };
  for (const n of scene.nodes) if (explicit.has(n.id)) mark(n.id, n);
  for (const p of scene.parts) if (explicit.has(p.id)) mark(p.id, p);
  for (const i of scene.images) if (explicit.has(i.id)) circle(i.id, i);
  for (const g of scene.groups) if (explicit.has(g.id)) mark(g.id, g);
  for (const f of scene.figures ?? []) {
    const g = elements.get(f.id);
    // Lit parts are kept on the figure, so its repaints keep them lit.
    const lights: Record<string, { color: string; style: GlowStyle }> = {};
    const want = (key: string) => {
      const light = glowOf(marks[key]);
      if (light) lights[key === f.id ? "*" : key] = light;
      return !!light;
    };
    if (explicit.has(f.id)) {
      if (!want(f.id) || !g || lightFigure(g, lights, animate).length) circle(f.id, f);
      continue;
    }
    for (const key of step.highlight) if (key.startsWith(`${f.id}[`)) want(key);
    const unlit = new Set(g && Object.keys(lights).length ? lightFigure(g, lights, animate) : []);
    // Figure parts ("a[2]", a pointer name) are circled where they are drawn now.
    const view = rendered.figures.get(f.id);
    if (!view) continue;
    // Where they end up: a slider may still be gliding there, or the reader is dragging one.
    const state = { ...view.state, ...view.interaction?.state?.() };
    const prims = layoutFigure(view.fig, state, view.live).prims;
    const keys = new Set(prims.map((p) => p.key).filter((k): k is string => !!k));
    // A zoomable map keeps its marks inside the camera, so they fly along.
    const camera = view.interaction?.markLayer?.();
    for (const key of step.highlight) {
      if (!keys.has(key) || (key in lights && !unlit.has(key))) continue;
      const b = bounds(prims.filter((p) => p.key === key));
      if (camera) {
        const r = { x: b.x, y: b.y, width: b.w, height: b.h };
        for (const m of markRect(rendered, `hl-${f.id}-${key}-${index}`, r, marks[key])) {
          m.classList.add("cam-mark");
          camera.appendChild(m);
        }
        continue;
      }
      circle(`${f.id}-${key}`, { x: f.x + b.x, y: f.y + b.y, width: b.w, height: b.h }, key);
    }
  }
  for (const e of [...scene.edges, ...scene.wires]) {
    if (!active.has(e.id) || e.points.length < 2) continue;
    const mark = marks[e.id];
    // An arrow redraws itself in the glow color unless the step asks for a pen mark.
    const light = glowOf(mark, "trace");
    const g = elements.get(e.id);
    if (light && g && lightUp(g, light.color, light.style, animate)) continue;
    const own = drawing().edgeMark;
    if (own) {
      overlay.appendChild(own(pen, `hl-${e.id}-${index}`, e.points, mark));
      continue;
    }
    const highlighter = mark?.style === "marker";
    const path = pen.rc.path(
      roundedPath(e.points),
      opts(pen, `hl-${e.id}-${index}`, {
        stroke: highlighter ? markerColor(mark) : markColor(mark),
        strokeWidth: highlighter ? 12 : 2.6,
        roughness: highlighter ? 0.4 : 0.9,
      }),
    );
    if (highlighter) asHighlighter(path);
    overlay.appendChild(path);
  }
  // The marks are drawn on after the step's own shapes have started to appear.
  if (animate)
    [...overlay.children].forEach((mark, i) => penIn(mark as SVGElement, 0.15 + i * 0.12, 0.5));
}

/** The glow a mark asks for: no style or a glow style lights up, in the red pen unless colored. */
function glowOf(
  mark: StepMark | undefined,
  fallback: GlowStyle = "glow",
): { color: string; style: GlowStyle } | undefined {
  // A zoomed element lights up like a plain glow.
  const style = mark?.style === "zoom" ? "glow" : (mark?.style ?? fallback);
  if (!GLOW_STYLES.includes(style)) return undefined;
  return { color: markColor(mark), style: style as GlowStyle };
}

/** The pen a mark names, or the theme's own for steps. */
export const markColor = (mark: StepMark | undefined) =>
  mark?.color ? MARK[mark.color] : MARK_DEFAULT;

const markerColor = (mark: StepMark | undefined) =>
  !mark?.color || mark.color === "yellow" ? MARKER : MARK[mark.color];

/** A highlighter stroke shows the ink beneath it, like a real marker. */
function asHighlighter(node: SVGElement): void {
  node.setAttribute("opacity", "0.55");
  node.style.mixBlendMode = "multiply";
}

/** The pen strokes that mark one element's box in the given style. */
function markRect(
  rendered: RenderedScene,
  seed: string,
  r: Rect,
  mark: StepMark | undefined,
): SVGElement[] {
  const { pen } = rendered;
  const own = drawing().mark;
  if (own) return own(pen, seed, r, mark);
  // What cannot glow (a photo) gets the red pen box.
  const style = mark?.style && !GLOW_STYLES.includes(mark.style) ? mark.style : "box";
  const color = markColor(mark);
  const ink = { stroke: color, strokeWidth: 2.4, roughness: 1.6, bowing: 2 };
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  switch (style) {
    case "circle": {
      // An ellipse through the box corners leaves the label inside readable.
      const w = r.width * Math.SQRT2 + 10;
      const h = r.height * Math.SQRT2 + 10;
      return [pen.rc.ellipse(cx, cy, w, h, opts(pen, seed, ink))];
    }
    case "underline": {
      // One short, thin stroke under the element, a little shorter than it.
      const y = r.y + r.height + 6;
      const inset = Math.min(r.width * 0.08, 10);
      return [
        pen.rc.line(
          r.x + inset,
          y,
          r.x + r.width - inset,
          y + 1.5,
          opts(pen, seed, { ...ink, strokeWidth: 2, roughness: 1.2, bowing: 1.4 }),
        ),
      ];
    }
    case "marker": {
      const pad = 3;
      const rect = pen.rc.rectangle(
        r.x - pad,
        r.y - pad,
        r.width + pad * 2,
        r.height + pad * 2,
        opts(pen, seed, {
          stroke: "none",
          fill: markerColor(mark),
          fillStyle: "solid",
          roughness: 1.4,
        }),
      );
      asHighlighter(rect);
      return [rect];
    }
    case "arrow": {
      // A short arrow from the upper left that stops just before the element.
      const tip = { x: r.x - 4, y: r.y - 4 };
      const tail = { x: tip.x - 34, y: tip.y - 26 };
      const line = { ...ink, strokeWidth: 2.2, roughness: 1.1, bowing: 1.5 };
      return [
        pen.rc.line(tail.x, tail.y, tip.x, tip.y, opts(pen, seed, line)),
        pen.rc.linearPath(
          arrowHead(tail, tip, 12).map((p) => [p.x, p.y] as [number, number]),
          opts(pen, `${seed}-head`, line),
        ),
      ];
    }
    default: {
      const pad = 7;
      return [
        pen.rc.rectangle(
          r.x - pad,
          r.y - pad,
          r.width + pad * 2,
          r.height + pad * 2,
          opts(pen, seed, ink),
        ),
      ];
    }
  }
}

/** Where an element or a figure part ("k[pot]") is drawn, in drawing units. */
function rectOf(scene: LaidOutScene, rendered: RenderedScene, id: string): Rect | undefined {
  const plain = [
    ...scene.nodes,
    ...scene.parts,
    ...scene.images,
    ...scene.groups,
    ...(scene.figures ?? []),
  ].find((e) => e.id === id);
  if (plain) return { x: plain.x, y: plain.y, width: plain.width, height: plain.height };
  const part = /^([A-Za-z][\w-]*)\[/.exec(id);
  const f = part && scene.figures?.find((fig) => fig.id === part[1]);
  const view = f && rendered.figures.get(f.id);
  if (!f || !view) return undefined;
  const state = { ...view.state, ...view.interaction?.state?.() };
  const prims = layoutFigure(view.fig, state, view.live).prims.filter((p) => p.key === id);
  if (!prims.length) return undefined;
  const b = bounds(prims);
  return { x: f.x + b.x, y: f.y + b.y, width: b.w, height: b.h };
}

/**
 * Explicit ids plus what belongs to them: edges between two highlighted
 * elements, labels on highlighted targets, and enclosing groups.
 */
export function activeIds(scene: LaidOutScene, highlight: string[]): Set<string> {
  const active = new Set(highlight);
  // A highlighted figure part or pointer keeps its figure in focus.
  for (const f of scene.figures ?? []) {
    const names = stateNames(f).slice(1);
    if (highlight.some((h) => h.startsWith(`${f.id}[`) || names.includes(h))) active.add(f.id);
  }
  for (const e of scene.edges) if (active.has(e.from) && active.has(e.to)) active.add(e.id);
  for (const w of scene.wires)
    if (active.has(w.from.part) && active.has(w.to.part)) active.add(w.id);
  for (const e of scene.edges) {
    if (highlight.includes(e.id)) {
      active.add(e.from);
      active.add(e.to);
    }
  }
  for (const l of scene.labels) if (active.has(l.target)) active.add(l.id);
  const parentOf = new Map<string, string | undefined>([
    ...scene.nodes.map((n) => [n.id, n.group] as const),
    ...scene.parts.map((p) => [p.id, p.group] as const),
    ...scene.groups.map((g) => [g.id, g.parent] as const),
  ]);
  for (const id of [...active]) {
    let parent = parentOf.get(id);
    while (parent) {
      active.add(parent);
      parent = parentOf.get(parent);
    }
  }
  return active;
}
