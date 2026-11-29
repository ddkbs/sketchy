/**
 * Sketchy core: the scene format, layout primitives, connectors, the
 * hand-drawn renderer, themes, export and the pack registry. Packs plug
 * their blocks in here; the core never depends on a particular pack.
 */
import { PackRegistry } from "./registry.js";

export { CORE_VERSION } from "./pack.js";
export type {
  BlockContext,
  BlockDoc,
  FigureBlock,
  KindCheck,
  KindLayout,
  LayoutRules,
  Pack,
  PackManifest,
} from "./pack.js";
export { CORE_KEYWORDS, PackError, PackRegistry } from "./registry.js";

/** The registry every scene uses; `src/packs/index.ts` installs the built-in packs. */
export const registry = new PackRegistry();
export { helpText, packIndex } from "./help.js";
export { isTheme, THEME_NAMES, THEMES, type ThemeColors, type ThemeName } from "./theme.js";
export { packFromJson, packTemplate, type DeclarativePack, type SymbolDef } from "./declarative.js";
export { FONT_NAMES, FONTS, fontStack, isFont, type FontName } from "./font.js";
