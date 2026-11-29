import { describe, expect, it } from "vitest";
import { registry } from "../src/core/index.js";
import { bounds } from "../src/figures/common.js";
import { layoutFigure } from "../src/figures/index.js";
import type { Primitive } from "../src/figures/types.js";
import { inference } from "../src/packs/inference/index.js";
import "../src/packs/index.js";
import { findThing } from "../src/packs/stage/things.js";
import { parseCompact } from "../src/scene/compact.js";

if (!registry.pack("inference")) registry.register(inference);

const figure = (source: string) => parseCompact(source).figures[0]!;
const texts = (prims: Primitive[]) =>
  prims.filter((p) => p.t === "text").map((p) => (p as { text: string }).text);
const boxOf = (prims: Primitive[], key: string) =>
  bounds(prims.filter((p) => p.key === key && p.t !== "text"));

describe("inference things", () => {
  it("defines the hardware", () => {
    for (const name of [
      "gpu",
      "cpu",
      "ram",
      "ssd",
      "rack",
      "node",
      "gpu-node",
      "network-switch",
      "cable",
      "fan",
      "chip",
      "power-supply",
      "cooling",
    ])
      expect(findThing(name), name).toBeDefined();
  });

  it("spins the fans of a gpu only under load", () => {
    const fig = figure("stage k\ngpu g\n@1 g load=0.8");
    const idle = layoutFigure(fig, { k: "0" }).prims;
    const busy = layoutFigure(fig, { k: "1" }).prims;
    expect(idle.some((p) => p.fx === "spin")).toBe(false);
    expect(busy.filter((p) => p.fx === "spin").length).toBeGreaterThan(0);
  });

  it("stands nodes in a rack and gpus in a gpu node", () => {
    const fig = figure("stage k\nrack r\ngpu-node n in r\ngpu a in n\nnode m on n");
    const { prims } = layoutFigure(fig, {});
    const [rack, gpuNode, gpu, node] = ["k[r]", "k[n]", "k[a]", "k[m]"].map((k) => boxOf(prims, k));
    expect(gpuNode!.y + gpuNode!.h).toBeLessThanOrEqual(rack!.y + rack!.h);
    expect(gpuNode!.x).toBeGreaterThanOrEqual(rack!.x);
    expect(gpu!.x).toBeGreaterThanOrEqual(gpuNode!.x - 1);
    expect(gpu!.y + gpu!.h).toBeLessThanOrEqual(gpuNode!.y + gpuNode!.h);
    expect(node!.y + node!.h).toBeLessThanOrEqual(gpuNode!.y + 2);
    // A rack is far bigger than a gpu.
    expect(rack!.h).toBeGreaterThan(gpu!.h * 5);
  });

  it("runs data along a cable and coolant through a radiator", () => {
    const fig = figure("stage k\ncable c\ncooling q\n@1 c flow=yes\n@1 q flow=no");
    expect(
      layoutFigure(fig, { k: "0" }).prims.some((p) => p.fx === "flow" && p.key === "k[q]"),
    ).toBe(true);
    const later = layoutFigure(fig, { k: "1" }).prims;
    expect(later.some((p) => p.fx === "flow" && p.key === "k[c]")).toBe(true);
    expect(later.some((p) => p.fx === "flow" && p.key === "k[q]")).toBe(false);
  });
});

describe("llm block", () => {
  const source = `llm m : Next word
prompt The cat sat on the
next mat 0.62, floor 0.21, sofa 0.09
layers 4
kv`;
  const at = (stage?: number, src = source) =>
    layoutFigure(figure(src), stage === undefined ? {} : { m: String(stage) }).prims;

  it("reads prompt, candidates, layers and kv", () => {
    const pack = registry.pack("inference")!;
    expect(pack.manifest.blocks.map((b) => b.name)).toEqual(["llm"]);
    expect(texts(at())).toEqual(expect.arrayContaining(["The", "cat", "mat", "62%", "KV cache"]));
    expect(texts(at()).filter((t) => t.startsWith("Layer "))).toHaveLength(4);
  });

  it("builds up stage by stage", () => {
    expect(texts(at(1))).toContain("Tokens");
    expect(texts(at(1))).not.toContain("Embeddings");
    expect(texts(at(2))).toContain("Embeddings");
    expect(texts(at(2))).not.toContain("Layers");
    expect(at(3).some((p) => p.fx === "flow" && p.key === "m[attention]")).toBe(true);
    expect(texts(at(3))).not.toContain("Next token");
    expect(texts(at(4))).toContain("Next token");
    expect(texts(at(4))).not.toContain("KV cache");
    expect(texts(at(5))).toContain("KV cache");
  });

  it("keeps the same size and glides the chosen token from the odds to the prompt", () => {
    const sizes = [1, 2, 3, 4, 5].map((s) => {
      const l = layoutFigure(figure(source), { m: String(s) });
      return [l.width, l.height];
    });
    expect(new Set(sizes.map(String)).size).toBe(1);
    const chosen = (s: number) => at(s).filter((p) => p.move === "m~chosen");
    const [odds, row] = [chosen(4), chosen(5)];
    expect(odds.length).toBeGreaterThan(0);
    expect(row.length).toBe(odds.length);
    const [a, b] = [bounds(odds), bounds(row)];
    expect(b.y).toBeGreaterThan(a.y);
  });

  it("splits subwords into chips and lets ! pick another word", () => {
    const prims = at(5, "llm m\nprompt I un|believ|able\nnext the 0.3, you! 0.5");
    expect(texts(prims)).toEqual(expect.arrayContaining(["un", "believ", "able"]));
    const chip = prims.find((p) => p.key === "m[next]" && p.t === "text") as { text: string };
    expect(chip.text).toBe("you");
  });

  it("names its parts and rejects bad input", () => {
    const block = registry.pack("inference")!.figures![0]!;
    const data = block.create("", {
      fail: (w: string): never => {
        throw new Error(w);
      },
    });
    const ctx = {
      fail: (w: string): never => {
        throw new Error(w);
      },
    };
    block.line(data, "prompt a b", ctx);
    block.line(data, "next x 0.7, y 0.6", ctx);
    block.line(data, "kv", ctx);
    expect(block.parts!(data)).toEqual([
      "tokens",
      "t1",
      "t2",
      "embed",
      "layers",
      "attention",
      "probs",
      "next",
      "kv",
    ]);
    expect(block.validate!(data).join()).toMatch(/add up to/);
    expect(() => block.line(data, "layers 99", ctx)).toThrow();
    expect(() => block.line(data, "next x", ctx)).toThrow();
  });

  it("renders its own examples", () => {
    for (const ex of inference.manifest.examples) {
      const fig = figure(ex.scene);
      expect(layoutFigure(fig, {}).prims.length).toBeGreaterThan(10);
    }
  });
});
