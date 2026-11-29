// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { layoutScene } from "../src/layout/index.js";
import type { PartIndex } from "../src/parts/index.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import { toSvgString } from "../viewer/src/export.js";
import { renderScene } from "../viewer/src/render.js";
import { freezeStep, pictureHtml } from "../viewer/src/step-export.js";

async function rendered(second = "b:circle") {
  const builder = new SceneBuilder(undefined as unknown as PartIndex);
  await fillScene(
    builder,
    parseCompact(`a One\nb Two\na -> b\nstep First: hi | a\nstep Second | ${second}`),
  );
  const scene = await layoutScene(builder.scene, undefined as unknown as PartIndex);
  return { scene, view: renderScene(scene, "") };
}

describe("step export", () => {
  it("keeps the step's marks and dims in the exported file", async () => {
    const { scene, view } = await rendered();
    freezeStep(scene, view, 1);
    expect(view.elements.get("a")!.getAttribute("opacity")).toBe("0.14");
    expect(view.elements.get("b")!.getAttribute("opacity")).toBeNull();
    const doc = new DOMParser().parseFromString(toSvgString(view.svg), "text/html");
    expect(doc.querySelector(".layer-marks")!.children.length).toBe(1);
  });

  it("writes an HTML page without scripts and with an escaped title", async () => {
    const { view } = await rendered();
    const html = pictureHtml("a <b>", view.svg, "<h1>First</h1>");
    expect(html).not.toContain("<?xml");
    expect(html).not.toContain("<script");
    expect(html).toContain("<title>a &#60;b&#62;</title>");
    expect(html).toContain("<h1>First</h1>");
  });
});
