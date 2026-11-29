// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { layoutScene } from "../src/layout/index.js";
import type { PartIndex } from "../src/parts/index.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import { renderScene } from "../viewer/src/render.js";

async function svgFor(source: string) {
  const builder = new SceneBuilder(undefined as unknown as PartIndex);
  await fillScene(builder, parseCompact(source));
  return renderScene(await layoutScene(builder.scene, undefined as unknown as PartIndex), "").svg;
}

describe("squared paper", () => {
  it("lies under blueprint drawings only", async () => {
    const blueprint = await svgFor("theme blueprint\na One\nb Two\na -> b");
    expect(blueprint.querySelector(".squares")).not.toBeNull();
    expect(blueprint.querySelectorAll("pattern")).toHaveLength(2);
    const paper = await svgFor("a One\nb Two\na -> b");
    expect(paper.querySelector(".squares")).toBeNull();
  });
});
