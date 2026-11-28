import { describe, expect, it } from "vitest";
import { PackError, PackRegistry, type Pack } from "../src/core/index.js";

const pack = (name: string, keyword: string, minCore = "0.3.0"): Pack => ({
  manifest: {
    name,
    title: name,
    version: "1.0.0",
    minCore,
    summary: "test pack",
    blocks: [{ name: keyword, syntax: `${keyword} <id>`, summary: "a block" }],
    docs: "docs",
    examples: [{ title: "x", scene: `${keyword} a` }],
  },
  figures: [
    {
      keyword,
      create: () => ({}),
      line: () => false,
      layout: () => ({ width: 1, height: 1, prims: [] }),
    },
  ],
});

describe("PackRegistry", () => {
  it("finds blocks plain and qualified", () => {
    const r = new PackRegistry();
    r.register(pack("flow", "lane"));
    expect(r.figure("lane")?.pack).toBe("flow");
    expect(r.figure("flow.lane")?.pack).toBe("flow");
    expect(r.figure("other.lane")).toBeUndefined();
  });

  it("rejects duplicate keywords, core keywords and newer cores", () => {
    const r = new PackRegistry();
    r.register(pack("a", "lane"));
    expect(() => r.register(pack("b", "lane"))).toThrow(PackError);
    expect(() => r.register(pack("c", "title"))).toThrow(/core keyword/);
    expect(() => r.register(pack("d", "x", "9.0.0"))).toThrow(/needs Sketchy core 9\.0\.0/);
    expect(() => r.register(pack("Bad Name", "y"))).toThrow(/name must be/);
  });

  it("suggests close keywords", () => {
    const r = new PackRegistry();
    r.register(pack("flow", "swimlanes"));
    expect(r.suggest("swimlane")).toEqual({ keyword: "swimlanes", pack: "flow" });
    expect(r.suggest("banana")).toBeUndefined();
  });
});
