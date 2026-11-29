import type { FigureBlock } from "../../core/index.js";
import { FIG_FONT, measure, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, FigureState, Primitive } from "../../figures/types.js";

/**
 * A parts-and-tools card for a build or repair: the tools on one row, then
 * each part with its count, ticked off from the step that uses it.
 *
 *   kit k : Hang a shelf
 *   tools drill, spirit level, pencil
 *   1 x shelf board
 *   4 x screw 4x40 @2 ~ stainless
 *   - wall plugs @2
 */

export type Part = {
  /** The count as written ("4", "1/2", "2.5"); nothing for "- glue". */
  qty?: string;
  unit?: string;
  name: string;
  /** The stage (step) that uses it; ticked from then on. */
  at?: number;
  note?: string;
};

export type Tool = { name: string; at?: number };

export type KitData = { tools: Tool[]; parts: Part[] };

const UNITS = new Set([
  "m",
  "cm",
  "mm",
  "kg",
  "g",
  "l",
  "ml",
  "pcs",
  "pc",
  "pack",
  "packs",
  "box",
  "boxes",
  "sheet",
  "sheets",
  "roll",
  "rolls",
  "tube",
  "tubes",
  "pair",
  "pairs",
  "set",
  "sets",
]);

/** "4", "1/2", "2,5" → the word itself when it is a count. */
const isCount = (word: string) => /^(\d+([.,]\d+)?|\d+\/\d+)$/.test(word);

/** "drill@2" or "drill @2" → a tool with its step. */
function toolOf(text: string): Tool | undefined {
  const at = /\s*@(\d+)\s*$/.exec(text);
  const name = (at ? text.slice(0, at.index) : text).trim();
  if (!name) return undefined;
  return at ? { name, at: Number(at[1]) } : { name };
}

export const kitBlock: FigureBlock<KitData> = {
  keyword: "kit",
  followsSteps: true,
  create(args, { fail }) {
    if (args.trim()) return fail("expected: kit <id> [: title]");
    return { tools: [], parts: [] };
  },
  line(data, raw, { fail }) {
    const line = raw.trim();
    if (!line || /^step\s/.test(line)) return false;
    const tools = /^tools?\s*:?\s+(.+)$/i.exec(line);
    if (tools) {
      for (const entry of tools[1]!.split(",")) {
        const tool = toolOf(entry);
        if (tool) data.tools.push(tool);
      }
      return true;
    }
    // "- 4 screws" or "4 screws": a list line; anything shaped like another scene line ends the card.
    const text = line.replace(/^[-*•]\s*/, "");
    if (text === line && !/^\d/.test(text) && !/@\d+/.test(text) && /^[a-z]+\s+\S+/.test(text))
      return false;
    const [main, note] = text.split(/\s~\s?/, 2) as [string, string | undefined];
    const at = /\s@(\d+)\s*$/.exec(main);
    const words = (at ? main.slice(0, at.index) : main).trim().split(/\s+/);
    const part: Part = { name: "" };
    if (words.length > 1 && isCount(words[0]!)) {
      part.qty = words.shift()!.replace(",", ".");
      if (words.length > 1 && /^[x×]$/i.test(words[0]!)) words.shift();
      if (words.length > 1 && UNITS.has(words[0]!.toLowerCase())) part.unit = words.shift();
    }
    part.name = words.join(" ");
    if (!part.name) return fail("expected a part: [- ]<qty> [x] <name> [@<step>] [~ note]");
    if (at) part.at = Number(at[1]);
    if (note?.trim()) part.note = note.trim();
    data.parts.push(part);
    return true;
  },
  parts: (data) => [
    ...(data.tools.length ? ["tools"] : []),
    ...data.parts.map((_, i) => String(i + 1)),
  ],
  checkState: (_data, value) => (/^\d+$/.test(value.trim()) ? [] : ["set a step number, like =2"]),
  validate(data) {
    if (!data.parts.length && !data.tools.length) return ["a kit needs at least one part or tool"];
    return [];
  },
  layout: (id, data, title, state) => layoutKit(id, data, title, state),
};

const ROW = 30;
const PAD = 16;
const BOX = 13;
const CHIP = 24;
const GAP = 6;

function layoutKit(
  id: string,
  data: KitData,
  title: string | undefined,
  state: FigureState,
): FigureLayout {
  const stage = /^\d+$/.test(state[id] ?? "") ? Number(state[id]) : undefined;
  const size = FIG_FONT.label;
  const rows = data.parts.map((part) => ({
    amount: part.qty === undefined ? "" : `${part.qty}${part.unit ? ` ${part.unit}` : " ×"}`,
    part,
  }));
  const amountWidth = Math.max(0, ...rows.map((r) => measure(r.amount, size)));
  const nameWidth = Math.max(
    0,
    ...rows.map(
      (r) =>
        measure(r.part.name, size) + (r.part.note ? measure(r.part.note, FIG_FONT.small) + 10 : 0),
    ),
  );
  const chipWidth = (tool: Tool) => measure(tool.name, size) + 22;
  const widest = Math.max(0, ...data.tools.map(chipWidth));
  const width = Math.max(
    PAD * 2 + BOX + 12 + amountWidth + (amountWidth ? 10 : 0) + nameWidth,
    PAD * 2 + widest,
    data.tools.length ? 240 : 160,
  );
  const prims: Primitive[] = [
    { t: "rect", x: 0, y: 0, w: width, h: 0, fill: "card", radius: 8, move: `${id}~card` },
  ];
  let y = 10;
  if (data.tools.length) {
    const key = `${id}[tools]`;
    prims.push({
      t: "text",
      x: PAD,
      y,
      text: "Tools",
      size: FIG_FONT.small,
      baseline: "top",
      color: "soft",
      key,
      move: `${id}~toolsHead`,
    });
    y += 22;
    let x = PAD;
    data.tools.forEach((tool, i) => {
      const w = chipWidth(tool);
      if (x > PAD && x + w > width - PAD) {
        x = PAD;
        y += CHIP + GAP;
      }
      const done = stage !== undefined && tool.at !== undefined && tool.at <= stage;
      const move = `${id}~tool${i}`;
      prims.push(
        { t: "rect", x, y, w, h: CHIP, radius: CHIP / 2, key, move },
        {
          t: "text",
          x: x + w / 2,
          y: y + CHIP / 2,
          text: tool.name,
          size,
          anchor: "middle",
          baseline: "middle",
          color: done ? "muted" : "ink",
          key,
          move,
        },
      );
      x += w + GAP;
    });
    y += CHIP + 12;
  } else y = 12;
  rows.forEach(({ amount, part }, i) => {
    const cy = y + i * ROW + ROW / 2;
    const key = `${id}[${i + 1}]`;
    const done = stage !== undefined && part.at !== undefined && part.at <= stage;
    const color = done ? "muted" : "ink";
    const move = `${id}~${i}`;
    prims.push({ t: "rect", x: PAD, y: cy - BOX / 2, w: BOX, h: BOX, radius: 2, key, move });
    if (done)
      prims.push({
        t: "poly",
        points: [
          [PAD + 2.5, cy],
          [PAD + 5.5, cy + 4],
          [PAD + BOX + 2, cy - 7],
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
        y: cy,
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
    prims.push({
      t: "text",
      x,
      y: cy,
      text: part.name,
      size,
      baseline: "middle",
      color,
      key,
      move,
    });
    if (part.note)
      prims.push({
        t: "text",
        x: x + measure(part.name, size) + 10,
        y: cy,
        text: part.note,
        size: FIG_FONT.small,
        baseline: "middle",
        color: "soft",
        key,
        move,
      });
  });
  const height = y + rows.length * ROW + 10;
  (prims[0] as { h: number }).h = height;
  const titleOut: Primitive[] = [];
  const titleHeight = titlePrims(title, width, titleOut);
  const titleWidth = title ? measure(title, FIG_FONT.title) : 0;
  return {
    width: Math.ceil(Math.max(width, titleWidth)),
    height: Math.ceil(height + titleHeight),
    prims: [...titleOut, ...shift(prims, 0, titleHeight)],
  };
}
