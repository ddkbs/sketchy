import { describe, expect, it } from "vitest";
import { bounds } from "../src/figures/common.js";
import { layoutFigure } from "../src/figures/index.js";
import type { SceneFigure, TemplateSpec } from "../src/figures/types.js";
import { parseCompact } from "../src/scene/compact.js";
import "../src/packs/index.js";

const figure = (source: string): SceneFigure => parseCompact(source).figures[0]!;

describe("map hover texts and camera", () => {
  const map = figure(
    "map m europe: Trains\nGermany !accent ~ Start\nplace berlin 52.52,13.40 Berlin\nplace paris 48.86,2.35 Paris\nroute berlin -> paris ~ 8 h",
  );
  const layout = layoutFigure(map);

  it("names every country, marked ones with their label", () => {
    const tips = layout.prims.map((p) => p.tip).filter(Boolean);
    expect(tips).toContain("Germany: Start");
    expect(tips).toContain("France");
    expect(tips).toContain("Berlin");
    expect(tips).toContain("8 h");
  });

  it("frames the map below its title for zooming", () => {
    expect(layout.camera).toBeDefined();
    expect(layout.camera!.y).toBeGreaterThan(0);
    expect(layout.camera!.y + layout.camera!.h).toBeLessThanOrEqual(layout.height + 1);
  });
});

describe("timeline small print", () => {
  const source =
    "timeline t: History\n1990 | One ~ first detail\n2000 | Two ~ second detail\n2010 | Three";
  const texts = (state: Record<string, string>) =>
    layoutFigure(figure(source), state).prims.flatMap((p) => (p.t === "text" ? [p.text] : []));

  it("shows every detail unless the viewer folds them", () => {
    expect(texts({})).toEqual(expect.arrayContaining(["first detail", "second detail"]));
    const folded = texts({ "t~open": "" });
    expect(folded).not.toContain("first detail");
    expect(folded.filter((t) => t === "…")).toHaveLength(2);
    expect(texts({ "t~open": "2" })).toContain("second detail");
    expect(texts({ "t~open": "2" })).not.toContain("first detail");
  });

  it("keeps the same box folded and open, so nothing jumps", () => {
    const box = (state: Record<string, string>) => {
      const l = layoutFigure(figure(source), state);
      return [l.width, l.height];
    };
    expect(box({ "t~open": "" })).toEqual(box({}));
    const third = (state: Record<string, string>) =>
      bounds(layoutFigure(figure(source), state).prims.filter((p) => p.key === "t[3]"));
    expect(third({ "t~open": "1" })).toEqual(third({}));
  });

  it("reads scroll on timelines only", () => {
    expect((figure("timeline t scroll: Long\n1 | a").spec as TemplateSpec).scroll).toBe(true);
    expect(() => parseCompact("cycle c scroll\nA\nB")).toThrow(/only timelines scroll/);
  });
});
