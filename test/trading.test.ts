import { describe, expect, it } from "vitest";
import { registry } from "../src/core/index.js";
import { layoutFigure } from "../src/figures/index.js";
import type { Primitive, SceneFigure } from "../src/figures/types.js";
import "../src/packs/index.js";
import { candlesBlock } from "../src/packs/trading/candles.js";
import { orderbookBlock } from "../src/packs/trading/orderbook.js";
import { trading } from "../src/packs/trading/index.js";
import { parseCompact } from "../src/scene/compact.js";

if (!registry.pack("trading")) registry.register(trading);

const figure = (source: string): SceneFigure => parseCompact(source).figures[0]!;
const keys = (prims: Primitive[]) => new Set(prims.map((p) => p.key).filter(Boolean));
const texts = (prims: Primitive[]) =>
  prims.filter((p) => p.t === "text").map((p) => (p as { text: string }).text);

const CHART = `candles c : Plan
1 10 11 9 10.5 100
2 10.5 12 10 11.5 200
3 11.5 12.5 11 11.2 150
4 11.2 12 10.8 11.9 120
support 9.5 @2
entry 11.5 @2
stop 10.5 @3
target 13.5 @3
mark 2 hello @3
volume`;

describe("candles", () => {
  it("reads candles and annotations", () => {
    const data = (figure(CHART).spec as { data: any }).data;
    expect(data.candles).toHaveLength(4);
    expect(data.candles[0]).toMatchObject({
      label: "1",
      open: 10,
      high: 11,
      low: 9,
      close: 10.5,
      volume: 100,
    });
    expect(data.volume).toBe(true);
    expect(data.notes.map((n: { kind: string }) => n.kind)).toEqual([
      "support",
      "entry",
      "stop",
      "target",
      "mark",
    ]);
  });

  it("explains a candle whose high or low does not fit", () => {
    expect(() => parseCompact("candles c\nMon 10 9 8 9.5\nTue 1 2 1 2")).toThrow(/high 9 is below/);
    expect(() => parseCompact("candles c\nMon 10 12 11 10.5\nTue 1 2 1 2")).toThrow(
      /low 11 is above/,
    );
    expect(() => parseCompact("candles c\nMon 10 12")).toThrow(/expected: <label>/);
  });

  it("rejects a plan with stop and target on the same side", () => {
    const src = "candles c\na 1 2 1 2\nb 2 3 2 3\nentry 2\nstop 3\ntarget 4";
    expect(candlesBlock.validate!((figure(src).spec as { data: never }).data).join()).toMatch(
      /opposite sides/,
    );
  });

  it("shows annotations from their step on", () => {
    const fig = figure(CHART);
    const at1 = layoutFigure(fig, { c: "1" }).prims;
    const at2 = layoutFigure(fig, { c: "2" }).prims;
    const at3 = layoutFigure(fig, { c: "3" }).prims;
    expect(keys(at1).has("c[support]")).toBe(false);
    expect(keys(at2).has("c[support]")).toBe(true);
    expect(keys(at2).has("c[stop]")).toBe(false);
    for (const k of ["c[stop]", "c[target]", "c[entry]", "c[mark1]", "c[1]", "c[4]"])
      expect(keys(at3).has(k)).toBe(true);
  });

  it("writes the R multiple of the plan", () => {
    const t = texts(layoutFigure(figure(CHART), { c: "3" }).prims);
    expect(t).toContain("+2R");
    expect(t).toContain("−1R");
  });

  it("puts the target box above the entry and the stop box below", () => {
    const prims = layoutFigure(figure(CHART), { c: "3" }).prims;
    const box = (k: string) =>
      prims.find((p) => p.t === "rect" && p.key === k) as { y: number; h: number };
    const [up, down] = [box("c[target]"), box("c[stop]")];
    expect(up.y + up.h).toBeCloseTo(down.y, 3);
  });

  it("draws a rising trend through the lows and a falling one through the highs", () => {
    const rise = layoutFigure(
      figure("candles c\na 10 11 9 10\nb 10 12 10 11\nc 11 13 11 12\ntrend 1..3"),
      {},
    ).prims;
    const line = rise.find((p) => p.key === "c[trend]" && p.t === "line") as {
      y1: number;
      y2: number;
    };
    expect(line.y2).toBeLessThan(line.y1);
    const fall = layoutFigure(
      figure("candles c\na 13 14 12 13\nb 13 13.5 11 12\nc 12 12.5 10 11\ntrend 1..3"),
      {},
    ).prims;
    const down = fall.find((p) => p.key === "c[trend]" && p.t === "line") as {
      y1: number;
      y2: number;
    };
    expect(down.y2).toBeGreaterThan(down.y1);
  });

  it("lists its parts and checks a step state", () => {
    const parts = candlesParts(CHART);
    expect(parts).toEqual(expect.arrayContaining(["1", "4", "support", "entry", "mark1"]));
  });

  it("flags a volume line without volumes", () => {
    const src = "candles c\na 1 2 1 2\nb 2 3 2 3\nvolume";
    expect(candlesBlock.validate!((figure(src).spec as { data: never }).data).join()).toMatch(
      /volume/,
    );
  });
});

function candlesParts(source: string): string[] {
  const data = (figure(source).spec as { data: unknown }).data;
  return candlesBlock.parts!(data as never);
}

const BOOK = `orderbook b : Buy
ask 100.4 200
ask 100.3 350
ask 100.2 150
bid 100.0 400
bid 99.9 250
trade 100.3 400 @2`;

describe("orderbook", () => {
  it("highlights spread, asks, bids and every level", () => {
    const k = keys(layoutFigure(figure(BOOK), {}).prims);
    for (const part of ["spread", "asks", "bids", "100.4", "100.2", "99.9"])
      expect(k.has(`b[${part}]`)).toBe(true);
  });

  it("lets a trade eat the cheapest asks from its step on", () => {
    const fig = figure(BOOK);
    const before = layoutFigure(fig, { b: "1" }).prims;
    const after = layoutFigure(fig, { b: "2" }).prims;
    expect(texts(before)).toContain("spread 0.2");
    expect(texts(after)).toContain("spread 0.3");
    expect(texts(after)).toContain("filled");
    expect(texts(after)).toContain("100");
    expect(texts(after)).toContain("last fill 100.3");
  });

  it("puts asks above the spread and bids below it", () => {
    const prims = layoutFigure(figure(BOOK), {}).prims;
    const y = (k: string) => (prims.find((p) => p.key === k && p.t === "text") as { y: number }).y;
    expect(y("b[100.4]")).toBeLessThan(y("b[100.2]"));
    expect(y("b[100.2]")).toBeLessThan(y("b[100.0]"));
  });

  it("reports a crossed book and a trade that hits nothing", () => {
    const check = (src: string) =>
      orderbookBlock.validate!((figure(src).spec as { data: never }).data).join();
    expect(check("orderbook b\nask 100 5\nbid 101 5")).toMatch(/not below/);
    expect(check("orderbook b\nask 101 5\nbid 100 5\ntrade 100.5 2")).toMatch(/reaches no order/);
  });
});

describe("trading examples", () => {
  for (const ex of trading.manifest.examples) {
    it(`renders "${ex.title}" at every step`, () => {
      const scene = parseCompact(ex.scene);
      const fig = scene.figures[0]!;
      const id = fig.id;
      const block = trading.figures!.find(
        (b) => fig.spec.kind === "pack" && b.keyword === fig.spec.block,
      )!;
      expect(block.validate!((fig.spec as { data: never }).data)).toEqual([]);
      for (let s = 0; s <= scene.steps.length; s++) {
        const { prims, width, height } = layoutFigure(fig, { [id]: String(s) });
        expect(prims.length).toBeGreaterThan(5);
        expect(width).toBeGreaterThan(200);
        expect(height).toBeGreaterThan(100);
      }
    });
  }
});
