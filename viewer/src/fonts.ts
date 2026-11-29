import kalam400 from "@fontsource/kalam/files/kalam-latin-400-normal.woff2?inline";
import kalam700 from "@fontsource/kalam/files/kalam-latin-700-normal.woff2?inline";
import kalam400Ext from "@fontsource/kalam/files/kalam-latin-ext-400-normal.woff2?inline";
import kalam700Ext from "@fontsource/kalam/files/kalam-latin-ext-700-normal.woff2?inline";
import patrick400 from "@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2?inline";
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff2?inline";
import inter700 from "@fontsource/inter/files/inter-latin-700-normal.woff2?inline";
import nunito400 from "@fontsource/nunito/files/nunito-latin-400-normal.woff2?inline";
import nunito700 from "@fontsource/nunito/files/nunito-latin-700-normal.woff2?inline";
import { FONTS, isFont, type FontName } from "../../src/core/font.js";

const LATIN =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2190-21FF, U+2212, U+2215";
const LATIN_EXT =
  "U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF";

/** Font files per font: [data URL, weight, unicode range]. Patrick Hand has no bold. */
const FILES: Record<FontName, [string, number, string][]> = {
  hand: [
    [kalam400, 400, LATIN],
    [kalam700, 700, LATIN],
    [kalam400Ext, 400, LATIN_EXT],
    [kalam700Ext, 700, LATIN_EXT],
  ],
  neat: [[patrick400, 400, LATIN]],
  clean: [
    [inter400, 400, LATIN],
    [inter700, 700, LATIN],
  ],
  rounded: [
    [nunito400, 400, LATIN],
    [nunito700, 700, LATIN],
  ],
};

/**
 * The fonts (all SIL OFL) are embedded as data URLs: the viewer runs
 * sandboxed without network access, and exported SVG/PNG files keep the
 * lettering. A drawing embeds only its own font.
 */
export function fontCss(name: string | undefined): string {
  const font: FontName = name && isFont(name) ? name : "hand";
  return FILES[font]
    .map(
      ([src, weight, range]) =>
        `@font-face{font-family:"${FONTS[font].family}";font-style:normal;font-weight:${weight};font-display:block;src:url(${src}) format("woff2");unicode-range:${range};}`,
    )
    .join("\n");
}

/** The default font, for pages that show any drawing. */
export const FONT_CSS = fontCss("hand");

/** Every font, for pages that host drawings in any font. */
export const ALL_FONT_CSS = (Object.keys(FILES) as FontName[]).map(fontCss).join("\n");
