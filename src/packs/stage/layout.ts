import { FIG_FONT, bounds, measure, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, FigureState, Fx, Primitive } from "../../figures/types.js";
import { drawLinesAt } from "../general/draw.js";
import type { Relation, StageData, StageItem } from "./parse.js";
import {
  findThing,
  numberProp,
  thingBox,
  type Box,
  type Thing,
  type ThingPiece,
  piecesOf,
} from "./things.js";

/**
 * Where things stand on a stage. Claude only says what is on, in, over or
 * next to what; this works out positions in thing units (about cm), then
 * one scale for the whole stage, so a pot stays bigger than an egg.
 */

/** Pixels the longer side of a stage gets at most. */
const MAX_WIDTH = 600;
const MAX_HEIGHT = 420;
/** Gap between things standing side by side, in units. */
const GAP = 6;
/** An icon thing's size, in units. */
const ICON_SIZE = 10;
/** How far a pouring thing leans by default. */
const POUR_DEGREES = -55;

type Live = Omit<StageItem, "from">;

/** The things on stage `stage` with their places and props; declaration order. */
export function stageAt(data: StageData, stage: number): Map<string, Live> {
  const out = new Map<string, Live>();
  for (const { from, ...item } of data.items)
    if (from <= stage) out.set(item.id, { ...item, props: { ...item.props } });
  const changes = data.changes.filter((c) => c.at <= stage).sort((a, b) => a.at - b.at);
  for (const c of changes) {
    const live = out.get(c.id);
    if (!live) continue;
    if (c.gone) {
      out.delete(c.id);
      continue;
    }
    if (c.rel !== undefined) {
      if (c.rel) live.rel = c.rel;
      else delete live.rel;
    }
    Object.assign(live.props, c.props);
    if (c.label) live.label = c.label;
    if (c.tone) live.tone = c.tone;
  }
  return out;
}

/** The highest stage any line mentions; at least 1. */
export function lastStage(data: StageData): number {
  return Math.max(1, ...data.items.map((i) => i.from), ...data.changes.map((c) => c.at));
}

/** The stage a figure state asks for; the start, before any step, when none is set. */
export function stageOf(_data: StageData, value: string | undefined): number {
  return value !== undefined && /^\d+$/.test(value) ? Number(value) : 0;
}

type Geometry = {
  thing?: Thing;
  icon?: string;
  /** The drawing's box at rest, in thing units. */
  box: Box;
  /** Own size factor. */
  s: number;
};

function geometry(live: Live): Geometry {
  const s = numberProp(live.props, "size", 1) || 1;
  if (live.type.startsWith("@")) {
    const half = ICON_SIZE / 2;
    return { icon: live.type.slice(1), box: { x: -half, y: -half, w: ICON_SIZE, h: ICON_SIZE }, s };
  }
  const thing = findThing(live.type);
  return { thing, box: thing ? thingBox(thing, live.props) : { x: -5, y: -5, w: 10, h: 10 }, s };
}

/** Extent of a thing and all it carries around its base (bottom middle); y up is negative. */
type Ext = { l: number; r: number; t: number };

/** Where a thing sits relative to its parent's base, and how much smaller it is drawn. */
type Offset = { dx: number; dy: number; k: number; degrees: number };

type Plan = {
  live: Map<string, Live>;
  geo: Map<string, Geometry>;
  parent: Map<string, string>;
  children: Map<string, string[]>;
  offset: Map<string, Offset>;
  ext: Map<string, Ext>;
  roots: string[];
  /** World position of each base, in units, with the size factor it inherits. */
  world: Map<string, { x: number; y: number; k: number; degrees: number }>;
};

const CARRIED = new Set(["on", "in", "over", "above"]);

/** Base-relative position of a point given in thing units. */
function rel(g: Geometry, x: number, y: number): [number, number] {
  const bx = g.box.x + g.box.w / 2;
  const by = g.box.y + g.box.h;
  return [(x - bx) * g.s, (y - by) * g.s];
}

function plan(data: StageData, stage: number): Plan {
  const live = stageAt(data, stage);
  const geo = new Map([...live].map(([id, l]) => [id, geometry(l)]));
  // An icon has no real size: it takes about a third of what it relates to.
  const longSide = (g: Geometry) => Math.max(g.box.w, g.box.h) * g.s;
  const sized = [...geo.values()].filter((g) => !g.icon);
  const typical = sized.length ? sized.reduce((sum, g) => sum + longSide(g), 0) / sized.length : 0;
  for (const [id, g] of geo) {
    if (!g.icon) continue;
    const target = live.get(id)!.rel?.target;
    const ref =
      target && geo.has(target) && !geo.get(target)!.icon ? longSide(geo.get(target)!) : typical;
    if (ref) g.s *= Math.max(1, (ref * 0.3) / ICON_SIZE);
  }
  const parent = new Map<string, string>();
  for (const [id, l] of live) {
    if (!l.rel || !CARRIED.has(l.rel.kind) || !live.has(l.rel.target)) continue;
    // A thing cannot end up inside itself, however the lines chain.
    let up: string | undefined = l.rel.target;
    while (up && up !== id) up = parent.get(up);
    if (up !== id) parent.set(id, l.rel.target);
  }
  const children = new Map<string, string[]>();
  for (const [id, p] of parent) children.set(p, [...(children.get(p) ?? []), id]);

  const offset = new Map<string, Offset>();
  const ext = new Map<string, Ext>();
  const measureTree = (id: string): Ext => {
    const g = geo.get(id)!;
    const w = g.box.w * g.s;
    const h = g.box.h * g.s;
    const e: Ext = { l: -w / 2, r: w / 2, t: -h };
    const kids = children.get(id) ?? [];
    const kidExt = new Map(kids.map((k) => [k, measureTree(k)]));
    const byKind = (kind: string) => kids.filter((k) => live.get(k)!.rel!.kind === kind);
    const width = (k: string) => kidExt.get(k)!.r - kidExt.get(k)!.l;
    const put = (k: string, dx: number, dy: number, scale = 1, degrees = 0) => {
      offset.set(k, { dx, dy, k: scale, degrees });
      const ke = kidExt.get(k)!;
      e.l = Math.min(e.l, dx + ke.l * scale);
      e.r = Math.max(e.r, dx + ke.r * scale);
      e.t = Math.min(e.t, dy + ke.t * scale);
    };
    const row = (ks: string[], cx: number, y: number, room: number) => {
      const gap = 1.5;
      const total = ks.reduce((sum, k) => sum + width(k), 0) + gap * Math.max(0, ks.length - 1);
      const scale = room > 0 && total > room ? room / total : 1;
      let x = cx - (total * scale) / 2;
      for (const k of ks) {
        put(k, x - kidExt.get(k)!.l * scale, y, scale);
        x += (width(k) + gap) * scale;
      }
    };
    const t = g.thing;
    const [, topY] = rel(g, 0, t?.top ?? g.box.y);
    row(byKind("on"), 0, topY, 0);
    if (t?.inside) {
      const [ix, iy] = rel(g, t.inside.x, t.inside.y + t.inside.h);
      row(byKind("in"), ix + (t.inside.w * g.s) / 2, iy, t.inside.w * g.s * 0.96);
    } else row(byKind("in"), 0, 0, w * 0.9);
    // Hovering things keep a clear gap, a tenth of their own height at least.
    let above = topY - 4;
    for (const k of byKind("above")) {
      above -= Math.max(0, -kidExt.get(k)!.t * 0.1);
      put(k, 0, above);
      above += kidExt.get(k)!.t - 3;
    }
    const opening = openingOf(g);
    let lift = 0;
    for (const k of byKind("over")) {
      const turn = live.get(k)!.props.turn;
      const degrees = turn !== undefined ? Number(turn) || 0 : POUR_DEGREES;
      // The lip (its upper left corner once it leans) ends just above the opening.
      const kg = geo.get(k)!;
      const [kw, kh] = [kg.box.w * kg.s, kg.box.h * kg.s];
      const a = (degrees * Math.PI) / 180;
      const lipX = (-kw / 2) * Math.cos(a) + (kh / 2) * Math.sin(a);
      const lipY = -kh / 2 + (-kw / 2) * Math.sin(a) - (kh / 2) * Math.cos(a);
      put(k, opening[0] + 1 - lipX, opening[1] - 5 - lipY + lift, 1, degrees);
      lift += kidExt.get(k)!.t - 2;
    }
    ext.set(id, e);
    return e;
  };

  // Things on the floor, in order; "left of", "right of" and "next to" slot in beside their target.
  const rootOf = (id: string) => {
    let r = id;
    while (parent.has(r)) r = parent.get(r)!;
    return r;
  };
  const side = (id: string) => {
    const r = live.get(id)!.rel;
    return !parent.has(id) && r && !CARRIED.has(r.kind) && live.has(r.target) ? r : undefined;
  };
  const roots = [...live.keys()].filter((id) => !parent.has(id) && !side(id));
  const rightCount = new Map<string, number>();
  for (const id of live.keys()) {
    const r = side(id);
    if (!r) continue;
    const target = rootOf(r.target);
    const at = roots.indexOf(target);
    if (at < 0) {
      roots.push(id);
      continue;
    }
    if (r.kind === "left-of") roots.splice(at, 0, id);
    else {
      const n = rightCount.get(target) ?? 0;
      roots.splice(at + 1 + n, 0, id);
      rightCount.set(target, n + 1);
    }
  }
  const world: Plan["world"] = new Map();
  let cursor = 0;
  for (const id of roots) {
    const e = measureTree(id);
    const x = cursor - e.l;
    cursor = x + e.r + GAP;
    const place = (n: string, at: { x: number; y: number; k: number; degrees: number }) => {
      world.set(n, at);
      for (const k of children.get(n) ?? []) {
        const o = offset.get(k);
        if (!o) continue;
        place(k, {
          x: at.x + o.dx * at.k,
          y: at.y + o.dy * at.k,
          k: at.k * o.k,
          degrees: o.degrees,
        });
      }
    };
    place(id, { x, y: 0, k: 1, degrees: 0 });
  }
  return { live, geo, parent, children, offset, ext, roots, world };
}

/** Where steam leaves a thing, base-relative: its opening or the middle of its top. */
function openingOf(g: Geometry): [number, number, number] {
  const o = g.thing?.opening;
  if (o) {
    const [x, y] = rel(g, o.x, o.y);
    return [x, y, o.w * g.s];
  }
  const [x, y] = rel(g, g.box.x + g.box.w / 2, g.box.y);
  return [x, y, g.box.w * g.s * 0.6];
}

/** Extra lines for the looping effects a thing's fx prop asks for, base-relative units. */
function fxPieces(g: Geometry, props: Record<string, string>): { lines: string[]; fx: Fx }[] {
  const wanted = (props.fx ?? "").split(",").filter(Boolean);
  const [ox, oy, ow] = openingOf(g);
  const f = Math.max(0.4, Math.min(2, ow / 18));
  const out: { lines: string[]; fx: Fx }[] = [];
  const p = (x: number, y: number) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;
  for (const fx of wanted) {
    if (fx === "steam" || fx === "smoke") {
      const width = fx === "smoke" ? 2.6 : 1.4;
      for (const i of [-1, 0, 1]) {
        const x = ox + i * ow * 0.28;
        const y = oy - 1.5 * f;
        out.push({
          lines: [
            `curve ${p(x, y)} ${p(x + 1.6 * f, y - 4 * f)} ${p(x - 1.6 * f, y - 8 * f)} ${p(x + f, y - 12 * f)} color=gray width=${width}`,
          ],
          fx,
        });
      }
    } else if (fx === "bubble") {
      const inside = g.thing?.inside;
      const [x0, bottom] = inside ? rel(g, inside.x, inside.y + inside.h) : [ox - ow / 2, 0];
      const w = inside ? inside.w * g.s : ow;
      const fill = numberProp(props, "fill", 0.5) || 0.5;
      const depth = (inside ? inside.h * g.s : g.box.h * g.s) * fill;
      for (const [fx0, fy] of [
        [0.2, 0.3],
        [0.45, 0.75],
        [0.7, 0.45],
        [0.85, 0.85],
      ] as const)
        out.push({
          lines: [`circle ${p(x0 + w * fx0, bottom - depth * fy)} ${0.9 * f} fill=white`],
          fx: "bubble",
        });
    } else if (fx === "sizzle") {
      for (const side of [-1, 1]) {
        const x = ox + (side * ow) / 2;
        out.push({
          lines: [
            `line ${p(x + side * 1.5 * f, oy - 1 * f)} ${p(x + side * 4 * f, oy - 3 * f)} width=1.4`,
            `line ${p(x + side * 2 * f, oy + 1 * f)} ${p(x + side * 5 * f, oy)} width=1.4`,
            `line ${p(x + side * 0.5 * f, oy - 3 * f)} ${p(x + side * 2 * f, oy - 6 * f)} width=1.4`,
          ],
          fx: "sizzle",
        });
      }
    } else if (fx === "sparkle") {
      const w = g.box.w * g.s;
      const h = g.box.h * g.s;
      for (const [sx, sy] of [
        [-0.6, -1.05],
        [0.65, -0.8],
        [0.05, -1.25],
      ] as const) {
        const [cx, cy] = [sx * w, sy * h];
        // Stars grow with the thing, so a person sparkles as visibly as an egg.
        const r = Math.max(2.2 * f, Math.max(w, h) * 0.07);
        const q = r * 0.3;
        out.push({
          lines: [
            `shape ${p(cx, cy - r)} ${p(cx + q, cy - q)} ${p(cx + r, cy)} ${p(cx + q, cy + q)} ${p(cx, cy + r)} ${p(cx - q, cy + q)} ${p(cx - r, cy)} ${p(cx - q, cy - q)} fill=yellow`,
          ],
          fx: "sparkle",
        });
      }
    }
  }
  return out;
}

/** Motions that move the whole thing rather than adding shapes around it. */
const WHOLE: Set<string> = new Set(["stir", "spin", "flow", "flicker"]);

type Drawn = { id: string; prims: Primitive[]; box: Box; label?: string; depth: number };

/** Draws one stage in units scaled by `px`; returns the pieces of every thing. */
function drawStage(figId: string, data: StageData, p: Plan, px: number): { drawn: Drawn[] } {
  const drawn: Drawn[] = [];
  const order: string[] = [];
  const walk = (id: string, depth: number) => {
    order.push(id);
    depths.set(id, depth);
    for (const k of p.children.get(id) ?? []) walk(k, depth + 1);
  };
  const depths = new Map<string, number>();
  for (const r of p.roots) walk(r, 0);
  for (const id of order) {
    const live = p.live.get(id)!;
    const g = p.geo.get(id)!;
    const at = p.world.get(id);
    if (!at) continue;
    const S = g.s * at.k;
    const bx = g.box.x + g.box.w / 2;
    const by = g.box.y + g.box.h;
    // The thing's own origin, so it turns about the middle of its drawing.
    const cx = at.x + (g.box.x + g.box.w / 2 - bx) * S;
    const cy = at.y + (g.box.y + g.box.h / 2 - by) * S;
    const midX = g.box.x + g.box.w / 2;
    const midY = g.box.y + g.box.h / 2;
    const flip = /^(yes|true|1)$/.test(live.props.flip ?? "");
    const turn = live.props.turn !== undefined ? Number(live.props.turn) || 0 : 0;
    const degrees = at.degrees || turn;
    // Lines are drawn around their own middle: shift them so it sits at the origin.
    const centre = (lines: string[]) =>
      drawLinesAt(
        lines,
        {
          x:
            (cx -
              midX * S * Math.cos((degrees * Math.PI) / 180) +
              midY * S * Math.sin((degrees * Math.PI) / 180)) *
            px,
          y:
            (cy -
              midX * S * Math.sin((degrees * Math.PI) / 180) -
              midY * S * Math.cos((degrees * Math.PI) / 180)) *
            px,
          k: S * px,
          degrees,
          flip,
        },
        live.tone === "muted" ? "muted" : undefined,
      );
    const prims: Primitive[] = [];
    const key = `${figId}[${id}]`;
    const whole = (live.props.fx ?? "").split(",").find((f) => WHOLE.has(f)) as Fx | undefined;
    if (g.icon) {
      const icon =
        data.iconData?.[g.icon.includes(":") ? g.icon : `lucide:${g.icon}`] ??
        data.iconData?.[g.icon];
      const size = ICON_SIZE * S * px;
      if (icon)
        prims.push({
          t: "icon",
          x: cx * px - size / 2,
          y: cy * px - size / 2,
          size,
          body: icon.body,
          vw: icon.width,
          vh: icon.height,
          key,
          move: `${figId}~${id}`,
        });
      else
        prims.push({
          t: "rect",
          x: cx * px - size / 2,
          y: cy * px - size / 2,
          w: size,
          h: size,
          dashed: true,
          key,
          move: `${figId}~${id}`,
        });
    } else if (g.thing) {
      const pieces: ThingPiece[] = piecesOf(g.thing, live.props);
      pieces.forEach((piece, i) => {
        const own = typeof piece === "string" ? undefined : piece.fx;
        const lines = typeof piece === "string" ? [piece] : piece.lines;
        for (const prim of centre(lines))
          prims.push({
            ...prim,
            role: "thing",
            key,
            move: own ? `${figId}~${id}~${i}` : `${figId}~${id}`,
            ...(own ? { fx: own } : whole ? { fx: whole } : {}),
          } as Primitive);
      });
    }
    if (live.tone === "accent")
      for (const prim of prims)
        if ((prim.t === "poly" || prim.t === "rect" || prim.t === "ellipse") && !prim.fill)
          Object.assign(prim, { width: 3 });
    // Effects around it (steam, bubbles …) sit base-relative, unturned.
    fxPieces(g, live.props).forEach(({ lines, fx }, i) => {
      for (const prim of drawLinesAt(lines, { x: at.x * px, y: at.y * px, k: at.k * px }))
        prims.push({ ...prim, role: "thing", move: `${figId}~${id}~fx${i}`, fx } as Primitive);
    });
    // A thing held over another pours into it.
    if (live.rel?.kind === "over" && p.parent.get(id)) {
      const target = p.parent.get(id)!;
      const tg = p.geo.get(target)!;
      const tw = p.world.get(target)!;
      const [ox, oy] = openingOf(tg);
      const end: [number, number] = [tw.x + ox * tw.k, tw.y + oy * tw.k + 2];
      const a = (degrees * Math.PI) / 180;
      // The lip: the upper corner that ends up lowest once the thing leans.
      const lipLocal: [number, number] = [g.box.x - midX, g.box.y - midY];
      const lip: [number, number] = [
        cx + (lipLocal[0] * Math.cos(a) - lipLocal[1] * Math.sin(a)) * S,
        cy + (lipLocal[0] * Math.sin(a) + lipLocal[1] * Math.cos(a)) * S,
      ];
      const color = live.props.color ?? "blue";
      const mid: [number, number] = [lip[0] - 1, (lip[1] + end[1]) / 2];
      prims.push({
        t: "poly",
        points: [lip, mid, end].map(([x, y]) => [x * px, y * px] as [number, number]),
        stroke:
          color === "blue"
            ? "s1"
            : color === "yellow"
              ? "s0"
              : color === "red"
                ? "s2"
                : color === "white"
                  ? "muted"
                  : "s5",
        width: Math.max(3.2, 1.4 * S * px * 0.6),
        rough: 0.4,
        key,
        move: `${figId}~${id}~pour`,
        fx: "flow",
      });
    }
    const box = bounds(
      prims.length ? prims : [{ t: "rect", x: at.x * px, y: at.y * px, w: 1, h: 1 }],
    );
    drawn.push({ id, prims, box, label: live.label, depth: depths.get(id) ?? 0 });
  }
  return { drawn };
}

/** Labels beside their things, clear of other things and labels; a short leader when moved off. */
function placeLabels(
  figId: string,
  drawn: Drawn[],
  ancestors: Map<string, Set<string>>,
): Primitive[] {
  const out: Primitive[] = [];
  const taken: Box[] = [];
  const size = FIG_FONT.label;
  const overlaps = (a: Box, b: Box) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const d of drawn) {
    if (!d.label) continue;
    const w = measure(d.label, size);
    const h = size * 1.3;
    const b = d.box;
    // Containers count too: a label inside a pot is hard to read, so it goes outside with a leader.
    const others = drawn.filter((o) => o.id !== d.id).map((o) => o.box);
    const gap = 6;
    // Things on the floor get a caption under it; things on or in others a label beside them.
    const caption = { x: b.x + b.w / 2 - w / 2, y: b.y + b.h + gap, w, h };
    const cy = b.y + b.h / 2 - h / 2;
    const near: Box[] = [
      ...(d.depth === 0 ? [caption] : []),
      { x: b.x + b.w + gap, y: cy, w, h },
      { x: b.x - gap - w, y: cy, w, h },
      { x: b.x + b.w / 2 - w / 2, y: b.y - gap - h, w, h },
      { x: b.x + b.w / 2 - w / 2, y: b.y + b.h + gap, w, h },
      { x: b.x + b.w + gap, y: b.y - gap - h, w, h },
      { x: b.x - gap - w, y: b.y - gap - h, w, h },
    ];
    // Beside the outermost thing that holds it, level with it.
    const outer = [...(ancestors.get(d.id) ?? [])]
      .map((id) => drawn.find((o) => o.id === id)?.box)
      .filter((x): x is Box => !!x);
    const far: Box[] = outer.flatMap((a) => [
      { x: a.x + a.w + gap * 2, y: cy, w, h },
      { x: a.x - gap * 2 - w, y: cy, w, h },
      { x: a.x + a.w + gap * 2, y: a.y - h, w, h },
      { x: a.x - gap * 2 - w, y: a.y - h, w, h },
    ]);
    const free = (s: Box) => !taken.some((t) => overlaps(s, t));
    const spot =
      near.find((s) => free(s) && !others.some((o) => overlaps(s, o))) ??
      far.find((s) => free(s) && !others.some((o) => overlaps(s, o))) ??
      near.find(free) ??
      near[0]!;
    if (!near.includes(spot)) {
      // A short line from the label to its thing.
      const fromLeft = spot.x > b.x + b.w;
      out.push({
        t: "line",
        x1: fromLeft ? spot.x - 3 : spot.x + w + 3,
        y1: spot.y + h / 2,
        x2: fromLeft ? b.x + b.w * 0.75 : b.x + b.w * 0.25,
        y2: b.y + b.h / 2,
        stroke: "soft",
        width: 1,
        move: `${figId}~${d.id}~leader`,
      });
    }
    taken.push(spot);
    out.push({
      t: "text",
      x: spot.x,
      y: spot.y,
      text: d.label,
      size,
      baseline: "top",
      color: "ink",
      key: `${figId}[${d.id}]`,
      move: `${figId}~${d.id}~label`,
    });
  }
  return out;
}

/** Everything a stage draws at one stage, in pixels before the final shift. */
function stagePrims(figId: string, data: StageData, stage: number, px: number): Primitive[] {
  const p = plan(data, stage);
  const { drawn } = drawStage(figId, data, p, px);
  const ancestors = new Map<string, Set<string>>();
  for (const id of p.live.keys()) {
    const set = new Set<string>();
    let up = p.parent.get(id);
    while (up) {
      set.add(up);
      up = p.parent.get(up);
    }
    ancestors.set(id, set);
  }
  const prims = drawn.flatMap((d) => d.prims);
  if (!data.plain && prims.length) {
    const b = bounds(prims);
    prims.unshift({
      t: "line",
      x1: b.x - 14,
      y1: 0,
      x2: b.x + b.w + 14,
      y2: 0,
      stroke: "muted",
      width: 1.6,
      move: `${figId}~ground`,
    });
  }
  return [...prims, ...placeLabels(figId, drawn, ancestors)];
}

/** One scale for every stage, so things keep their size while steps change the scene. */
function scaleFor(data: StageData): number {
  let box: Box | undefined;
  for (let s = 0; s <= lastStage(data); s++) {
    const p = plan(data, s);
    if (!p.live.size) continue;
    const prims = drawStage("", data, p, 1).drawn.flatMap((d) => d.prims);
    if (!prims.length) continue;
    const b = bounds(prims);
    box = box
      ? bounds([
          { t: "rect", x: box.x, y: box.y, w: box.w, h: box.h },
          { t: "rect", x: b.x, y: b.y, w: b.w, h: b.h },
        ])
      : b;
  }
  if (!box) return 4;
  return Math.max(
    0.5,
    Math.min(30, MAX_WIDTH / Math.max(box.w, 1), MAX_HEIGHT / Math.max(box.h, 1)),
  );
}

/** Lays a stage out at the stage its figure state names. */
export function layoutStage(
  id: string,
  data: StageData,
  title: string | undefined,
  state: FigureState,
): FigureLayout {
  const px = scaleFor(data);
  const stage = stageOf(data, state[id]);
  // Measured over every stage, so the frame (and every thing in it) stays put between steps.
  let frame: Box | undefined;
  for (let s = 0; s <= lastStage(data); s++) {
    const prims = stagePrims(id, data, s, px);
    if (!prims.length) continue;
    const b = bounds(prims);
    frame = frame
      ? bounds([
          { t: "rect", x: frame.x, y: frame.y, w: frame.w, h: frame.h },
          { t: "rect", x: b.x, y: b.y, w: b.w, h: b.h },
        ])
      : b;
  }
  const prims = stagePrims(id, data, stage, px);
  const box = frame ?? { x: 0, y: 0, w: 1, h: 1 };
  const head: Primitive[] = [];
  const titleHeight = titlePrims(title, 0, head);
  const titleWidth = title ? measure(title, FIG_FONT.title) : 0;
  return {
    width: Math.ceil(Math.max(box.w, titleWidth)),
    height: Math.ceil(box.h + titleHeight),
    prims: [...head, ...shift(prims, -box.x, titleHeight - box.y)],
  };
}

export type { Relation };
