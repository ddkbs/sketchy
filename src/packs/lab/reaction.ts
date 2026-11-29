import type { FigureBlock } from "../../core/index.js";
import { FIG_FONT, measure, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, FigureState, Primitive } from "../../figures/types.js";

/**
 * A chemical equation card: reactants, an arrow with its condition, products.
 * Steps reveal it left to right (stage 1 reactants, 2 arrow, 3 products).
 *
 *   reaction r : Burning hydrogen
 *   reactants 2 H2 + O2
 *   products 2 H2O
 *   condition heat
 *   type exothermic
 */

export type ReactionData = {
  reactants: string[];
  products: string[];
  condition?: string;
  type?: "exothermic" | "endothermic";
};

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const SUP: Record<string, string> = {
  ...Object.fromEntries([..."0123456789"].map((d, i) => [d, "⁰¹²³⁴⁵⁶⁷⁸⁹"[i]!])),
  "+": "⁺",
  "-": "⁻",
};

/** H2O → H₂O, Fe^3+ → Fe³⁺; digits after a dot or at the start stay normal. */
export function formula(text: string): string {
  return text
    .replace(
      /([A-Za-z)\]])(\d+)/g,
      (_, a: string, d: string) => a + [...d].map((c) => SUB[+c]).join(""),
    )
    .replace(/\^([0-9]*[+-]?)/g, (_, s: string) => [...s].map((c) => SUP[c]).join(""));
}

/** One term: "2 H2O" → "2 H₂O"; the coefficient keeps its size. */
export function term(text: string): string {
  const t = text.trim();
  const m = /^(\d+(?:[./]\d+)?)\s*(?=[A-Za-z(\[])(.*)$/.exec(t);
  return m ? `${m[1]} ${formula(m[2]!)}` : formula(t);
}

const split = (text: string) =>
  text
    .trim()
    .split(/\s*\+\s*(?=[\dA-Za-z(])/)
    .filter(Boolean);

const SIZE = 24;
const PAD = 22;
const GAP = 18;
const PARTS = ["reactants", "arrow", "products"];

export const reactionBlock: FigureBlock<ReactionData> = {
  keyword: "reaction",
  followsSteps: true,
  create(args, { fail }) {
    if (args.trim()) return fail("expected: reaction <id> [: title]");
    return { reactants: [], products: [] };
  },
  line(data, raw, { fail }) {
    const m = /^(reactants?|products?|condition|type)\s+(.+)$/i.exec(raw.trim());
    if (!m) return false;
    const key = m[1]!.toLowerCase();
    const value = m[2]!.trim();
    if (key.startsWith("reactant")) data.reactants = split(value);
    else if (key.startsWith("product")) data.products = split(value);
    else if (key === "condition") data.condition = value;
    else if (/^(exothermic|endothermic)$/i.test(value))
      data.type = value.toLowerCase() as "exothermic" | "endothermic";
    else return fail("type is exothermic or endothermic");
    return true;
  },
  parts: () => PARTS,
  checkState: (_data, value) => (/^\d+$/.test(value.trim()) ? [] : ["set a stage number, like =2"]),
  validate(data) {
    const out: string[] = [];
    if (!data.reactants.length) out.push("a reaction needs a line like: reactants 2 H2 + O2");
    if (!data.products.length) out.push("a reaction needs a line like: products 2 H2O");
    return out;
  },
  layout: (id, data, title, state, live) => layoutReaction(id, data, title, state, live),
};

function layoutReaction(
  id: string,
  data: ReactionData,
  title: string | undefined,
  state: FigureState,
  _live?: unknown,
): FigureLayout {
  const raw = state[id];
  // Without a stage the card shows everything.
  const stage = raw !== undefined && /^\d+$/.test(raw) ? Math.max(1, Number(raw)) : 3;
  const left = data.reactants.map(term).join(" + ");
  const right = data.products.map(term).join(" + ");
  const small = FIG_FONT.small + 1;
  const arrowLen = Math.max(76, data.condition ? measure(data.condition, small) + 28 : 0);
  const rw = measure(left, SIZE);
  const pw = measure(right, SIZE);
  const width = PAD * 2 + rw + GAP * 2 + arrowLen + pw;
  const height = data.condition || data.type ? 84 : 64;
  const mid = 34 + (data.condition || data.type ? 8 : 0);
  const prims: Primitive[] = [
    { t: "rect", x: 0, y: 0, w: width, h: height, fill: "card", radius: 8, move: `${id}~card` },
  ];
  const text = (t: string, x: number, y: number, part: string, extra: Partial<Primitive> = {}) =>
    prims.push({
      t: "text",
      x,
      y,
      text: t,
      size: SIZE,
      baseline: "middle",
      weight: 600,
      key: `${id}[${part}]`,
      move: `${id}~${part}`,
      ...extra,
    } as Primitive);
  text(left, PAD, mid, "reactants");
  const ax = PAD + rw + GAP;
  if (stage >= 2) {
    prims.push({
      t: "line",
      x1: ax,
      y1: mid,
      x2: ax + arrowLen,
      y2: mid,
      arrow: "end",
      width: 2.2,
      key: `${id}[arrow]`,
      move: `${id}~arrow`,
    });
    if (data.condition)
      prims.push({
        t: "text",
        x: ax + arrowLen / 2,
        y: mid - 8,
        text: data.condition,
        size: small,
        anchor: "middle",
        baseline: "bottom",
        color: "soft",
        key: `${id}[arrow]`,
        move: `${id}~condition`,
      });
    if (data.type)
      prims.push({
        t: "text",
        x: ax + arrowLen / 2,
        y: mid + 8,
        text: data.type,
        size: small,
        anchor: "middle",
        baseline: "top",
        color: data.type === "exothermic" ? "red" : "blue",
        key: `${id}[arrow]`,
        move: `${id}~type`,
      });
  }
  if (stage >= 3) text(right, ax + arrowLen + GAP, mid, "products");
  const titleOut: Primitive[] = [];
  const titleHeight = titlePrims(title, width, titleOut);
  const titleWidth = title ? measure(title, FIG_FONT.title) : 0;
  return {
    width: Math.ceil(Math.max(width, titleWidth)),
    height: Math.ceil(height + titleHeight),
    prims: [...titleOut, ...shift(prims, 0, titleHeight)],
  };
}
