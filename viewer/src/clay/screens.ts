/**
 * App screens in the clay manner: a phone on a black page is dark, and the
 * default style takes the surfaces and the accent of its surroundings.
 */
import type { UiPaint } from "../../../src/packs/ui/layout.js";
import type { Tokens } from "../ui-paint.js";

export function screen(d: UiPaint, byName: (name: string) => Tokens): Tokens {
  const base = byName(`${d.style}-dark`);
  if (d.style !== "clean") return base;
  return {
    ...base,
    font: "Geist, -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    bg: "#111114",
    surface: "#1c1c20",
    fill: "#26262b",
    text: "#f2f2f5",
    sub: "#a0a0a9",
    line: "#2a2a30",
    primary: "#5a9cff",
    onPrimary: "#08111f",
    on: "#3b82ff",
    frame: "#34343b",
    inverse: "#ececf2",
    onInverse: "#141417",
    card: 18,
    control: 14,
    pill: true,
  };
}
