import type { FigureBlock } from "../../core/index.js";
import { FIG_FONT, measure, niceTicks, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, FigureState, Ink, Primitive } from "../../figures/types.js";

/**
 * A candlestick chart for explaining how to read a chart.
 *
 *   candles c : Support holds
 *   Mon 102 104 100 103 1200
 *   Tue 103 103.5 99 99.5 1500
 *   support 99 @2 ~ buyers step in
 *   mark 3 bounce
 *   volume
 */

export type Candle = {
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
};

export type LevelKind = "support" | "resistance" | "entry" | "stop" | "target";

export type Annotation =
  | { kind: LevelKind; price: number; at?: number; label?: string }
  | { kind: "zone"; low: number; high: number; at?: number; label?: string }
  | { kind: "sma" | "ema"; n: number; at?: number; label?: string }
  | { kind: "trend"; from: number; to: number; at?: number; label?: string }
  | { kind: "mark"; index: number; text: string; at?: number; label?: string };

export type CandlesData = {
  candles: Candle[];
  notes: Annotation[];
  volume: boolean;
};

const LEVELS: LevelKind[] = ["support", "resistance", "entry", "stop", "target"];
const SYNTAX = "expected: <label> <open> <high> <low> <close> [volume]";
const NUM = /^[-+]?(\d+\.?\d*|\.\d+)$/;

const num = (s: string) => Number(s);

/** The line's label; the default one carries the price, a custom one stands alone. */
const tag = (label: string | undefined, kind: string, price: string) => label ?? `${kind} ${price}`;

export const candlesBlock: FigureBlock<CandlesData> = {
  keyword: "candles",
  followsSteps: true,
  create(args, { fail }) {
    if (args.trim()) return fail("expected: candles <id> [: title]");
    return { candles: [], notes: [], volume: false };
  },
  line(data, raw, { fail }) {
    let line = raw.trim();
    if (!line || /^step\s/.test(line)) return false;
    // "@<n>" ends the line, a "~ label" may sit before or after it.
    let at: number | undefined;
    const tail = /\s@(\d+)\s*$/.exec(line);
    if (tail) {
      at = Number(tail[1]);
      line = line.slice(0, tail.index).trim();
    }
    let label: string | undefined;
    const tilde = /\s?~\s?/.exec(line);
    if (tilde) {
      label = line.slice(tilde.index + tilde[0].length).trim() || undefined;
      line = line.slice(0, tilde.index).trim();
      const inner = /\s@(\d+)$/.exec(line);
      if (inner && at === undefined) {
        at = Number(inner[1]);
        line = line.slice(0, inner.index).trim();
      }
    }
    const [word = "", ...rest] = line.split(/\s+/);
    const kw = word.toLowerCase();
    const level = LEVELS.find((l) => l === kw);
    if (level) {
      if (rest.length !== 1 || !NUM.test(rest[0]!)) return fail(`expected: ${kw} <price> [@n]`);
      data.notes.push({ kind: level, price: num(rest[0]!), at, label });
      return true;
    }
    if (kw === "zone") {
      const m = /^([-+]?[\d.]+)\.\.([-+]?[\d.]+)$/.exec(rest.join(""));
      if (!m || !NUM.test(m[1]!) || !NUM.test(m[2]!))
        return fail("expected: zone <low>..<high> [@n]");
      const [a, b] = [num(m[1]!), num(m[2]!)];
      data.notes.push({ kind: "zone", low: Math.min(a, b), high: Math.max(a, b), at, label });
      return true;
    }
    if (kw === "sma" || kw === "ema") {
      if (rest.length !== 1 || !/^\d+$/.test(rest[0]!) || Number(rest[0]) < 1)
        return fail(`expected: ${kw} <n> [@n]`);
      data.notes.push({ kind: kw, n: Number(rest[0]), at, label });
      return true;
    }
    if (kw === "trend") {
      const m = /^(\d+)\.\.(\d+)$/.exec(rest.join(""));
      if (!m) return fail("expected: trend <i>..<j> [@n]");
      const [i, j] = [Number(m[1]), Number(m[2])];
      if (i === j) return fail("trend needs two different candles");
      data.notes.push({ kind: "trend", from: Math.min(i, j), to: Math.max(i, j), at, label });
      return true;
    }
    if (kw === "mark") {
      if (!/^\d+$/.test(rest[0] ?? "") || rest.length < 2)
        return fail("expected: mark <candle> <text> [@n]");
      data.notes.push({ kind: "mark", index: Number(rest[0]), text: rest.slice(1).join(" "), at });
      return true;
    }
    if (kw === "volume" && !rest.length) {
      data.volume = true;
      return true;
    }
    // A candle: a label and four or five numbers.
    if (rest.length && NUM.test(rest[0]!)) {
      if (rest.length < 4 || rest.length > 5 || !rest.every((s) => NUM.test(s)))
        return fail(SYNTAX);
      const [open, high, low, close, volume] = rest.map(num) as [
        number,
        number,
        number,
        number,
        number?,
      ];
      const name = word;
      if (high < Math.max(open, close))
        return fail(`candle ${name}: high ${high} is below open/close (${Math.max(open, close)})`);
      if (low > Math.min(open, close))
        return fail(`candle ${name}: low ${low} is above open/close (${Math.min(open, close)})`);
      if (volume !== undefined && volume < 0) return fail(`candle ${name}: volume is negative`);
      data.candles.push({ label: name, open, high, low, close, volume });
      return true;
    }
    return false;
  },
  parts(data) {
    const names = new Set<string>(data.candles.map((_, i) => String(i + 1)));
    let marks = 0;
    for (const note of data.notes) names.add(note.kind === "mark" ? `mark${++marks}` : note.kind);
    return [...names];
  },
  checkState: (_data, value) => (/^\d+$/.test(value.trim()) ? [] : ["set a step number, like =2"]),
  validate(data) {
    const n = data.candles.length;
    if (n < 2) return ["a candle chart needs at least two candles"];
    const issues: string[] = [];
    if (data.volume && data.candles.some((c) => c.volume === undefined))
      issues.push("volume needs a volume number on every candle");
    for (const note of data.notes) {
      if (note.kind === "trend" && (note.from < 1 || note.to > n))
        issues.push(`trend ${note.from}..${note.to}: there are only ${n} candles`);
      if (note.kind === "mark" && (note.index < 1 || note.index > n))
        issues.push(`mark ${note.index}: there are only ${n} candles`);
      if ((note.kind === "sma" || note.kind === "ema") && note.n > n)
        issues.push(`${note.kind} ${note.n} needs ${note.n} candles, there are ${n}`);
    }
    const price = (k: LevelKind) =>
      data.notes.find((x) => x.kind === k) as { price: number } | undefined;
    const [entry, stop, target] = [price("entry"), price("stop"), price("target")];
    if (entry && stop && stop.price === entry.price) issues.push("stop sits on the entry price");
    if (entry && stop && target) {
      const long = target.price > entry.price;
      if (long ? stop.price > entry.price : stop.price < entry.price)
        issues.push("stop and target must lie on opposite sides of the entry");
    }
    return issues;
  },
  layout: (id, data, title, state) => layoutCandles(id, data, title, state),
};

const WIDTH = 560;
const AXIS = 52;
const PRICE_H = 252;
const VOL_H = 54;
const LABEL_H = 22;
const RR_W = 104;

const UP: Ink = "s3";
const DOWN: Ink = "s2";

/** Decimals needed to write every value exactly (at most 4). */
function decimals(values: number[]): number {
  let d = 0;
  for (const v of values) {
    while (d < 4 && Math.abs(Number(v.toFixed(d)) - v) > 1e-9) d++;
  }
  return d;
}

function averages(closes: number[], n: number, kind: "sma" | "ema"): (number | undefined)[] {
  const out: (number | undefined)[] = closes.map(() => undefined);
  if (closes.length < n) return out;
  let prev = closes.slice(0, n).reduce((a, b) => a + b, 0) / n;
  out[n - 1] = prev;
  for (let i = n; i < closes.length; i++) {
    if (kind === "sma") {
      prev = closes.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0) / n;
    } else {
      const k = 2 / (n + 1);
      prev = closes[i]! * k + prev * (1 - k);
    }
    out[i] = prev;
  }
  return out;
}

function layoutCandles(
  id: string,
  data: CandlesData,
  title: string | undefined,
  state: FigureState,
): FigureLayout {
  const stage = /^\d+$/.test(state[id] ?? "") ? Number(state[id]) : Infinity;
  const shown = data.notes.filter((n) => (n.at ?? 0) <= stage);
  const candles = data.candles;
  const count = candles.length;
  const levels = (k: LevelKind) =>
    shown.filter((n) => n.kind === k) as { kind: LevelKind; price: number; label?: string }[];
  // The risk/reward room appears with the plan, not with the first line of it.
  const hasPlan = data.notes.some(
    (n) => n.kind === "entry" || n.kind === "stop" || n.kind === "target",
  );
  const rrW = hasPlan ? RR_W : 0;
  const right = WIDTH - AXIS;
  const areaW = right - rrW - 6;

  // The price range covers the candles and every level that may show up.
  const prices = candles.flatMap((c) => [c.high, c.low]);
  for (const n of data.notes) {
    if (n.kind === "zone") prices.push(n.low, n.high);
    else if (LEVELS.includes(n.kind as LevelKind)) prices.push((n as { price: number }).price);
  }
  let lo = Math.min(...prices);
  let hi = Math.max(...prices);
  const pad = hi - lo || Math.abs(hi) * 0.02 || 1;
  lo -= pad * 0.16;
  hi += pad * 0.1;
  const ticks = niceTicks(lo, hi, 5);
  const dec = Math.min(4, Math.max(decimals(prices), decimals(ticks)));
  const money = (v: number) => v.toFixed(dec);
  const top = 6;
  const yOf = (v: number) => top + ((hi - v) / (hi - lo)) * PRICE_H;
  const slot = areaW / count;
  const xOf = (i: number) => 4 + slot * (i + 0.5);
  const bodyW = Math.min(Math.max(slot * 0.62, 4), 28);
  const volTop = top + PRICE_H + 10;
  const bottom = data.volume ? volTop + VOL_H : top + PRICE_H;

  const prims: Primitive[] = [];
  // Grid and axis.
  for (const t of ticks) {
    const y = yOf(t);
    if (y < top - 1 || y > top + PRICE_H + 1) continue;
    prims.push({
      t: "line",
      x1: 0,
      y1: y,
      x2: right,
      y2: y,
      stroke: "grid",
      width: 1,
      move: `${id}~g${t}`,
    });
    prims.push({
      t: "text",
      x: right + 6,
      y,
      text: money(t),
      size: FIG_FONT.small,
      color: "soft",
      baseline: "middle",
      move: `${id}~t${t}`,
    });
  }
  prims.push({
    t: "line",
    x1: right,
    y1: top,
    x2: right,
    y2: bottom,
    stroke: "soft",
    width: 1.2,
    move: `${id}~axis`,
  });

  // Zones sit behind the candles.
  for (const z of shown) {
    if (z.kind !== "zone") continue;
    const [y1, y2] = [yOf(z.high), yOf(z.low)];
    prims.push({
      t: "area",
      points: [
        [0, y1],
        [right, y1],
        [right, y2],
        [0, y2],
      ],
      fill: "s1",
      opacity: 0.3,
      key: `${id}[zone]`,
      move: `${id}~zone${z.low}`,
    });
    prims.push({
      t: "text",
      x: 6,
      y: y1 + 3,
      text: z.label ?? "zone",
      size: FIG_FONT.small,
      color: "blue",
      baseline: "top",
      key: `${id}[zone]`,
      move: `${id}~zonel${z.low}`,
    });
  }

  // Candles, volume and their labels.
  const maxVol = Math.max(1, ...candles.map((c) => c.volume ?? 0));
  const every = Math.max(1, Math.ceil(36 / slot));
  candles.forEach((c, i) => {
    const key = `${id}[${i + 1}]`;
    const move = `${id}~c${i}`;
    const x = xOf(i);
    const up = c.close >= c.open;
    const ink = up ? UP : DOWN;
    prims.push({
      t: "line",
      x1: x,
      y1: yOf(c.high),
      x2: x,
      y2: yOf(c.low),
      stroke: "ink",
      width: 1.6,
      key,
      move: `${move}~w`,
    });
    const [yTop, yBot] = [yOf(Math.max(c.open, c.close)), yOf(Math.min(c.open, c.close))];
    prims.push({
      t: "rect",
      x: x - bodyW / 2,
      y: yTop,
      w: bodyW,
      h: Math.max(2, yBot - yTop),
      fill: ink,
      stroke: "ink",
      width: 1.6,
      key,
      move: `${move}~b`,
    });
    if (data.volume && c.volume !== undefined) {
      const h = Math.max(2, (c.volume / maxVol) * VOL_H);
      prims.push({
        t: "rect",
        x: x - bodyW / 2,
        y: bottom - h,
        w: bodyW,
        h,
        fill: ink,
        stroke: "ink",
        width: 1.2,
        key,
        move: `${move}~v`,
      });
    }
    if (i % every === 0 || i === count - 1)
      prims.push({
        t: "text",
        x,
        y: bottom + 6,
        text: c.label,
        size: FIG_FONT.small,
        color: "soft",
        anchor: "middle",
        baseline: "top",
        key,
        move: `${move}~l`,
      });
  });

  // Support, resistance and the other horizontal lines.
  const lineSpec: Record<"support" | "resistance", { color: Ink }> = {
    support: { color: "blue" },
    resistance: { color: "red" },
  };
  for (const kind of ["support", "resistance"] as const) {
    levels(kind).forEach((l, k) => {
      const y = yOf(l.price);
      const key = `${id}[${kind}]`;
      prims.push({
        t: "line",
        x1: 0,
        y1: y,
        x2: right,
        y2: y,
        stroke: lineSpec[kind].color,
        width: 2.2,
        dashed: true,
        key,
        move: `${id}~${kind}${k}`,
      });
      prims.push({
        t: "text",
        x: right - 4,
        y: y - 3,
        text: tag(l.label, kind, money(l.price)),
        size: FIG_FONT.small,
        color: lineSpec[kind].color,
        anchor: "end",
        baseline: "bottom",
        key,
        move: `${id}~${kind}${k}l`,
      });
    });
  }

  // Moving averages.
  const closes = candles.map((c) => c.close);
  for (const kind of ["sma", "ema"] as const) {
    shown
      .filter((n) => n.kind === kind)
      .forEach((n, k) => {
        const note = n as { n: number; label?: string };
        const avg = averages(closes, note.n, kind);
        const points = avg.flatMap((v, i) =>
          v === undefined ? [] : [[xOf(i), yOf(v)] as [number, number]],
        );
        if (points.length < 2) return;
        const color: Ink = kind === "sma" ? "blue" : "s4";
        const key = `${id}[${kind}]`;
        prims.push({
          t: "poly",
          points,
          stroke: color,
          width: 2.4,
          rough: 0.3,
          key,
          move: `${id}~${kind}${k}`,
        });
        const last = points[points.length - 1]!;
        prims.push({
          t: "text",
          x: last[0] - 4,
          y: last[1] - 10,
          text: note.label ?? `${kind.toUpperCase()} ${note.n}`,
          size: FIG_FONT.small,
          color,
          anchor: "end",
          baseline: "bottom",
          key,
          move: `${id}~${kind}${k}l`,
        });
      });
  }

  // Trend lines through two lows (rising) or two highs (falling), run on to the right edge.
  shown.forEach((n, k) => {
    if (n.kind !== "trend") return;
    const [a, b] = [candles[n.from - 1]!, candles[n.to - 1]!];
    const rising = b.low >= a.low;
    const [pa, pb] = rising ? [a.low, b.low] : [a.high, b.high];
    const [x1, y1] = [xOf(n.from - 1), yOf(pa)];
    const [x2, y2] = [xOf(n.to - 1), yOf(pb)];
    const slope = (y2 - y1) / (x2 - x1);
    let [ex, ey] = [areaW, y1 + slope * (areaW - x1)];
    const [yMin, yMax] = [top, top + PRICE_H];
    if (ey < yMin || ey > yMax) {
      ey = Math.min(yMax, Math.max(yMin, ey));
      ex = x1 + (ey - y1) / slope;
    }
    const key = `${id}[trend]`;
    prims.push({
      t: "line",
      x1,
      y1,
      x2: ex,
      y2: ey,
      stroke: "accent",
      width: 3,
      key,
      move: `${id}~trend${k}`,
    });
    prims.push({
      t: "line",
      x1,
      y1,
      x2: ex,
      y2: ey,
      stroke: "ink",
      width: 1.4,
      dashed: true,
      key,
      move: `${id}~trend${k}d`,
    });
    if (n.label)
      prims.push({
        t: "text",
        x: ex - 4,
        y: ey + 4,
        text: n.label,
        size: FIG_FONT.small,
        anchor: "end",
        baseline: "top",
        key,
        move: `${id}~trend${k}l`,
      });
  });

  // Entry, stop and target with the risk/reward boxes to the right of the last candle.
  const [entry] = levels("entry");
  const [stop] = levels("stop");
  const [target] = levels("target");
  const boxX = areaW + 8;
  const boxW = right - boxX - 4;
  const planned = data.notes as Annotation[];
  const allStop = planned.find((n) => n.kind === "stop") as { price: number } | undefined;
  const allEntry = planned.find((n) => n.kind === "entry") as { price: number } | undefined;
  const allTarget = planned.find((n) => n.kind === "target") as { price: number } | undefined;
  const r =
    allEntry && allStop && allTarget
      ? Math.abs(allTarget.price - allEntry.price) / Math.abs(allEntry.price - allStop.price)
      : undefined;
  const rText = r === undefined ? "" : String(Number(r.toFixed(1)));
  if (entry && target) {
    const [y1, y2] = [
      yOf(Math.max(entry.price, target.price)),
      yOf(Math.min(entry.price, target.price)),
    ];
    prims.push({
      t: "rect",
      x: boxX,
      y: y1,
      w: boxW,
      h: y2 - y1,
      fill: "s3",
      stroke: "ink",
      width: 1.4,
      key: `${id}[target]`,
      move: `${id}~boxT`,
    });
    if (r !== undefined && y2 - y1 > 16)
      prims.push({
        t: "text",
        x: boxX + boxW / 2,
        y: (y1 + y2) / 2,
        text: `+${rText}R`,
        size: FIG_FONT.label,
        weight: 700,
        anchor: "middle",
        baseline: "middle",
        key: `${id}[target]`,
        move: `${id}~boxTt`,
      });
  }
  if (entry && stop) {
    const [y1, y2] = [
      yOf(Math.max(entry.price, stop.price)),
      yOf(Math.min(entry.price, stop.price)),
    ];
    prims.push({
      t: "rect",
      x: boxX,
      y: y1,
      w: boxW,
      h: y2 - y1,
      fill: "s2",
      stroke: "ink",
      width: 1.4,
      key: `${id}[stop]`,
      move: `${id}~boxS`,
    });
    if (r !== undefined && y2 - y1 > 16)
      prims.push({
        t: "text",
        x: boxX + boxW / 2,
        y: (y1 + y2) / 2,
        text: "−1R",
        size: FIG_FONT.label,
        weight: 700,
        anchor: "middle",
        baseline: "middle",
        key: `${id}[stop]`,
        move: `${id}~boxSt`,
      });
  }
  const plan: [string, { price: number; label?: string } | undefined, Ink, boolean][] = [
    ["target", target, "s3", true],
    ["entry", entry, "ink", false],
    ["stop", stop, "s2", true],
  ];
  for (const [kind, l, , dashed] of plan) {
    if (!l) continue;
    const y = yOf(l.price);
    const key = `${id}[${kind}]`;
    prims.push({
      t: "line",
      x1: 0,
      y1: y,
      x2: right,
      y2: y,
      stroke: "ink",
      width: kind === "entry" ? 2.4 : 1.6,
      dashed,
      key,
      move: `${id}~${kind}`,
    });
    // Labels sit inside the plan room: target above its line, stop below, entry above.
    const below = kind === "stop" && entry !== undefined && l.price < entry.price;
    prims.push({
      t: "text",
      x: boxX + 3,
      y: below ? y + 3 : y - 3,
      text: tag(l.label, kind, money(l.price)),
      size: FIG_FONT.small,
      color: "ink",
      baseline: below ? "top" : "bottom",
      key,
      move: `${id}~${kind}l`,
    });
  }

  // Callouts: text on the roomier side of the candle, an arrow to it.
  let markNo = 0;
  for (const n of data.notes) {
    if (n.kind !== "mark") continue;
    markNo++;
    if ((n.at ?? 0) > stage) continue;
    const c = candles[n.index - 1]!;
    const x = xOf(n.index - 1);
    const [yHigh, yLow] = [yOf(c.high), yOf(c.low)];
    // A swing low gets its callout below, a swing high above, else the roomier side.
    const near = [candles[n.index - 2], candles[n.index]].filter((o) => o !== undefined);
    const swingLow = near.every((o) => c.low <= o!.low);
    const swingHigh = near.every((o) => c.high >= o!.high);
    const above = swingLow !== swingHigh ? swingHigh : yHigh - top > top + PRICE_H - yLow;
    const textW = measure(n.text, FIG_FONT.label);
    const tx = Math.min(Math.max(x, textW / 2 + 2), areaW - textW / 2);
    const arrow = 26;
    const [ay1, ay2, ty] = above
      ? [yHigh - arrow, yHigh - 4, yHigh - arrow - 3]
      : [yLow + arrow, yLow + 4, yLow + arrow + 3];
    const key = `${id}[mark${markNo}]`;
    prims.push({
      t: "line",
      x1: tx === x ? x : x + (tx - x) * 0.2,
      y1: ay1,
      x2: x,
      y2: ay2,
      stroke: "ink",
      width: 1.8,
      arrow: "end",
      key,
      move: `${id}~mark${markNo}`,
    });
    prims.push({
      t: "text",
      x: tx,
      y: ty,
      text: n.text,
      size: FIG_FONT.label,
      weight: 700,
      anchor: "middle",
      baseline: above ? "bottom" : "top",
      key,
      move: `${id}~mark${markNo}t`,
    });
  }

  const titleOut: Primitive[] = [];
  const titleHeight = titlePrims(title, WIDTH, titleOut);
  const height = bottom + LABEL_H;
  return {
    width: Math.ceil(Math.max(WIDTH, title ? measure(title, FIG_FONT.title) : 0)),
    height: Math.ceil(height + titleHeight),
    prims: [...titleOut, ...shift(prims, 0, titleHeight)],
  };
}
