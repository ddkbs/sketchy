import { describe, expect, it } from "vitest";
import { registry } from "../src/core/index.js";
import { layoutFigure } from "../src/figures/index.js";
import { parseCompact } from "../src/scene/compact.js";

registry.register({
  manifest: {
    name: "testpack",
    title: "Test",
    version: "1.0.0",
    minCore: "0.3.0",
    summary: "test",
    layout: { direction: "down" },
    blocks: [{ name: "bars", syntax: "bars <id>", summary: "bars" }],
    docs: "docs",
    examples: [{ title: "x", scene: "bars b\n3\n5" }],
  },
  figures: [
    {
      keyword: "bars",
      create: (args) => ({ args, values: [] as number[] }),
      line: (data: { values: number[] }, line) => {
        if (!/^\d+$/.test(line)) return false;
        data.values.push(Number(line));
        return true;
      },
      validate: (data: { values: number[] }) => (data.values.length ? [] : ["no bars"]),
      layout: (_id, data: { values: number[] }) => ({
        width: data.values.length * 10,
        height: 10,
        prims: [],
      }),
    },
  ],
});

describe("pack blocks in the scene format", () => {
  it("parses a pack block, its lines and what follows", () => {
    const scene = parseCompact("bars b wide in g : Heights\n3\n5\nx Box");
    expect(scene.figures[0]).toMatchObject({
      id: "b",
      group: "g",
      title: "Heights",
      spec: {
        kind: "pack",
        pack: "testpack",
        block: "bars",
        data: { args: "wide", values: [3, 5] },
      },
    });
    expect(scene.nodes.map((n) => n.id)).toEqual(["x"]);
    expect(layoutFigure(scene.figures[0]!).width).toBe(20);
  });

  it("accepts the qualified keyword", () => {
    expect(parseCompact("testpack.bars b\n1").figures[0]?.spec.kind).toBe("pack");
  });

  it("applies the layout rules of a named pack", () => {
    expect(parseCompact("pack testpack\na A").direction).toBe("down");
    expect(parseCompact("pack testpack\ndir right\na A").direction).toBe("right");
    expect(() => parseCompact("pack nope")).toThrow(/unknown pack "nope"/);
  });

  it("hints at a misspelled block that fell back to a box", () => {
    expect(parseCompact("bar b").notes?.[0]).toMatch(/did you mean "bars" \(pack testpack\)/);
    expect(parseCompact("bar b\nbar -> x").notes).toBeUndefined();
  });
});

describe("themes", () => {
  it("parses a theme line and rejects unknown themes", () => {
    expect(parseCompact("theme chalk\na A").theme).toBe("chalk");
    expect(() => parseCompact("theme neon")).toThrow(/unknown theme/);
  });
});

describe("ui wireframes", () => {
  it("keeps widgets named like core lines inside the block", () => {
    const scene = parseCompact(
      "wireframe w phone\nimage Hero\nheader Hi\nwireframe v\nbutton Go\nw -> v",
    );
    expect(scene.figures).toHaveLength(2);
    expect(scene.nodes).toHaveLength(0);
    expect(scene.edges).toEqual([{ from: "w", to: "v" }]);
  });
});

describe("fonts", () => {
  it("parses a font line and rejects unknown fonts", () => {
    expect(parseCompact("font clean\na A").font).toBe("clean");
    expect(() => parseCompact("font comic")).toThrow(
      /unknown font; fonts: hand, neat, clean, rounded/,
    );
  });
});
