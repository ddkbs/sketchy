import { FIG_FONT, measure } from "../../figures/common.js";
import type { Primitive } from "../../figures/types.js";
import { fitLines } from "../general/draw.js";

/** What a block line says about one part: its label, an accent, the step it appears at. */
export type Tag = { accent?: boolean; label?: string };

export type TagLine =
  { kind: "at"; name: string; at: number } | { kind: "label"; name: string; tag: Tag };

/**
 * `@<n> <name>` or `<name> [!accent] [~ label]`; undefined when the line does
 * not start with one of the block's names (it belongs to something else).
 */
export function parseTagLine(line: string, names: ReadonlySet<string>): TagLine | undefined {
  const at = /^@(\d+)\s+(\S+)$/.exec(line);
  if (at) return names.has(at[2]!) ? { kind: "at", name: at[2]!, at: Number(at[1]) } : undefined;
  const split = line.indexOf("~");
  const main = (split < 0 ? line : line.slice(0, split)).trim().split(/\s+/);
  const name = main[0]!;
  if (!names.has(name)) return undefined;
  const flags = main.slice(1);
  if (flags.some((f) => f !== "!accent")) return undefined;
  const label = split < 0 ? undefined : line.slice(split + 1).trim() || undefined;
  return { kind: "label", name, tag: { accent: flags.length > 0, ...(label ? { label } : {}) } };
}

/** "small-intestine" → "Small intestine". */
export const humanize = (name: string): string => {
  if (name.endsWith("-er")) return `${humanize(name.slice(0, -3))} ER`;
  const text = name.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export type LabelItem = {
  key: string;
  text: string;
  /** Where the leader line ends, on the part. */
  tip: [number, number];
  side: "left" | "right";
  accent?: boolean;
  move: string;
};

const WRAP = 150;

/** Which side a part's label goes: by where the part is, the middle ones to the emptier side. */
export function sides(items: { x: number }[], middle: number): ("left" | "right")[] {
  let left = 0;
  let right = 0;
  const out: ("left" | "right")[] = [];
  for (const it of items) {
    if (it.x < middle - 8) out.push("left");
    else if (it.x > middle + 8) out.push("right");
    else out.push(left <= right ? "left" : "right");
    if (out[out.length - 1] === "left") left++;
    else right++;
  }
  return out;
}

/**
 * Labels in two columns beside a drawing `width` wide, each with a leader to
 * its part; they keep clear of each other. Local to the drawing (x < 0 left).
 */
export function placeLabels(
  items: LabelItem[],
  width: number,
): { prims: Primitive[]; left: number; right: number; bottom: number } {
  const LABEL = FIG_FONT.label - 1;
  const LINE = LABEL + 3;
  const prims: Primitive[] = [];
  let left = 0;
  let right = 0;
  let bottom = 0;
  for (const side of ["left", "right"] as const) {
    const column = items
      .filter((i) => i.side === side)
      .map((item) => {
        const lines = fitLines(item.text, LABEL, WRAP, 3);
        return { item, lines, h: lines.length * LINE };
      })
      .sort((a, b) => a.item.tip[1] - b.item.tip[1]);
    let floor = 0;
    for (const entry of column) {
      const { item, lines, h } = entry;
      const mid = Math.max(item.tip[1], floor + h / 2, h / 2);
      floor = mid + h / 2 + 4;
      bottom = Math.max(bottom, floor);
      const w = Math.max(...lines.map((l) => measure(l, LABEL)));
      const x = side === "left" ? -10 : width + 10;
      if (side === "left") left = Math.max(left, w + 10);
      else right = Math.max(right, w + 10);
      lines.forEach((text, i) =>
        prims.push({
          t: "text",
          x,
          y: mid - h / 2 + LINE / 2 + i * LINE,
          text,
          size: LABEL,
          anchor: side === "left" ? "end" : "start",
          baseline: "middle",
          ...(item.accent ? { weight: 700 } : {}),
          key: item.key,
          move: `${item.move}~label${i}`,
        }),
      );
      prims.push(
        {
          t: "line",
          x1: side === "left" ? -6 : width + 6,
          y1: mid,
          x2: item.tip[0],
          y2: item.tip[1],
          stroke: "muted",
          width: 1,
          key: item.key,
          move: `${item.move}~leader`,
        },
        {
          t: "circle",
          cx: item.tip[0],
          cy: item.tip[1],
          r: 2.6,
          fill: "ink",
          key: item.key,
          move: `${item.move}~dot`,
        },
      );
    }
  }
  return { prims, left, right, bottom };
}

/** Catmull-Rom curve through the points, `n` steps per leg. */
export function smooth(points: [number, number][], n = 8): [number, number][] {
  if (points.length < 3) return points;
  const out: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;
    for (let s = 0; s < n; s++) {
      const t = s / n;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b +
          (-a + c) * t +
          (2 * a - 5 * b + 4 * c - d) * t * t +
          (-a + 3 * b - 3 * c + d) * t ** 3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(points[points.length - 1]!);
  return out;
}

/** A step number from a state value, if it is one. */
export const stageOf = (value: string | undefined): number | undefined =>
  value !== undefined && /^\d+$/.test(value.trim()) ? Number(value) : undefined;
