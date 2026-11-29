// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { layoutScene } from "../src/layout/index.js";
import type { PartIndex } from "../src/parts/index.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import { enableInteraction } from "../viewer/src/interact.js";
import { renderScene } from "../viewer/src/render.js";
import { applyStep } from "../viewer/src/steps.js";

async function scene(source: string) {
  const builder = new SceneBuilder(undefined as unknown as PartIndex);
  await fillScene(builder, parseCompact(source));
  return layoutScene(builder.scene, undefined as unknown as PartIndex);
}

const MAP = `map m europe : Trains
Germany !accent ~ Hub
France fill=blue
step Start | m[Germany]`;

describe("live figures", () => {
  it("exports maps without a camera, with country names as tooltips", async () => {
    const view = renderScene(await scene(MAP), "");
    expect(view.svg.querySelector(".map-cam")).toBeNull();
    const titles = [...view.svg.querySelectorAll("title")].map((t) => t.textContent);
    expect(titles).toContain("Germany: Hub");
  });

  it("puts a live map under a camera that a step flies to", async () => {
    const s = await scene(MAP);
    const view = renderScene(s, "");
    enableInteraction(view);
    const cam = view.svg.querySelector(".map-cam")!;
    expect(cam).not.toBeNull();
    expect(view.svg.querySelector("title")).toBeNull();
    expect(
      view.svg.querySelector('.map-shape[data-key="m[Germany]"]')!.getAttribute("tabindex"),
    ).toBe("0");
    applyStep(s, view, 0, false);
    const live = view.svg.querySelector(".map-cam")!;
    expect(live.getAttribute("transform")).not.toContain("scale(1.0000)");
    // The step's mark sits inside the camera, so it moves with the map.
    expect(live.querySelector(".cam-mark")).not.toBeNull();
  });
});
