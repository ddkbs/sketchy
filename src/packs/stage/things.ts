import { FIG_FONT, bounds } from "../../figures/common.js";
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
  /** Its lines as solid shapes, where those in `draw` are meant for a pen. */
  solid?(props: ThingProps): ThingPiece[];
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

/** A thing's lines in the manner of the scene. */
export function piecesOf(thing: Thing, props: ThingProps): ThingPiece[] {
  return (FIG_FONT.art === "solid" ? thing.solid : undefined)?.(props) ?? thing.draw(props);
}

const measured = new Map<string, Box>();

/** The box a thing's drawing fills at rest, in its own units. */
export function thingBox(thing: Thing, props: ThingProps = {}): Box {
  const key = `${FIG_FONT.art}:${thing.name}:${JSON.stringify(props)}`;
  let box = measured.get(key);
  if (!box) {
    const lines = piecesOf(thing, props).flatMap((p) => (typeof p === "string" ? [p] : p.lines));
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

/** Point lists for the draw syntax, rounded to one decimal. */
export const pts = (points: [number, number][]): string =>
  points.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).join(" ");

/** Points along an ellipse from one angle to another (radians, y down, 0 = right). */
export function ellipseArc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  n = 14,
): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)] as [number, number];
  });
}

/**
 * The part of a bowl-shaped outline (a lower half ellipse below `rimY`) that
 * lies below `level`: the shape of what fills it.
 */
export function bowlFill(
  rx: number,
  rimY: number,
  depth: number,
  fill: number,
): [number, number][] {
  const level = rimY + depth * (1 - Math.max(0, Math.min(1, fill)));
  const below = ellipseArc(0, rimY, rx, depth, 0, Math.PI, 24).filter(([, y]) => y >= level);
  if (below.length < 2) return [];
  // Where the level line meets the outline on both sides.
  const half = rx * Math.sqrt(Math.max(0, 1 - ((level - rimY) / depth) ** 2));
  return [[half, level], ...below, [-half, level]];
}

/** Long side of the general objects, in centimetres. */
const OBJECT_SIZES: Record<string, number> = {
  person: 170,
  tree: 400,
  cloud: 200,
  house: 700,
  car: 420,
  bike: 170,
  gear: 20,
  sun: 120,
  bulb: 12,
  battery: 6,
  laptop: 34,
  phone: 15,
  server: 60,
  book: 24,
  heart: 20,
  drop: 6,
  flame: 14,
  mountain: 900,
  flask: 20,
  rocket: 300,
  lock: 8,
  key: 7,
};

// The objects of free drawings stand on stages too, at about their real size.
for (const name of Object.keys(OBJECTS)) {
  const size = OBJECT_SIZES[name] ?? 30;
  defineThing({
    name,
    summary: `a ${name}`,
    draw: () => [`object ${name} 0,0 ${size}`],
  });
}
