import {
  CORE_VERSION,
  type FigureBlock,
  type KindCheck,
  type KindLayout,
  type Pack,
  type PackManifest,
} from "./pack.js";
import { closest } from "./suggest.js";
import { compareVersions } from "./version.js";

export class PackError extends Error {}

const NAME = /^[a-z][a-z0-9-]*$/;

/** Keywords the core itself understands; packs cannot take them. */
export const CORE_KEYWORDS = new Set([
  "title",
  "subtitle",
  "dir",
  "group",
  "label",
  "step",
  "image",
  "pack",
  "theme",
  "font",
  "help",
  "end",
]);

/**
 * Holds the installed packs and finds the block behind a scene keyword.
 * Keywords are unique across packs; `<pack>.<keyword>` always works too.
 */
export class PackRegistry {
  private readonly byName = new Map<string, Pack>();
  private readonly figures = new Map<string, { pack: string; block: FigureBlock }>();
  private readonly coreBlocks = new Map<string, FigureBlock>();
  private readonly kindLayouts = new Map<string, KindLayout>();
  private readonly kindChecks = new Map<string, KindCheck>();
  /** Keywords a pack documents but the core still parses itself. */
  private readonly documented = new Map<string, string>();

  register(pack: Pack): void {
    const m = pack.manifest;
    checkManifest(m);
    if (this.byName.has(m.name)) throw new PackError(`Pack "${m.name}" is already installed.`);
    if (compareVersions(m.minCore, CORE_VERSION) > 0)
      throw new PackError(
        `Pack "${m.name}" needs Sketchy core ${m.minCore} or newer; this is ${CORE_VERSION}.`,
      );
    for (const block of pack.figures ?? []) {
      if (CORE_KEYWORDS.has(block.keyword))
        throw new PackError(`Pack "${m.name}": "${block.keyword}" is a core keyword.`);
      const taken = this.figures.get(block.keyword) ?? this.documentedOwner(block.keyword);
      if (taken)
        throw new PackError(
          `Pack "${m.name}": block "${block.keyword}" is already provided by pack "${typeof taken === "string" ? taken : taken.pack}".`,
        );
    }
    for (const kind of Object.keys(pack.layouts ?? {}))
      if (this.kindLayouts.has(kind))
        throw new PackError(`Pack "${m.name}": figure kind "${kind}" already has a layout.`);
    this.byName.set(m.name, pack);
    for (const [kind, layout] of Object.entries(pack.layouts ?? {}))
      this.kindLayouts.set(kind, layout);
    for (const [kind, check] of Object.entries(pack.checks ?? {})) this.kindChecks.set(kind, check);
    for (const block of pack.figures ?? [])
      if (block.core && block.kind && !this.coreBlocks.has(block.kind))
        this.coreBlocks.set(block.kind, block);
    for (const block of pack.figures ?? [])
      this.figures.set(block.keyword, { pack: m.name, block });
    const own = new Set((pack.figures ?? []).map((b) => b.keyword));
    for (const doc of m.blocks) if (!own.has(doc.name)) this.documented.set(doc.name, m.name);
  }

  private documentedOwner(keyword: string): string | undefined {
    return this.documented.get(keyword);
  }

  /** The figure block for a keyword, plain (`process`) or qualified (`process.process`). */
  figure(keyword: string): { pack: string; block: FigureBlock } | undefined {
    const dot = keyword.indexOf(".");
    if (dot > 0) {
      const found = this.figures.get(keyword.slice(dot + 1));
      return found && found.pack === keyword.slice(0, dot) ? found : undefined;
    }
    return this.figures.get(keyword);
  }

  /** The block that parses the lines of a core figure kind, if a pack does. */
  coreBlock(kind: string): FigureBlock | undefined {
    return this.coreBlocks.get(kind);
  }

  /** The layout a pack registered for a core figure kind. */
  layoutFor(kind: string): KindLayout | undefined {
    return this.kindLayouts.get(kind);
  }

  checkFor(kind: string): KindCheck | undefined {
    return this.kindChecks.get(kind);
  }

  pack(name: string): Pack | undefined {
    return this.byName.get(name);
  }

  packs(): Pack[] {
    return [...this.byName.values()];
  }

  /** The pack that documents a keyword, built in or added. */
  ownerOf(keyword: string): string | undefined {
    return this.figures.get(keyword)?.pack ?? this.documented.get(keyword);
  }

  /** Every block keyword with its pack. */
  keywords(): Map<string, string> {
    const all = new Map(this.documented);
    for (const [k, v] of this.figures) all.set(k, v.pack);
    return all;
  }

  /** A "did you mean" hint for a word that looks like a misspelled block keyword. */
  suggest(word: string): { keyword: string; pack: string } | undefined {
    const all = this.keywords();
    if (all.has(word)) return undefined;
    const keyword = closest(word, all.keys());
    return keyword ? { keyword, pack: all.get(keyword)! } : undefined;
  }
}

function checkManifest(m: PackManifest): void {
  const where = `Pack "${m.name ?? "?"}"`;
  if (!m.name || !NAME.test(m.name))
    throw new PackError(`${where}: name must be lower-case letters, digits and dashes.`);
  for (const field of ["title", "version", "minCore", "summary", "docs"] as const)
    if (typeof m[field] !== "string" || !m[field])
      throw new PackError(`${where}: "${field}" is missing.`);
  if (!Array.isArray(m.blocks) || !m.blocks.length)
    throw new PackError(`${where}: list at least one block.`);
  for (const b of m.blocks)
    if (!b.name || !b.syntax || !b.summary)
      throw new PackError(`${where}: every block needs name, syntax and summary.`);
  if (!Array.isArray(m.examples) || !m.examples.length)
    throw new PackError(`${where}: add at least one example scene.`);
}
