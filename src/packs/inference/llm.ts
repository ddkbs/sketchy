import type { FigureBlock } from "../../core/index.js";
import { FIG_FONT, measure, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, FigureState, Primitive } from "../../figures/types.js";

/**
 * One generation step of a transformer, walked through in five stages:
 * tokens, embeddings, layers with attention, next-token odds, the chosen
 * token appended (and the KV cache that remembers the old ones).
 *
 *   llm m : How a model picks the next word
 *   prompt The cat sat on the
 *   next mat 0.62, floor 0.21, sofa 0.09
 *   layers 3
 *   kv
 */

export type Candidate = { text: string; p: number };

export type LlmData = {
  /** Tokens of the prompt; `group` joins the pieces of one word. */
  tokens: { text: string; group: number }[];
  candidates: Candidate[];
  /** Index of the chosen candidate. */
  chosen: number;
  layers: number;
  kv: boolean;
};

const MAX_TOKENS = 10;
const MAX_CANDIDATES = 6;
const MAX_LAYERS = 8;

/** Last stage of the walk; the overview shows all of them. */
export const LLM_STAGES = 5;

export const llmBlock: FigureBlock<LlmData> = {
  keyword: "llm",
  followsSteps: true,
  create(args, { fail }) {
    if (args.trim()) return fail("expected: llm <id> [: title]");
    return { tokens: [], candidates: [], chosen: 0, layers: 3, kv: false };
  },
  line(data, raw, { fail }) {
    const line = raw.trim();
    if (!line || /^step\s/.test(line)) return false;
    const [word, ...rest] = line.split(/\s+/);
    const body = rest.join(" ");
    switch (word!.toLowerCase()) {
      case "prompt": {
        if (!body) return fail("expected: prompt The cat sat on the");
        data.tokens = [];
        body.split(/\s+/).forEach((w, group) => {
          for (const piece of w.split("|").filter(Boolean))
            data.tokens.push({ text: piece, group });
        });
        return true;
      }
      case "next": {
        const found: Candidate[] = [];
        let chosen = -1;
        for (const part of body.split(",")) {
          const m = /^\s*(\S+?)\s+(\d*\.?\d+)(%?)\s*$/.exec(part);
          if (!m) return fail("expected: next mat 0.62, floor 0.21, sofa 0.09");
          let text = m[1]!;
          if (text.endsWith("!")) {
            text = text.slice(0, -1);
            if (chosen < 0) chosen = found.length;
          }
          const p = Number(m[2]) / (m[3] ? 100 : 1);
          found.push({ text, p });
        }
        data.candidates = found;
        data.chosen = Math.max(0, chosen);
        return true;
      }
      case "layers": {
        const n = Number(body);
        if (!Number.isInteger(n) || n < 1 || n > MAX_LAYERS)
          return fail(`expected: layers <1..${MAX_LAYERS}>`);
        data.layers = n;
        return true;
      }
      case "kv":
        if (body) return fail("expected: kv (alone on its line)");
        data.kv = true;
        return true;
      default:
        return false;
    }
  },
  parts: (data) => [
    "tokens",
    ...data.tokens.map((_, i) => `t${i + 1}`),
    "embed",
    "layers",
    "attention",
    "probs",
    "next",
    ...(data.kv ? ["kv"] : []),
  ],
  checkState: (_data, value) =>
    /^\d+$/.test(value.trim())
      ? []
      : [`set a stage number, like =2 (stages go up to ${LLM_STAGES})`],
  validate(data) {
    const issues: string[] = [];
    if (!data.tokens.length) issues.push("an llm block needs a prompt line");
    if (!data.candidates.length) issues.push("an llm block needs a next line");
    if (data.tokens.length > MAX_TOKENS) issues.push(`keep the prompt to ${MAX_TOKENS} tokens`);
    if (data.candidates.length > MAX_CANDIDATES)
      issues.push(`keep the candidates to ${MAX_CANDIDATES}`);
    const sum = data.candidates.reduce((s, c) => s + c.p, 0);
    if (sum > 1.01) issues.push(`the next-token probabilities add up to ${sum.toFixed(2)}, over 1`);
    return issues;
  },
  layout: (id, data, title, state) => layoutLlm(id, data, title, state),
};

/** Small deterministic numbers from text, so a token always gets the same vector. */
function seed(text: string): number {
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return h;
}

const GUTTER = 74;
const CHIP_H = 30;
const LAYER_H = 30;
const LAYER_GAP = 8;
const ARC_H = 56;
const ROW_H = 26;
const BAR_MAX = 80;
const CELL_W = 15;
const CELL_H = 13;
const EMBED_BARS = 5;

function layoutLlm(
  id: string,
  data: LlmData,
  title: string | undefined,
  state: FigureState,
): FigureLayout {
  const raw = state[id];
  const stage = raw !== undefined && /^\d+$/.test(raw.trim()) ? Number(raw) : LLM_STAGES;
  const at = (n: number) => stage >= n;
  const n = data.tokens.length;
  const chosen = data.candidates[data.chosen];
  const label = FIG_FONT.label;
  const small = FIG_FONT.small;

  const chipW = Math.max(
    44,
    Math.ceil(
      Math.max(
        ...data.tokens.map((t) => measure(t.text, label)),
        ...data.candidates.map((c) => measure(c.text, label)),
      ) + 16,
    ),
  );
  const colW = chipW + 8;
  const slots = n + 1;
  const cx = (i: number) => GUTTER + i * colW + colW / 2;

  // Rows from the top down: arcs, layers, embeddings, tokens.
  const stackTop = ARC_H;
  const stackH = data.layers * LAYER_H + (data.layers - 1) * LAYER_GAP;
  const stackBottom = stackTop + stackH;
  const embTop = stackBottom + 34;
  const embH = 34;
  const tokTop = embTop + embH + 26;
  const mainBottom = tokTop + CHIP_H + 12;
  const stackRight = GUTTER + n * colW - 6;

  const panelX = GUTTER + slots * colW + 30;
  const shown = data.candidates;
  const barX = panelX + chipW + 8;
  const panelW = chipW + 8 + BAR_MAX + 6 + 34;
  const panelBottom = stackTop + 24 + shown.length * ROW_H;
  const gridH = data.layers * (CELL_H + 2) - 2;
  const kvTop = Math.max(panelBottom + 28, mainBottom - gridH - 16);
  const kvBottom = data.kv ? kvTop + gridH + 20 : 0;

  const width = Math.ceil(Math.max(panelX + panelW, GUTTER + slots * colW));
  const height = Math.ceil(Math.max(mainBottom, kvBottom));

  const prims: Primitive[] = [];
  const caption = (text: string, y: number, key?: string, x = 0) =>
    prims.push({
      t: "text",
      x,
      y,
      text,
      size: small,
      baseline: "middle",
      color: "soft",
      key,
    });
  const chip = (i: number, text: string, key: string, move: string, accent = false) => {
    const x = cx(i) - chipW / 2;
    prims.push(
      {
        t: "rect",
        x,
        y: tokTop,
        w: chipW,
        h: CHIP_H,
        radius: 8,
        fill: accent ? "accent" : "card",
        key,
        move,
      },
      {
        t: "text",
        x: cx(i),
        y: tokTop + CHIP_H / 2,
        text,
        size: label,
        anchor: "middle",
        baseline: "middle",
        key,
        move,
      },
    );
  };

  // 1. Tokens: one chip each; the pieces of a word share an underline.
  if (at(1)) {
    caption("Tokens", tokTop + CHIP_H / 2, `${id}[tokens]`);
    prims.push({
      t: "rect",
      x: GUTTER - 4,
      y: tokTop - 6,
      w: slots * colW + 4,
      h: CHIP_H + 12,
      radius: 10,
      stroke: "grid",
      dashed: true,
      key: `${id}[tokens]`,
    });
    data.tokens.forEach((t, i) => chip(i, t.text, `${id}[t${i + 1}]`, `${id}~t${i}`));
    for (let g = 0; g <= data.tokens[n - 1]!.group; g++) {
      const idx = data.tokens.flatMap((t, i) => (t.group === g ? [i] : []));
      if (idx.length < 2) continue;
      prims.push({
        t: "line",
        x1: cx(idx[0]!) - chipW / 2 + 4,
        y1: tokTop + CHIP_H + 4,
        x2: cx(idx[idx.length - 1]!) + chipW / 2 - 4,
        y2: tokTop + CHIP_H + 4,
        stroke: "soft",
        key: `${id}[tokens]`,
      });
    }
    // Where the next token will go.
    if (!at(5) && chosen)
      prims.push(
        {
          t: "rect",
          x: cx(n) - chipW / 2,
          y: tokTop,
          w: chipW,
          h: CHIP_H,
          radius: 8,
          stroke: "muted",
          dashed: true,
          key: `${id}[next]`,
        },
        {
          t: "text",
          x: cx(n),
          y: tokTop + CHIP_H / 2,
          text: "?",
          size: label,
          anchor: "middle",
          baseline: "middle",
          color: "muted",
          key: `${id}[next]`,
        },
      );
  }

  // 2. Embeddings: a column of bars (a vector) over every token.
  if (at(2)) {
    caption("Embeddings", embTop + embH / 2, `${id}[embed]`);
    data.tokens.forEach((t, i) => {
      const x0 = cx(i) - (EMBED_BARS * 7 - 2) / 2;
      for (let b = 0; b < EMBED_BARS; b++) {
        const h = 8 + ((seed(t.text) * (b + 3) + b * 17) % 24);
        prims.push({
          t: "rect",
          x: x0 + b * 7,
          y: embTop + embH - h,
          w: 5,
          h,
          fill: "s1",
          key: `${id}[embed]`,
          move: `${id}~e${i}`,
        });
      }
      prims.push({
        t: "line",
        x1: cx(i),
        y1: tokTop - 7,
        x2: cx(i),
        y2: embTop + embH + 4,
        stroke: "muted",
        arrow: "end",
        key: `${id}[embed]`,
        move: `${id}~ea${i}`,
      });
    });
  }

  // 3. Layers with attention: the last token looks back at the earlier ones.
  if (at(3)) {
    caption("Layers", stackTop + stackH / 2, `${id}[layers]`);
    for (let l = 0; l < data.layers; l++) {
      const y = stackBottom - (l + 1) * LAYER_H - l * LAYER_GAP;
      prims.push(
        {
          t: "rect",
          x: GUTTER - 4,
          y,
          w: stackRight - GUTTER + 4,
          h: LAYER_H,
          radius: 8,
          fill: "group",
          key: `${id}[layers]`,
          move: `${id}~l${l}`,
        },
        {
          t: "text",
          x: GUTTER + 6,
          y: y + LAYER_H / 2,
          text: `Layer ${l + 1}`,
          size: small,
          baseline: "middle",
          color: "soft",
          key: `${id}[layers]`,
          move: `${id}~l${l}`,
        },
      );
    }
    data.tokens.forEach((_, i) =>
      prims.push({
        t: "line",
        x1: cx(i),
        y1: embTop - 3,
        x2: cx(i),
        y2: stackBottom + 3,
        stroke: "muted",
        arrow: "end",
        key: `${id}[layers]`,
        move: `${id}~la${i}`,
      }),
    );
    caption("Attention", ARC_H / 2 - 4, `${id}[attention]`);
    const last = n - 1;
    for (let j = 0; j < last; j++) {
      const w = 0.25 + (0.75 * (((j + 2) * 5 + n) % 7)) / 6;
      const lift = 10 + ((ARC_H - 22) * (last - j)) / Math.max(1, last);
      const x1 = cx(last);
      const x2 = cx(j);
      const base = stackTop - 3;
      const points = Array.from({ length: 17 }, (_, k) => {
        const t = (Math.PI * k) / 16;
        return [(x1 + x2) / 2 + ((x1 - x2) / 2) * Math.cos(t), base - lift * Math.sin(t)] as [
          number,
          number,
        ];
      });
      prims.push({
        t: "poly",
        points,
        stroke: "blue",
        width: 1.2 + 2.6 * w,
        arrow: "end",
        rough: 0.3,
        fx: "flow",
        key: `${id}[attention]`,
        move: `${id}~at${j}`,
      });
    }
  }

  // 4. Next-token odds: one bar per candidate, the chosen one in accent.
  if (at(4)) {
    prims.push(
      {
        t: "line",
        x1: stackRight + 4,
        y1: stackTop + LAYER_H / 2,
        x2: panelX - 6,
        y2: stackTop + LAYER_H / 2,
        stroke: "muted",
        arrow: "end",
        key: `${id}[probs]`,
        move: `${id}~out`,
      },
      {
        t: "text",
        x: panelX,
        y: stackTop + 6,
        text: "Next token",
        size: small,
        baseline: "middle",
        color: "soft",
        key: `${id}[probs]`,
        move: `${id}~ph`,
      },
    );
    shown.forEach((c, i) => {
      const y = stackTop + 24 + i * ROW_H;
      const isChosen = i === data.chosen;
      if (isChosen && !at(5))
        prims.push(
          {
            t: "rect",
            x: panelX,
            y: y + (ROW_H - 22) / 2,
            w: chipW,
            h: 22,
            radius: 8,
            fill: "accent",
            key: `${id}[next]`,
            move: `${id}~chosen`,
          },
          {
            t: "text",
            x: panelX + chipW / 2,
            y: y + ROW_H / 2,
            text: c.text,
            size: label,
            anchor: "middle",
            baseline: "middle",
            key: `${id}[next]`,
            move: `${id}~chosen`,
          },
        );
      else
        prims.push({
          t: "text",
          x: panelX + chipW / 2,
          y: y + ROW_H / 2,
          text: c.text,
          size: label,
          anchor: "middle",
          baseline: "middle",
          key: `${id}[probs]`,
          move: `${id}~w${i}`,
        });
      prims.push(
        {
          t: "rect",
          x: barX,
          y: y + (ROW_H - 14) / 2,
          w: Math.max(2, c.p * BAR_MAX),
          h: 14,
          fill: isChosen ? "accent" : "s1",
          key: `${id}[probs]`,
          move: `${id}~b${i}`,
        },
        {
          t: "text",
          x: barX + BAR_MAX + 6,
          y: y + ROW_H / 2,
          text: `${Math.round(c.p * 100)}%`,
          size: small,
          baseline: "middle",
          color: "soft",
          key: `${id}[probs]`,
          move: `${id}~p${i}`,
        },
      );
    });
  }

  // 5. The chosen token joins the row; the cache keeps what was computed.
  if (at(5) && chosen) {
    chip(n, chosen.text, `${id}[next]`, `${id}~chosen`, true);
    if (data.kv) {
      caption("KV cache", kvTop - 2, `${id}[kv]`, panelX);
      for (let col = 0; col < slots; col++)
        for (let row = 0; row < data.layers; row++)
          prims.push({
            t: "rect",
            x: panelX + col * (CELL_W + 2),
            y: kvTop + 8 + row * (CELL_H + 2),
            w: CELL_W,
            h: CELL_H,
            radius: 2,
            stroke: col === n ? "ink" : "muted",
            fill: col === n ? "accent" : "group",
            key: `${id}[kv]`,
            move: `${id}~kv${col}-${row}`,
          });
      prims.push({
        t: "text",
        x: panelX,
        y: kvTop + 8 + gridH + 10,
        text: "old keys and values are reused",
        size: small,
        baseline: "middle",
        color: "soft",
        key: `${id}[kv]`,
      });
    }
  }

  const head: Primitive[] = [];
  const titleHeight = titlePrims(title, width, head);
  const titleWidth = title ? measure(title, FIG_FONT.title) : 0;
  return {
    width: Math.ceil(Math.max(width, titleWidth)),
    height: height + titleHeight,
    prims: [...head, ...shift(prims, 0, titleHeight)],
  };
}
