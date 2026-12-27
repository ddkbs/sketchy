/**
 * Tidies a laid-out scene for the clay manner: arrows keep clear of group
 * borders and headings, their labels sit on the line, and titles line up
 * with the drawing below them. Running it twice changes nothing.
 */
import { bounds } from "../../../src/figures/common.js";
import { textWidth } from "../../../src/layout/text.js";
import type {
  LaidOutEdge,
  LaidOutGroup,
  LaidOutScene,
  Point,
  Rect,
} from "../../../src/scene/laid-out.js";
import { FONT, SPACING } from "../../../src/style/metrics.js";

/** How close an arrow may run beside a group's border. */
const CLEAR = 12;

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Moves stretches that run along a group border a little away from it. */
function clearBorders(edges: LaidOutEdge[], groups: LaidOutGroup[]): void {
  for (const e of edges) {
    // The first and last stretch are tied to their nodes.
    for (let i = 1; i < e.points.length - 2; i++) {
      const a = e.points[i]!;
      const b = e.points[i + 1]!;
      const upright = Math.abs(a.x - b.x) < 0.5;
      if (!upright && Math.abs(a.y - b.y) >= 0.5) continue;
      const [along, across] = upright ? (["y", "x"] as const) : (["x", "y"] as const);
      const lo = Math.min(a[along], b[along]);
      const hi = Math.max(a[along], b[along]);
      for (const g of groups) {
        const start = upright ? g.y : g.x;
        const end = start + (upright ? g.height : g.width);
        if (Math.min(hi, end) - Math.max(lo, start) < 8) continue;
        const near = upright ? g.x : g.y;
        for (const side of [near, near + (upright ? g.width : g.height)]) {
          const gap = a[across] - side;
          if (Math.abs(gap) >= CLEAR) continue;
          const moved = side + (gap < 0 ? -CLEAR : CLEAR);
          a[across] = moved;
          b[across] = moved;
        }
      }
    }
  }
}

/** Whether any stretch of any arrow passes through a box. */
function crossed(box: Rect, edges: LaidOutEdge[]): boolean {
  return edges.some((e) =>
    e.points.slice(1).some((b, i) => {
      const a = e.points[i]!;
      return overlaps(box, {
        x: Math.min(a.x, b.x) - 1,
        y: Math.min(a.y, b.y) - 1,
        width: Math.abs(a.x - b.x) + 2,
        height: Math.abs(a.y - b.y) + 2,
      });
    }),
  );
}

export type Heading = Rect & { free: boolean };

/**
 * Where a group's name goes: the first place along its head that no arrow
 * passes through. With none free, the name keeps the left and covers the line.
 */
export function heading(g: LaidOutGroup, edges: LaidOutEdge[]): Heading {
  const width = Math.min(textWidth(g.label, FONT.group), g.width - SPACING.groupPadding * 2);
  const height = FONT.group + 6;
  const y = g.y + 10;
  const first = g.x + SPACING.groupPadding;
  const last = g.x + g.width - SPACING.groupPadding - width;
  const places = [first, last];
  for (let x = first + 12; x < last; x += 12) places.push(x);
  for (const x of places) {
    if (!crossed({ x: x - 8, y: y - 2, width: width + 16, height: height + 4 }, edges))
      return { x, y, width, height, free: true };
  }
  return { x: first, y, width, height, free: false };
}

const headings = new WeakMap<LaidOutGroup, Heading>();

/** The place `arrange` found for a group's name. */
export const headingOf = (g: LaidOutGroup): Heading => headings.get(g) ?? heading(g, []);

/** Puts each arrow's label onto its line, where it covers nothing else. */
function seatLabels(scene: LaidOutScene): void {
  const taken: Rect[] = [
    ...scene.nodes,
    ...scene.parts,
    ...scene.images,
    ...(scene.figures ?? []),
    ...scene.groups.map((g) => heading(g, scene.edges)),
  ];
  for (const e of scene.edges) {
    const b = e.labelBox;
    if (!b) continue;
    const centre = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const pill = (p: Point): Rect => ({
      x: p.x - b.width / 2 - 8,
      y: p.y - b.height / 2 - 2,
      width: b.width + 16,
      height: b.height + 4,
    });
    let best: Point | undefined;
    let score = Infinity;
    e.points.slice(1).forEach((q, i) => {
      const p = e.points[i]!;
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      const upright = Math.abs(q.x - p.x) < Math.abs(q.y - p.y);
      // Room along the line for the pill, and for the line to show at both ends.
      const half = (upright ? b.height + 4 : b.width + 16) / 2 + 9;
      if (length < half * 2) return;
      for (let t = half; t <= length - half; t += 4) {
        const at = { x: p.x + ((q.x - p.x) * t) / length, y: p.y + ((q.y - p.y) * t) / length };
        const box = pill(at);
        if (taken.some((r) => overlaps(box, r))) continue;
        // Near where the layout wanted it, and not on other arrows.
        const others = scene.edges.filter((o) => o !== e);
        const cost =
          Math.hypot(at.x - centre.x, at.y - centre.y) + (crossed(box, others) ? 400 : 0);
        if (cost < score) [best, score] = [at, cost];
      }
    });
    if (best) {
      b.x = best.x - b.width / 2;
      b.y = best.y - b.height / 2;
    }
    taken.push(pill({ x: b.x + b.width / 2, y: b.y + b.height / 2 }));
  }
}

/** The left edge of what is drawn under the titles. */
function contentLeft(scene: LaidOutScene): number {
  const xs = [
    ...[...scene.nodes, ...scene.parts, ...scene.images, ...scene.groups].map((r) => r.x),
    ...scene.labels.map((l) => l.x),
    ...scene.edges.flatMap((e) => e.points.map((p) => p.x)),
    ...scene.wires.flatMap((w) => w.points.map((p) => p.x)),
    ...(scene.figures ?? []).map((f) => {
      const rest = f.prims.filter((p, i) => !(i === 0 && p.t === "text" && p.x === 0 && p.y === 0));
      return f.x + Math.max(0, bounds(rest).x);
    }),
  ];
  return xs.length ? Math.min(...xs) : SPACING.margin;
}

export function arrange(scene: LaidOutScene): void {
  clearBorders(scene.edges, scene.groups);
  for (const g of scene.groups) headings.set(g, heading(g, scene.edges));
  seatLabels(scene);
  const left = contentLeft(scene);
  for (const box of [scene.title, scene.subtitle]) {
    if (!box) continue;
    const widest = Math.max(scene.title?.width ?? 0, scene.subtitle?.width ?? 0);
    box.x = Math.max(SPACING.margin, Math.min(left, scene.width - SPACING.margin - widest));
  }
}
