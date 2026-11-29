import { describe, expect, it } from "vitest";
import { helpText, registry } from "../src/core/index.js";
import "../src/packs/index.js";
import { parseCompact } from "../src/scene/compact.js";

describe("chart rows", () => {
  it("reads rows with bars between label and values", () => {
    const spec = parseCompact("chart c bar\nseries A, B\nQ1 | 10 | 12\nQ2 | 5").figures[0]!.spec;
    expect(spec).toMatchObject({
      rows: [
        { label: "Q1", values: [10, 12] },
        { label: "Q2", values: [5] },
      ],
    });
  });

  it("shows the row syntax in the data help", () => {
    expect(helpText(registry, "help data")).toMatch(/Q1 \| 10/);
  });
});
