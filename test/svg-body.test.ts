import { parseHTML } from "linkedom";
import { describe, expect, it } from "vitest";

const { document } = parseHTML("<!doctype html><html><body></body></html>");
(globalThis as Record<string, unknown>).document ??= document;
const { setSvgBody } = await import("../viewer/src/draw.js");

describe("setSvgBody", () => {
  it("keeps sibling icon shapes side by side in the server DOM", () => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    setSvgBody(
      g,
      '<g fill="none"><path d="m21 21l-4.34-4.34"/><circle cx="11" cy="11" r="8"/></g>',
    );
    expect(g.outerHTML).toContain('<path d="m21 21l-4.34-4.34"></path><circle');
  });
});
