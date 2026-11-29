import type { FigureBlock } from "../../core/index.js";
import { FIG_FONT, measure, shift, titlePrims } from "../../figures/common.js";
import type { FigureLayout, Ink, Primitive } from "../../figures/types.js";
import { drawLinesAt } from "../general/draw.js";
import {
  humanize,
  parseTagLine,
  placeLabels,
  sides,
  smooth,
  stageOf,
  type LabelItem,
  type Tag,
} from "./shared.js";

/**
 * A friendly front view of the human body with organs where they belong.
 *
 *   body b : The way of food
 *   show mouth esophagus stomach small-intestine large-intestine
 *   stomach ~ Stomach
 *   flow food: mouth -> esophagus -> stomach -> small-intestine -> large-intestine @1
 */

const W = 300;
const H = 600;
const MID = W / 2;

type Organ = {
  name: string;
  /** Where flows pass; a pair of organs lists both, nearest first when a flow enters. */
  at: [number, number][];
  /** Where a label's leader ends. */
  tip: [number, number];
  lines: string[];
};

const p = (points: [number, number][]) => points.map(([x, y]) => `${x},${y}`).join(" ");
/** The same points on the other side of the body. */
const mirror = (points: [number, number][]): [number, number][] =>
  points.map(([x, y]) => [W - x, y]);

const lungLeft: [number, number][] = [
  [106, 128],
  [128, 124],
  [141, 148],
  [142, 186],
  [130, 206],
  [102, 206],
  [96, 172],
  [98, 142],
];

const ORGANS: Organ[] = [
  {
    name: "brain",
    at: [[150, 34]],
    tip: [124, 32],
    lines: [
      `blob ${p([
        [120, 36],
        [128, 22],
        [150, 16],
        [172, 22],
        [180, 36],
        [172, 50],
        [150, 54],
        [128, 50],
      ])} fill=purple`,
      "curve 150,17 146,28 152,38 148,52 width=1.5",
      "curve 128,30 138,28 142,36 width=1.5",
      "curve 172,30 162,28 158,36 width=1.5",
    ],
  },
  {
    name: "eyes",
    at: [[150, 62]],
    tip: [132, 62],
    lines: [
      "ellipse 134,62 8 5 fill=white",
      "ellipse 166,62 8 5 fill=white",
      "circle 135,62 2.6 fill=black",
      "circle 165,62 2.6 fill=black",
    ],
  },
  {
    name: "mouth",
    at: [[150, 84]],
    tip: [140, 84],
    lines: [
      "curve 136,80 150,92 164,80 width=3 color=red",
      "curve 142,84 150,86 158,84 width=1 color=red",
    ],
  },
  {
    name: "trachea",
    at: [[146, 128]],
    tip: [146, 112],
    lines: [
      "line 146,100 146,160 width=5 color=blue",
      ...[108, 118, 128, 138, 148].map((y) => `line 141,${y} 151,${y} width=1.5 color=blue`),
      "curve 146,160 130,168 124,176 width=4 color=blue",
      "curve 146,160 162,168 168,176 width=4 color=blue",
    ],
  },
  {
    name: "esophagus",
    at: [[158, 150]],
    tip: [160, 120],
    lines: ["curve 158,100 160,140 160,180 164,214 width=5 color=orange"],
  },
  {
    name: "spine",
    at: [[150, 250]],
    tip: [150, 340],
    lines: [
      "line 150,102 150,352 width=2 color=gray",
      "repeat i=0..15: rect 143,{106+i*16} 14 9 color=gray",
    ],
  },
  {
    name: "lungs",
    at: [
      [114, 150],
      [186, 150],
    ],
    tip: [100, 150],
    lines: [
      `blob ${p(lungLeft)} fill=blue`,
      `blob ${p(mirror(lungLeft))} fill=blue`,
      "curve 112,140 124,160 132,180 width=1",
      "curve 188,140 176,160 168,180 width=1",
    ],
  },
  {
    name: "heart",
    at: [[162, 190]],
    tip: [176, 186],
    lines: [
      `blob ${p([
        [162, 212],
        [148, 198],
        [147, 183],
        [156, 175],
        [163, 181],
        [171, 174],
        [180, 182],
        [178, 198],
      ])} fill=red`,
      "curve 156,178 156,166 168,160 width=4 color=red",
    ],
  },
  {
    name: "liver",
    at: [[124, 228]],
    tip: [110, 226],
    lines: [
      `blob ${p([
        [94, 214],
        [126, 208],
        [158, 214],
        [152, 232],
        [124, 246],
        [98, 238],
      ])} fill=orange`,
    ],
  },
  {
    name: "gallbladder",
    at: [[134, 252]],
    tip: [130, 254],
    lines: [
      `blob ${p([
        [128, 244],
        [138, 244],
        [140, 256],
        [133, 266],
        [127, 256],
      ])} fill=green`,
    ],
  },
  {
    name: "stomach",
    at: [[178, 232]],
    tip: [192, 226],
    lines: [
      `blob ${p([
        [160, 212],
        [176, 206],
        [196, 214],
        [204, 234],
        [192, 252],
        [172, 254],
        [162, 242],
        [158, 226],
      ])} fill=yellow`,
      "curve 170,222 182,236 190,230 width=1",
    ],
  },
  {
    name: "spleen",
    at: [[206, 236]],
    tip: [208, 236],
    lines: [
      `blob ${p([
        [200, 224],
        [212, 222],
        [216, 238],
        [208, 250],
        [200, 242],
      ])} fill=purple`,
    ],
  },
  {
    name: "pancreas",
    at: [[158, 264]],
    tip: [176, 266],
    lines: [
      `blob ${p([
        [134, 262],
        [152, 254],
        [180, 254],
        [192, 262],
        [180, 270],
        [152, 272],
      ])} fill=orange hatch=yellow`,
    ],
  },
  {
    name: "kidneys",
    at: [
      [106, 262],
      [194, 262],
    ],
    tip: [100, 264],
    lines: [
      `blob ${p([
        [100, 246],
        [112, 244],
        [114, 262],
        [110, 282],
        [100, 282],
        [98, 262],
      ])} fill=red`,
      `blob ${p(
        mirror([
          [100, 246],
          [112, 244],
          [114, 262],
          [110, 282],
          [100, 282],
          [98, 262],
        ]),
      )} fill=red`,
    ],
  },
  {
    name: "large-intestine",
    at: [[190, 308]],
    tip: [194, 296],
    lines: [
      `curve ${p([
        [112, 342],
        [112, 296],
        [116, 284],
        [150, 282],
        [184, 284],
        [188, 296],
        [188, 328],
        [178, 340],
        [160, 332],
        [148, 338],
      ])} width=6 color=orange`,
    ],
  },
  {
    name: "small-intestine",
    at: [[150, 306]],
    tip: [128, 306],
    lines: [
      `curve ${p([
        [128, 296],
        [172, 298],
        [128, 306],
        [172, 310],
        [128, 318],
        [172, 322],
        [134, 330],
        [150, 326],
      ])} width=3 color=red`,
    ],
  },
  {
    name: "bladder",
    at: [[150, 356]],
    tip: [140, 358],
    lines: ["ellipse 150,356 13 11 fill=yellow", "line 150,367 150,376 width=2"],
  },
  // Back layers: they sit below the organs they overlap.
  {
    name: "muscles",
    at: [[150, 200]],
    tip: [86, 140],
    lines: [
      `blob ${p([
        [102, 122],
        [148, 120],
        [148, 160],
        [118, 168],
        [102, 150],
      ])} hatch=red`,
      `blob ${p(
        mirror([
          [102, 122],
          [148, 120],
          [148, 160],
          [118, 168],
          [102, 150],
        ]),
      )} hatch=red`,
      `blob ${p([
        [66, 130],
        [82, 126],
        [80, 190],
        [58, 190],
      ])} hatch=red`,
      `blob ${p(
        mirror([
          [66, 130],
          [82, 126],
          [80, 190],
          [58, 190],
        ]),
      )} hatch=red`,
      `blob ${p([
        [100, 384],
        [144, 384],
        [142, 490],
        [104, 490],
      ])} hatch=red`,
      `blob ${p(
        mirror([
          [100, 384],
          [144, 384],
          [142, 490],
          [104, 490],
        ]),
      )} hatch=red`,
      "repeat i=0..3: line 140,{262+i*18} 160,{262+i*18} width=1 color=red",
    ],
  },
  {
    name: "bones",
    at: [[150, 220]],
    tip: [100, 140],
    lines: [
      "repeat i=0..5: curve 150,{116+i*14} 124,{118+i*14} 104,{130+i*14} 100,{146+i*14} color=gray",
      "repeat i=0..5: curve 150,{116+i*14} 176,{118+i*14} 196,{130+i*14} 200,{146+i*14} color=gray",
      "line 150,112 150,200 width=3 color=gray",
      "circle 150,56 37 color=gray width=1.5",
      "curve 76,118 62,160 54,230 48,300 width=3 color=gray",
      "curve 224,118 238,160 246,230 252,300 width=3 color=gray",
      "curve 100,318 112,352 150,346 188,352 200,318 width=3 color=gray",
      "line 114,372 108,480 width=4 color=gray",
      "line 186,372 192,480 width=4 color=gray",
      "line 108,480 104,578 width=4 color=gray",
      "line 192,480 196,578 width=4 color=gray",
      "circle 108,480 7 fill=white color=gray",
      "circle 192,480 7 fill=white color=gray",
    ],
  },
];

/** Back to front. */
const ORDER = [
  "muscles",
  "spine",
  "kidneys",
  "large-intestine",
  "small-intestine",
  "bladder",
  "liver",
  "stomach",
  "pancreas",
  "gallbladder",
  "spleen",
  "trachea",
  "esophagus",
  "lungs",
  "heart",
  "brain",
  "eyes",
  "mouth",
  "bones",
];

const BY_NAME = new Map(ORGANS.map((o) => [o.name, o]));
/** The organs "show all" and the default drawing show: bones and muscles are asked for. */
export const BODY_ORGANS = ORDER.filter((n) => n !== "bones" && n !== "muscles");
export const BODY_NAMES = new Set(ORDER);

const OUTLINE_LEFT: [number, number][] = [
  [132, 100],
  [108, 108],
  [82, 114],
  [66, 128],
  [58, 160],
  [48, 215],
  [38, 270],
  [32, 312],
  [36, 332],
  [48, 336],
  [58, 326],
  [64, 300],
  [68, 255],
  [72, 212],
  [82, 180],
  [92, 214],
  [94, 262],
  [92, 306],
  [94, 350],
  [98, 396],
  [102, 470],
  [104, 540],
  [98, 574],
  [90, 586],
  [98, 595],
  [138, 593],
  [140, 582],
  [140, 540],
  [142, 470],
  [146, 392],
];

const outline = (): string[] => {
  const right = mirror([...OUTLINE_LEFT].reverse());
  return [
    `blob ${p([...OUTLINE_LEFT, ...right])} fill=white width=2.5`,
    "circle 150,56 44 fill=white width=2.5",
    "circle 150,56 41 fill=white color=white width=1",
  ];
};

const FLOW_INK: Record<string, Ink> = {
  red: "red",
  blue: "blue",
  green: "s3",
  orange: "s5",
  yellow: "s0",
};

export type Flow = { name: string; path: string[]; color?: string; at?: number };

export type BodyData = {
  /** Names given to `show`; undefined when there is no show line. */
  show?: string[];
  tags: Record<string, Tag>;
  at: Record<string, number>;
  flows: Flow[];
};

const NAMES = [...BODY_NAMES].join(", ");

export const bodyBlock: FigureBlock<BodyData> = {
  keyword: "body",
  followsSteps: true,
  create(args, { fail }) {
    if (args.trim()) return fail("expected: body <id> [: title]");
    return { tags: {}, at: {}, flows: [] };
  },
  line(data, raw, { fail }) {
    const line = raw.trim();
    if (!line || /^(step|stage|help)\s/.test(line)) return false;
    const show = /^show\s+(.+)$/.exec(line);
    if (show) {
      const words = show[1]!.trim().split(/\s+/);
      const names = words.flatMap((w) => {
        if (w === "all") return BODY_ORGANS;
        if (!BODY_NAMES.has(w)) return fail(`unknown organ "${w}"; use all, ${NAMES}`);
        return [w];
      });
      data.show = [...(data.show ?? []), ...names];
      return true;
    }
    if (/^flow\s/.test(line)) {
      const m = /^flow\s+([A-Za-z][\w-]*)\s*:\s*(.+)$/.exec(line);
      if (!m) return fail("expected: flow <name>: <organ> -> <organ> … [color=red] [@<step>]");
      let rest = m[2]!;
      const flow: Flow = { name: m[1]!, path: [] };
      const at = /\s@(\d+)\s*$/.exec(rest);
      if (at) {
        flow.at = Number(at[1]);
        rest = rest.slice(0, at.index);
      }
      const color = /\scolor=(\S+)\s*$/.exec(rest);
      if (color) {
        if (!FLOW_INK[color[1]!])
          return fail(`unknown flow color "${color[1]}"; use ${Object.keys(FLOW_INK).join(", ")}`);
        flow.color = color[1];
        rest = rest.slice(0, color.index);
        // `@n` may also come before the color.
        const late = /\s@(\d+)\s*$/.exec(rest);
        if (late && flow.at === undefined) {
          flow.at = Number(late[1]);
          rest = rest.slice(0, late.index);
        }
      }
      flow.path = rest.split("->").map((s) => s.trim());
      if (flow.path.length < 2) return fail("a flow needs at least two organs joined by ->");
      for (const organ of flow.path)
        if (!BODY_NAMES.has(organ)) return fail(`unknown organ "${organ}" in flow; use ${NAMES}`);
      if (BODY_NAMES.has(flow.name))
        return fail(`"${flow.name}" is an organ; name the flow differently`);
      data.flows.push(flow);
      return true;
    }
    const tag = parseTagLine(line, BODY_NAMES);
    if (!tag) return false;
    if (tag.kind === "at") data.at[tag.name] = tag.at;
    else data.tags[tag.name] = tag.tag;
    return true;
  },
  parts: (data) => ["body", ...BODY_NAMES, ...data.flows.map((f) => f.name)],
  checkState: (_data, value) => (/^\d+$/.test(value.trim()) ? [] : ["set a step number, like =2"]),
  validate(data) {
    const problems: string[] = [];
    const seen = new Set<string>();
    for (const flow of data.flows) {
      if (seen.has(flow.name)) problems.push(`two flows are called "${flow.name}"`);
      seen.add(flow.name);
    }
    return problems;
  },
  layout: (id, data, title, state) => layoutBody(id, data, title, stageOf(state[id])),
};

function visibleNames(data: BodyData): Set<string> {
  const base = new Set(data.show ?? BODY_ORGANS);
  for (const name of Object.keys(data.tags)) base.add(name);
  for (const name of Object.keys(data.at)) base.add(name);
  for (const flow of data.flows) for (const name of flow.path) base.add(name);
  return base;
}

/** The points a flow runs through: pairs of organs are visited nearest side first. */
export function flowPoints(path: string[]): [number, number][] {
  const out: [number, number][] = [];
  const last = () => out[out.length - 1];
  const seen = new Set<string>();
  for (let i = 0; i < path.length; i++) {
    const organ = BY_NAME.get(path[i]!)!;
    const anchors = [...organ.at];
    const from = last();
    if (from && anchors.length > 1)
      anchors.sort(
        (a, b) =>
          Math.hypot(a[0] - from[0], a[1] - from[1]) - Math.hypot(b[0] - from[0], b[1] - from[1]),
      );
    for (const a of anchors) {
      const prev = last();
      if (prev && prev[0] === a[0] && prev[1] === a[1]) continue;
      // A leg that retraces an earlier one bows aside.
      if (prev && seen.has(`${a}>${prev}`)) {
        const dx = a[0] - prev[0];
        const dy = a[1] - prev[1];
        const len = Math.hypot(dx, dy) || 1;
        out.push([(a[0] + prev[0]) / 2 - (dy / len) * 16, (a[1] + prev[1]) / 2 + (dx / len) * 16]);
      }
      if (prev) seen.add(`${prev}>${a}`);
      out.push(a);
    }
  }
  return out;
}

function layoutBody(
  id: string,
  data: BodyData,
  title: string | undefined,
  stage: number | undefined,
): FigureLayout {
  const visible = visibleNames(data);
  const shown = (name: string) => {
    const from = data.at[name];
    return visible.has(name) && (stage === undefined || from === undefined || from <= stage);
  };
  const referenced = new Set<string>([
    ...Object.keys(data.tags),
    ...Object.keys(data.at),
    ...data.flows.flatMap((f) => f.path),
  ]);
  // Without `show` every organ is drawn, the ones nobody mentions softly.
  const soft = data.show === undefined && referenced.size > 0;
  const prims: Primitive[] = [];
  const keyOf = (name: string) => `${id}[${name}]`;
  for (const prim of drawLinesAt(outline(), { x: 0, y: 0, k: 1 }))
    prims.push({ ...prim, key: keyOf("body"), move: `${id}~body` } as Primitive);
  for (const name of ORDER) {
    if (!shown(name)) continue;
    const organ = BY_NAME.get(name)!;
    const now = data.at[name] !== undefined && data.at[name] === stage;
    const accent = now || data.tags[name]?.accent;
    const lines = accent ? organ.lines.map((l) => `${l} !accent`) : organ.lines;
    const tone = soft && !referenced.has(name) ? "muted" : undefined;
    drawLinesAt(lines, { x: 0, y: 0, k: 1 }, tone).forEach((prim, i) =>
      prims.push({ ...prim, key: keyOf(name), move: `${id}~${name}~${i}` } as Primitive),
    );
  }
  // Flows over the organs.
  for (const flow of data.flows) {
    if (flow.at !== undefined && stage !== undefined && flow.at > stage) continue;
    const points = smooth(flowPoints(flow.path));
    prims.push({
      t: "poly",
      points,
      stroke: FLOW_INK[flow.color ?? ""] ?? "accent",
      width: flow.at !== undefined && flow.at === stage ? 4.5 : 3.5,
      arrow: "end",
      rough: 0.4,
      fx: "flow",
      key: keyOf(flow.name),
      move: `${id}~flow~${flow.name}`,
    });
  }
  // Labels, left or right of the body.
  const entries = Object.entries(data.tags).filter(([name]) => shown(name));
  const items = entries.map(([name]) => BY_NAME.get(name)!);
  const sideOf = sides(
    items.map((o) => ({ x: o.tip[0] })),
    MID,
  );
  const labels: LabelItem[] = entries.map(([name, tag], i) => ({
    key: keyOf(name),
    text: tag.label ?? humanize(name),
    tip: items[i]!.tip,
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
