import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { describe, expect, it } from "vitest";
import { registry } from "../src/core/index.js";
import { bounds } from "../src/figures/common.js";
import { layoutFigure } from "../src/figures/index.js";
import type { Primitive, SceneFigure } from "../src/figures/types.js";
import "../src/packs/index.js";
import { lab } from "../src/packs/lab/index.js";
import { formula, term, type ReactionData } from "../src/packs/lab/reaction.js";
import { findThing, thingBox } from "../src/packs/stage/things.js";
import { PartIndex } from "../src/parts/index.js";
import { createServer } from "../src/server.js";
import { parseCompact } from "../src/scene/compact.js";

if (!registry.pack("lab")) registry.register(lab);

const figure = (source: string): SceneFigure => parseCompact(source).figures[0]!;
const texts = (prims: Primitive[]) =>
  prims.filter((p) => p.t === "text").map((p) => (p as { text: string }).text);
const boxOf = (prims: Primitive[], key: string) =>
  bounds(prims.filter((p) => p.key === key && p.t !== "text"));

const THINGS = [
  "beaker",
  "erlenmeyer",
  "round-flask",
  "test-tube",
  "tube-rack",
  "cylinder",
  "funnel",
  "burner",
  "tripod",
  "retort-stand",
  "thermometer",
  "pipette",
  "dropper",
  "petri-dish",
  "microscope",
  "balance",
  "mortar",
  "spatula",
  "watch-glass",
  "magnet",
  "crystal",
];

describe("lab things", () => {
  it("defines every thing with a drawing of a sensible size", () => {
    for (const name of THINGS) {
      const thing = findThing(name);
      expect(thing, name).toBeDefined();
      const box = thingBox(thing!);
      expect(box.w, name).toBeGreaterThan(0.5);
      expect(box.h, name).toBeGreaterThan(0.5);
      expect(Math.max(box.w, box.h), name).toBeLessThan(60);
    }
    expect(findThing("conical-flask")?.name).toBe("erlenmeyer");
  });

  it("puts a beaker on a tripod over a burner, with a thermometer in it", () => {
    const fig = figure(
      "stage k\ntripod t\nburner b in t\nbeaker g on t fill=60%\nthermometer m in g",
    );
    const { prims } = layoutFigure(fig, {});
    const [tripod, burner, beaker, thermo] = ["k[t]", "k[b]", "k[g]", "k[m]"].map((k) =>
      boxOf(prims, k),
    );
    expect(beaker!.y + beaker!.h).toBeLessThanOrEqual(tripod!.y + 4);
    expect(burner!.x).toBeGreaterThan(tripod!.x);
    expect(thermo!.x).toBeGreaterThanOrEqual(beaker!.x);
    expect(thermo!.x + thermo!.w).toBeLessThanOrEqual(beaker!.x + beaker!.w);
  });

  it("grows the flame with the heat and raises the thermometer", () => {
    const fig = figure("stage k\nburner b\nthermometer m\n@1 b heat=3\n@1 m temp=90");
    const cold = layoutFigure(fig, { k: "0" }).prims;
    const hot = layoutFigure(fig, { k: "1" }).prims;
    expect(cold.some((p) => p.fx === "flicker")).toBe(false);
    expect(hot.filter((p) => p.fx === "flicker").length).toBeGreaterThanOrEqual(2);
    const low = thingBox(findThing("burner")!, { heat: "1" });
    const high = thingBox(findThing("burner")!, { heat: "3" });
    expect(high.h).toBeGreaterThan(low.h);
    const col = (temp: string) =>
      findThing("thermometer")!
        .draw({ temp })
        .filter(
          (p) => typeof p === "string" && p.includes("fill=red") && p.startsWith("rect"),
        )[0] as string;
    const h = (s: string) => Number(s.split(" ")[3]);
    expect(h(col("90"))).toBeGreaterThan(h(col("10")));
  });

  it("fills containers flat and takes color names", () => {
    const draw = (name: string, props: Record<string, string>) =>
      findThing(name)!.draw(props).join("\n");
    for (const name of ["beaker", "erlenmeyer", "round-flask", "test-tube", "cylinder"]) {
      expect(draw(name, {}), name).not.toMatch(/fill=blue/);
      expect(draw(name, { fill: "60%" }), name).toMatch(/fill=blue/);
      expect(draw(name, { color: "purple" }), name).toMatch(/fill=purple/);
    }
    expect(draw("beaker", { color: "pink", fill: "50%" })).toMatch(/fill=red/);
    expect(draw("erlenmeyer", { color: "clear", fill: "50%" })).toMatch(
      /shape .* fill=white\n?.*$/,
    );
  });

  it("stands test tubes in a rack in a row", () => {
    const fig = figure(
      "stage k\ntube-rack r\ntest-tube a in r\ntest-tube b in r\ntest-tube c in r",
    );
    const { prims } = layoutFigure(fig, {});
    const [a, b, c] = ["k[a]", "k[b]", "k[c]"].map((k) => boxOf(prims, k));
    expect(a!.x + a!.w).toBeLessThanOrEqual(b!.x + 0.5);
    expect(b!.x + b!.w).toBeLessThanOrEqual(c!.x + 0.5);
    expect(Math.abs(a!.y + a!.h - (c!.y + c!.h))).toBeLessThan(0.5);
  });

  it("lets a dropper show a drop and a petri dish grow colonies", () => {
    const dropper = findThing("dropper")!;
    expect(dropper.draw({}).length).toBeLessThan(dropper.draw({ drop: "yes" }).length);
    const petri = findThing("petri-dish")!;
    expect(petri.draw({ state: "colonies" }).length).toBeGreaterThan(petri.draw({}).length + 3);
  });
});

describe("formulas", () => {
  it("writes subscripts and charges", () => {
    expect(formula("H2O")).toBe("H₂O");
    expect(formula("(NH4)2SO4")).toBe("(NH₄)₂SO₄");
    expect(formula("Fe^3+")).toBe("Fe³⁺");
    expect(formula("CuSO4·5H2O")).toBe("CuSO₄·5H₂O");
  });

  it("keeps the coefficient normal", () => {
    expect(term("2 H2O")).toBe("2 H₂O");
    expect(term("2H2")).toBe("2 H₂");
    expect(term("O2")).toBe("O₂");
    expect(term("1/2 O2")).toBe("1/2 O₂");
  });
});

describe("reaction cards", () => {
  const source = `reaction r : Burning hydrogen
reactants 2 H2 + O2
products 2 H2O
condition heat
type exothermic`;

  it("reads both sides, the condition and the type", () => {
    const data = (figure(source).spec as { data: ReactionData }).data;
    expect(data).toEqual({
      reactants: ["2 H2", "O2"],
      products: ["2 H2O"],
      condition: "heat",
      type: "exothermic",
    });
  });

  it("shows reactants, then the arrow, then the products", () => {
    const fig = figure(source);
    const at = (stage?: string) => {
      const prims = layoutFigure(fig, stage ? { r: stage } : {}).prims;
      const parts = new Set(prims.map((p) => p.key).filter(Boolean));
      return { prims, parts, texts: texts(prims) };
    };
    const one = at("1");
    expect(one.texts).toContain("2 H₂ + O₂");
    expect(one.parts.has("r[arrow]")).toBe(false);
    expect(one.parts.has("r[products]")).toBe(false);
    const two = at("2");
    expect(two.parts.has("r[arrow]")).toBe(true);
    expect(two.texts).toContain("heat");
    expect(two.parts.has("r[products]")).toBe(false);
    const three = at("3");
    expect(three.texts).toContain("2 H₂O");
    // No state is the overview: everything.
    expect(at().texts).toEqual(three.texts);
    // The card keeps its size while it fills.
    const w = (s?: string) => layoutFigure(fig, s ? { r: s } : {}).width;
    expect(w("1")).toBe(w("3"));
  });

  it("asks for both sides", () => {
    const data = (figure("reaction r\nreactants H2").spec as { data: ReactionData }).data;
    expect(lab.figures![0]!.validate!(data).join(" ")).toMatch(/products/);
  });
});

describe("lab examples", () => {
  it("has a few English examples that draw without noticed issues", async () => {
    expect(lab.manifest.examples.length).toBeGreaterThanOrEqual(3);
    const server = createServer({
      parts: await PartIndex.load(),
      viewerHtml: () => "<html></html>",
      compact: true,
    });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await server.connect(serverSide);
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(clientSide);
    for (const e of lab.manifest.examples) {
      const result = (await client.callTool({
        name: "sketch",
        arguments: { scene: e.scene },
      })) as CallToolResult;
      const text = (result.content[0] as { text: string }).text;
      expect(result.isError, `${e.title}: ${text}`).toBeFalsy();
      expect(text, e.title).not.toMatch(/Sketchy noticed/);
    }
  });
});
