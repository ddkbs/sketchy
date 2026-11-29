import type { FigureBlock } from "../../core/index.js";
import { FIG_FONT, fmt, measure, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, FigureState, Primitive } from "../../figures/types.js";

/**
 * An order book ladder: asks (sellers) above, bids (buyers) below, the spread
 * between them. A trade eats into the ladder from the step that names it.
 *
 *   orderbook b : Market buy
 *   ask 100.3 500
 *   ask 100.2 300
 *   bid 100.0 400
 *   trade 100.3 600 @2
 */

export type Level = { price: number; text: string; size: number };
export type Trade = { price: number; text: string; size: number; at?: number };

export type OrderbookData = {
  asks: Level[];
  bids: Level[];
  trades: Trade[];
};

const NUM = /^[-+]?(\d+\.?\d*|\.\d+)$/;

/** Plays the trades up to a stage; what is left of each level and the last fill. */
export function play(data: OrderbookData, stage: number) {
  const left = new Map<Level, number>();
  for (const l of [...data.asks, ...data.bids]) left.set(l, l.size);
  const asks = [...data.asks].sort((a, b) => a.price - b.price);
  const bids = [...data.bids].sort((a, b) => b.price - a.price);
  const idle: Trade[] = [];
  let last: Level | undefined;
  for (const t of data.trades) {
    if ((t.at ?? 0) > stage) continue;
    const bestAsk = asks.find((l) => left.get(l)! > 0);
    const bestBid = bids.find((l) => left.get(l)! > 0);
    let want = t.size;
    const eat = (side: Level[], ok: (l: Level) => boolean) => {
      for (const l of side) {
        if (want <= 0 || !ok(l)) break;
        const have = left.get(l)!;
        if (have <= 0) continue;
        const take = Math.min(have, want);
        left.set(l, have - take);
        want -= take;
        last = l;
      }
    };
    if (bestAsk && t.price >= bestAsk.price) eat(asks, (l) => l.price <= t.price);
    else if (bestBid && t.price <= bestBid.price) eat(bids, (l) => l.price >= t.price);
    if (want >= t.size) idle.push(t);
  }
  return {
    left,
    asks,
    bids,
    idle,
    last,
    bestAsk: asks.find((l) => left.get(l)! > 0),
    bestBid: bids.find((l) => left.get(l)! > 0),
  };
}

export const orderbookBlock: FigureBlock<OrderbookData> = {
  keyword: "orderbook",
  followsSteps: true,
  create(args, { fail }) {
    if (args.trim()) return fail("expected: orderbook <id> [: title]");
    return { asks: [], bids: [], trades: [] };
  },
  line(data, raw, { fail }) {
    let line = raw.trim();
    if (!line || /^step\s/.test(line)) return false;
    const [word = "", ...rest] = line.split(/\s+/);
    const kw = word.toLowerCase();
    if (kw !== "ask" && kw !== "bid" && kw !== "trade") return false;
    let at: number | undefined;
    const tail = /\s@(\d+)\s*$/.exec(line);
    if (tail) {
      if (kw !== "trade") return fail(`${kw} levels have no @<step>; only trades do`);
      at = Number(tail[1]);
      line = line.slice(0, tail.index);
      rest.pop();
    }
    if (rest.length !== 2 || !NUM.test(rest[0]!) || !NUM.test(rest[1]!))
      return fail(`expected: ${kw} <price> <size>${kw === "trade" ? " [@n]" : ""}`);
    const entry = { price: Number(rest[0]), text: rest[0]!, size: Number(rest[1]) };
    if (entry.size <= 0) return fail(`${kw} ${entry.text}: size must be above zero`);
    if (kw === "trade") data.trades.push({ ...entry, at });
    else {
      const side = kw === "ask" ? data.asks : data.bids;
      const same = side.find((l) => l.price === entry.price);
      if (same) same.size += entry.size;
      else side.push(entry);
    }
    return true;
  },
  parts: (data) => [
    "spread",
    "asks",
    "bids",
    ...[...data.asks, ...data.bids].sort((a, b) => b.price - a.price).map((l) => l.text),
  ],
  checkState: (_data, value) => (/^\d+$/.test(value.trim()) ? [] : ["set a step number, like =2"]),
  validate(data) {
    if (!data.asks.length || !data.bids.length) return ["an order book needs asks and bids"];
    const issues: string[] = [];
    const bestAsk = Math.min(...data.asks.map((l) => l.price));
    const bestBid = Math.max(...data.bids.map((l) => l.price));
    if (bestBid >= bestAsk)
      issues.push(
        `best bid ${bestBid} is not below best ask ${bestAsk}; the book would have traded`,
      );
    for (const t of play(data, Infinity).idle)
      issues.push(`trade ${t.text} reaches no order; it must be at or through the best ask or bid`);
    return issues;
  },
  layout: (id, data, title, state) => layoutBook(id, data, title, state),
};

const ROW = 26;
const PRICE_W = 66;
const BAR_W = 210;
const SIZE_W = 56;
const WIDTH = PRICE_W + 10 + BAR_W + SIZE_W;

function layoutBook(
  id: string,
  data: OrderbookData,
  title: string | undefined,
  state: FigureState,
): FigureLayout {
  const stage = /^\d+$/.test(state[id] ?? "") ? Number(state[id]) : Infinity;
  const now = play(data, stage);
  const maxSize = Math.max(...[...data.asks, ...data.bids].map((l) => l.size));
  const prims: Primitive[] = [];
  const head = 22;
  prims.push({
    t: "text",
    x: PRICE_W,
    y: 2,
    text: "price",
    size: FIG_FONT.small,
    color: "soft",
    anchor: "end",
    baseline: "top",
    move: `${id}~hp`,
  });
  prims.push({
    t: "text",
    x: PRICE_W + 10,
    y: 2,
    text: "size",
    size: FIG_FONT.small,
    color: "soft",
    baseline: "top",
    move: `${id}~hs`,
  });

  const asksTop = head;
  const asksH = now.asks.length * ROW;
  const spreadH = 40;
  const bidsTop = asksTop + asksH + spreadH;
  const bidsH = now.bids.length * ROW;

  // Tinted sides, so "asks" and "bids" can be highlighted as a whole.
  prims.push({
    t: "rect",
    x: 0,
    y: asksTop,
    w: WIDTH,
    h: asksH,
    fill: "group",
    stroke: "none",
    key: `${id}[asks]`,
    move: `${id}~asks`,
  });
  prims.push({
    t: "rect",
    x: 0,
    y: bidsTop,
    w: WIDTH,
    h: bidsH,
    fill: "group",
    stroke: "none",
    key: `${id}[bids]`,
    move: `${id}~bids`,
  });

  const side = (top: number, ink: "s2" | "s3", order: Level[]) => {
    order.forEach((l, i) => {
      const y = top + i * ROW;
      const key = `${id}[${l.text}]`;
      const mv = `${id}~${l.text}`;
      const have = now.left.get(l)!;
      const full = Math.max(3, (l.size / maxSize) * BAR_W);
      const kept = have > 0 ? Math.max(3, (have / l.size) * full) : 0;
      const [x0, h, mid] = [PRICE_W + 10, ROW - 8, y + ROW / 2];
      prims.push({
        t: "text",
        x: PRICE_W,
        y: mid,
        text: l.text,
        size: FIG_FONT.label,
        anchor: "end",
        baseline: "middle",
        weight: 700,
        key,
        move: `${mv}~p`,
      });
      if (kept > 0)
        prims.push({
          t: "rect",
          x: x0,
          y: mid - h / 2,
          w: kept,
          h,
          fill: ink,
          stroke: "ink",
          width: 1.4,
          key,
          move: `${mv}~b`,
        });
      // What a trade ate stays as a dashed outline.
      if (have < l.size)
        prims.push({
          t: "rect",
          x: x0 + kept,
          y: mid - h / 2,
          w: full - kept,
          h,
          stroke: "soft",
          dashed: true,
          width: 1.2,
          key,
          move: `${mv}~e`,
        });
      prims.push({
        t: "text",
        x: x0 + full + 6,
        y: mid,
        text: have > 0 ? fmt(have) : "filled",
        size: FIG_FONT.small,
        color: have > 0 ? "ink" : "muted",
        baseline: "middle",
        key,
        move: `${mv}~s`,
      });
    });
  };
  // Asks read bottom-up: the best (lowest) one sits next to the spread.
  side(asksTop, "s2", [...now.asks].reverse());
  side(bidsTop, "s3", now.bids);

  const sy = asksTop + asksH;
  const gap = now.bestAsk && now.bestBid ? now.bestAsk.price - now.bestBid.price : undefined;
  const dec = Math.max(
    ...[...data.asks, ...data.bids].map((l) => l.text.split(".")[1]?.length ?? 0),
  );
  prims.push({
    t: "rect",
    x: 0,
    y: sy + 4,
    w: WIDTH,
    h: spreadH - 8,
    fill: "accent",
    stroke: "ink",
    width: 1.4,
    radius: 4,
    key: `${id}[spread]`,
    move: `${id}~spread`,
  });
  prims.push({
    t: "text",
    x: 10,
    y: sy + spreadH / 2,
    text: gap === undefined ? "spread: no orders left" : `spread ${gap.toFixed(dec)}`,
    size: FIG_FONT.label,
    weight: 700,
    baseline: "middle",
    key: `${id}[spread]`,
    move: `${id}~spreadt`,
  });
  if (now.last)
    prims.push({
      t: "text",
      x: WIDTH - 10,
      y: sy + spreadH / 2,
      text: `last fill ${now.last.text}`,
      size: FIG_FONT.small,
      anchor: "end",
      baseline: "middle",
      key: `${id}[spread]`,
      move: `${id}~spreadl`,
    });

  const titleOut: Primitive[] = [];
  const titleHeight = titlePrims(title, WIDTH, titleOut);
  return {
    width: Math.ceil(Math.max(WIDTH, title ? measure(title, FIG_FONT.title) : 0)),
    height: Math.ceil(bidsTop + bidsH + 4 + titleHeight),
    prims: [...titleOut, ...shift(prims, 0, titleHeight)],
  };
}
