import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { beforeAll, describe, expect, it } from "vitest";
import { BUILTIN_PACKS } from "../src/packs/index.js";
import { PartIndex } from "../src/parts/index.js";
import { layoutFigure } from "../src/figures/index.js";
import { layoutScene } from "../src/layout/index.js";
import { createServer } from "../src/server.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";

/** Every pack ships examples; each must draw cleanly, so the docs never lie. */
describe("pack examples", () => {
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

  for (const pack of BUILTIN_PACKS)
    for (const example of pack.manifest.examples)
      it(`${pack.manifest.name}: ${example.title}`, async () => {
        const result = (await client.callTool({
          name: "sketch",
          arguments: { scene: example.scene },
        })) as CallToolResult;
        const text = (result.content[0] as { text: string }).text;
        expect(result.isError, text).toBeFalsy();
        expect(text).not.toMatch(/Sketchy noticed/);
      });
});

/**
 * The viewer lays figures out again from the scene JSON it receives, so figure
 * data must survive a JSON round trip (no Map, Set or class instances).
 */
describe("pack examples after JSON transport", () => {
  let parts: PartIndex;
  beforeAll(async () => {
    parts = await PartIndex.load();
  });

  for (const pack of BUILTIN_PACKS)
    for (const example of pack.manifest.examples)
      it(`${pack.manifest.name}: ${example.title}`, async () => {
        const builder = new SceneBuilder(parts);
        await fillScene(builder, parseCompact(example.scene));
        const scene = await layoutScene(builder.scene, parts, {});
        const sent = JSON.parse(JSON.stringify(scene)) as typeof scene;
        for (const [i, figure] of (sent.figures ?? []).entries()) {
          const before = layoutFigure(scene.figures![i]!);
          expect(layoutFigure(figure)).toEqual(before);
        }
      });
});
