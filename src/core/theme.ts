/**
 * Themes swap paper and pens, and may swap the manner of drawing. Every pack
 * draws with semantic inks, so each theme works for every pack.
 */

/**
 * How things are drawn: "rough" by hand (rough.js, handwriting), "clay" as
 * clean geometry on a quiet dark surface with a few glossy clay objects.
 */
export type Manner = "rough" | "clay";

export type ThemeColors = {
  manner?: Manner;
  ink: string;
  soft: string;
  muted: string;
  paper: string;
  card: string;
  groupFill: string;
  grid: string;
  marker: string;
  annotation: string;
  highlight: string;
  /** Pen color a step lights an element up with: the element's own lines glow in it. */
  glow: string;
  /**
   * Squared paper under the drawing: a faint line every `cell` pixels and a
   * slightly stronger one every `major` cells, in `line` at `opacity`.
   */
  squares?: { line: string; cell: number; major: number; opacity: number };
  /** Viewer controls (buttons, panels, tooltips) on this paper; all text pairs reach WCAG AA. */
  ui: {
    surface: string;
    hover: string;
    /** Step count, current step dot and other small accents. */
    accent: string;
    /** Sliders and focus rings. */
    control: string;
    dark: boolean;
  };
};

export const THEMES = {
  paper: {
    ink: "#1d1d1f",
    soft: "#5c5f66",
    muted: "#9a9ea6",
    paper: "#fffdf7",
    card: "#ffffff",
    groupFill: "#f5f2ea",
    grid: "#e8e3d8",
    marker: "#ffe58a",
    annotation: "#1a5fb4",
    highlight: "#e8452c",
    glow: "#2f9e44",
    ui: {
      surface: "#ffffff",
      hover: "#fff4c2",
      accent: "#c4321b",
      control: "#1a5fb4",
      dark: false,
    },
  },
  whiteboard: {
    ink: "#1b2a4a",
    soft: "#4a5878",
    muted: "#98a2b8",
    paper: "#ffffff",
    card: "#ffffff",
    groupFill: "#f1f4fa",
    grid: "#e3e8f2",
    marker: "#b8f2c8",
    annotation: "#d6336c",
    highlight: "#e03131",
    glow: "#2b8a3e",
    ui: {
      surface: "#ffffff",
      hover: "#e6f7ea",
      accent: "#c92a2a",
      control: "#1a5fb4",
      dark: false,
    },
  },
  blueprint: {
    ink: "#f1f6ff",
    soft: "#c3d6f5",
    muted: "#7f9cc9",
    paper: "#1d4e89",
    card: "#22599a",
    groupFill: "#1a4679",
    grid: "#3a6aa6",
    marker: "#4f86c6",
    annotation: "#ffe066",
    highlight: "#ffa94d",
    glow: "#8ce99a",
    squares: { line: "#cfe2ff", cell: 16, major: 5, opacity: 0.16 },
    ui: { surface: "#163f70", hover: "#2a62a6", accent: "#ffd166", control: "#ffe066", dark: true },
  },
  chalk: {
    ink: "#f4f4ef",
    soft: "#cfd6cc",
    muted: "#8d9a8a",
    paper: "#2f3e34",
    card: "#34463a",
    groupFill: "#2a382f",
    grid: "#4a5c4f",
    marker: "#7a8f3c",
    annotation: "#a5d8ff",
    highlight: "#ff8787",
    glow: "#b2f2bb",
    ui: { surface: "#253229", hover: "#3f5245", accent: "#ffa8a8", control: "#a5d8ff", dark: true },
  },
  /** Meant for an almost black page: the drawing itself has no background. */
  clay: {
    manner: "clay",
    ink: "#f2f2f5",
    soft: "#a0a0a9",
    muted: "#6e6e78",
    paper: "#0a0a0c",
    card: "#1c1c20",
    groupFill: "#121215",
    grid: "#232329",
    marker: "#3b82ff",
    annotation: "#8fc2ff",
    highlight: "#ff6a4d",
    glow: "#5fddb4",
    ui: {
      surface: "#1a1a1e",
      hover: "#2a2a30",
      accent: "#0a84ff",
      control: "#0a84ff",
      dark: true,
    },
  },
} satisfies Record<string, ThemeColors>;

export type ThemeName = keyof typeof THEMES;

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

export function isTheme(name: string): name is ThemeName {
  return name in THEMES;
}

export function mannerOf(theme: string | undefined): Manner {
  const t: ThemeColors | undefined = theme && isTheme(theme) ? THEMES[theme] : undefined;
  return t?.manner ?? "rough";
}

/**
 * CSS custom properties for a drawing's frame, so the viewer's controls
 * (step navigation, toolbar, download panel, sliders, tooltips) follow the paper.
 */
export function themeVars(name: string | undefined): Record<string, string> {
  const t: ThemeColors = THEMES[name && isTheme(name) ? name : "paper"];
  return {
    "--ink": t.ink,
    "--ink-soft": t.soft,
    "--paper": t.paper,
    "--line": t.grid,
    "--surface": t.ui.surface,
    "--surface-hover": t.ui.hover,
    "--accent": t.ui.accent,
    "--control": t.ui.control,
    "--shadow": t.ui.dark ? "rgba(0, 0, 0, 0.35)" : "rgba(0, 0, 0, 0.12)",
    "color-scheme": t.ui.dark ? "dark" : "light",
  };
}
