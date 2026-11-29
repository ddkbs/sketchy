// Lays out every pack example and showcase scene for the dev gallery page.
import { mkdirSync, writeFileSync } from "node:fs";
import { registry } from "../src/core/index.js";
import "../src/packs/index.js";
import { figureIssues } from "../src/figures/index.js";
import { layoutScene } from "../src/layout/index.js";
import { PartIndex } from "../src/parts/index.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import { SHOWCASE } from "./gallery-scenes.js";

type Item = {
  title: string;
  source: string;
  scene?: unknown;
  error?: string;
  issues: string[];
};
type Section = {
  name: string;
  title: string;
  summary: string;
  blocks: { name: string; syntax: string; summary: string }[];
  items: Item[];
};

const parts = await PartIndex.load();

/** Parses, fills and lays out one scene; failures become an `error` instead of a crash. */
async function build(title: string, source: string): Promise<Item> {
  try {
    const parsed = parseCompact(source);
    const builder = new SceneBuilder(parts);
    await fillScene(builder, parsed);
    const issues = [
      ...(parsed.notes ?? []),
      ...figureIssues(builder.scene.figures, builder.scene.steps),
    ];
    const scene = await layoutScene(builder.scene, parts, { editor: "vscode" });
    return { title, source, scene, issues };
  } catch (error) {
    return {
      title,
      source,
      error: error instanceof Error ? error.message : String(error),
      issues: [],
    };
  }
}

const sections: Section[] = [];
const showcase = new Map<string, Section>();
for (const entry of SHOWCASE) {
  let section = showcase.get(entry.section);
  if (!section) {
    section = {
      name: `showcase-${entry.section.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: entry.section,
      summary: "Core features that belong to no pack.",
      blocks: [],
      items: [],
    };
    showcase.set(entry.section, section);
    sections.push(section);
  }
  section.items.push(await build(entry.title, entry.scene));
}
for (const pack of registry.packs()) {
  const m = pack.manifest;
  sections.push({
    name: m.name,
    title: m.title,
    summary: m.summary,
    blocks: m.blocks.map((b) => ({ name: b.name, syntax: b.syntax, summary: b.summary })),
    items: await Promise.all(m.examples.map((e) => build(e.title, e.scene))),
  });
}

mkdirSync(new URL("../build/preview/", import.meta.url), { recursive: true });
writeFileSync(new URL("../build/preview/gallery.json", import.meta.url), JSON.stringify(sections));
const items = sections.flatMap((s) => s.items);
const failed = items.filter((i) => i.error);
console.error(
  `gallery-data: ${sections.length} sections, ${items.length} items, ${failed.length} errors, ` +
    `${items.filter((i) => i.issues.length).length} with issues`,
);
for (const i of failed) console.error(`  ${i.title}: ${i.error}`);
