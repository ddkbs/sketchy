import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { beforeAll, describe, expect, it } from "vitest";
import { registry } from "../src/core/index.js";
import { bounds } from "../src/figures/common.js";
import { layoutFigure } from "../src/figures/index.js";
import type { Primitive } from "../src/figures/types.js";
import "../src/packs/index.js";
import { body } from "../src/packs/body/index.js";
import { flowPoints, type BodyData } from "../src/packs/body/body.js";
import type { CellData } from "../src/packs/body/cell.js";
import { PartIndex } from "../src/parts/index.js";
import { parseCompact } from "../src/scene/compact.js";
import { createServer } from "../src/server.js";

if (!registry.pack("body")) registry.register(body);

const figure = (source: string) => parseCompact(source).figures[0]!;
const dataOf = <T>(source: string) => (figure(source).spec as { data: T }).data;
const keyed = (prims: Primitive[], key: string) => prims.filter((p) => p.key === key);
const texts = (prims: Primitive[]) =>
  prims.filter((p) => p.t === "text").map((p) => (p as { text: string }).text);

describe("body block", () => {
  const source = `body b : Food
show mouth stomach
stomach !accent ~ Stomach
mouth
flow food: mouth -> esophagus -> stomach color=orange @2
@3 liver`;

  it("reads show, labels, flows and steps", () => {
    const data = dataOf<BodyData>(source);
    expect(data.show).toEqual(["mouth", "stomach"]);
    expect(data.tags.get("stomach")).toEqual({ accent: true, label: "Stomach" });
    expect(data.tags.get("mouth")).toEqual({ accent: false });
    expect(data.flows).toEqual([
      { name: "food", path: ["mouth", "esophagus", "stomach"], color: "orange", at: 2 },
    ]);
    expect(data.at.get("liver")).toBe(3);
  });

  it("rejects unknown organs and bad flows", () => {
    expect(() => parseCompact("body b\nshow kneecap")).toThrow(/unknown organ/);
    expect(() => parseCompact("body b\nflow f: heart")).toThrow(/at least two/);
    expect(() => parseCompact("body b\nflow f: heart -> nose")).toThrow(/unknown organ/);
    expect(() => parseCompact("body b\nflow heart: heart -> lungs")).toThrow(/is an organ/);
    expect(() => parseCompact("body b\nflow f: heart -> lungs color=pink")).toThrow(/color/);
  });

  it("draws only the shown organs, plus what is labelled or flowed through", () => {
    const { prims } = layoutFigure(figure("body b\nshow heart\nlungs"), {});
    expect(keyed(prims, "b[heart]").length).toBeGreaterThan(0);
    expect(keyed(prims, "b[lungs]").length).toBeGreaterThan(0);
    expect(keyed(prims, "b[liver]")).toHaveLength(0);
    const all = layoutFigure(figure("body b"), {}).prims;
    for (const organ of ["brain", "eyes", "mouth", "kidneys", "bladder", "spleen"])
      expect(keyed(all, `b[${organ}]`).length, organ).toBeGreaterThan(0);
    expect(keyed(all, "b[bones]")).toHaveLength(0);
    expect(
      keyed(layoutFigure(figure("body b\nshow bones"), {}).prims, "b[bones]").length,
    ).toBeGreaterThan(0);
  });

  it("places organs sensibly", () => {
    const { prims } = layoutFigure(figure("body b"), {});
    const box = (name: string) => bounds(keyed(prims, `b[${name}]`).filter((p) => p.t !== "text"));
    expect(box("brain").y).toBeLessThan(box("lungs").y);
    expect(box("lungs").y + box("lungs").h).toBeLessThan(box("bladder").y);
    expect(box("heart").y).toBeGreaterThan(box("lungs").y);
    expect(box("stomach").y).toBeGreaterThan(box("heart").y);
    // The liver sits on the other side from the stomach.
    expect(box("liver").x + box("liver").w / 2).toBeLessThan(
      box("stomach").x + box("stomach").w / 2,
    );
  });

  it("appears and flows at their steps", () => {
    const fig = figure(source);
    const at = (k: string) => layoutFigure(fig, { b: k }).prims;
    expect(keyed(at("1"), "b[food]")).toHaveLength(0);
    expect(keyed(at("2"), "b[food]")[0]).toMatchObject({ t: "poly", arrow: "end", fx: "flow" });
    expect(keyed(at("2"), "b[liver]")).toHaveLength(0);
    expect(keyed(at("3"), "b[liver]").length).toBeGreaterThan(0);
    // No step state: the overview shows everything.
    expect(keyed(at(undefined as unknown as string), "b[liver]").length).toBeGreaterThan(0);
  });

  it("visits both lungs so a blood circuit is a loop", () => {
    const loop = flowPoints(["heart", "lungs", "heart"]);
    expect(loop.length).toBeGreaterThanOrEqual(4);
    const xs = loop.map(([x]) => x);
    expect(Math.min(...xs)).toBeLessThan(130);
    expect(Math.max(...xs)).toBeGreaterThan(170);
    // A leg that goes back the same way bows aside.
    const there = flowPoints(["heart", "brain", "heart"]);
    expect(there.length).toBe(4);
  });

  it("puts labels in two columns without overlap, each with a leader", () => {
    const fig = figure(
      "body b\nheart ~ Heart\nlungs\nliver ~ Liver\nstomach ~ Stomach\nspleen\npancreas ~ Pancreas",
    );
    const { prims, width } = layoutFigure(fig, {});
    const labels = prims.filter((p) => p.t === "text") as Extract<Primitive, { t: "text" }>[];
    expect(labels.map((l) => l.text)).toEqual(
      expect.arrayContaining(["Heart", "Lungs", "Liver", "Stomach", "Spleen", "Pancreas"]),
    );
    for (const side of ["start", "end"] as const) {
      const ys = labels
        .filter((l) => l.anchor === side)
        .map((l) => l.y)
        .sort((a, b) => a - b);
      ys.slice(1).forEach((y, i) => expect(y - ys[i]!).toBeGreaterThanOrEqual(16));
    }
    expect(prims.filter((p) => p.t === "line").length).toBe(6);
    for (const prim of prims) if (prim.t === "text") expect(prim.x).toBeLessThanOrEqual(width);
  });

  it("makes a step highlight organs and flows by name", () => {
    const scene = parseCompact(`${source}\n\nstep Go: now | b[small-intestine] b[food]`);
    expect(scene.steps).toHaveLength(1);
    expect(JSON.stringify(scene.steps[0])).toContain("small-intestine");
  });
});

describe("cell block", () => {
  it("defaults to an animal cell and reads plant", () => {
    expect(dataOf<CellData>("cell c").kind).toBe("animal");
    expect(dataOf<CellData>("cell c plant : Leaf").kind).toBe("plant");
    expect(() => parseCompact("cell c fungus")).toThrow(/animal\|plant/);
  });

  it("draws the organelles of each kind", () => {
    const animal = layoutFigure(figure("cell c"), {}).prims;
    for (const name of [
      "membrane",
      "nucleus",
      "nucleolus",
      "mitochondria",
      "ribosomes",
      "rough-er",
      "smooth-er",
      "golgi",
      "lysosome",
      "vacuole",
      "cytoplasm",
    ])
      expect(keyed(animal, `c[${name}]`).length, name).toBeGreaterThan(0);
    expect(keyed(animal, "c[chloroplasts]")).toHaveLength(0);
    const plant = layoutFigure(figure("cell c plant"), {}).prims;
    for (const name of ["cell-wall", "chloroplasts", "vacuole"])
      expect(keyed(plant, `c[${name}]`).length, name).toBeGreaterThan(0);
    expect(keyed(plant, "c[lysosome]")).toHaveLength(0);
    // The central vacuole is far bigger than an animal's.
    const size = (prims: Primitive[]) => bounds(keyed(prims, "c[vacuole]")).w;
    expect(size(plant)).toBeGreaterThan(size(animal) * 3);
  });

  it("labels, steps and appearance", () => {
    const fig = figure("cell c plant\nnucleus ~ Control centre\n@2 chloroplasts\nvacuole !accent");
    expect(texts(layoutFigure(fig, {}).prims)).toEqual(
      expect.arrayContaining(["Control centre", "Vacuole"]),
    );
    expect(keyed(layoutFigure(fig, { c: "1" }).prims, "c[chloroplasts]")).toHaveLength(0);
    expect(keyed(layoutFigure(fig, { c: "2" }).prims, "c[chloroplasts]").length).toBeGreaterThan(0);
    // Organelles of the other kind are not part of the block.
    expect(() => parseCompact("cell c\nchloroplasts")).toThrow();
  });
});

describe("body pack examples", () => {
  let client: Client;
  beforeAll(async () => {
    const server = createServer({
      parts: await PartIndex.load(),
      viewerHtml: () => "<html></html>",
      compact: true,
    });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await server.connect(serverSide);
    client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(clientSide);
  });

  it("has at least three English examples and both blocks", () => {
    expect(body.manifest.examples.length).toBeGreaterThanOrEqual(3);
    expect(body.manifest.blocks.map((b) => b.name)).toEqual(["body", "cell"]);
  });

  for (const example of body.manifest.examples)
    it(`draws "${example.title}" cleanly`, async () => {
      const result = (await client.callTool({
        name: "sketch",
        arguments: { scene: example.scene },
      })) as CallToolResult;
      const text = (result.content[0] as { text: string }).text;
      expect(result.isError, text).toBeFalsy();
      expect(text).not.toMatch(/Sketchy noticed/);
    });
});
