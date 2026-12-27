import { describe, expect, it } from "vitest";
import { layoutScene } from "../src/layout/index.js";
import { textWidth } from "../src/layout/text.js";
import { PartIndex } from "../src/parts/index.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import { FIG_FONT, FONT, useMetrics } from "../src/style/metrics.js";
import { sceneSvg } from "../viewer/src/raster.js";

const SCENE = `title Request
a Browser @globe
b Database (cylinder)
c You (person)
d Answer !accent
a -> b query
b -> c
c -> d
step Ask: The browser asks. | a a->b b
chart sales bar: Sales
Q1 3
Q2 5 !accent`;

const parts = await PartIndex.load();

async function render(theme: string, step?: number): Promise<string> {
  const builder = new SceneBuilder(parts);
  await fillScene(builder, parseCompact(`theme ${theme}\n${SCENE}`));
  return sceneSvg(await layoutScene(builder.scene, parts), step);
}

describe("clay theme", () => {
  it("draws clean shapes in Geist with glossy bodies on its own page color", async () => {
    const svg = await render("clay");
    expect(svg).toContain("Geist");
    expect(svg).not.toContain("Kalam");
    expect(svg).toContain('fill="#0a0a0c"');
    expect(svg).toContain("data:image/png;base64,");
  });

  it("leaves the hand-drawn themes to their own manner", async () => {
    const clay = await render("clay", 0);
    const chalk = await render("chalk", 0);
    expect(chalk).toContain("Kalam");
    expect(chalk).not.toContain("data-clay");
    expect(chalk).not.toContain("data:image/png");
    expect(clay).toContain("data-clay");
  });

  it("measures text in the font of the theme", () => {
    useMetrics("clay");
    const clay = { node: FONT.node, label: FIG_FONT.label, wide: textWidth("WWWW", 10) };
    useMetrics("paper");
    expect(FONT.node).toBe(18);
    expect(FIG_FONT.label).toBe(15);
    expect(clay.node).toBeLessThan(FONT.node);
    expect(clay.label).toBeLessThan(FIG_FONT.label);
    expect(clay.wide).toBeGreaterThan(textWidth("WWWW", 10));
  });
});

describe("clay layout", () => {
  async function laidOut(theme: string) {
    const builder = new SceneBuilder(parts);
    await fillScene(
      builder,
      parseCompact(`theme ${theme}
matrix m : Plans
cols Plan | Price
Free | 0
Pro | 9 !accent
draw d 100x100
object person 50,50 60`),
    );
    const scene = await layoutScene(builder.scene, parts);
    return Object.fromEntries(scene.figures!.map((f) => [f.id, f.prims]));
  }

  it("rules a table with hairlines and draws people as solid figures", async () => {
    const clay = await laidOut("clay");
    const paper = await laidOut("paper");
    const boxed = (prims: typeof paper.m) =>
      prims!.some((p) => p.t === "rect" && !p.fill && p.stroke !== "none");
    expect(boxed(paper.m)).toBe(true);
    expect(boxed(clay.m)).toBe(false);
    // A stick figure is open strokes; a solid one only closed shapes.
    const strokes = (prims: typeof paper.d) =>
      prims!.some((p) => p.t === "line" || (p.t === "poly" && !p.closed));
    expect(strokes(paper.d)).toBe(true);
    expect(strokes(clay.d)).toBe(false);
  });
});
