// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { layoutScene } from "../src/layout/index.js";
import type { PartIndex } from "../src/parts/index.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import { frameAround } from "../viewer/src/camera.js";
import { toSvgString } from "../viewer/src/export.js";
import { renderScene } from "../viewer/src/render.js";
import { freezeStep } from "../viewer/src/step-export.js";
import { applyStep } from "../viewer/src/steps.js";

async function view(source: string) {
  const builder = new SceneBuilder(undefined as unknown as PartIndex);
  await fillScene(builder, parseCompact(source));
  const scene = await layoutScene(builder.scene, undefined as unknown as PartIndex);
  return { scene, rendered: renderScene(scene, "") };
}

const SCENE =
  "stage k\nstove s\npan p on s\nbowl b right of s\nstep Pan | k[p]:zoom\nstep Whole | k[b]";

describe("camera", () => {
  it("zooms only in steps that ask for it and comes back out", async () => {
    const { scene, rendered } = await view(SCENE);
    const full = rendered.svg.getAttribute("viewBox");
    applyStep(scene, rendered, 0);
    const zoomed = rendered.svg.getAttribute("viewBox")!;
    expect(zoomed).not.toBe(full);
    expect(Number(zoomed.split(" ")[2])).toBeLessThan(scene.width);
    applyStep(scene, rendered, 1);
    expect(rendered.svg.getAttribute("viewBox")).toBe(full);
  });

  it("keeps the zoom in a step export but not in a plain export", async () => {
    const live = await view(SCENE);
    applyStep(live.scene, live.rendered, 0);
    const plain = new DOMParser().parseFromString(toSvgString(live.rendered.svg), "image/svg+xml");
    expect(plain.documentElement.getAttribute("viewBox")).toBe(
      `0 0 ${live.scene.width} ${live.scene.height}`,
    );
    const frozen = await view(SCENE);
    freezeStep(frozen.scene, frozen.rendered, 0);
    const step = new DOMParser().parseFromString(toSvgString(frozen.rendered.svg), "image/svg+xml");
    expect(step.documentElement.getAttribute("viewBox")).not.toBe(
      `0 0 ${frozen.scene.width} ${frozen.scene.height}`,
    );
  });

  it("frames with room and the drawing's proportions", () => {
    const full = { x: 0, y: 0, w: 900, h: 300 };
    const box = frameAround([{ x: 400, y: 100, width: 100, height: 50 }], full);
    expect(box.w / box.h).toBeCloseTo(3);
    expect(box.x).toBeLessThan(400);
    expect(box.x + box.w).toBeGreaterThan(500);
  });
});
