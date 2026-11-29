/**
 * Packs that users add are plain JSON: a manifest plus symbols written in
 * Sketchy's own draw language. They cannot run code, so they are safe to
 * share and work wherever the core runs.
 *
 *   {
 *     "name": "lab", "title": "Lab glass", "version": "1.0.0", "minCore": "0.3.0",
 *     "summary": "beakers and flasks", "docs": "…",
 *     "symbols": {
 *       "beaker": { "summary": "A beaker", "size": "60x80",
 *                   "draw": ["line 10,5 10,75 50,75 50,5", "rect 12,40 36 33 fill=blue"] }
 *     },
 *     "examples": [{ "title": "Beaker", "scene": "beaker b : Water" }]
 *   }
 *
 * A symbol is used like any block: "beaker b1 [in <group>] [: title]"; draw
 * lines below it paint on top, so a scene can add labels and arrows.
 */
import { emptyDraw, parseDrawLine } from "../packs/general/draw.js";
import type { DrawSpec } from "../figures/types.js";
import { CORE_VERSION, type FigureBlock, type Pack, type PackManifest } from "./pack.js";
import { PackError } from "./registry.js";

export type SymbolDef = { summary: string; size?: string; draw: string[] };

export type DeclarativePack = Omit<PackManifest, "blocks" | "examples"> & {
  symbols: Record<string, SymbolDef>;
  examples: PackManifest["examples"];
};

const KEYWORD = /^[a-z][a-z0-9-]*$/;

/** Turns a JSON pack into a registrable pack; throws PackError with the first problem. */
export function packFromJson(json: unknown): Pack {
  if (!json || typeof json !== "object") throw new PackError("A pack must be a JSON object.");
  const d = json as DeclarativePack;
  const where = `Pack "${d.name ?? "?"}"`;
  if (!d.symbols || typeof d.symbols !== "object" || !Object.keys(d.symbols).length)
    throw new PackError(`${where}: add at least one symbol under "symbols".`);
  const figures: FigureBlock<DrawSpec>[] = [];
  for (const [keyword, sym] of Object.entries(d.symbols)) {
    if (!KEYWORD.test(keyword))
      throw new PackError(
        `${where}: symbol "${keyword}" must be lower-case letters, digits and dashes.`,
      );
    if (!Array.isArray(sym.draw) || !sym.draw.length || typeof sym.summary !== "string")
      throw new PackError(`${where}: symbol "${keyword}" needs a summary and draw lines.`);
    const size = (sym.size ?? "100x100").match(/^(\d+)x(\d+)$/);
    if (!size) throw new PackError(`${where}: symbol "${keyword}" size must look like 60x80.`);
    // Fail now, not when a scene uses the symbol.
    build(keyword, sym, Number(size[1]), Number(size[2]), where);
    figures.push({
      keyword,
      core: true,
      create: () => build(keyword, sym, Number(size[1]), Number(size[2]), where),
      line: (spec, line, { fail }) => parseDrawLine(spec, line, fail),
      // Never called: the block is a core draw figure once parsed.
      layout: () => ({ width: 0, height: 0, prims: [] }),
    });
  }
  const manifest: PackManifest = {
    name: d.name,
    title: d.title,
    version: d.version,
    minCore: d.minCore ?? CORE_VERSION,
    summary: d.summary,
    docs: d.docs,
    ...(d.layout ? { layout: d.layout } : {}),
    blocks: Object.entries(d.symbols).map(([name, s]) => ({
      name,
      syntax: `${name} <id> [in <group>] [: title]`,
      summary: s.summary,
    })),
    examples: d.examples,
  };
  return { manifest, figures };
}

function build(keyword: string, sym: SymbolDef, w: number, h: number, where: string): DrawSpec {
  const spec = emptyDraw(w, h);
  sym.draw.forEach((line, i) => {
    const ok = parseDrawLine(spec, line, (why) => {
      throw new PackError(`${where}: symbol "${keyword}", draw line ${i + 1} ("${line}"): ${why}`);
    });
    if (!ok)
      throw new PackError(
        `${where}: symbol "${keyword}", draw line ${i + 1} is no draw line: "${line}"`,
      );
  });
  return spec;
}

/** A starting point for `sketchy pack init <name>`. */
export function packTemplate(name: string): DeclarativePack {
  return {
    name,
    title: name.replace(
      /(^|-)(\w)/g,
      (_, dash: string, c: string) => (dash ? " " : "") + c.toUpperCase(),
    ),
    version: "0.1.0",
    minCore: CORE_VERSION,
    summary: `symbols for ${name}`,
    docs: `Each symbol is a block: "<symbol> <id> [: title]". Draw lines below it paint on top.`,
    symbols: {
      sign: {
        summary: "A round sign with a label",
        size: "80x80",
        draw: ["circle 40,40 34 color=accent width=3", "text 40,44 Hi size=18"],
      },
    },
    examples: [{ title: "Sign", scene: "sign s : A sign" }],
  };
}
