/**
 * Themes swap the paper and pens; the hand-drawn style stays. Every pack
 * draws with semantic inks, so each theme works for every pack.
 */
export type ThemeColors = {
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
  },
} satisfies Record<string, ThemeColors>;

export type ThemeName = keyof typeof THEMES;

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

export function isTheme(name: string): name is ThemeName {
  return name in THEMES;
}
