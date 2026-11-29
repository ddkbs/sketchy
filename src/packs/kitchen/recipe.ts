import type { FigureBlock } from "../../core/index.js";
import { FIG_FONT, measure, shift, titlePrims } from "../../figures/common.js";
import type { Env } from "../../figures/expr.js";
import type { FigureLayout, FigureState, Primitive, Slider } from "../../figures/types.js";

/**
 * A recipe card: what goes in, scaled to the servings the reader picks, with
 * each ingredient ticked off from the step that uses it.
 *
 *   recipe r : Scrambled eggs
 *   serves 2
 *   4 eggs @2
 *   20 g butter @1
 *   1 pinch salt @3 ~ or to taste
 */

export type Ingredient = {
  qty?: number;
  unit?: string;
  name: string;
  /** The stage (step) that uses it; ticked from then on. */
  at?: number;
  note?: string;
};

export type RecipeData = {
  serves: number;
  items: Ingredient[];
  sliders: Slider[];
};

const UNITS = new Set([
  "g",
  "kg",
  "mg",
  "ml",
  "l",
  "cl",
  "dl",
  "tsp",
  "tbsp",
  "cup",
  "cups",
  "pinch",
  "pinches",
  "oz",
  "lb",
  "el",
  "tl",
  "prise",
  "stück",
  "piece",
  "pieces",
  "clove",
  "cloves",
  "slice",
  "slices",
  "can",
  "cans",
  "bunch",
]);

/** The servings slider; one name, so a step can set it too (servings=4). */
export const SERVINGS = "servings";

/** "1/2", "1,5", "2" → a number. */
function quantity(word: string): number | undefined {
  const frac = /^(\d+)\/(\d+)$/.exec(word);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const n = Number(word.replace(",", "."));
  return /^\d/.test(word) && Number.isFinite(n) ? n : undefined;
}

/** A quantity the way a cook writes it: ½, 1¼, 250, 1.5 kg stays 1.5. */
export function formatQty(n: number, unit?: string): string {
  const u = unit?.toLowerCase();
  if (u && ["g", "ml", "mg"].includes(u)) {
    const step = n >= 100 ? 10 : n >= 20 ? 5 : 1;
    return String(Math.max(step, Math.round(n / step) * step));
  }
  const quarters = Math.round(n * 4);
  const whole = Math.floor(quarters / 4);
  const part = ["", "¼", "½", "¾"][quarters % 4]!;
  if (!whole && !part) return "a little";
  return `${whole || ""}${part}` || "0";
}
