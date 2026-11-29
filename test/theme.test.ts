import { describe, expect, it } from "vitest";
import { THEME_NAMES, THEMES, themeVars } from "../src/core/index.js";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe("theme tokens for the viewer controls", () => {
  it.each(THEME_NAMES)("%s reaches WCAG AA for every text pair", (name) => {
    const t = THEMES[name];
    const pairs: [string, string, string][] = [
      ["ink on paper", t.ink, t.paper],
      ["soft ink on paper", t.soft, t.paper],
      ["ink on surface", t.ink, t.ui.surface],
      ["soft ink on surface", t.soft, t.ui.surface],
      ["ink on hover", t.ink, t.ui.hover],
      ["accent on paper", t.ui.accent, t.paper],
      ["control on paper", t.ui.control, t.paper],
    ];
    for (const [what, fg, bg] of pairs) expect(contrast(fg, bg), what).toBeGreaterThanOrEqual(4.5);
  });

  it("hands the frame its colors and color scheme", () => {
    expect(themeVars("chalk")).toMatchObject({ "--surface": "#253229", "color-scheme": "dark" });
    expect(themeVars(undefined)["color-scheme"]).toBe("light");
  });
});
