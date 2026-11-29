import { describe, expect, it } from "vitest";
import { registry } from "../src/core/index.js";
import { bounds } from "../src/figures/common.js";
import { figureIssues, layoutFigure } from "../src/figures/index.js";
import type { Primitive, SceneFigure } from "../src/figures/types.js";
import { layoutScene } from "../src/layout/index.js";
import type { PartIndex } from "../src/parts/index.js";
import { OBJECTS } from "../src/packs/general/objects.js";
import { thingBox, thingNames } from "../src/packs/stage/things.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import "../src/packs/kitchen/things.js";

// Names taken before the workshop loads: kitchen things and the general objects.
const { workshop } = await import("../src/packs/workshop/index.js");
const { WORKSHOP_THINGS } = await import("../src/packs/workshop/things.js");
const { findThing } = await import("../src/packs/stage/things.js");
import type { KitData } from "../src/packs/workshop/kit.js";
if (!registry.pack("workshop")) registry.register(workshop);

const figure = (source: string, index = 0): SceneFigure => parseCompact(source).figures[index]!;
const boxOf = (prims: Primitive[], key: string) =>
  bounds(prims.filter((p) => p.key === key && p.t !== "text"));
const texts = (prims: Primitive[]) =>
  prims.filter((p) => p.t === "text").map((p) => (p as { text: string }).text);

describe("workshop things", () => {
  it("brings a broad set of things with their own names", () => {
    const ours = new Set(WORKSHOP_THINGS.map((t) => t.name));
    const taken = new Set([...thingNames().filter((n) => !ours.has(n)), ...Object.keys(OBJECTS)]);
    expect(WORKSHOP_THINGS.length).toBeGreaterThanOrEqual(45);
    const names = WORKSHOP_THINGS.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
    for (const thing of WORKSHOP_THINGS) {
      expect(taken.has(thing.name), `${thing.name} is taken`).toBe(false);
      expect(findThing(thing.name)).toBe(thing);
      for (const alias of thing.aliases ?? []) {
        expect(taken.has(alias), `${alias} is taken`).toBe(false);
        expect(findThing(alias)).toBe(thing);
      }
    }
  });

  it("draws every thing, in its states, as a box with a size", () => {
    const states = [
      {},
      { state: "driven" },
      { state: "cut" },
      { state: "drilled" },
      { state: "elbow" },
      { state: "flat" },
      { state: "brick" },
      { state: "on" },
      { state: "blank" },
      { state: "driver", on: "yes" },
      { on: "yes", open: "yes", fill: "60%", color: "red", heat: "1", out: "1", tilt: "-3" },
    ];
    for (const thing of WORKSHOP_THINGS)
      for (const props of states) {
        const box = thingBox(thing, props);
        expect(box.w, thing.name).toBeGreaterThan(0.5);
        expect(box.h, thing.name).toBeGreaterThan(0.5);
        // Real sizes in centimetres: nothing is smaller than a washer or taller than a ladder.
        expect(Math.max(box.w, box.h), thing.name).toBeLessThan(200);
      }
  });

  it("keeps real proportions: a drill is bigger than a screw, a bench than a drill", () => {
    const { prims } = layoutFigure(figure("stage k\nworkbench b\ndrill d on b\nscrew s on b"), {});
    const [b, d, s] = ["k[b]", "k[d]", "k[s]"].map((k) => boxOf(prims, k));
    expect(b!.w).toBeGreaterThan(d!.w * 3);
    expect(d!.w).toBeGreaterThan(s!.h * 3);
    expect(d!.y + d!.h).toBeLessThanOrEqual(b!.y + 2);
  });

  it("spins the bit of a running drill and nothing of an idle one", () => {
    const fig = figure("stage k\ndrill d\n@1 d on=yes");
    expect(layoutFigure(fig, { k: "0" }).prims.some((p) => p.fx === "spin")).toBe(false);
    const running = layoutFigure(fig, { k: "1" }).prims;
    expect(running.some((p) => p.fx === "spin" && p.key === "k[d]")).toBe(true);
    // The spinning piece moves on its own, apart from the drill that glides.
    expect(
      new Set(running.filter((p) => p.key === "k[d]").map((p) => p.move)).size,
    ).toBeGreaterThan(1);
  });

  it("smokes at the tip of a hot soldering iron", () => {
    const fig = figure("stage k\nsoldering-iron s\n@1 s heat=1");
    expect(layoutFigure(fig, { k: "0" }).prims.some((p) => p.fx === "smoke")).toBe(false);
    expect(layoutFigure(fig, { k: "1" }).prims.some((p) => p.fx === "smoke")).toBe(true);
  });

  it("lights an LED with a glow and moves the bubble of a level", () => {
    const led = figure("stage k\nled l\n@1 l on=yes");
    const off = layoutFigure(led, { k: "0" }).prims;
    const lit = layoutFigure(led, { k: "1" }).prims;
    expect(off.some((p) => p.fx === "flicker")).toBe(false);
    expect(lit.some((p) => p.fx === "flicker")).toBe(true);
    expect(lit.some((p) => p.t === "poly" && p.fill === "s0")).toBe(true);
    const level = figure("stage k\nspirit-level l\n@1 l tilt=4");
    const bubble = (k: string) =>
      layoutFigure(level, { k })
        .prims.filter((p) => p.t === "ellipse" && (p.fill === "s3" || p.fill === "s5"))
        .map((p) => (p as { cx: number }).cx)[0]!;
    expect(bubble("1")).toBeGreaterThan(bubble("0") + 3);
  });

  it("changes planks, switches and screws with their state", () => {
    const count = (src: string) => layoutFigure(figure(src), {}).prims.length;
    expect(count("stage k\nplank p state=drilled")).toBeGreaterThan(count("stage k\nplank p"));
    expect(count("stage k\nplank p state=cut")).toBeGreaterThan(count("stage k\nplank p"));
    expect(count("stage k\nscrew s state=driven")).toBeLessThan(count("stage k\nscrew s"));
    const paint = layoutFigure(figure("stage k\nplank p color=blue"), {}).prims;
    expect(paint.some((p) => p.fill === "s1")).toBe(true);
  });

  it("holds parts inside containers: LEDs in a breadboard, tools in a toolbox", () => {
    const { prims } = layoutFigure(
      figure("stage k\nbreadboard b\nled l in b\nresistor r in b\ntoolbox t\nhammer h in t"),
      {},
    );
    const [b, l, r, t, h] = ["k[b]", "k[l]", "k[r]", "k[t]", "k[h]"].map((k) => boxOf(prims, k));
    for (const part of [l!, r!]) {
      expect(part.x).toBeGreaterThanOrEqual(b!.x - 1);
      expect(part.x + part.w).toBeLessThanOrEqual(b!.x + b!.w + 1);
      expect(part.y + part.h).toBeLessThanOrEqual(b!.y + b!.h);
    }
    expect(h!.x).toBeGreaterThanOrEqual(t!.x - 1);
    expect(h!.x + h!.w).toBeLessThanOrEqual(t!.x + t!.w + 1);
  });

  it("hangs things in a wall at working height", () => {
    const { prims } = layoutFigure(figure("stage k\nwall w\nshelf s in w"), {});
    const [w, s] = ["k[w]", "k[s]"].map((k) => boxOf(prims, k));
    expect(s!.y).toBeGreaterThan(w!.y);
    expect(s!.y + s!.h).toBeLessThan(w!.y + w!.h);
    expect(s!.x).toBeGreaterThanOrEqual(w!.x);
  });
});

describe("kit cards", () => {
  const source = `kit p : Hang a shelf
tools pencil@1, spirit level, drill @2
1 x shelf board
4 x screw 4x40 @3 ~ stainless
2.5 m cable
- glue @2
3 plugs`;
  const data = () => (figure(source).spec as { data: KitData }).data;

  it("reads tools, counts, units, steps and notes", () => {
    expect(data().tools).toEqual([
      { name: "pencil", at: 1 },
      { name: "spirit level" },
      { name: "drill", at: 2 },
    ]);
    expect(data().parts).toEqual([
      { qty: "1", name: "shelf board" },
      { qty: "4", name: "screw 4x40", at: 3, note: "stainless" },
      { qty: "2.5", unit: "m", name: "cable" },
      { name: "glue", at: 2 },
      { qty: "3", name: "plugs" },
    ]);
  });

  it("names the tools row and each part for highlighting", () => {
    const { block } = registry.figure("kit")!;
    expect(block.parts!(data())).toEqual(["tools", "1", "2", "3", "4", "5"]);
    // A step may light the tools row or a part.
    const scene = parseCompact(`${source}\n\nstage k\nhammer h\nstep One | p[tools] p[2]`);
    expect(scene.steps).toHaveLength(1);
  });

  it("ticks parts off from the step that uses them and follows the steps", () => {
    expect(registry.figure("kit")!.block.followsSteps).toBe(true);
    const fig = figure(source);
    const ticks = (step: string) =>
      layoutFigure(fig, { p: step }).prims.filter((p) => p.t === "poly" && p.stroke === "accent")
        .length;
    expect(ticks("0")).toBe(0);
    expect(ticks("2")).toBe(1);
    expect(ticks("3")).toBe(2);
    const { prims } = layoutFigure(fig, {});
    expect(texts(prims)).toEqual(
      expect.arrayContaining(["Hang a shelf", "Tools", "pencil", "4 ×", "2.5 m", "screw 4x40"]),
    );
    // Keys let a step light the tools row or one part.
    expect(prims.some((p) => p.key === "p[tools]")).toBe(true);
    expect(prims.some((p) => p.key === "p[4]")).toBe(true);
  });

  it("wraps tools into rows and ends at the next scene line", () => {
    const many = `kit p\ntools ${Array.from({ length: 12 }, (_, i) => `tool number ${i}`).join(", ")}\n1 x part\nstage k\nhammer h`;
    const fig = figure(many);
    const rows = new Set(
      layoutFigure(fig, {})
        .prims.filter((p) => p.key === "p[tools]" && p.t === "rect")
        .map((p) => (p as { y: number }).y),
    );
    expect(rows.size).toBeGreaterThan(1);
    expect(parseCompact(many).figures).toHaveLength(2);
  });

  it("asks for at least one part or tool and a title-free header", () => {
    const empty = parseCompact("kit p\n\nstage k\nhammer h");
    expect(figureIssues(empty.figures, [])).toEqual([expect.stringMatching(/at least one/)]);
    expect(() => parseCompact("kit p x\n1 x a")).toThrow(/expected: kit/);
  });
});

describe("workshop examples", () => {
  it("has at least three examples that draw cleanly at every step", async () => {
    expect(workshop.manifest.examples.length).toBeGreaterThanOrEqual(3);
    expect(workshop.manifest.blocks.map((b) => b.name)).toContain("kit");
    for (const example of workshop.manifest.examples) {
      const builder = new SceneBuilder(undefined as unknown as PartIndex);
      await fillScene(builder, parseCompact(example.scene));
      const laid = await layoutScene(builder.scene, undefined as unknown as PartIndex);
      expect(laid.steps.length, example.title).toBeGreaterThanOrEqual(3);
      expect(figureIssues(builder.scene.figures, builder.scene.steps), example.title).toEqual([]);
      // Every step moves the stage and the card on to its own number.
      expect(laid.steps.map((s) => s.set?.k)).toEqual(laid.steps.map((_, i) => String(i + 1)));
    }
  });
});
