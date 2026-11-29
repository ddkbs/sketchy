import { describe, expect, it } from "vitest";
import { layoutFigure } from "../src/figures/index.js";
import type { SceneFigure } from "../src/figures/types.js";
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
