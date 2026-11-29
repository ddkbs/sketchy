import { bounds } from "../../figures/common.js";
import type { Fx } from "../../figures/types.js";
import { drawLinesAt } from "../general/draw.js";
import { OBJECTS } from "../general/objects.js";

/**
 * Things that stand on a stage: a pot, an egg, a person. Each one is drawn
 * from lines of the draw syntax in its own units (about centimetres, y down),
 * so a pot is bigger than an egg without anyone picking sizes. Its state
 * (how full, how hot, cracked or whole) changes the lines it draws.
 */

/** Props a step or line gave a thing, e.g. { fill: "0.6", color: "yellow", heat: "2" }. */
export type ThingProps = Record<string, string>;

/** Lines of the draw syntax; a group with `fx` keeps moving (flames flicker). */
export type ThingPiece = string | { lines: string[]; fx: Fx };

export type Box = { x: number; y: number; w: number; h: number };

export type Thing = {
  name: string;
  /** Other words for it, e.g. "saucepan" for pot. */
  aliases?: string[];
  /** What it is, for the docs. */
  summary: string;
  /** Props it reads beyond the common ones, with a few words each, for the docs. */
  props?: Record<string, string>;
  /** Its lines for these props, in thing units. */
  draw(props: ThingProps): ThingPiece[];
  /** Where things put "in" it sit; their bottoms rest on its lower edge. */
  inside?: Box;
  /** Height of the surface things put "on" it stand on; the top of its drawing otherwise. */
  top?: number;
  /** Where steam and smoke leave it: the middle of its opening and its width. */
  opening?: { x: number; y: number; w: number };
};

const THINGS = new Map<string, Thing>();
const ALIASES = new Map<string, string>();

/** Adds a thing every stage can use; packs call this when they load. */
export function defineThing(thing: Thing): void {
  THINGS.set(thing.name, thing);
  for (const alias of thing.aliases ?? []) ALIASES.set(alias, thing.name);
}

/** The thing a stage line names, by name or alias. */
export function findThing(name: string): Thing | undefined {
  return THINGS.get(name) ?? THINGS.get(ALIASES.get(name) ?? "");
}

export function thingNames(): string[] {
  return [...THINGS.keys()].sort();
}

export function allThings(): Thing[] {
  return [...THINGS.values()];
}

const measured = new Map<string, Box>();

/** The box a thing's drawing fills at rest, in its own units. */
export function thingBox(thing: Thing, props: ThingProps = {}): Box {
  const key = `${thing.name}:${JSON.stringify(props)}`;
  let box = measured.get(key);
  if (!box) {
    const lines = thing.draw(props).flatMap((p) => (typeof p === "string" ? [p] : p.lines));
    box = bounds(drawLinesAt(lines, { x: 0, y: 0, k: 1 }));
    measured.set(key, box);
  }
  return box;
}

/** A number prop, e.g. fill=60% or fill=0.6 → 0.6; heat=2 → 2. */
export function numberProp(props: ThingProps, name: string, fallback = 0): number {
  const raw = props[name];
  if (raw === undefined) return fallback;
  const percent = raw.endsWith("%");
  const value = Number(percent ? raw.slice(0, -1) : raw);
  if (!Number.isFinite(value)) return fallback;
  return percent ? value / 100 : value;
}
