/**
 * Typographic and spacing constants shared by the layout engine and the
 * viewer, so measured text and rendered text agree. Each manner of drawing
 * has its own; `useMetrics` picks them before a scene is laid out or drawn.
 */
import { mannerOf, type Manner } from "../core/theme.js";
import { GEIST_WIDTHS } from "./geist-widths.js";

export type Fonts = {
  title: number;
  subtitle: number;
  node: number;
  group: number;
  edge: number;
  label: number;
  caption: number;
  attribution: number;
};

/** Sizes inside figures (charts, templates, pack blocks). */
export type FigureFonts = {
  title: number;
  label: number;
  small: number;
  value: number;
  /** The narrowest room a level of a pyramid or funnel gives its name. */
  level: number;
  /** Things are drawn as pen lines, or as solid shapes for clay. */
  art: "lines" | "solid";
  /** Comparison tables: a ruled grid, or rows with hairlines between them. */
  table: "grid" | "rows";
  /** Plot numbers sit beside the zero axes, or along the left and bottom edge. */
  ticks: "axes" | "edges";
  /** Flowcharts: room between columns, the least width of a lane head, extra text size. */
  flow: { gap: number; head: number; text: number };
};

export type Spacing = {
  margin: number;
  nodePaddingX: number;
  nodePaddingY: number;
  nodeMinWidth: number;
  nodeMinHeight: number;
  nodeMaxTextWidth: number;
  iconSize: number;
  labelGap: number;
  labelSpacing: number;
  labelMaxTextWidth: number;
  groupPadding: number;
  groupHeader: number;
  /** Extra height of a cylinder node, for its lid or the object standing on it. */
  cylinderExtra: number;
  /** Height a person's figure takes above its name. */
  personHeight: number;
};

export type Metrics = {
  family: string;
  /** CSS font stack the viewer writes into the drawing. */
  stack: string;
  /** Estimated advance of one character, in em. */
  charWidth(ch: string): number;
  font: Fonts;
  spacing: Spacing;
  figure: FigureFonts;
};

const NARROW = new Set([..."il.,:;'|!`()[]{}/\\ "]);
const WIDE = new Set([..."mwMW@%&"]);

/** Kalam, estimated by kind of character and rounded up, so boxes err on the roomy side. */
function handwritingWidth(ch: string): number {
  if (NARROW.has(ch)) return 0.3;
  if (WIDE.has(ch)) return 0.82;
  if (/[A-Z]/.test(ch)) return 0.62;
  if (/[0-9]/.test(ch)) return 0.55;
  if (ch === "-" || ch === "_") return 0.45;
  return 0.52;
}

/** Geist, read from the font's own advances, with a little room for semibold. */
function geistWidth(ch: string): number {
  const code = ch.codePointAt(0)!;
  for (const [first, widths] of GEIST_WIDTHS) {
    const width = widths[code - first];
    if (width) return width / 970;
  }
  return 0.66;
}

const ROUGH: Metrics = {
  family: "Kalam",
  stack: 'Kalam, "Comic Sans MS", cursive',
  charWidth: handwritingWidth,
  font: {
    title: 30,
    subtitle: 18,
    node: 18,
    group: 17,
    edge: 15,
    label: 16,
    caption: 15,
    attribution: 11,
  },
  figure: {
    title: 18,
    label: 15,
    small: 12,
    value: 16,
    level: 70,
    art: "lines",
    table: "grid",
    ticks: "axes",
    flow: { gap: 64, head: 120, text: 0 },
  },
  spacing: {
    margin: 28,
    nodePaddingX: 18,
    nodePaddingY: 12,
    nodeMinWidth: 110,
    nodeMinHeight: 52,
    nodeMaxTextWidth: 200,
    iconSize: 26,
    labelGap: 46,
    labelSpacing: 8,
    labelMaxTextWidth: 190,
    groupPadding: 18,
    groupHeader: 34,
    cylinderExtra: 22,
    personHeight: 64,
  },
};

const CLAY: Metrics = {
  family: "Geist",
  stack: 'Geist, -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif',
  charWidth: geistWidth,
  font: {
    title: 22,
    subtitle: 14,
    node: 15,
    group: 13,
    edge: 12,
    label: 13,
    caption: 13,
    attribution: 11,
  },
  figure: {
    title: 16,
    label: 14,
    small: 12,
    value: 15,
    level: 90,
    art: "solid",
    table: "rows",
    ticks: "edges",
    flow: { gap: 40, head: 92, text: 1 },
  },
  spacing: {
    margin: 24,
    nodePaddingX: 20,
    nodePaddingY: 14,
    nodeMinWidth: 108,
    nodeMinHeight: 48,
    nodeMaxTextWidth: 190,
    iconSize: 22,
    labelGap: 44,
    labelSpacing: 8,
    labelMaxTextWidth: 180,
    groupPadding: 20,
    groupHeader: 40,
    cylinderExtra: 40,
    personHeight: 60,
  },
};

const METRICS: Record<Manner, Metrics> = { rough: ROUGH, clay: CLAY };

/** The metrics in use: those of the scene being laid out or drawn. */
export let FONT: Fonts = ROUGH.font;
export let SPACING: Spacing = ROUGH.spacing;
export let FONT_FAMILY = ROUGH.family;
export let FONT_STACK = ROUGH.stack;
export let charWidthEm = ROUGH.charWidth;
/** One object, so figure code may keep hold of it. */
export const FIG_FONT: FigureFonts = { ...ROUGH.figure };

export function useMetrics(theme: string | undefined): void {
  const m = METRICS[mannerOf(theme)];
  FONT = m.font;
  SPACING = m.spacing;
  FONT_FAMILY = m.family;
  FONT_STACK = m.stack;
  charWidthEm = m.charWidth;
  Object.assign(FIG_FONT, m.figure);
}
