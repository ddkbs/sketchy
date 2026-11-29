import { describe, expect, it } from "vitest";
import { bounds } from "../src/figures/common.js";
import { layoutFigure } from "../src/figures/index.js";
import type { Primitive, SceneFigure } from "../src/figures/types.js";
import { layoutScene } from "../src/layout/index.js";
import type { PartIndex } from "../src/parts/index.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import { lastStage, stageAt } from "../src/packs/stage/layout.js";
import type { StageData } from "../src/packs/stage/parse.js";

const stage = (source: string): SceneFigure => parseCompact(source).figures[0]!;
const data = (fig: SceneFigure) => (fig.spec as { data: StageData }).data;
const boxOf = (prims: Primitive[], key: string) =>
  bounds(prims.filter((p) => p.key === key && p.t !== "text"));

describe("stage lines", () => {
  it("reads things, relations, props, labels and changes", () => {
    const fig = stage(`stage k : Park
person p ~ Ana
tree t right of p size=1.2
@2 p fx=sparkle
@3 car c left of p`);
    const d = data(fig);
    expect(d.items.map((i) => i.id)).toEqual(["p", "t", "c"]);
    expect(d.items[0]).toMatchObject({ type: "person", label: "Ana", from: 0 });
    expect(d.items[1]).toMatchObject({
      rel: { kind: "right-of", target: "p" },
      props: { size: "1.2" },
    });
    expect(d.items[2]).toMatchObject({
      type: "car",
      from: 3,
      rel: { kind: "left-of", target: "p" },
    });
    expect(d.changes).toEqual([{ at: 2, id: "p", props: { fx: "sparkle" } }]);
    expect(lastStage(d)).toBe(3);
  });

  it("ends at a line that is no thing and rejects slips", () => {
    const scene = parseCompact("stage k\nperson p\nstep One | k[p]");
    expect(scene.steps).toHaveLength(1);
    expect(() => parseCompact("stage k\nperzon p on q")).toThrow(/unknown thing "perzon"/);
    expect(() => parseCompact("stage k\nperson p fx=boom")).toThrow(/unknown fx "boom"/);
    expect(() => parseCompact("stage k\nperson p\n@2 q fx=spin")).toThrow(/no thing on this stage/);
  });

  it("applies changes up to a stage", () => {
    const d = data(stage("stage k\nperson p\ntree t\n@2 p right of t\n@3 t gone"));
    expect(stageAt(d, 1).get("p")!.rel).toBeUndefined();
    expect(stageAt(d, 2).get("p")!.rel).toEqual({ kind: "right-of", target: "t" });
    expect(stageAt(d, 3).has("t")).toBe(false);
  });
});

describe("stage layout", () => {
  it("puts things side by side on the floor, in declaration and relation order", () => {
    const fig = stage("stage k\nperson p\ntree t right of p\ncar c left of p");
    const { prims } = layoutFigure(fig, {});
    const [c, p, t] = ["k[c]", "k[p]", "k[t]"].map((key) => boxOf(prims, key));
    expect(c!.x + c!.w).toBeLessThan(p!.x);
    expect(p!.x + p!.w).toBeLessThan(t!.x);
    // All stand on the same floor.
    const floor = (b: typeof c) => b!.y + b!.h;
    expect(Math.abs(floor(c) - floor(p))).toBeLessThan(4);
    expect(Math.abs(floor(t) - floor(p))).toBeLessThan(4);
  });

  it("stacks things above others and keeps the frame across stages", () => {
    const fig = stage("stage k\ntree t\nsun s above t\n@2 person p right of t");
    const first = layoutFigure(fig, { k: "1" });
    const last = layoutFigure(fig, { k: "2" });
    expect(layoutFigure(fig, {}).prims.some((p) => p.key === "k[p]")).toBe(false);
    const [sun, tree] = [boxOf(first.prims, "k[s]"), boxOf(first.prims, "k[t]")];
    expect(sun.y + sun.h).toBeLessThanOrEqual(tree.y + 1);
    expect(first.width).toBe(last.width);
    expect(first.prims.some((p) => p.key === "k[p]")).toBe(false);
    expect(last.prims.some((p) => p.key === "k[p]")).toBe(true);
  });

  it("draws looping effects and icons", () => {
    const fig = stage("stage k\nperson p fx=sparkle\n@cheese c right of p");
    const { prims } = layoutFigure(fig, {});
    expect(prims.some((p) => p.fx === "sparkle" && p.move?.startsWith("k~p~fx"))).toBe(true);
    expect(prims.some((p) => p.key === "k[c]")).toBe(true);
  });
});

describe("stages and steps", () => {
  const laidOut = async (source: string) => {
    const builder = new SceneBuilder(undefined as unknown as PartIndex);
    await fillScene(builder, parseCompact(source));
    return layoutScene(builder.scene, undefined as unknown as PartIndex);
  };

  it("moves a stage to each step's number unless a step sets it", async () => {
    const auto = await laidOut("stage k\nperson p\n@2 p fx=spin\nstep One | k[p]\nstep Two | k[p]");
    expect(auto.steps.map((s) => s.set?.k)).toEqual(["1", "2"]);
    const own = await laidOut("stage k\nperson p\n@2 p fx=spin\nstep One | k=2\nstep Two | k[p]");
    expect(own.steps.map((s) => s.set?.k)).toEqual(["2", undefined]);
  });
});

describe("stage highlights", () => {
  it("rejects highlights of things the stage does not have", async () => {
    const builder = new SceneBuilder(undefined as unknown as PartIndex);
    await expect(
      fillScene(builder, parseCompact("stage k\nperson p\nstep One | k[q]")),
    ).rejects.toThrow(/k\[q\]/);
  });
});
