import { describe, expect, it } from "vitest";
import { helpText, packIndex, registry } from "../src/core/index.js";
import "../src/packs/index.js";

describe("pack help", () => {
  it("lists every pack", () => {
    expect(packIndex(registry)).toMatch(/general \(/);
    expect(packIndex(registry)).toMatch(/circuit \(/);
  });
  it("explains one pack and ignores ordinary scenes", () => {
    expect(helpText(registry, "help circuit")).toMatch(/part <id> <type>/);
    expect(helpText(registry, "help nope")).toMatch(/no pack "nope"/);
    expect(helpText(registry, "help")).toMatch(/^Packs/);
    expect(helpText(registry, "a A\nb B")).toBeUndefined();
  });
});
