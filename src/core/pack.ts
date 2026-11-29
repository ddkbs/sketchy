/**
 * The pack interface. A pack bundles the building blocks of one subject
 * (circuits, processes, UI wireframes …): their names, how a scene line
 * becomes a block, how a block lays itself out, and the documentation the
 * model reads on demand. The core parses, lays out, connects, renders and
 * exports; packs only add blocks.
 *
 * Built-in packs may carry code (they live in this repository and are
 * tested). Packs added by users are declarative, see `declarative.ts`.
 */
import type { Env } from "../figures/expr.js";
import type { FigureLayout, FigureState, SceneFigure } from "../figures/types.js";

/** Version of the pack interface; packs name the lowest one they need. */
export const CORE_VERSION = "0.3.0";

/** One documented building block of a pack. */
export type BlockDoc = {
  /** The keyword that starts the block in a scene, e.g. "process". */
  name: string;
  /** One-line syntax, e.g. "process <id> [in <group>] [: title]". */
  syntax: string;
  /** What the block is for, in one sentence. */
  summary: string;
};

/** Layout rules a scene adopts when it names the pack with `pack <name>`. */
export type LayoutRules = {
  direction?: "right" | "down";
};

/** Everything the model and the docs learn about a pack, without running it. */
export type PackManifest = {
  /** Lower-case kebab name, used in `pack <name>`, `help <name>` and `<name>.<block>`. */
  name: string;
  title: string;
  version: string;
  /** Lowest CORE_VERSION the pack works with. */
  minCore: string;
  /** One line for the tool description and the pack list. */
  summary: string;
  blocks: BlockDoc[];
  layout?: LayoutRules;
  /** Longer help, shown by `help <name>`. Plain text, a few short paragraphs. */
  docs: string;
  /** Scenes that must render without issues; tests and the docs use them. */
  examples: { title: string; scene: string }[];
};

/** Parse-time context handed to a block. */
export type BlockContext = {
  fail: (why: string) => never;
};

/**
 * A block that draws its own figure. The scene line `<keyword> <id> [in
 * <group>] [: title]` opens it, the lines below fill it until a blank line.
 */
export type FigureBlock<Data = unknown> = {
  keyword: string;
  /**
   * `create` returns a core figure spec (a draw block, say) that the core
   * parses and lays out itself. Declarative packs use this, so their blocks
   * also work where the pack is not installed, like the viewer.
   */
  core?: boolean;
  /** For core blocks: the spec kind — its later lines go to this block. */
  kind?: string;
  /** Data for a fresh block; `args` is the header text between the id and `in`/`:`. */
  create(args: string, ctx: BlockContext): Data;
  /** Reads one content line; false when the line does not belong to the block. */
  line(data: Data, line: string, ctx: BlockContext): boolean;
  /**
   * Icon names the block draws (Lucide). The scene layout resolves them into
   * `data.iconData`, so the viewer, which has no icon sets, gets them along.
   */
  icons?(data: Data): string[];
  /** Names a step may highlight as <id>[<name>]; any name goes when this is missing. */
  parts?(data: Data): string[];
  /**
   * Steps that leave the block alone move it to their own number: step 3
   * shows stage 3. Unless any step sets the block itself.
   */
  followsSteps?: boolean;
  /** Problems with the value a step assigns to the block (`id=…`), for "Sketchy noticed". */
  checkState?(data: Data, value: string): string[];
  /** Checks a finished block; throws or returns problems for "Sketchy noticed". */
  validate?(data: Data): string[];
  /** Lays the block out in figure-local pixels. `state[id]` is its step state. */
  layout(
    id: string,
    data: Data,
    title: string | undefined,
    state: FigureState,
    live?: Env,
  ): FigureLayout;
};

/** Lays out a figure of a core kind (draw, map, molecule …) that the pack owns. */
export type KindLayout = (fig: SceneFigure, state: FigureState, live?: Env) => FigureLayout;

/** Problems in a figure at the start and after each step, for "Sketchy noticed". */
export type KindCheck = (
  fig: SceneFigure,
  states: { state: FigureState; when: string }[],
) => string[];

export type Pack = {
  manifest: PackManifest;
  figures?: FigureBlock<any>[];
  /** Layouts for the figure kinds this pack owns, by spec kind. */
  layouts?: Record<string, KindLayout>;
  checks?: Record<string, KindCheck>;
};
