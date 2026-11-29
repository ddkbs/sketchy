/**
 * Lettering for a scene. The layout measures text with roomy per-character
 * estimates, so every font here keeps to normal widths (no monospace).
 */
export const FONTS = {
  /** Loose handwriting, the classic Sketchy look. */
  hand: { family: "Kalam", fallback: '"Comic Sans MS", cursive' },
  /** A rounded sans that reads seriously, for work topics, reports and slides. */
  rounded: { family: "Nunito", fallback: "system-ui, Helvetica, Arial, sans-serif" },
} as const;

export type FontName = keyof typeof FONTS;

export const FONT_NAMES = Object.keys(FONTS) as FontName[];

export function isFont(name: string): name is FontName {
  return name in FONTS;
}

/** The CSS font-family list for a font name; unknown names get the default. */
export function fontStack(name: string | undefined): string {
  const f = FONTS[name && isFont(name) ? name : "hand"];
  return `"${f.family}", ${f.fallback}`;
}
