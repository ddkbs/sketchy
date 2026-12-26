import { isTheme, mannerOf, THEMES, type Manner, type ThemeColors } from "../../src/core/theme.js";
import { useMetrics } from "../../src/style/metrics.js";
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
/** How the theme in use draws. */
export let MANNER: Manner = "rough";
/** The pen a step marks with when the scene names no color. */
export let MARK_DEFAULT = THEMES.paper.highlight;
/** Squared paper of the theme, if it has any. */
export let SQUARES: ThemeColors["squares"] = undefined;

const listeners: (() => void)[] = [];

/** Runs `refresh` now and whenever the theme changes (for color tables built from the pens). */
export function onTheme(refresh: () => void): void {
  listeners.push(refresh);
  refresh();
}

/** The theme whose pens are in the hand right now. */
let current: string | undefined;

/**
 * Takes up the pens, the manner and the font of a theme. Several drawings can
 * share a page, so every repaint starts with its own; unknown names fall back
 * to paper.
 */
export function usePens(name: string | undefined): void {
  const theme = name && isTheme(name) ? name : "paper";
  useMetrics(theme);
  if (theme === current) return;
  current = theme;
  const t = THEMES[theme];
  MANNER = mannerOf(theme);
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
  MARK_DEFAULT = MANNER === "clay" ? (t as ThemeColors).ui.accent : HIGHLIGHT;
  Object.assign(WIRE, MANNER === "clay" ? CLAY_WIRE : ROUGH_WIRE);
  for (const refresh of listeners) refresh();
}

/** Switches paper and pens before a scene is drawn, for the page around it too. */
export function applyTheme(name: string | undefined): void {
  // The colors of a theme may have been changed by the page, so read them again.
  current = undefined;
  usePens(name);
  if (typeof document !== "undefined") {
    const root = document.documentElement.style;
    root.setProperty("--ink", INK);
    root.setProperty("--ink-soft", INK_SOFT);
    root.setProperty("--paper", PAPER);
    root.setProperty("--line", GRID);
  }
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

const ROUGH_WIRE: Record<WireColor, string> = {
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

/** On an almost black page a black wire has to be grey to be seen. */
const CLAY_WIRE: Record<WireColor, string> = {
  red: "#ff5a52",
  black: "#6a6a76",
  blue: "#3b82ff",
  green: "#3fc79c",
  yellow: "#ffcb2b",
  orange: "#ff9a2e",
  purple: "#8f5bff",
  gray: "#9a9aa4",
  white: "#e9ecef",
};

export const WIRE: Record<WireColor, string> = { ...ROUGH_WIRE };

export function toneStroke(tone: Tone | undefined): string {
  return tone === "muted" ? MUTED : INK;
}

export function toneText(tone: Tone | undefined): string {
  return tone === "muted" ? INK_SOFT : INK;
}

export function toneFill(tone: Tone | undefined): string {
  return tone === "accent" ? MARKER : CARD;
}
