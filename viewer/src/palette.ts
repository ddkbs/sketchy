import { isTheme, THEMES, type ThemeColors } from "../../src/core/theme.js";
import type { MarkColor, Tone, WireColor } from "../../src/scene/types.js";

/**
 * The fixed Sketchy palette. Ink is black; the only accents are a marker
 * yellow for emphasis, annotation blue for callouts and a red pen that steps
 * light elements up with; a theme-tuned green and a few more pens on request.
 * Scenes cannot introduce other colors (wires aside).
 */
export let INK = THEMES.paper.ink;
export let INK_SOFT = THEMES.paper.soft;
export let MUTED = THEMES.paper.muted;
export let PAPER = THEMES.paper.paper;
export let CARD = THEMES.paper.card;
export let GROUP_FILL = THEMES.paper.groupFill;
export let GRID = THEMES.paper.grid;
export let MARKER = THEMES.paper.marker;
export let ANNOTATION = THEMES.paper.annotation;
export let HIGHLIGHT = THEMES.paper.highlight;
export let GLOW = THEMES.paper.glow;
/** Squared paper of the theme, if it has any. */
export let SQUARES: ThemeColors["squares"] = undefined;

const listeners: (() => void)[] = [];

/** Runs `refresh` now and whenever the theme changes (for color tables built from the pens). */
export function onTheme(refresh: () => void): void {
  listeners.push(refresh);
  refresh();
}

/** Switches paper and pens before a scene is drawn; unknown names fall back to paper. */
export function applyTheme(name: string | undefined): void {
  const t = THEMES[name && isTheme(name) ? name : "paper"];
  INK = t.ink;
  INK_SOFT = t.soft;
  MUTED = t.muted;
  PAPER = t.paper;
  CARD = t.card;
  GROUP_FILL = t.groupFill;
  GRID = t.grid;
  MARKER = t.marker;
  ANNOTATION = t.annotation;
  HIGHLIGHT = t.highlight;
  GLOW = t.glow;
  SQUARES = (t as ThemeColors).squares;
  MARK.red = HIGHLIGHT;
  MARK.blue = ANNOTATION;
  MARK.green = GLOW;
  if (typeof document !== "undefined") {
    const root = document.documentElement.style;
    root.setProperty("--ink", INK);
    root.setProperty("--ink-soft", INK_SOFT);
    root.setProperty("--paper", PAPER);
    root.setProperty("--line", GRID);
  }
  for (const refresh of listeners) refresh();
}

/** Pen colors a step may mark with; red is the default pen, yellow the highlighter. */
export const MARK: Record<MarkColor, string> = {
  red: HIGHLIGHT,
  blue: ANNOTATION,
  green: GLOW,
  orange: "#f76707",
  purple: "#9c36b5",
  yellow: "#f5c400",
};

export const WIRE: Record<WireColor, string> = {
  red: "#e03131",
  black: "#25262b",
  blue: "#1c7ed6",
  green: "#2f9e44",
  yellow: "#f0b400",
  orange: "#f76707",
  purple: "#9c36b5",
  gray: "#868e96",
  white: "#e9ecef",
};

export function toneStroke(tone: Tone | undefined): string {
  return tone === "muted" ? MUTED : INK;
}

export function toneText(tone: Tone | undefined): string {
  return tone === "muted" ? INK_SOFT : INK;
}

export function toneFill(tone: Tone | undefined): string {
  return tone === "accent" ? MARKER : CARD;
}
