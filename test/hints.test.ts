import { describe, expect, it } from "vitest";
import { parseCompact, withNotes } from "../src/scene/compact.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { fillScene } from "../src/scene/fill.js";

/** Parses and builds like the server, with the notes added to a build error. */
async function build(source: string): Promise<string[] | undefined> {
  const parsed = parseCompact(source);
  try {
    await fillScene(new SceneBuilder(undefined as never), parsed);
  } catch (error) {
    throw withNotes(error, parsed.notes);
  }
  return parsed.notes;
}

describe("misspelled block hints", () => {
  it("hints at headers with arguments", () => {
    expect(parseCompact("wirefram w phone").notes?.[0]).toMatch(/did you mean "wireframe"/);
    expect(parseCompact("molecul m CCO").notes?.[0]).toMatch(/did you mean "molecule"/);
    expect(parseCompact("molecul m CCO : Ethanol").notes?.[0]).toMatch(/"molecule"/);
    expect(parseCompact("wirefram w").notes?.[0]).toMatch(/"wireframe"/);
    expect(parseCompact("drw d 100x60").notes?.[0]).toMatch(/"draw"/);
  });

  it("leaves ordinary nodes alone", () => {
    expect(parseCompact("Cart Shopping cart").notes).toBeUndefined();
    expect(parseCompact("cart Shopping cart").notes).toBeUndefined();
    expect(parseCompact("db Database (cylinder)").notes).toBeUndefined();
    // The arguments must suit the suggested block: "cart" is no chart type.
    expect(parseCompact("chrt shopping cart").notes).toBeUndefined();
  });

  it("ends the hint with one question mark", () => {
    const [note] = parseCompact("wirefram w phone").notes!;
    expect(note).toMatch(/\?$/);
    expect(note).not.toMatch(/\?\./);
  });

  it("points a chart type used as a block at chart", () => {
    expect(parseCompact("bar b : Titel").notes?.[0]).toMatch(/did you mean "chart b bar"/);
    expect(parseCompact("pie p").notes?.[0]).toMatch(/"chart p pie"/);
  });

  it("carries the hint into a later error", async () => {
    await expect(build("flowchrt f\ns -> e")).rejects.toThrow(
      /There is no node.*"s".*Note: "flowchrt" is no block.*"flowchart"/,
    );
    await expect(build("flowchrt f\nstart s Los\ns -> e")).rejects.toThrow(
      /There is no node.*Note: .*"flowchart"/,
    );
    await expect(build("timelin t\n2020 | A")).rejects.toThrow(
      /Invalid id "2020".*Note: "timelin" is no block.*"timeline"/,
    );
  });

  it("carries the hint into a parse error further down", () => {
    expect(() => parseCompact("wirefram w phone\ndir sideways")).toThrow(
      /dir must be.*Note: "wirefram" is no block/,
    );
  });

  it("notes a line that ended a plot block", () => {
    const notes = parseCompact("plot p\nfn x^2\nparabola goes up").notes;
    expect(notes?.[0]).toMatch(/"parabola goes up" is no plot line, so it ended p/);
    expect(parseCompact("plot p\nfn x^2\n\na A").notes).toBeUndefined();
  });
});

describe("the old font line", () => {
  it("still draws and says the font is gone", () => {
    const scene = parseCompact("font rounded\na Alpha");
    expect(scene.nodes).toHaveLength(1);
    expect(scene.notes).toEqual(["font is gone, Sketchy always uses its handwriting"]);
  });
});
