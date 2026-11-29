import type { FigureBlock } from "../../core/index.js";
import { FIG_FONT, measure, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, Primitive } from "../../figures/types.js";
import { drawLinesAt } from "../general/draw.js";
import {
  humanize,
  parseTagLine,
  placeLabels,
  sides,
  stageOf,
  type LabelItem,
  type Tag,
} from "./shared.js";

/**
 * An animal or plant cell with its organelles.
 *
 *   cell c plant : A plant cell
 *   nucleus ~ Nucleus
 *   @2 chloroplasts
 */

const W = 360;
const H = 280;
const MID = W / 2;

type Kind = "animal" | "plant";
type Part = { name: string; tip: [number, number]; lines: string[] };

const pt = (points: [number, number][]) => points.map(([x, y]) => `${x},${y}`).join(" ");
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A slightly lumpy ring, the same every time. */
function ring(cx: number, cy: number, rx: number, ry: number, n = 16): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    const k = 1 + 0.035 * Math.sin(t * 3 + 0.7);
    return [r1(cx + rx * k * Math.cos(t)), r1(cy + ry * k * Math.sin(t))];
  });
}

/** A rectangle with round corners as points. */
function rounded(x: number, y: number, w: number, h: number, r: number): [number, number][] {
  const out: [number, number][] = [];
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 4; i++) {
      const a = from + (i * Math.PI) / 8;
      out.push([r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))]);
    }
  };
  corner(x + w - r, y + r, -Math.PI / 2);
  corner(x + w - r, y + h - r, 0);
  corner(x + r, y + h - r, Math.PI / 2);
  corner(x + r, y + r, Math.PI);
  return out;
}

const mito = (x: number, y: number): string[] => [
  `ellipse ${x},${y} 26 13 fill=orange`,
  `curve ${pt([
    [x - 17, y],
    [x - 10, y - 7],
    [x - 4, y + 7],
    [x + 3, y - 7],
    [x + 10, y + 7],
    [x + 17, y],
  ])} width=1.5 color=gray`,
];

const chloroplast = (x: number, y: number): string[] => [
  `ellipse ${x},${y} 25 14 fill=green`,
  `ellipse ${x - 9},${y} 4 8 fill=white width=1`,
  `ellipse ${x},${y} 4 8 fill=white width=1`,
  `ellipse ${x + 9},${y} 4 8 fill=white width=1`,
];

const dot = (x: number, y: number): string => `circle ${x},${y} 2.6 fill=black`;

/** Wavy vertical bands, as rough ER seen from the side. */
function bands(x: number, y: number, count: number, gap: number, length: number): string[] {
  return Array.from(
    { length: count },
    (_, i) =>
      `curve ${pt([
        [x - i * gap, y],
        [x - i * gap - 9, y + length * 0.25],
        [x - i * gap, y + length * 0.5],
        [x - i * gap - 9, y + length * 0.75],
        [x - i * gap, y + length],
      ])} width=3 color=blue`,
  );
}

const bandDots = (x: number, y: number, count: number, gap: number, length: number): string[] =>
  Array.from({ length: count }, (_, i) => [
    dot(x - i * gap + 4, y + length * 0.12),
    dot(x - i * gap - 4, y + length * 0.38),
    dot(x - i * gap + 4, y + length * 0.62),
    dot(x - i * gap - 4, y + length * 0.88),
  ]).flat();

const tubes = (x: number, y: number): string[] => [
  `curve ${pt([
    [x - 40, y],
    [x - 20, y - 12],
    [x, y + 4],
    [x + 22, y - 10],
    [x + 44, y + 2],
  ])} width=5 color=blue`,
  `curve ${pt([
    [x - 34, y + 20],
    [x - 12, y + 12],
    [x + 8, y + 26],
    [x + 30, y + 14],
  ])} width=5 color=blue`,
  `curve ${pt([
    [x - 20, y - 12],
    [x - 14, y + 4],
    [x - 12, y + 12],
  ])} width=4 color=blue`,
];

const golgi = (x: number, y: number): string[] => [
  ...[0, 1, 2, 3].map(
    (i) =>
      `curve ${pt([
        [x - 26 + i * 2, y + i * 9],
        [x, y + i * 9 - 8],
        [x + 26 - i * 2, y + i * 9],
      ])} width=3 color=red`,
  ),
  `circle ${x + 36},${y + 4} 5 color=red`,
  `circle ${x - 34},${y + 20} 4 color=red`,
];

const lysosome = (x: number, y: number): string[] => [
  `circle ${x},${y} 12 fill=green`,
  `circle ${x - 4},${y - 3} 1.6 fill=black`,
  `circle ${x + 4},${y + 2} 1.6 fill=black`,
  `circle ${x - 1},${y + 5} 1.6 fill=black`,
];

const nucleus = (x: number, y: number, r: number): string[] => [
  `circle ${x},${y} ${r} fill=purple`,
  `circle ${x},${y} ${r - 6} color=purple width=1`,
];

const nucleolus = (x: number, y: number, r: number): string[] => [
  `circle ${x},${y} ${r} fill=gray`,
];

const ANIMAL: Part[] = [
  {
    name: "cytoplasm",
    tip: [60, 200],
    lines: [`blob ${pt(ring(180, 140, 164, 124))} hatch=yellow color=yellow width=1`],
  },
  {
    name: "membrane",
    tip: [28, 150],
    lines: [`blob ${pt(ring(180, 140, 170, 130))} width=3.5 color=orange`],
  },
  { name: "rough-er", tip: [150, 150], lines: bands(168, 70, 3, 10, 100) },
  { name: "smooth-er", tip: [200, 210], lines: tubes(230, 198) },
  { name: "nucleus", tip: [236, 82], lines: nucleus(220, 112, 46) },
  { name: "nucleolus", tip: [226, 104], lines: nucleolus(226, 106, 13) },
  { name: "golgi", tip: [74, 98], lines: golgi(96, 80) },
  {
    name: "mitochondria",
    tip: [300, 170],
    lines: [...mito(84, 168), ...mito(300, 160), ...mito(246, 242)],
  },
  { name: "lysosome", tip: [128, 228], lines: lysosome(136, 228) },
  {
    name: "vacuole",
    tip: [302, 94],
    lines: ["circle 300,94 15 fill=blue width=1.5", "circle 326,124 11 fill=blue width=1.5"],
  },
  {
    name: "ribosomes",
    tip: [126, 188],
    lines: [
      ...bandDots(168, 70, 3, 10, 100),
      ...[
        [60, 128],
        [120, 188],
        [192, 168],
        [280, 116],
        [330, 176],
      ].map(([x, y]) => dot(x!, y!)),
    ],
  },
];

const PLANT: Part[] = [
  {
    name: "cell-wall",
    tip: [8, 90],
    lines: [
      `shape ${pt(rounded(4, 4, 352, 272, 26))} width=5 color=green`,
      `shape ${pt(rounded(10, 10, 340, 260, 22))} width=1.5 color=green`,
    ],
  },
  {
    name: "cytoplasm",
    tip: [40, 215],
    lines: [`shape ${pt(rounded(20, 20, 320, 240, 18))} hatch=yellow color=yellow width=1`],
  },
  {
    name: "membrane",
    tip: [22, 160],
    lines: [`shape ${pt(rounded(17, 17, 326, 246, 20))} width=2.5 color=orange`],
  },
  {
    name: "vacuole",
    tip: [130, 150],
    lines: [`blob ${pt(ring(180, 145, 90, 80))} fill=blue hatch=blue width=2`],
  },
  { name: "rough-er", tip: [250, 60], lines: bands(262, 36, 2, 11, 64) },
  { name: "smooth-er", tip: [290, 150], lines: tubes(296, 162) },
  { name: "nucleus", tip: [318, 50], lines: nucleus(304, 68, 33) },
  { name: "nucleolus", tip: [308, 62], lines: nucleolus(309, 63, 10) },
  { name: "golgi", tip: [38, 84], lines: golgi(54, 62) },
  {
    name: "mitochondria",
    tip: [330, 232],
    lines: [...mito(296, 232), ...mito(56, 160)],
  },
  {
    name: "chloroplasts",
    tip: [46, 222],
    lines: [
      ...chloroplast(70, 220),
      ...chloroplast(140, 36),
      ...chloroplast(228, 36),
      ...chloroplast(150, 244),
      ...chloroplast(236, 246),
    ],
  },
  {
    name: "ribosomes",
    tip: [102, 120],
    lines: [
      ...bandDots(262, 36, 2, 11, 64),
      ...[
        [100, 112],
        [112, 190],
        [266, 196],
        [40, 112],
        [320, 130],
        [196, 258],
      ].map(([x, y]) => dot(x!, y!)),
    ],
  },
];

const PARTS: Record<Kind, Part[]> = { animal: ANIMAL, plant: PLANT };
const NAMES: Record<Kind, Set<string>> = {
  animal: new Set(ANIMAL.map((q) => q.name)),
  plant: new Set(PLANT.map((q) => q.name)),
};

export type CellData = {
  kind: Kind;
  tags: Map<string, Tag>;
  at: Map<string, number>;
};

export const cellBlock: FigureBlock<CellData> = {
  keyword: "cell",
  followsSteps: true,
  create(args, { fail }) {
    const kind = args.trim() || "animal";
    if (kind !== "animal" && kind !== "plant")
      return fail("expected: cell <id> [animal|plant] [: title]");
    return { kind, tags: new Map(), at: new Map() };
  },
  line(data, raw) {
    const line = raw.trim();
    if (!line || /^(step|stage|help)\s/.test(line)) return false;
    const tag = parseTagLine(line, NAMES[data.kind]);
    if (!tag) return false;
    if (tag.kind === "at") data.at.set(tag.name, tag.at);
    else data.tags.set(tag.name, tag.tag);
    return true;
  },
  parts: (data) => [...NAMES[data.kind]],
  checkState: (_data, value) => (/^\d+$/.test(value.trim()) ? [] : ["set a step number, like =2"]),
  layout: (id, data, title, state) => layoutCell(id, data, title, stageOf(state[id])),
};

function layoutCell(
  id: string,
  data: CellData,
  title: string | undefined,
  stage: number | undefined,
): FigureLayout {
  const parts = PARTS[data.kind];
  const byName = new Map(parts.map((q) => [q.name, q]));
  const shown = (name: string) => {
    const from = data.at.get(name);
    return stage === undefined || from === undefined || from <= stage;
  };
  const prims: Primitive[] = [];
  for (const part of parts) {
    if (!shown(part.name)) continue;
    const now = data.at.get(part.name) !== undefined && data.at.get(part.name) === stage;
    const accent = now || data.tags.get(part.name)?.accent;
    const lines = accent ? part.lines.map((l) => `${l} !accent`) : part.lines;
    drawLinesAt(lines, { x: 0, y: 0, k: 1 }).forEach((prim, i) =>
      prims.push({
        ...prim,
        key: `${id}[${part.name}]`,
        move: `${id}~${part.name}~${i}`,
      } as Primitive),
    );
  }
  const entries = [...data.tags].filter(([name]) => shown(name));
  const used = entries.map(([name]) => byName.get(name)!);
  const sideOf = sides(
    used.map((q) => ({ x: q.tip[0] })),
    MID,
  );
  const labels: LabelItem[] = entries.map(([name, tag], i) => ({
    key: `${id}[${name}]`,
    text: tag.label ?? humanize(name),
    tip: used[i]!.tip,
    side: sideOf[i]!,
    accent: tag.accent,
    move: `${id}~${name}`,
  }));
  const placed = placeLabels(labels, W);
  prims.push(...placed.prims);
  const titleOut: Primitive[] = [];
  const titleHeight = titlePrims(title, W, titleOut);
  const titleWidth = title ? measure(title, FIG_FONT.title) : 0;
  const natural = placed.left + W + placed.right;
  const width = Math.ceil(Math.max(natural, titleWidth));
  const left = placed.left + (width - natural) / 2;
  return {
    width,
    height: Math.ceil(Math.max(H, placed.bottom) + titleHeight),
    prims: [...titleOut, ...shift(prims, left, titleHeight)],
  };
}
