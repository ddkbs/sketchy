/**
 * Figure shapes in the clay manner. Layouts say what a shape is (a bar, a
 * data line, a marker); what a scene marks as accent becomes glossy clay,
 * the rest stays matte and quiet.
 */
import type { Ink, Primitive } from "../../../src/figures/types.js";
import { arrowHead, el, mathLine, setSvgBody, text, type Pen } from "../draw.js";
import { painter } from "../painters.js";
import { CARD, GROUP_FILL, HIGHLIGHT, INK, INK_SOFT, MUTED } from "../palette.js";
import { bead, blob, CLAY, slab, slabPolygon } from "./objects.js";
import { roundedPolygon } from "./sketcher.js";
import { chevron, thin } from "./scene.js";
import {
  ACCENT,
  CHART,
  EDGE,
  HAIR,
  HUE_LINES,
  HUES,
  LINE,
  LINE_SOFT,
  SLICES,
  SURFACE,
  SURFACE_RAISED,
  THING_HUES,
} from "./tokens.js";

const series = (ink: Ink) => (/^s\d$/.test(ink) ? Number(ink[1]) : undefined);

function fillOf(ink: Ink): string {
  const s = series(ink);
  if (s !== undefined) return HUES[s]!;
  const fills: Partial<Record<Ink, string>> = {
    ink: INK,
    soft: INK_SOFT,
    muted: MUTED,
    grid: "#232329",
    card: CARD,
    group: GROUP_FILL,
    accent: ACCENT,
    blue: "#4c8dff",
    red: HIGHLIGHT,
  };
  return fills[ink]!;
}

/** Outlines and lines; pen ink turns into the quiet greys. */
function lineOf(ink: Ink, closed: boolean): string {
  const s = series(ink);
  if (s !== undefined) return HUE_LINES[s]!;
  if (ink === "ink") return closed ? EDGE : "#8b8b96";
  if (ink === "soft") return closed ? EDGE : LINE_SOFT;
  if (ink === "grid") return "#26262c";
  if (ink === "accent") return ACCENT;
  return fillOf(ink);
}

const textOf = (ink: Ink) => {
  const s = series(ink);
  if (s !== undefined) return HUE_LINES[s]!;
  return ink === "accent" ? INK : ink === "grid" ? MUTED : fillOf(ink);
};

/** Words that sit on a body of clay are written in the bright ink. */
export function prepare(prims: Primitive[]): Primitive[] {
  const bodies = prims.flatMap((p) => {
    if (p.t === "rect" && p.fill === "accent" && p.stroke !== "none")
      return [[p.x, p.y, p.x + p.w, p.y + p.h] as const];
    if (p.t === "ellipse" && p.fill === "accent")
      return [[p.cx - p.rx, p.cy - p.ry, p.cx + p.rx, p.cy + p.ry] as const];
    if (p.t === "poly" && p.closed && p.fill === "accent") {
      const xs = p.points.map((q) => q[0]);
      const ys = p.points.map((q) => q[1]);
      return [[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const];
    }
    return [];
  });
  if (!bodies.length) return prims;
  return prims.map((p) =>
    p.t === "text" &&
    bodies.some(([x0, y0, x1, y1]) => p.x > x0 && p.x < x1 && p.y >= y0 && p.y < y1)
      ? { ...p, color: "ink" as const }
      : p,
  );
}

/**
 * Colored pieces up to this size are things, and things are clay. Organic
 * outlines may be larger than boxes, which are often just a background.
 */
const thing = (ink: Ink | undefined, width: number, height: number, largest = 200) =>
  ink !== undefined &&
  series(ink) !== undefined &&
  Math.min(width, height) >= 10 &&
  Math.max(width, height) <= largest;

const clayHue = (ink: Ink) => THING_HUES[series(ink)!]!;

export function primitive(pen: Pen, p: Primitive, seed: string): SVGGElement {
  const g = el("g");
  switch (p.t) {
    case "rect":
      rect(g, p);
      break;
    case "line": {
      const color = lineOf(p.stroke ?? "ink", false);
      const width = Math.min(p.width ?? 1.5, 2) * 0.85;
      g.appendChild(
        el("line", {
          x1: p.x1,
          y1: p.y1,
          x2: p.x2,
          y2: p.y2,
          stroke: color,
          "stroke-width": width,
          "stroke-linecap": "round",
          "stroke-dasharray": p.dashed ? "3 5" : undefined,
        }),
      );
      const from = { x: p.x1, y: p.y1 };
      const to = { x: p.x2, y: p.y2 };
      if (p.arrow) g.appendChild(chevron(from, to, color, width));
      if (p.arrow === "both") g.appendChild(chevron(to, from, color, width));
      break;
    }
    case "poly":
      poly(g, p);
      break;
    case "area": {
      g.appendChild(
        el("path", {
          d: `M ${p.points.map(([x, y]) => `${x} ${y}`).join(" L ")} Z`,
          fill: series(p.fill) !== undefined ? HUE_LINES[series(p.fill)!]! : fillOf(p.fill),
          "fill-opacity": Math.min(p.opacity ?? 0.2, 0.55) * 0.4,
        }),
      );
      break;
    }
    case "circle": {
      if (thing(p.fill, p.r * 2, p.r * 2)) {
        g.appendChild(bead(p.cx, p.cy, p.r, clayHue(p.fill!)));
        break;
      }
      const fill = p.fill && p.fill !== "card" ? p.fill : undefined;
      // Markers and dots are marbles; an accent disc is a ball of clay.
      if (fill && (p.r <= 9 || fill === "accent")) {
        const color = fill === "accent" ? CLAY.bright : fill === "ink" ? CLAY.bright : fillOf(fill);
        g.appendChild(bead(p.cx, p.cy, p.r <= 9 ? p.r + 1 : p.r, color));
        break;
      }
      if (p.fill === "card" && p.r <= 9) {
        g.appendChild(bead(p.cx, p.cy, p.r + 0.5, CLAY.slate));
        break;
      }
      g.appendChild(
        el("circle", {
          cx: p.cx,
          cy: p.cy,
          r: p.r,
          fill: p.fill ? fillOf(p.fill) : "none",
          stroke: p.stroke === "none" ? "none" : lineOf(p.stroke ?? "ink", true),
          "stroke-width": 1.25,
        }),
      );
      break;
    }
    case "ellipse": {
      if ((p.fill === "accent" || thing(p.fill, p.rx * 2, p.ry * 2, 300)) && !p.dashed) {
        const color = p.fill === "accent" ? undefined : clayHue(p.fill!);
        g.appendChild(blob(p.cx, p.cy, p.rx, p.ry, color));
        break;
      }
      const stroke = p.stroke ?? "ink";
      const card = p.role === "card" && !p.fill;
      g.appendChild(
        el("ellipse", {
          cx: p.cx,
          cy: p.cy,
          rx: p.rx,
          ry: p.ry,
          fill: p.fill ? fillOf(p.fill) : card ? SURFACE : "none",
          stroke: card && (p.width ?? 1.6) > 1.2 ? HAIR : lineOf(stroke, true),
          "stroke-width": Math.min(p.width ?? 1.25, 1.5),
          "stroke-dasharray": p.dashed ? "3 5" : undefined,
        }),
      );
      break;
    }
    case "photo": {
      const id = `photo-${seed.replace(/[^\w-]/g, "_")}`;
      const frame = { x: p.x, y: p.y, width: p.w, height: p.h, rx: 14 };
      g.appendChild(el("clipPath", { id }, [el("rect", frame)]));
      g.appendChild(
        el("image", {
          href: p.url,
          x: p.x,
          y: p.y,
          width: p.w,
          height: p.h,
          preserveAspectRatio: "xMidYMid slice",
          "clip-path": `url(#${id})`,
        }),
      );
      g.appendChild(el("rect", { ...frame, fill: "none", stroke: HAIR }));
      g.classList.add("clay-photo");
      break;
    }
    case "custom": {
      g.setAttribute("data-painter", p.painter);
      painter(p.painter)?.paint(g, p, pen, seed);
      break;
    }
    case "icon": {
      const icon = el("g", {
        transform: `translate(${p.x} ${p.y}) scale(${p.size / p.vw} ${p.size / p.vh})`,
        color: p.color && p.color !== "ink" ? textOf(p.color) : INK_SOFT,
        class: "clay-icon",
      });
      // Icon bodies come from the bundled Iconify sets, not from user input.
      setSvgBody(icon, thin(p.body));
      g.appendChild(icon);
      break;
    }
    case "wedge":
      wedge(g, p);
      break;
    case "text": {
      const lh = Math.round(p.size * 1.3);
      const top = p.baseline === "middle" ? p.y - lh / 2 : p.baseline === "bottom" ? p.y - lh : p.y;
      const o = {
        size: p.size,
        color: textOf(p.color ?? "ink"),
        anchor: p.anchor ?? ("start" as const),
        weight: p.weight && p.weight >= 600 ? 600 : 500,
      };
      g.appendChild(
        p.text.includes("$")
          ? mathLine({ ...o, x: p.x, baseline: top + lh * 0.74, text: p.text })
          : text({ ...o, x: p.x, y: top, lines: [p.text] }),
      );
      break;
    }
  }
  return g;
}

function rect(g: SVGGElement, p: Extract<Primitive, { t: "rect" }>): void {
  const fill = p.fill;
  const card = p.role === "card";
  // Cards and panels are very round.
  const radius = card ? Math.max(p.radius ?? 0, 14) : p.w >= 100 && p.h >= 60 ? 18 : p.radius;
  const round = Math.min(radius ?? Math.min(14, Math.min(p.w, p.h) * 0.36), p.w / 2, p.h / 2);
  const box = { x: p.x, y: p.y, width: Math.max(0, p.w), height: Math.max(0, p.h), rx: round };
  if (fill === "accent" && p.stroke !== "none" && p.w >= 12 && p.h >= 12) {
    g.appendChild(slab(p.x, p.y, p.w, p.h, Math.max(round, 7), CLAY.blue));
    return;
  }
  if (p.role !== "data" && !p.dashed && thing(fill, p.w, p.h)) {
    g.appendChild(slab(p.x, p.y, p.w, p.h, Math.max(round, 7), clayHue(fill!)));
    return;
  }
  const s = fill ? series(fill) : undefined;
  const paint = p.role === "data" && s !== undefined ? CHART[s]! : fill && fillOf(fill);
  // A tint behind a row, not an object of its own.
  const tint = fill === "accent";
  if (tint && p.stroke === "none" && p.w > 60)
    Object.assign(box, { x: p.x + 3, y: p.y + 2, width: p.w - 6, height: p.h - 4, rx: 9 });
  g.appendChild(
    el("rect", {
      ...box,
      class: "clay-surface",
      fill: fill ? (fill === "card" ? SURFACE : paint) : card ? SURFACE : "none",
      "fill-opacity": tint ? 0.2 : undefined,
      stroke:
        p.stroke === "none" || s !== undefined
          ? "none"
          : card || (p.stroke ?? "ink") === "soft"
            ? HAIR
            : lineOf(p.stroke ?? "ink", true),
      "stroke-width": p.stroke === "none" ? undefined : Math.min(p.width ?? 1, 1.25),
      "stroke-dasharray": p.dashed ? "3 5" : undefined,
    }),
  );
}

function poly(g: SVGGElement, p: Extract<Primitive, { t: "poly" }>): void {
  const stroke = p.stroke ?? "ink";
  const points = p.points.map(([x, y]) => `${x},${y}`).join(" ");
  if (p.marker)
    g.appendChild(
      el("polyline", {
        points,
        fill: "none",
        stroke: ACCENT,
        "stroke-width": 10,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-opacity": 0.3,
      }),
    );
  if (p.closed) {
    if (p.fill === "accent") {
      g.appendChild(slabPolygon(p.points, CLAY.blue));
      return;
    }
    const s = p.fill ? series(p.fill) : undefined;
    const d = roundedPolygon(p.points, 10);
    const xs = p.points.map((q) => q[0]);
    const ys = p.points.map((q) => q[1]);
    const size = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] as const;
    // A small country can be clay; a big one would drown the map.
    const largest = p.role === "region" ? 90 : 300;
    if (p.role !== "level" && thing(p.fill, ...size, largest)) {
      g.appendChild(slabPolygon(p.points, clayHue(p.fill!)));
      return;
    }
    if (p.role === "card") {
      g.appendChild(
        el("path", { d, class: "clay-surface", fill: SURFACE, stroke: HAIR, "stroke-width": 1.25 }),
      );
      return;
    }
    // Levels of a pyramid or funnel stay quiet; only a marked one is colored.
    const quiet = p.role === "level" ? s !== undefined || p.fill === "grid" : false;
    g.appendChild(
      el("path", {
        d,
        class: "clay-surface",
        fill: p.fill ? (quiet ? SURFACE_RAISED : fillOf(p.fill)) : "none",
        "fill-opacity": p.role === "region" ? 0.75 : undefined,
        stroke: quiet ? HAIR : s !== undefined ? "none" : lineOf(stroke, true),
        "stroke-width": 1.25,
      }),
    );
    return;
  }
  const color = p.role === "data" && stroke === "ink" ? "#6c9bff" : lineOf(stroke, false);
  const width = Math.min(p.width ?? 2, 2.5) * 0.85;
  g.appendChild(
    el("polyline", {
      points,
      fill: "none",
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "stroke-dasharray": p.dashed ? "3 6" : undefined,
    }),
  );
  const head = (from: [number, number], tip: [number, number]) =>
    g.appendChild(chevron({ x: from[0], y: from[1] }, { x: tip[0], y: tip[1] }, color, width));
  if (p.arrow && p.points.length > 1) {
    // A head aims along the last stretch long enough to have a direction.
    const back = (list: [number, number][]) => {
      const tip = list[list.length - 1]!;
      return (
        [...list].reverse().find(([x, y]) => Math.hypot(x - tip[0], y - tip[1]) > 4) ?? list[0]!
      );
    };
    head(back(p.points), p.points[p.points.length - 1]!);
    if (p.arrow === "both") head(back([...p.points].reverse()), p.points[0]!);
  }
}

/** A ring segment; the pie's middle stays open and the slices stand apart. */
function wedge(g: SVGGElement, p: Extract<Primitive, { t: "wedge" }>): void {
  const inner = p.r * 0.56;
  const sweep = Math.min(p.to - p.from, Math.PI * 2 - 1e-3);
  const gap = sweep < Math.PI * 1.9 ? Math.min(0.016, sweep / 4) : 0;
  const at = (a: number, r: number) => `${p.cx + Math.sin(a) * r} ${p.cy - Math.cos(a) * r}`;
  const a = p.from + gap;
  const b = p.from + sweep - gap;
  const large = b - a > Math.PI ? 1 : 0;
  const s = series(p.fill);
  g.appendChild(
    el("path", {
      d: `M ${at(a, p.r)} A ${p.r} ${p.r} 0 ${large} 1 ${at(b, p.r)} L ${at(b, inner)} A ${inner} ${inner} 0 ${large} 0 ${at(a, inner)} Z`,
      fill: s !== undefined ? SLICES[s]! : fillOf(p.fill),
      "fill-opacity": p.fill === "accent" ? undefined : 0.82,
      stroke: LINE,
      "stroke-opacity": 0,
    }),
  );
}
