/** The small clay things a drawing may hold: slabs, beads, a database, a person. */
import { box, ellipse, melt, polygon } from "./shapes.js";
import { clayImage } from "./volume.js";

const flatRect = (x: number, y: number, w: number, h: number, r: number, color: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const flatEllipse = (cx: number, cy: number, rx: number, ry: number, color: string) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}"/>`;

/** The hues of the clay; the ones with text on them are deep enough to read white on. */
export const CLAY = {
  blue: "#2b6cf0",
  bright: "#3b82ff",
  mint: "#3fc79c",
  orange: "#ff9a2e",
  coral: "#ff6a4d",
  violet: "#8f5bff",
  pink: "#ff6fae",
  lemon: "#ffcb2b",
  cream: "#e4ded1",
  slate: "#5c5c6a",
  steel: "#9799bd",
  felt: "#1b1b1f",
} as const;

const key = (name: string, color: string, ...sizes: number[]) =>
  `${name}|${color}|${sizes.map((s) => Math.round(s * 2) / 2).join(",")}`;

/** Drops corners too close to matter: coastlines have hundreds. */
function thinned(points: [number, number][]): [number, number][] {
  if (points.length <= 24) return points;
  const gap = Math.max(1, points.length / 90);
  const out = [points[0]!];
  for (const p of points) {
    const last = out[out.length - 1]!;
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) > gap) out.push(p);
  }
  return out.length > 3 ? out : points;
}

/** A swollen rounded slab, for what matters most in a drawing. */
export function slab(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string = CLAY.blue,
): SVGImageElement {
  const image = clayImage(key("slab", color, width, height, radius), {
    x: 0,
    y: 0,
    width,
    height,
    layers: [{ color, shape: box(0, 0, width, height, radius) }],
    flat: flatRect(0, 0, width, height, radius, color),
  });
  return place(image, x, y);
}

/** A marble: markers, dots and steps. */
export function bead(cx: number, cy: number, r: number, color: string): SVGImageElement {
  const image = clayImage(key("bead", color, r), {
    x: 0,
    y: 0,
    width: r * 2,
    height: r * 2,
    layers: [{ color, shape: ellipse(r, r, r, r) }],
    flat: flatEllipse(r, r, r, r, color),
  });
  return place(image, cx - r, cy - r);
}

/** A swollen oval. */
export function blob(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string = CLAY.blue,
): SVGImageElement {
  const image = clayImage(key("blob", color, rx, ry), {
    x: 0,
    y: 0,
    width: rx * 2,
    height: ry * 2,
    layers: [{ color, shape: ellipse(rx, ry, rx, ry) }],
    flat: flatEllipse(rx, ry, rx, ry, color),
  });
  return place(image, cx - rx, cy - ry);
}

/** Small shapes keep their corners (a car window is no ball), coastlines their outline. */
function cornerRound(points: [number, number][]): number {
  if (points.length > 12) return 0.6;
  const side = (i: number) =>
    Math.max(...points.map((p) => p[i]!)) - Math.min(...points.map((p) => p[i]!));
  return Math.min(9, Math.min(side(0), side(1)) * 0.2);
}

/** An inflated polygon, such as one step of a pyramid. */
export function slabPolygon(
  points: [number, number][],
  color: string = CLAY.blue,
): SVGImageElement {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const local = points.map(([px, py]) => [px - x, py - y] as [number, number]);
  const image = clayImage(key("poly", color, ...local.flat()), {
    x: 0,
    y: 0,
    width: Math.max(...xs) - x,
    height: Math.max(...ys) - y,
    // Coastlines and other many-cornered outlines keep their shape.
    layers: [{ color, shape: polygon(thinned(local), cornerRound(local)) }],
    flat: `<polygon points="${local.join(" ")}" fill="${color}"/>`,
  });
  return place(image, x, y);
}

export const DRUM = { width: 34, height: 34 };

/** A database: three pucks stacked. */
export function drum(x: number, y: number, color: string): SVGImageElement {
  const { width, height } = DRUM;
  const puck = (top: number) => ({
    color,
    shape: melt(3, box(1, top + 3, width - 2, 8, 3), ellipse(width / 2, top + 4, width / 2 - 1, 4)),
  });
  const image = clayImage(key("drum", color), {
    x: 0,
    y: 0,
    width,
    height,
    layers: [puck(22), puck(11), puck(0)],
    flat: [22, 11, 0].map((top) => flatRect(1, top, width - 2, 11, 5, color)).join(""),
  });
  return place(image, x, y);
}

export const FIGURE = { width: 38, height: 40 };

/** A person: one swollen body with two bead eyes. */
export function figure(
  x: number,
  y: number,
  color: string,
  shown: number = FIGURE.width,
): SVGImageElement {
  const { width, height } = FIGURE;
  const eye = (cx: number) => ({ color: CLAY.felt, shape: ellipse(cx, 18, 2.6, 4.2) });
  const image = clayImage(key("figure", color), {
    x: 0,
    y: 0,
    width,
    height,
    layers: [
      {
        color,
        shape: melt(9, ellipse(19, 27, 18, 12.5), ellipse(18, 16, 14.5, 15)),
      },
      eye(16),
      eye(26),
    ],
    flat:
      flatEllipse(19, 22, 17, 18, color) +
      flatEllipse(16, 18, 2.6, 4.2, CLAY.felt) +
      flatEllipse(26, 18, 2.6, 4.2, CLAY.felt),
  });
  // The picture carries room for its shadow, which shrinks with it.
  const k = shown / width;
  const pad = -Number(image.getAttribute("x"));
  image.setAttribute("x", String(x - pad * k));
  image.setAttribute("y", String(y - pad * k));
  image.setAttribute("width", String((width + pad * 2) * k));
  image.setAttribute("height", String((height + pad * 2) * k));
  return image;
}

/** Cached pictures are worked out at the origin; this moves one into place. */
function place(image: SVGImageElement, x: number, y: number): SVGImageElement {
  image.setAttribute("x", String(Number(image.getAttribute("x")) + x));
  image.setAttribute("y", String(Number(image.getAttribute("y")) + y));
  return image;
}
