import { useSyncExternalStore } from "react";
import { THEMES, type ThemeName } from "../../../src/core/theme";

/** A tiny observable value, shared by every component that draws. */
function store<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      if (next === value) return;
      value = next;
      for (const l of listeners) l();
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

const use = <T,>(s: ReturnType<typeof store<T>>) => useSyncExternalStore(s.subscribe, s.get, s.get);

/**
 * The page's seed: every rough line on the page is drawn with it, so "redraw" re-sketches
 * the whole page at once, a little differently each time.
 */
const seed = store(1 + Math.floor(Math.random() * 9000));
export const useSeed = () => use(seed);
export const redraw = () => seed.set(seed.get() + 1);

/** The page wears the same four papers as the drawings. */
export const PAGE_THEMES = ["paper", "whiteboard", "blueprint", "chalk"] as const satisfies ThemeName[];
export type PageTheme = (typeof PAGE_THEMES)[number];

const theme = store<PageTheme>("paper");
export const usePageTheme = () => use(theme);

export function setPageTheme(name: PageTheme): void {
  const t = THEMES[name];
  const root = document.documentElement;
  const vars: Record<string, string> = {
    "--background": t.paper,
    "--foreground": t.ink,
    "--muted-foreground": t.soft,
    "--faint": t.muted,
    "--grid": t.grid,
    "--card": t.card,
    "--marker": t.marker,
    "--note": t.annotation,
    "--accent": t.highlight,
    "--border": `color-mix(in oklch, ${t.ink} 16%, transparent)`,
    "--border-strong": `color-mix(in oklch, ${t.ink} 30%, transparent)`,
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.dataset.theme = name;
  root.style.colorScheme = t.ui.dark ? "dark" : "light";
  theme.set(name);
  redraw();
}

/** What the pencil is up to; the demo and the page tell it. */
export type Mood = "idle" | "thinking" | "drawing" | "proud" | "sleepy" | "broken";

const mood = store<Mood>("idle");
export const useMood = () => use(mood);
let back: ReturnType<typeof setTimeout> | undefined;

/** Sets the pencil's mood; with `ms` it falls back to idle afterwards. */
export function setMood(next: Mood, ms?: number): void {
  clearTimeout(back);
  mood.set(next);
  if (ms) back = setTimeout(() => mood.set("idle"), ms);
}
export const getMood = () => mood.get();
