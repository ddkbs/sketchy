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

type Item = {
  id: string;
  kind: ItemKind;
  label: string;
  /** Small print under the label, from "~ note". */
  note?: string;
  lane?: string;
  tone?: "accent" | "muted";
};
type Link = { from: string; to: string; label?: string; dashed?: boolean };
export type Flowchart = { items: Item[]; links: Link[]; lanes: string[]; lane?: string };

const ID = "[A-Za-z0-9_-]+";
const ITEM = new RegExp(`^(${ITEM_KINDS.join("|")})\\s+(${ID})(?:\\s+(.+))?$`);

/** "Pay !accent ~ card or PayPal" → label, tone and small print, in any order. */
function itemText(text: string): { label: string; note?: string; tone?: "accent" | "muted" } {
  const [main = "", note] = text.split(/\s*~\s*/, 2) as [string, string | undefined];
  const tone = /(^|\s)!(accent|muted)(?=\s|$)/.exec(`${main} ${note ?? ""}`)?.[2] as
    "accent" | "muted" | undefined;
  const strip = (t: string) =>
    t
      .replace(/(^|\s)!(accent|muted)(?=\s|$)/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  return {
    label: strip(main),
    ...(note && strip(note) ? { note: strip(note) } : {}),
    ...(tone ? { tone } : {}),
  };
}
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
      const text = itemText(item[3] ?? "");
      data.items.push({
        id: item[2]!,
        kind: item[1] as ItemKind,
        ...text,
        label: text.label || (item[1] === "start" ? "Start" : item[1] === "end" ? "End" : item[2]!),
        ...(data.lane ? { lane: data.lane } : {}),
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

const GAP_Y = 30;

/** The lane head grows so its longest word ("Geschäftsführung") never breaks mid-word. */
function laneHead(lanes: string[]): number {
  const words = lanes.flatMap((l) => l.split(/\s+/)).filter(Boolean);
  // Lane names are bold; the measure is for regular weight, so leave some slack.
  const widest = Math.max(0, ...words.map((w) => textBox(w, FIG_FONT.label, 10_000).w * 1.12));
  return Math.max(FIG_FONT.flow.head, Math.ceil(widest) + 20 + 28 + 4);
}
const PAD = 22;
/** Room under a lane for each loop that runs back through it. */
const LOOP_STEP = 16;

/** Ranks along the arrows, and the arrows that run backwards (loops). */
function ranks(data: Flowchart): { rank: Map<string, number>; back: Set<Link> } {
  const ids = data.items.map((i) => i.id);
  const out = new Map<string, Link[]>(ids.map((i) => [i, []]));
  for (const l of data.links) if (out.has(l.from) && out.has(l.to)) out.get(l.from)!.push(l);
  // Drop back edges (loops) with a DFS so ranking terminates.
  const forward = new Map<string, string[]>(ids.map((i) => [i, []]));
  const back = new Set<Link>();
  const state = new Map<string, 1 | 2>();
  const visit = (n: string) => {
    state.set(n, 1);
    for (const l of out.get(n)!) {
      if (state.get(l.to) === 1) {
        back.add(l);
        continue;
      }
      forward.get(n)!.push(l.to);
      if (!state.has(l.to)) visit(l.to);
    }
    state.set(n, 2);
  };
  const starts = data.items.filter((i) => i.kind === "start").map((i) => i.id);
  for (const s of [...starts, ...ids]) if (!state.has(s)) visit(s);
  const rank = new Map<string, number>(ids.map((i) => [i, 0]));
  for (let pass = 0; pass < ids.length; pass++)
    for (const [n, ms] of forward)
      for (const m of ms) if (rank.get(m)! < rank.get(n)! + 1) rank.set(m, rank.get(n)! + 1);
  return { rank, back };
}

type Box = Item & { x: number; y: number; w: number; h: number; order: number; row: number };

/** The label with its small print below, as one block of text. */
function labelBox(item: Item): { w: number; h: number } {
  const maxW = item.kind === "decision" ? 110 : 140;
  const t = textBox(item.label, FIG_FONT.label + FIG_FONT.flow.text, maxW);
  if (!item.note) return t;
  const n = textBox(item.note, FIG_FONT.small, maxW);
  return { w: Math.max(t.w, n.w), h: t.h + NOTE_GAP + n.h };
}

const NOTE_GAP = 3;

function size(item: Item): { w: number; h: number } {
  const t = labelBox(item);
  switch (item.kind) {
    case "start":
    case "end":
      return { w: Math.max(84, t.w + 36), h: Math.max(42, t.h + 18) };
    case "event":
    case "timer":
      return { w: Math.max(64, t.w + 32), h: Math.max(46, t.h + 20) };
    case "decision":
      return { w: Math.max(112, t.w * 1.7 + 24), h: Math.max(76, t.h * 1.8 + 26) };
    default:
      return { w: Math.max(112, t.w + 34), h: Math.max(50, t.h + 24) };
  }
}

const labelWidth = (text: string) => textBox(text, FIG_FONT.small, 120).w;

export function layoutFlowchart(
  id: string,
  data: Flowchart,
  title: string | undefined,
  state: Record<string, string>,
) {
  const { rank, back } = ranks(data);
  const hasLanes = data.lanes.length > 0;
  const headW = hasLanes ? laneHead(data.lanes) : 0;
  const lanes: (string | undefined)[] = hasLanes ? data.lanes : [undefined];
  const laneOf = (i: Item) => (hasLanes ? (i.lane ?? data.lanes[0]) : undefined);
  const cols = Math.max(0, ...rank.values()) + 1;
  const sizes = new Map(data.items.map((i) => [i.id, size(i)]));
  const byId = new Map(data.items.map((i) => [i.id, i]));
  const colW = Array.from({ length: cols }, (_, c) =>
    Math.max(0, ...data.items.filter((i) => rank.get(i.id) === c).map((i) => sizes.get(i.id)!.w)),
  );
  // A labelled arrow widens the gap after its column, so "yes" never touches a box.
  const gapAfter = Array.from({ length: cols }, () => FIG_FONT.flow.gap);
  for (const l of data.links) {
    if (!l.label || back.has(l)) continue;
    const c = rank.get(l.from);
    if (c !== undefined) gapAfter[c] = Math.max(gapAfter[c]!, labelWidth(l.label) + 40);
  }
  const colX: number[] = [];
  let x = headW;
  colW.forEach((w, c) => {
    colX.push(x);
    x += w + gapAfter[c]!;
  });
  const width = x - gapAfter[cols - 1]!;

  // Rows: an item stays on the row of the item that leads to it, so the main
  // path runs straight and branches step down below it.
  const row = new Map<string, number>();
  const taken = new Set<string>();
  const firstIn = new Map<string, string>();
  for (const l of data.links) if (!back.has(l) && !firstIn.has(l.to)) firstIn.set(l.to, l.from);
  // Within a column, the arrow written first gets the straight line ("yes" before "no").
  const firstLink = (i: Item) => {
    const k = data.links.findIndex((l) => l.to === i.id && !back.has(l));
    return k < 0 ? data.links.length + data.items.indexOf(i) : k;
  };
  const ordered = [...data.items].sort(
    (a, b) => rank.get(a.id)! - rank.get(b.id)! || firstLink(a) - firstLink(b),
  );
  for (const item of ordered) {
    const from = firstIn.get(item.id);
    const lane = laneOf(item);
    let r = from && laneOf(byId.get(from)!) === lane ? (row.get(from) ?? 0) : 0;
    while (taken.has(`${lane}|${rank.get(item.id)}|${r}`)) r++;
    taken.add(`${lane}|${rank.get(item.id)}|${r}`);
    row.set(item.id, r);
  }

  // Loops run under the lower of their two lanes.
  const loopsIn = new Map<string | undefined, Link[]>();
  for (const l of back) {
    const a = byId.get(l.from);
    const b = byId.get(l.to);
    if (!a || !b) continue;
    const home = lanes.indexOf(laneOf(a)) >= lanes.indexOf(laneOf(b)) ? laneOf(a) : laneOf(b);
    loopsIn.set(home, [...(loopsIn.get(home) ?? []), l]);
  }

  const prims: (Primitive & { order?: number })[] = [];
  const boxes = new Map<string, Box>();
  const loopY = new Map<Link, number>();
  let y = 0;
  lanes.forEach((lane, laneIndex) => {
    const inLane = data.items.filter((i) => laneOf(i) === lane);
    const rows = Math.max(1, ...inLane.map((i) => row.get(i.id)! + 1));
    const rowH = Array.from({ length: rows }, (_, r) =>
      Math.max(0, ...inLane.filter((i) => row.get(i.id) === r).map((i) => sizes.get(i.id)!.h)),
    );
    const top = y + (hasLanes ? PAD : 0);
    const rowY: number[] = [];
    let ry = top;
    for (const h of rowH) {
      rowY.push(ry);
      ry += h + GAP_Y;
    }
    const content = ry - GAP_Y;
    const loops = loopsIn.get(lane) ?? [];
    loops.forEach((l, k) => loopY.set(l, content + 18 + k * LOOP_STEP));
    const bottom = content + (loops.length ? 18 + loops.length * LOOP_STEP : 0);
    const laneH = Math.max(bottom - y + (hasLanes ? PAD : 0), hasLanes ? 84 : 0);
    for (const item of inLane) {
      const s = sizes.get(item.id)!;
      const c = rank.get(item.id)!;
      const r = row.get(item.id)!;
      boxes.set(item.id, {
        ...item,
        x: colX[c]! + (colW[c]! - s.w) / 2,
        y: rowY[r]! + (rowH[r]! - s.h) / 2,
        ...s,
        order: data.items.indexOf(item) + 1,
        row: r,
      });
    }
    if (lane !== undefined) {
      const head = headW - 28;
      // A tinted head column names the lane; thin lines keep the bands calm.
      prims.push({
        t: "rect",
        x: -8,
        y,
        w: head + 8,
        h: laneH,
        stroke: "none",
        fill: "group",
      });
      prims.push({
        t: "line",
        x1: head,
        y1: y,
        x2: head,
        y2: y + laneH,
        stroke: "soft",
        width: 1.1,
      });
      if (laneIndex > 0)
        prims.push({ t: "line", x1: -8, y1: y, x2: width + 16, y2: y, stroke: "soft", width: 1.1 });
      const t = textBox(lane, FIG_FONT.label, head - 20);
      wrappedText(prims, head / 2 - 4, y + laneH / 2 - t.h / 2, lane, FIG_FONT.label, head - 20, {
        weight: 700,
        key: `${id}[${lane.replace(/\s+/g, "-")}]`,
      });
    }
    y += laneH;
  });
  if (hasLanes)
    prims.push({
      t: "rect",
      x: -8,
      y: 0,
      w: width + 24,
      h: y,
      stroke: "soft",
      width: 1.3,
      radius: 6,
    });

  for (const b of boxes.values()) drawItem(id, b, prims);
  const ports = decisionPorts(data, boxes, back);
  const used = new Set<string>();
  const all = [...boxes.values()];
  for (const l of data.links) {
    const a = boxes.get(l.from);
    const b = boxes.get(l.to);
    if (!a || !b) continue;
    if (back.has(l) || b.x + b.w / 2 <= a.x + a.w / 2)
      drawLoop(id, a, b, l, loopY.get(l) ?? y + 18, all, prims);
    else {
      const port = ports.get(l) ?? "right";
      const seen = `${a.id}|${port}`;
      drawLink(id, a, b, l, port, !used.has(seen), [...boxes.values()], prims);
      used.add(seen);
    }
  }
  return finishFigure(id, prims, title, state);
}

type Port = "right" | "top" | "bottom";

/**
 * A decision sends its first forward arrow straight on and the others out of
 * its top or bottom corner, towards where their targets sit.
 */
function decisionPorts(data: Flowchart, boxes: Map<string, Box>, back: Set<Link>) {
  const ports = new Map<Link, Port>();
  for (const d of data.items.filter((i) => i.kind === "decision")) {
    const a = boxes.get(d.id)!;
    const outs = data.links.filter((l) => l.from === d.id && !back.has(l) && boxes.has(l.to));
    const cy = a.y + a.h / 2;
    let right = outs.find((l) => {
      const b = boxes.get(l.to)!;
      return Math.abs(b.y + b.h / 2 - cy) < 2;
    });
    right ??= outs[0];
    for (const l of outs) {
      if (l === right) ports.set(l, "right");
      else {
        const b = boxes.get(l.to)!;
        ports.set(l, b.y + b.h / 2 < cy ? "top" : "bottom");
      }
    }
  }
  return ports;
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
  const t = labelBox(b);
  const color: Ink | undefined =
    b.tone === "accent" ? "accent" : b.tone === "muted" ? "muted" : undefined;
  const top = cy - t.h / 2;
  const h = wrappedText(
    local,
    cx,
    top,
    b.label,
    FIG_FONT.label + FIG_FONT.flow.text,
    maxW,
    color ? { color } : {},
  );
  if (b.note)
    wrappedText(local, cx, top + h + NOTE_GAP, b.note, FIG_FONT.small, maxW, { color: "soft" });
  for (const p of local)
    out.push({
      ...p,
      ...(p.t === "text" ? {} : { role: "card" as const }),
      ...mark,
      order: b.order,
    });
}

function drawLink(
  fig: string,
  a: Box,
  b: Box,
  l: Link,
  port: Port,
  firstAtPort: boolean,
  all: Box[],
  out: (Primitive & { order?: number })[],
): void {
  const order = Math.max(a.order, b.order);
  const key = `${fig}[${a.id}->${b.id}]`;
  const ex = b.x;
  const ey = b.y + b.h / 2;
  const cx = a.x + a.w / 2;
  let points: [number, number][];
  if (port !== "right") {
    // Out of the diamond's corner, then along to the target.
    const sy = port === "top" ? a.y : a.y + a.h;
    points = [
      [cx, sy],
      [cx, ey],
      [ex, ey],
    ];
  } else {
    const sx = a.x + a.w;
    const sy = a.y + a.h / 2;
    if (Math.abs(sy - ey) < 1) {
      const blocked = all.some(
        (o) => o !== a && o !== b && o.x > sx && o.x + o.w < ex && o.y < sy && o.y + o.h > sy,
      );
      // A skip over boxes on the same row ducks under them.
      const low = Math.max(...all.filter((o) => o.x > sx && o.x < ex).map((o) => o.y + o.h)) + 14;
      points = blocked
        ? [
            [sx, sy],
            [sx + 14, sy],
            [sx + 14, low],
            [ex - 14, low],
            [ex - 14, ey],
            [ex, ey],
          ]
        : [
            [sx, sy],
            [ex, ey],
          ];
    } else {
      // Bend in the gap just before the target, so parallel arrows share a trunk.
      const mx = Math.max(sx + 16, ex - 26);
      points = [
        [sx, sy],
        [mx, sy],
        [mx, ey],
        [ex, ey],
      ];
    }
  }
  pushArrow(out, points, l, key, order);
  if (l.label) {
    // Next to where the arrow leaves, so "yes" and "no" sit at their corner.
    const [p] = points;
    const label = (x: number, y: number, anchor: "start" | "end", baseline: "top" | "bottom") =>
      out.push({
        t: "text",
        x,
        y,
        text: l.label!,
        size: FIG_FONT.small,
        anchor,
        baseline,
        color: "soft",
        key,
        order,
      });
    const last = points[points.length - 1]!;
    if (!firstAtPort) label(last[0] - 8, last[1] - 5, "end", "bottom");
    else if (port === "top") label(p![0] + 7, p![1] - 4, "start", "bottom");
    else if (port === "bottom") label(p![0] + 7, p![1] + 4, "start", "top");
    else label(p![0] + 8, p![1] - 5, "start", "bottom");
  }
}

/** A loop runs out of the bottom of its source, along its own track and up into the target. */
function drawLoop(
  fig: string,
  a: Box,
  b: Box,
  l: Link,
  low: number,
  all: Box[],
  out: (Primitive & { order?: number })[],
): void {
  const order = Math.max(a.order, b.order);
  const key = `${fig}[${a.id}->${b.id}]`;
  // A box under either end would be crossed; then the loop leaves or enters by the side.
  const under = (o: Box, x: number, from: number) =>
    o.x < x && o.x + o.w > x && o.y > from && o.y < low;
  const ax = a.x + a.w / 2;
  const bx = b.x + b.w / 2;
  const start: [number, number][] = all.some((o) => o !== a && under(o, ax, a.y))
    ? [
        [a.x + a.w, a.y + a.h / 2],
        [a.x + a.w + 14, a.y + a.h / 2],
        [a.x + a.w + 14, low],
      ]
    : [
        [ax, a.y + a.h],
        [ax, low],
      ];
  const end: [number, number][] = all.some((o) => o !== b && under(o, bx, b.y))
    ? [
        [b.x - 14, low],
        [b.x - 14, b.y + b.h / 2],
        [b.x, b.y + b.h / 2],
      ]
    : [
        [bx, low],
        [bx, b.y + b.h],
      ];
  const points = [...start, ...end];
  const sx = start[start.length - 1]![0];
  const ex = end[0]![0];
  pushArrow(out, points, l, key, order);
  if (l.label)
    out.push({
      t: "text",
      x: (sx + ex) / 2,
      y: low - 4,
      text: l.label,
      size: FIG_FONT.small,
      anchor: "middle",
      baseline: "bottom",
      color: "soft",
      key,
      order,
    });
}

function pushArrow(
  out: (Primitive & { order?: number })[],
  points: [number, number][],
  l: Link,
  key: string,
  order: number,
): void {
  out.push({
    t: "poly",
    points,
    stroke: "ink",
    width: 1.4,
    arrow: "end",
    rough: 0.5,
    key,
    order,
    ...(l.dashed ? { dashed: true } : {}),
  });
}
