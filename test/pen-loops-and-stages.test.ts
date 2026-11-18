import { describe, expect, it } from "vitest";
import { bounds } from "../src/figures/common.js";
import { layoutFigure } from "../src/figures/index.js";
import type { DrawSpec, SceneFigure } from "../src/figures/types.js";
import { parseCompact } from "../src/scene/compact.js";

const draw = (source: string): SceneFigure => parseCompact(source).figures[0]!;
const shapes = (source: string) => (draw(source).spec as DrawSpec).shapes;

describe("pen loops", () => {
  it("reads rings and lassos", () => {
    const [ring, round, lasso] = shapes(
      "draw p\nring r 50,40 12 8 rotate=20\nring 20,20 6\nlasso l 10,10 30,8 34,30 12,32 ~ this area",
    );
    expect(ring).toMatchObject({
      name: "r",
      geo: { g: "ring", cx: "50", cy: "40", rx: "12", ry: "8", rotate: "20" },
    });
    expect(round!.geo).toMatchObject({ g: "ring", rx: "6", ry: "6" });
    expect(lasso).toMatchObject({ name: "l", label: "this area", geo: { g: "lasso" } });
    expect(() => shapes("draw p\nlasso 1,1 2,2")).toThrow(/at least 3 points/);
    expect(() => shapes("draw p\nring 1,1")).toThrow(/ring \[name\]/);
  });

  it("draws a red loop that runs past its start and keeps its label outside", () => {
    const { prims } = layoutFigure(draw("draw p 100x60\nring r 50,30 20 12 ~ look here"));
    const loop = prims.find((p) => p.t === "poly")!;
    expect(loop).toMatchObject({ stroke: "red", width: 2.2, key: "p[r]" });
    const box = bounds([loop]);
    const label = prims.find((p) => p.t === "text" && p.text === "look here")!;
    const at = bounds([label]);
    const inside =
      at.x > box.x && at.x + at.w < box.x + box.w && at.y > box.y && at.y + at.h < box.y + box.h;
    expect(inside).toBe(false);
    // The loop goes round more than once: start and end lie close together.
    if (loop.t === "poly") {
      const [a, b] = [loop.points[0]!, loop.points.at(-1)!];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(box.w / 2);
    }
  });
});

describe("stage ranges", () => {
  const scene = "draw p\ncircle a 20,20 5\ncircle b 50,20 5 stage=2..3\ncircle c 80,20 5 stage=..1";

  it("reads from, until and both", () => {
    const [, b, c] = shapes(scene);
    expect(b).toMatchObject({ stage: 2, until: 3 });
    expect(c).toMatchObject({ until: 1 });
    expect(c!.stage).toBeUndefined();
    expect(() => shapes("draw p\ncircle 1,1 1 stage=3..2")).toThrow(/lower stage/);
    expect(() => shapes("draw p\ncircle 1,1 1 stage=2..")).toThrow(/stage=2..3/);
  });

  it("shows each shape only in its stages", () => {
    const fig = draw(scene);
    const count = (stage?: number) =>
      layoutFigure(fig, stage === undefined ? {} : { p: String(stage) }).prims.filter(
        (p) => p.t === "ellipse",
      ).length;
    expect(count()).toBe(3);
    expect(count(1)).toBe(2); // a, c
    expect(count(2)).toBe(2); // a, b
    expect(count(4)).toBe(1); // a
  });
});
