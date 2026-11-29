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

export const recipeBlock: FigureBlock<RecipeData> = {
  keyword: "recipe",
  followsSteps: true,
  create(args, { fail }) {
    if (args.trim()) return fail("expected: recipe <id> [: title]");
    return {
      serves: 0,
      items: [],
      sliders: [],
    };
  },
  line(data, raw, { fail }) {
    const line = raw.trim();
    if (!line || /^step\s/.test(line)) return false;
    const serves = /^(?:serves|servings|portions?)\s+(\d+)$/i.exec(line);
    if (serves) {
      data.serves = Number(serves[1]);
      data.sliders = [
        {
          name: SERVINGS,
          min: 1,
          max: Math.max(12, data.serves * 3),
          value: data.serves,
          step: 1,
        },
      ];
      return true;
    }
    // "- 4 eggs" or "4 eggs": a list line; anything shaped like another scene line ends the card.
    const text = line.replace(/^[-*•]\s*/, "");
    if (text === line && !/^\d/.test(text) && !/@\d+/.test(text) && /^[a-z]+\s+\S+/.test(text))
      return false;
    const [main, note] = text.split(/\s~\s?/, 2) as [string, string | undefined];
    const at = /\s@(\d+)\s*$/.exec(main);
    const words = (at ? main.slice(0, at.index) : main).trim().split(/\s+/);
    const item: Ingredient = { name: "" };
    const qty = words.length > 1 ? quantity(words[0]!) : undefined;
    if (qty !== undefined) {
      item.qty = qty;
      words.shift();
      if (words.length > 1 && UNITS.has(words[0]!.toLowerCase().replace(/\.$/, "")))
        item.unit = words.shift();
    }
    item.name = words.join(" ");
    if (!item.name)
      return fail("expected an ingredient: [- ]<amount> [unit] <name> [@<step>] [~ note]");
    if (at) item.at = Number(at[1]);
    if (note?.trim()) item.note = note.trim();
    data.items.push(item);
    return true;
  },
  parts: (data) => data.items.map((_, i) => String(i + 1)),
  checkState: (_data, value) => (/^\d+$/.test(value.trim()) ? [] : ["set a step number, like =2"]),
  validate(data) {
    if (!data.items.length) return ["a recipe needs at least one ingredient"];
    return [];
  },
  layout: (id, data, title, state, live) => layoutRecipe(id, data, title, state, live),
};

const ROW = 30;
const PAD = 16;
const BOX = 13;

function layoutRecipe(
  id: string,
  data: RecipeData,
  title: string | undefined,
  state: FigureState,
  live?: Env,
): FigureLayout {
  const stage = /^\d+$/.test(state[id] ?? "") ? Number(state[id]) : undefined;
  const assigned = Number(state[SERVINGS]);
  const servings =
    live?.[SERVINGS] ?? (Number.isFinite(assigned) && assigned > 0 ? assigned : data.serves);
  const factor = data.serves && servings ? servings / data.serves : 1;
  const size = FIG_FONT.label;
  const rows = data.items.map((item) => {
    const amount =
      item.qty === undefined
        ? ""
        : `${formatQty(item.qty * factor, item.unit)}${item.unit ? ` ${item.unit}` : ""}`;
    return { amount, item };
  });
  const amountWidth = Math.max(0, ...rows.map((r) => measure(r.amount, size)));
  const nameWidth = Math.max(
    ...rows.map(
      (r) =>
        measure(r.item.name, size) + (r.item.note ? measure(r.item.note, FIG_FONT.small) + 10 : 0),
    ),
  );
  const head = data.serves ? `Serves ${servings}` : "";
  const width = Math.max(
    PAD * 2 + BOX + 12 + amountWidth + (amountWidth ? 10 : 0) + nameWidth,
    measure(head, FIG_FONT.small) + PAD * 2,
    160,
  );
  const top = head ? 30 : 12;
  const height = top + rows.length * ROW + 10;
  const prims: Primitive[] = [
    { t: "rect", x: 0, y: 0, w: width, h: height, fill: "card", radius: 8, move: `${id}~card` },
  ];
  if (head)
    prims.push({
      t: "text",
      x: PAD,
      y: 10,
      text: head,
      size: FIG_FONT.small,
      baseline: "top",
      color: "soft",
      move: `${id}~serves`,
    });
  rows.forEach(({ amount, item }, i) => {
    const y = top + i * ROW + ROW / 2;
    const key = `${id}[${i + 1}]`;
    const done = stage !== undefined && item.at !== undefined && item.at <= stage;
    const color = done ? "muted" : "ink";
    const move = `${id}~${i}`;
    prims.push({ t: "rect", x: PAD, y: y - BOX / 2, w: BOX, h: BOX, radius: 2, key, move });
    if (done)
      prims.push({
        t: "poly",
        points: [
          [PAD + 2.5, y],
          [PAD + 5.5, y + 4],
          [PAD + BOX + 2, y - 7],
        ],
        stroke: "accent",
        width: 2.4,
        rough: 0.6,
        key,
        move: `${move}~tick`,
      });
    let x = PAD + BOX + 12;
    if (amount) {
      prims.push({
        t: "text",
        x: x + amountWidth,
        y,
        text: amount,
        size,
        anchor: "end",
        baseline: "middle",
        weight: 700,
        color,
        key,
        move,
      });
      x += amountWidth + 10;
    }
    prims.push({ t: "text", x, y, text: item.name, size, baseline: "middle", color, key, move });
    if (item.note)
      prims.push({
        t: "text",
        x: x + measure(item.name, size) + 10,
        y,
        text: item.note,
        size: FIG_FONT.small,
        baseline: "middle",
        color: "soft",
        key,
        move,
      });
  });
  const titleOut: Primitive[] = [];
  const titleHeight = titlePrims(title, width, titleOut);
  const titleWidth = title ? measure(title, FIG_FONT.title) : 0;
  return {
    width: Math.ceil(Math.max(width, titleWidth)),
    height: Math.ceil(height + titleHeight),
    prims: [...titleOut, ...shift(prims, 0, titleHeight)],
  };
}
