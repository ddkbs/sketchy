/**
 * Live-only behaviour for figures: maps zoom and pan, timelines fold their
 * small print. Exports never attach these, so files stay complete and static.
 */
import { bounds } from "../../src/figures/common.js";
import type { FigureState, Primitive, TemplateSpec } from "../../src/figures/types.js";
import { el } from "./draw.js";
import type { FigureInteraction, FigureView } from "./figures.js";
import type { RenderedScene } from "./render.js";

type Box = { x: number; y: number; w: number; h: number };

const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Gives every map and timeline in the drawing its live behaviour. */
export function enableInteraction(rendered: RenderedScene): void {
  for (const view of rendered.figures.values()) {
    const spec = view.fig.spec;
    if (spec.kind === "map") view.interaction = new MapCamera(view);
    else if (spec.kind === "template" && spec.layout === "timeline")
      view.interaction = new TimelineDetails(view, spec);
    else continue;
    view.redraw(false);
  }
}

const MAX_ZOOM = 8;

/**
 * A camera over the map: wheel or pinch zooms, dragging pans, a click flies to
 * a country, a double click (or 0) goes back. Steps fly to what they mark.
 */
class MapCamera implements FigureInteraction {
  private k = 1;
  private tx = 0;
  private ty = 0;
  private root?: SVGGElement;
  private inner?: SVGGElement;
  private tween = 0;
  /** After a click on the map, the plain wheel zooms too (before, it scrolls the page). */
  private engaged = false;
  private pending?: { keys: string[]; animate: boolean };
  private pointers = new Map<number, { x: number; y: number }>();
  private drag?: { x: number; y: number; tx: number; ty: number; moved: boolean };
  private pinch?: { d: number; k: number };
  private justDragged = false;

  constructor(private readonly view: FigureView) {
    const g = view.g;
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "group");
    g.setAttribute(
      "aria-label",
      `${view.fig.title ?? "Map"}: + and − zoom, arrow keys pan, 0 resets; Tab moves through the marked places`,
    );
    g.classList.add("map-figure");
    g.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });
    g.addEventListener("pointerdown", (e) => this.onDown(e));
    g.addEventListener("pointermove", (e) => this.onMove(e));
    g.addEventListener("pointerup", (e) => this.onUp(e));
    g.addEventListener("pointercancel", (e) => this.onUp(e));
    g.addEventListener("click", (e) => this.onClick(e));
    g.addEventListener("dblclick", (e) => {
      e.preventDefault();
      this.flyTo(1, 0, 0, true);
    });
    g.addEventListener("keydown", (e) => this.onKey(e));
  }

  private get frame(): Box | undefined {
    return this.view.camera;
  }

  painted(root: SVGGElement, drawn: Map<Element, Primitive>): void {
    const frame = this.frame;
    if (!frame) return;
    this.root = root;
    const clipId = `cam-${this.view.fig.id}`;
    const clip = el("clipPath", { id: clipId }, [
      el("rect", { x: frame.x, y: frame.y, width: frame.w, height: frame.h }),
    ]);
    const outer = el("g", { "clip-path": `url(#${clipId})`, class: "map-view" });
    const inner = el("g", { class: "map-cam" });
    outer.appendChild(inner);
    for (const node of [...root.children]) {
      const p = drawn.get(node);
      // The title stays put above the frame.
      if (p?.t === "text" && p.y < frame.y) continue;
      inner.appendChild(node);
      if (!p?.tip) continue;
      node.classList.add("map-shape");
      if (p.key) {
        node.setAttribute("tabindex", "0");
        node.setAttribute("role", "button");
        node.setAttribute("aria-label", p.tip);
      }
    }
    root.append(clip, outer);
    this.inner = inner;
    this.apply();
    if (this.pending) {
      const { keys, animate } = this.pending;
      this.pending = undefined;
      this.focusNow(keys, animate);
    }
  }

  markLayer(): SVGGElement | undefined {
    return this.inner;
  }

  focus(keys: string[], animate: boolean): void {
    this.pending = { keys, animate };
  }

  private focusNow(keys: string[], animate: boolean): void {
    const mine = this.view.prims.filter((p) => p.key && keys.includes(p.key));
    if (!mine.length) return this.flyTo(1, 0, 0, animate);
    const b = bounds(mine);
    this.zoomToBox(b, animate, 4);
  }

  private zoomToBox(b: Box, animate: boolean, cap = 6): void {
    const f = this.frame;
    if (!f) return;
    const k = clamp(Math.min(f.w / (b.w * 2.4 + 1), f.h / (b.h * 2.4 + 1)), 1, cap);
    const tx = f.x + f.w / 2 - k * (b.x + b.w / 2);
    const ty = f.y + f.h / 2 - k * (b.y + b.h / 2);
    this.flyTo(k, tx, ty, animate);
  }

  /** Keeps the map covering its frame: no empty paper at the edges. */
  private clampPan(k: number, tx: number, ty: number): [number, number] {
    const f = this.frame!;
    return [
      clamp(tx, (1 - k) * (f.x + f.w), (1 - k) * f.x),
      clamp(ty, (1 - k) * (f.y + f.h), (1 - k) * f.y),
    ];
  }

  private set(k: number, tx: number, ty: number): void {
    this.k = clamp(k, 1, MAX_ZOOM);
    [this.tx, this.ty] = this.clampPan(this.k, tx, ty);
    this.apply();
  }

  private apply(): void {
    this.inner?.setAttribute(
      "transform",
      `translate(${this.tx.toFixed(2)} ${this.ty.toFixed(2)}) scale(${this.k.toFixed(4)})`,
    );
    this.view.g.classList.toggle("zoomed", this.k > 1.01);
    this.inner?.style.setProperty("--cam-k", String(this.k));
  }

  private flyTo(k: number, tx: number, ty: number, animate: boolean): void {
    cancelAnimationFrame(this.tween);
    k = clamp(k, 1, MAX_ZOOM);
    [tx, ty] = this.clampPan(k, tx, ty);
    if (!animate || reducedMotion() || typeof requestAnimationFrame !== "function")
      return this.set(k, tx, ty);
    const from = { k: this.k, tx: this.tx, ty: this.ty };
    const start = performance.now();
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / 650);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      // Zoom moves in log space, so flying in and out feel equally fast.
      const kk = from.k * Math.pow(k / from.k, e);
      this.set(kk, from.tx + (tx - from.tx) * e, from.ty + (ty - from.ty) * e);
      if (t < 1) this.tween = requestAnimationFrame(frame);
    };
    this.tween = requestAnimationFrame(frame);
  }

  /** A pointer position in the figure's own coordinates. */
  private local(e: { clientX: number; clientY: number }): { x: number; y: number } | undefined {
    const ctm = this.root?.getScreenCTM();
    if (!ctm) return undefined;
    const inv = ctm.inverse();
    return {
      x: inv.a * e.clientX + inv.c * e.clientY + inv.e,
      y: inv.b * e.clientX + inv.d * e.clientY + inv.f,
    };
  }

  private zoomAt(p: { x: number; y: number }, k: number): void {
    cancelAnimationFrame(this.tween);
    const next = clamp(k, 1, MAX_ZOOM);
    const r = next / this.k;
    this.set(next, p.x - (p.x - this.tx) * r, p.y - (p.y - this.ty) * r);
  }

  private onWheel(e: WheelEvent): void {
    if (!e.ctrlKey && !this.engaged) return;
    const p = this.local(e);
    if (!p) return;
    e.preventDefault();
    this.zoomAt(p, this.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)));
  }

  private onDown(e: PointerEvent): void {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinch = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), k: this.k };
      this.drag = undefined;
      return;
    }
    this.drag = { x: e.clientX, y: e.clientY, tx: this.tx, ty: this.ty, moved: false };
  }

  private onMove(e: PointerEvent): void {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pinch && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const mid = this.local({ clientX: (a!.x + b!.x) / 2, clientY: (a!.y + b!.y) / 2 });
      if (mid)
        this.zoomAt(mid, (this.pinch.k * Math.hypot(a!.x - b!.x, a!.y - b!.y)) / this.pinch.d);
      e.preventDefault();
      return;
    }
    const d = this.drag;
    if (!d || this.k <= 1.01) return;
    const scale = this.root?.getScreenCTM()?.a ?? 1;
    const dx = (e.clientX - d.x) / scale;
    const dy = (e.clientY - d.y) / scale;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) this.view.g.setPointerCapture?.(e.pointerId);
    d.moved = true;
    this.view.g.classList.add("panning");
    this.set(this.k, d.tx + dx, d.ty + dy);
  }

  private onUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = undefined;
    this.justDragged = !!this.drag?.moved;
    this.drag = undefined;
    this.view.g.classList.remove("panning");
  }

  private onClick(e: MouseEvent): void {
    if (this.justDragged) {
      this.justDragged = false;
      return;
    }
    this.engaged = true;
    const shape = (e.target as Element).closest?.(".map-shape");
    if (shape) this.flyToShape(shape as SVGGraphicsElement);
  }

  private flyToShape(shape: SVGGraphicsElement): void {
    const key = shape.getAttribute("data-key");
    const prims = key ? this.view.prims.filter((p) => p.key === key) : [];
    let b: Box;
    if (prims.length) b = bounds(prims);
    else {
      const r = shape.getBBox();
      b = { x: r.x, y: r.y, w: r.width, h: r.height };
    }
    this.zoomToBox(b, true);
  }

  private onKey(e: KeyboardEvent): void {
    const f = this.frame;
    if (!f) return;
    const centre = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
    const step = 60 / this.k;
    const zoomed = this.k > 1.01;
    let handled = true;
    switch (e.key) {
      case "+":
      case "=":
        this.flyAt(centre, this.k * 1.6);
        break;
      case "-":
      case "_":
        this.flyAt(centre, this.k / 1.6);
        break;
      case "0":
        this.flyTo(1, 0, 0, true);
        break;
      case "Escape":
        if (zoomed) this.flyTo(1, 0, 0, true);
        else handled = false;
        break;
      case "Enter":
      case " ": {
        const shape = (e.target as Element).closest?.(".map-shape");
        if (shape) this.flyToShape(shape as SVGGraphicsElement);
        else handled = false;
        break;
      }
      default:
        // Arrows pan only while zoomed in; otherwise they keep walking the steps.
        if (zoomed && e.key.startsWith("Arrow")) {
          const dx = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
          const dy = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
          this.flyTo(this.k, this.tx + dx * step * this.k, this.ty + dy * step * this.k, true);
        } else handled = false;
    }
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  private flyAt(p: { x: number; y: number }, k: number): void {
    const next = clamp(k, 1, MAX_ZOOM);
    const r = next / this.k;
    this.flyTo(next, p.x - (p.x - this.tx) * r, p.y - (p.y - this.ty) * r, true);
  }
}

/**
 * Timeline entries show a "…" for their small print; hovering an entry opens
 * it for a moment, a click or Enter keeps it open. Steps open what they mark.
 */
class TimelineDetails implements FigureInteraction {
  private pinned = new Set<number>();
  private stepOpen = new Set<number>();
  private hover?: number;
  private timer = 0;
  private shown = new Set<number>();
  private refocus?: number;

  constructor(
    private readonly view: FigureView,
    private readonly spec: TemplateSpec,
  ) {
    const g = view.g;
    g.addEventListener("pointermove", (e) => this.hoverOver(this.itemAt(e.target)));
    g.addEventListener("pointerleave", () => this.hoverOver(undefined));
    g.addEventListener("click", (e) => {
      const i = this.itemAt(e.target);
      if (i !== undefined) this.toggle(i);
    });
    g.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const i = this.itemAt(e.target);
      if (i === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      this.refocus = i;
      this.toggle(i);
    });
  }

  private open(): Set<number> {
    const open = new Set([...this.pinned, ...this.stepOpen]);
    if (this.hover !== undefined) open.add(this.hover);
    return open;
  }

  state(): FigureState {
    return {
      [`${this.view.fig.id}~open`]: [...this.open()]
        .sort((a, b) => a - b)
        .map((i) => i + 1)
        .join(","),
    };
  }

  focus(keys: string[]): void {
    const id = this.view.fig.id;
    this.stepOpen = new Set(
      keys.flatMap((k) => {
        const m = k.startsWith(`${id}[`) ? /\[(\d+)\]$/.exec(k) : null;
        return m ? [Number(m[1]) - 1] : [];
      }),
    );
  }

  painted(root: SVGGElement): void {
    const open = this.open();
    const id = this.view.fig.id;
    for (const g of root.querySelectorAll<SVGGElement>("[data-move]")) {
      const m = /-(\d+)$/.exec(g.dataset.move ?? "");
      if (!m || !g.dataset.move!.startsWith(`${id}-`)) continue;
      const i = Number(m[1]);
      const it = this.spec.items[i];
      if (!it?.detail) continue;
      const isOpen = open.has(i);
      g.classList.add("tl-item");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-expanded", String(isOpen));
      g.setAttribute(
        "aria-label",
        `${it.when ? `${it.when}: ` : ""}${it.label}. ${isOpen ? it.detail : "Press Enter for details."}`,
      );
      if (isOpen && !this.shown.has(i) && !reducedMotion()) g.classList.add("tl-opening");
      if (this.refocus === i) {
        this.refocus = undefined;
        g.focus({ preventScroll: true });
      }
    }
    this.shown = open;
  }

  private itemAt(target: EventTarget | null): number | undefined {
    const g = (target as Element | null)?.closest?.(".tl-item");
    const m = g ? /-(\d+)$/.exec(g.getAttribute("data-move") ?? "") : null;
    return m ? Number(m[1]) : undefined;
  }

  private hoverOver(i: number | undefined): void {
    if (i === this.hover) {
      clearTimeout(this.timer);
      return;
    }
    clearTimeout(this.timer);
    // A short pause, so sweeping across the timeline does not flicker.
    this.timer = window.setTimeout(
      () => {
        this.hover = i;
        this.view.redraw(true);
      },
      i === undefined ? 180 : 140,
    );
  }

  private toggle(i: number): void {
    clearTimeout(this.timer);
    if (this.pinned.has(i)) {
      this.pinned.delete(i);
      if (this.hover === i) this.hover = undefined;
    } else this.pinned.add(i);
    this.view.redraw(true);
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
