import { FIG_FONT, bounds, measure, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, FigureState, Fx, Primitive } from "../../figures/types.js";
import { drawLinesAt } from "../general/draw.js";
import type { Relation, StageData, StageItem } from "./parse.js";
import {
  findThing,
  numberProp,
  thingBox,
  type Box,
  type Thing,
  type ThingPiece,
} from "./things.js";

/**
 * Where things stand on a stage. Claude only says what is on, in, over or
 * next to what; this works out positions in thing units (about cm), then
 * one scale for the whole stage, so a pot stays bigger than an egg.
 */

/** Pixels the longer side of a stage gets at most. */
const MAX_WIDTH = 600;
const MAX_HEIGHT = 420;
/** Gap between things standing side by side, in units. */
const GAP = 6;
/** An icon thing's size, in units. */
const ICON_SIZE = 10;
/** How far a pouring thing leans by default. */
const POUR_DEGREES = -55;

type Live = Omit<StageItem, "from">;

/** The things on stage `stage` with their places and props; declaration order. */
export function stageAt(data: StageData, stage: number): Map<string, Live> {
  const out = new Map<string, Live>();
  for (const { from, ...item } of data.items)
    if (from <= stage) out.set(item.id, { ...item, props: { ...item.props } });
  const changes = data.changes.filter((c) => c.at <= stage).sort((a, b) => a.at - b.at);
  for (const c of changes) {
    const live = out.get(c.id);
    if (!live) continue;
    if (c.gone) {
      out.delete(c.id);
      continue;
    }
    if (c.rel !== undefined) {
      if (c.rel) live.rel = c.rel;
      else delete live.rel;
    }
    Object.assign(live.props, c.props);
    if (c.label) live.label = c.label;
    if (c.tone) live.tone = c.tone;
  }
  return out;
}

/** The highest stage any line mentions; at least 1. */
export function lastStage(data: StageData): number {
  return Math.max(1, ...data.items.map((i) => i.from), ...data.changes.map((c) => c.at));
}

/** The stage a figure state asks for; the finished stage when none is set. */
export function stageOf(data: StageData, value: string | undefined): number {
  return value !== undefined && /^\d+$/.test(value) ? Number(value) : lastStage(data);
}
