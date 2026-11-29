import { describe, expect, it } from "vitest";
import {
  packFromJson,
  packTemplate,
  PackError,
  PackRegistry,
  registry,
} from "../src/core/index.js";
import { layoutFigure } from "../src/figures/index.js";
import { parseCompact } from "../src/scene/compact.js";

describe("declarative packs", () => {
  it("turns symbols into draw blocks that scenes can paint on", () => {
    registry.register(
      packFromJson({
        ...packTemplate("my-lab"),
        symbols: {
          beaker: { summary: "A beaker", size: "60x80", draw: ["line 10,5 10,75 50,75 50,5"] },
        },
        examples: [{ title: "Beaker", scene: "beaker b : Water" }],
      }),
    );
    const scene = parseCompact("beaker b : Water\ncircle 30,40 5");
    const spec = scene.figures[0]!.spec;
    expect(spec.kind).toBe("draw");
    expect(spec.kind === "draw" && [spec.width, spec.height, spec.shapes.length]).toEqual([
      60, 80, 2,
    ]);
    expect(layoutFigure(scene.figures[0]!).width).toBeGreaterThan(0);
  });

  it("explains broken packs", () => {
    expect(() => packFromJson({ ...packTemplate("x"), symbols: {} })).toThrow(
      /at least one symbol/,
    );
    expect(() =>
      packFromJson({
        ...packTemplate("x"),
        symbols: { s: { summary: "s", draw: ["wobble 1,2"] } },
      }),
    ).toThrow(/draw line 1/);
  });

  it("makes a template that installs", () => {
    expect(() => new PackRegistry().register(packFromJson(packTemplate("my-pack")))).not.toThrow();
    expect(packFromJson(packTemplate("my-pack")).manifest.title).toBe("My Pack");
    expect(PackError).toBeDefined();
  });
});
