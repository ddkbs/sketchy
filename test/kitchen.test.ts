import { describe, expect, it } from "vitest";
import { bounds } from "../src/figures/common.js";
import { layoutFigure } from "../src/figures/index.js";
import type { Primitive, SceneFigure } from "../src/figures/types.js";
import { formatQty, type RecipeData } from "../src/packs/kitchen/recipe.js";
import { parseCompact } from "../src/scene/compact.js";

const figure = (source: string): SceneFigure => parseCompact(source).figures[0]!;
const texts = (prims: Primitive[]) =>
  prims.filter((p) => p.t === "text").map((p) => (p as { text: string }).text);
const boxOf = (prims: Primitive[], key: string) =>
  bounds(prims.filter((p) => p.key === key && p.t !== "text"));

describe("kitchen things", () => {
  it("stands a pan on the stove and an egg in the bowl", () => {
    const fig = figure("stage k\nstove s\npan p on s\nbowl b right of s\negg e in b");
    const { prims } = layoutFigure(fig, {});
    const [stove, pan, bowl, egg] = ["k[s]", "k[p]", "k[b]", "k[e]"].map((k) => boxOf(prims, k));
    expect(pan!.y + pan!.h).toBeLessThanOrEqual(stove!.y + 2);
    expect(egg!.x).toBeGreaterThanOrEqual(bowl!.x);
    expect(egg!.x + egg!.w).toBeLessThanOrEqual(bowl!.x + bowl!.w);
    // A stove is far bigger than an egg.
    expect(stove!.w).toBeGreaterThan(egg!.w * 5);
  });

  it("lights the flames of a hot stove and pours from a held bowl", () => {
    const fig = figure("stage k\nstove s\npan p on s\nbowl b right of s\n@1 s heat=2\n@1 b over p");
    const cold = layoutFigure(fig, { k: "0" }).prims;
    const hot = layoutFigure(fig, { k: "1" }).prims;
    expect(cold.some((p) => p.fx === "flicker")).toBe(false);
    expect(hot.some((p) => p.fx === "flicker")).toBe(true);
    expect(hot.some((p) => p.fx === "flow" && p.key === "k[b]")).toBe(true);
  });

  it("changes ingredients with their state", () => {
    const whole = layoutFigure(figure("stage k\negg e"), {}).prims;
    const fried = layoutFigure(figure("stage k\negg e state=fried"), {}).prims;
    expect(fried.length).toBeGreaterThan(whole.length);
  });
});

describe("recipe cards", () => {
  const source = `recipe r : Pancakes
serves 2
200 g flour @1
2 eggs @2
1/2 tsp salt
- a little oil @3 ~ for the pan`;

  it("reads amounts, units, steps and notes", () => {
    const data = (figure(source).spec as { data: RecipeData }).data;
    expect(data.serves).toBe(2);
    expect(data.items).toEqual([
      { qty: 200, unit: "g", name: "flour", at: 1 },
      { qty: 2, name: "eggs", at: 2 },
      { qty: 0.5, unit: "tsp", name: "salt" },
      { name: "a little oil", at: 3, note: "for the pan" },
    ]);
    expect(data.sliders[0]).toMatchObject({ name: "servings", value: 2, min: 1 });
  });

  it("scales amounts with the servings and ticks off what a step used", () => {
    const fig = figure(source);
    expect(texts(layoutFigure(fig, {}, { servings: 4 }).prims)).toEqual(
      expect.arrayContaining(["400 g", "4", "1 tsp", "Serves 4"]),
    );
    const ticks = (k: string) =>
      layoutFigure(fig, { r: k }).prims.filter((p) => p.t === "poly" && p.stroke === "accent")
        .length;
    expect(ticks("1")).toBe(1);
    expect(ticks("3")).toBe(3);
  });

  it("writes amounts the way a cook does", () => {
    expect(formatQty(0.5)).toBe("½");
    expect(formatQty(1.25)).toBe("1¼");
    expect(formatQty(333, "g")).toBe("330");
  });
});
