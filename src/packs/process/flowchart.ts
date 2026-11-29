/**
 * Flowcharts with optional swimlanes. Items are ranked by their longest
 * path from a start, so the flow reads left to right; each lane is a band.
 */
import type { FigureBlock } from "../../core/index.js";
import {
  FIG_FONT,
  finishFigure,
  textBox,
  wrappedText,
  type Ink,
  type Primitive,
} from "../../core/figure-kit.js";

export const ITEM_KINDS = ["start", "end", "task", "decision", "io", "event", "timer"] as const;
type ItemKind = (typeof ITEM_KINDS)[number];

type Item = { id: string; kind: ItemKind; label: string; lane?: string; tone?: "accent" | "muted" };
type Link = { from: string; to: string; label?: string; dashed?: boolean };
export type Flowchart = { items: Item[]; links: Link[]; lanes: string[]; lane?: string };

const ID = "[A-Za-z0-9_-]+";
const ITEM = new RegExp(
  `^(${ITEM_KINDS.join("|")})\\s+(${ID})(?:\\s+(.+?))?(?:\\s+!(accent|muted))?$`,
);
const LINK = new RegExp(`^(${ID})\\s*(-->|->)\\s*(${ID})(?:\\s+(.+))?$`);

export const flowchart: FigureBlock<Flowchart> = {
  keyword: "flowchart",
  create: () => ({ items: [], links: [], lanes: [] }),
  line(data, line, { fail }) {
    const lane = line.match(/^lane\s+(.+)$/);
    if (lane) {
      data.lane = lane[1]!.trim();
      if (!data.lanes.includes(data.lane)) data.lanes.push(data.lane);
      return true;
    }
    const item = line.match(ITEM);
    if (item) {
      if (data.items.some((i) => i.id === item[2])) fail(`"${item[2]}" is used twice`);
      data.items.push({
        id: item[2]!,
        kind: item[1] as ItemKind,
        label:
          item[3]?.trim() || (item[1] === "start" ? "Start" : item[1] === "end" ? "End" : item[2]!),
        ...(data.lane ? { lane: data.lane } : {}),
        ...(item[4] ? { tone: item[4] as "accent" | "muted" } : {}),
      });
      return true;
    }
    const link = line.match(LINK);
    // Arrows between this chart's items belong to it; others go to the scene.
    const known = (id: string) => data.items.some((i) => i.id === id);
    if (link && known(link[1]!) && known(link[3]!)) {
      data.links.push({
        from: link[1]!,
        to: link[3]!,
        ...(link[4] ? { label: link[4].trim() } : {}),
        ...(link[2] === "-->" ? { dashed: true } : {}),
      });
      return true;
    }
    return false;
  },
  validate(data) {
    const ids = new Set(data.items.map((i) => i.id));
    const issues: string[] = [];
    for (const l of data.links)
      for (const end of [l.from, l.to])
        if (!ids.has(end))
          issues.push(`the arrow ${l.from} -> ${l.to} names "${end}", which is no item`);
    if (!data.items.length)
      issues.push("the flowchart has no items (start, task, decision, end …)");
    else if (!data.items.some((i) => i.kind === "end")) issues.push("the flowchart has no end");
    for (const d of data.items.filter((i) => i.kind === "decision")) {
      const out = data.links.filter((l) => l.from === d.id).length;
      if (out < 2)
        issues.push(`decision "${d.id}" has ${out} way out; give it at least two (yes/no)`);
    }
    return issues;
  },
  layout(id, data, title, state) {
    return layoutFlowchart(id, data, title, state);
  },
};

const GAP_X = 56;
const GAP_Y = 28;
const LANE_HEAD = 110;
const PAD = 18;

function ranks(data: Flowchart): Map<string, number> {
  const ids = data.items.map((i) => i.id);
  const out = new Map<string, string[]>(ids.map((i) => [i, []]));
  for (const l of data.links) if (out.has(l.from) && out.has(l.to)) out.get(l.from)!.push(l.to);
  // Drop back edges (loops) with a DFS so ranking terminates.
  const forward = new Map<string, string[]>(ids.map((i) => [i, []]));
  const state = new Map<string, 1 | 2>();
  const visit = (n: string) => {
    state.set(n, 1);
    for (const m of out.get(n)!) {
      if (state.get(m) === 1) continue;
      forward.get(n)!.push(m);
      if (!state.has(m)) visit(m);
    }
    state.set(n, 2);
  };
  const starts = data.items.filter((i) => i.kind === "start").map((i) => i.id);
  for (const s of [...starts, ...ids]) if (!state.has(s)) visit(s);
  const rank = new Map<string, number>(ids.map((i) => [i, 0]));
  for (let pass = 0; pass < ids.length; pass++)
    for (const [n, ms] of forward)
      for (const m of ms) if (rank.get(m)! < rank.get(n)! + 1) rank.set(m, rank.get(n)! + 1);
  return rank;
}

type Box = Item & { x: number; y: number; w: number; h: number; order: number };

function size(item: Item): { w: number; h: number } {
  const t = textBox(item.label, FIG_FONT.label, item.kind === "decision" ? 110 : 140);
  switch (item.kind) {
    case "start":
    case "end":
    case "event":
    case "timer":
      return { w: Math.max(64, t.w + 28), h: Math.max(44, t.h + 18) };
    case "decision":
      return { w: Math.max(96, t.w * 1.6 + 20), h: Math.max(72, t.h * 1.8 + 20) };
    default:
      return { w: Math.max(96, t.w + 30), h: Math.max(48, t.h + 22) };
  }
}

export function layoutFlowchart(
  id: string,
  data: Flowchart,
  title: string | undefined,
  state: Record<string, string>,
) {
  const rank = ranks(data);
  const lanes = data.lanes.length ? data.lanes : [undefined];
  const cols = Math.max(0, ...rank.values()) + 1;
  const sizes = new Map(data.items.map((i) => [i.id, size(i)]));
  const colW = Array.from({ length: cols }, (_, c) =>
    Math.max(0, ...data.items.filter((i) => rank.get(i.id) === c).map((i) => sizes.get(i.id)!.w)),
  );
  const colX: number[] = [];
  let x = data.lanes.length ? LANE_HEAD : 0;
  for (const w of colW) {
    colX.push(x);
    x += w + GAP_X;
  }
  const width = x - GAP_X;
  const prims: (Primitive & { order?: number })[] = [];
  const boxes = new Map<string, Box>();
  let y = 0;
  lanes.forEach((lane) => {
    // Items above the first lane line belong to the first lane.
    const inLane = data.items.filter(
      (i) => !data.lanes.length || (i.lane ?? data.lanes[0]) === lane,
    );
    // Stack items that share a column inside this lane.
    const perCol = new Map<number, Item[]>();
    for (const i of inLane)
      perCol.set(rank.get(i.id)!, [...(perCol.get(rank.get(i.id)!) ?? []), i]);
    let laneH = 0;
    for (const [, items] of perCol)
      laneH = Math.max(
        laneH,
        items.reduce((h, i) => h + sizes.get(i.id)!.h, 0) + GAP_Y * (items.length - 1),
      );
    laneH = Math.max(laneH, 50) + (data.lanes.length ? PAD * 2 : 0);
    for (const [c, items] of perCol) {
      const total = items.reduce((h, i) => h + sizes.get(i.id)!.h, 0) + GAP_Y * (items.length - 1);
      let iy = y + (laneH - total) / 2;
      for (const item of items) {
        const s = sizes.get(item.id)!;
        boxes.set(item.id, {
          ...item,
          x: colX[c]! + (colW[c]! - s.w) / 2,
          y: iy,
          ...s,
          order: data.items.indexOf(item) + 1,
        });
        iy += s.h + GAP_Y;
      }
    }
    if (lane !== undefined) {
      prims.push({ t: "rect", x: -8, y, w: width + 16, h: laneH, stroke: "soft", width: 1.2 });
      prims.push({
        t: "line",
        x1: LANE_HEAD - 24,
        y1: y,
        x2: LANE_HEAD - 24,
        y2: y + laneH,
        stroke: "soft",
        width: 1.2,
      });
      wrappedText(
        prims,
        (LANE_HEAD - 32) / 2,
        y + laneH / 2 - 10,
        lane,
        FIG_FONT.label,
        LANE_HEAD - 40,
        { weight: 700, key: `${id}[${lane.replace(/\s+/g, "-")}]` },
      );
    }
    y += laneH;
  });

  for (const b of boxes.values()) drawItem(id, b, prims);
  for (const l of data.links) {
    const a = boxes.get(l.from);
    const b = boxes.get(l.to);
    if (a && b) drawLink(id, a, b, l, y, prims);
  }
  return finishFigure(id, prims, title, state);
}

function inkOf(tone?: "accent" | "muted"): Ink {
  return tone === "muted" ? "muted" : "ink";
}

function drawItem(fig: string, b: Box, out: (Primitive & { order?: number })[]): void {
  const mark = { key: `${fig}[${b.id}]`, move: `${fig}-${b.id}` };
  const stroke = inkOf(b.tone);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const local: Primitive[] = [];
  switch (b.kind) {
    case "start":
    case "end":
      local.push({
        t: "rect",
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        radius: b.h / 2,
        stroke,
        width: b.kind === "end" ? 3 : 1.6,
      });
      break;
    case "timer":
      local.push({ t: "ellipse", cx, cy, rx: b.w / 2 - 5, ry: b.h / 2 - 5, stroke, width: 1 });
    // falls through: a timer is an event with an inner ring
    case "event":
      local.push({ t: "ellipse", cx, cy, rx: b.w / 2, ry: b.h / 2, stroke });
      break;
    case "decision":
      local.push({
        t: "poly",
        points: [
          [cx, b.y],
          [b.x + b.w, cy],
          [cx, b.y + b.h],
          [b.x, cy],
        ],
        closed: true,
        stroke,
      });
      break;
    case "io":
      local.push({
        t: "poly",
        points: [
          [b.x + 14, b.y],
          [b.x + b.w, b.y],
          [b.x + b.w - 14, b.y + b.h],
          [b.x, b.y + b.h],
        ],
        closed: true,
        stroke,
      });
      break;
    default:
      local.push({ t: "rect", x: b.x, y: b.y, w: b.w, h: b.h, radius: 8, stroke });
  }
  // Like the ready-made shapes: an accented item gets a marker fill.
  if (b.tone === "accent") Object.assign(local[local.length - 1]!, { fill: "accent", hatch: true });
  const maxW = b.kind === "decision" ? 110 : 140;
  const t = textBox(b.label, FIG_FONT.label, maxW);
  const color: Ink | undefined =
    b.tone === "accent" ? "accent" : b.tone === "muted" ? "muted" : undefined;
  wrappedText(local, cx, cy - t.h / 2, b.label, FIG_FONT.label, maxW, color ? { color } : {});
  for (const p of local) out.push({ ...p, ...mark, order: b.order });
}

function drawLink(
  fig: string,
  a: Box,
  b: Box,
  l: Link,
  bottom: number,
  out: (Primitive & { order?: number })[],
): void {
  const order = Math.max(a.order, b.order);
  const key = `${fig}[${a.id}->${b.id}]`;
  let points: [number, number][];
  if (b.x > a.x + a.w / 2) {
    const sx = a.x + a.w;
    const sy = a.y + a.h / 2;
    const ex = b.x;
    const ey = b.y + b.h / 2;
    const mx = (sx + ex) / 2;
    points =
      sy === ey
        ? [
            [sx, sy],
            [ex, ey],
          ]
        : [
            [sx, sy],
            [mx, sy],
            [mx, ey],
            [ex, ey],
          ];
  } else if (Math.abs(b.x - a.x) < 1 && b.y !== a.y) {
    // Same column: straight down or up.
    const down = b.y > a.y;
    points = [
      [a.x + a.w / 2, down ? a.y + a.h : a.y],
      [b.x + b.w / 2, down ? b.y : b.y + b.h],
    ];
  } else {
    // A loop back: under everything, then up into the target.
    const low = bottom + 18;
    points = [
      [a.x + a.w / 2, a.y + a.h],
      [a.x + a.w / 2, low],
      [b.x + b.w / 2, low],
      [b.x + b.w / 2, b.y + b.h],
    ];
  }
  out.push({
    t: "poly",
    points,
    stroke: "ink",
    width: 1.4,
    arrow: "end",
    rough: 0.6,
    key,
    order,
    ...(l.dashed ? { dashed: true } : {}),
  });
  if (l.label) {
    // On the last leg, so labels of arrows that split from one point stay apart.
    const [p, q] = [points[points.length - 2]!, points[points.length - 1]!];
    out.push({
      t: "text",
      x: (p[0] + q[0]) / 2 + (p[1] === q[1] ? 0 : 6),
      y: (p[1] + q[1]) / 2 - (p[1] === q[1] ? 6 : 0),
      text: l.label,
      size: FIG_FONT.small,
      anchor: p[1] === q[1] ? "middle" : "start",
      baseline: "bottom",
      color: "soft",
      key,
      order,
    });
  }
}
