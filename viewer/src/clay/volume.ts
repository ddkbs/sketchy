/**
 * The clay renderer: a distance field goes in, a round glossy body comes out,
 * as a picture the drawing places like any other shape.
 *
 * 1. Volume: the shape is inflated like a balloon (membrane equation), so a
 *    disc becomes a sphere and every edge turns away before it ends.
 * 2. Light: one soft light from the upper right; the rim is lighter and paler
 *    than the middle.
 * 3. Shade is a change of hue, never black. Colours are mixed in OKLab.
 */
import { el } from "../draw.js";
import { pngUrl } from "./png.js";
import type { Sdf } from "./shapes.js";

/** One lump of clay; later layers lie on top and cast a soft shadow on earlier ones. */
export type Layer = { shape: Sdf; color: string };

export type Body = {
  /** The box the shapes live in; the picture grows past it for the shadow. */
  x: number;
  y: number;
  width: number;
  height: number;
  layers: Layer[];
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function toLab(color: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r! + 0.5363325363 * g! + 0.0514459929 * b!);
  const m = Math.cbrt(0.2119034982 * r! + 0.6806995451 * g! + 0.1073969566 * b!);
  const s = Math.cbrt(0.0883024619 * r! + 0.2817188376 * g! + 0.6299787005 * b!);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const gamma = (c: number) => 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function writeRgb(out: Uint8ClampedArray, at: number, L: number, a: number, b: number): void {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  out[at] = gamma(clamp01(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s));
  out[at + 1] = gamma(clamp01(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s));
  out[at + 2] = gamma(clamp01(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s));
}

/** Degrees the hue drifts in the light: blue to sky, yellow to lemon, pink to violet. */
function hueDrift(hue: number): number {
  if (hue < 20 || hue >= 310) return -20;
  if (hue < 110) return 15;
  if (hue < 200) return -8;
  return hue < 285 ? -22 : 10;
}

/** Shade, base, light and sheen of a colour: twelve OKLab numbers. */
function rampOf(color: string): number[] {
  const [L, a, b] = toLab(color);
  const chroma = Math.hypot(a, b);
  const hue = (Math.atan2(b, a) * 180) / Math.PI;
  const drift = hueDrift((hue + 360) % 360);
  const at = (l: number, c: number, turn: number) => {
    const h = ((hue + turn) * Math.PI) / 180;
    return [Math.min(0.985, l), Math.cos(h) * c, Math.sin(h) * c];
  };
  const stops =
    L < 0.35
      ? [
          at(L * 0.55, chroma, 0),
          at(L, chroma, 0),
          at(L + 0.06, chroma, 0),
          at(L + 0.27, chroma, 0),
        ]
      : [
          at(L * 0.8, chroma * 0.98, drift * -0.55),
          [L, a, b],
          at(L + (1 - L) * 0.3, chroma * 0.86, drift * 0.5),
          at(L + (1 - L) * 0.82, chroma * 0.4, drift),
        ];
  return stops.flat();
}

/** Solves the membrane equation inside the shape. Its square root is the height. */
function inflate(d: Float32Array, W: number, H: number): Float32Array {
  const h = new Float32Array(W * H);
  const cells: number[] = [];
  let depth = 1;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (d[i]! >= 0) continue;
      cells.push(i);
      if (-d[i]! > depth) depth = -d[i]!;
    }
  }
  // A start close to the truth saves most of the solving.
  for (const i of cells) h[i] = (-d[i]! * (2 * depth + d[i]!)) / 4;
  const omega = 2 / (1 + Math.sin(Math.PI / (2.4 * depth + 4)));
  const rounds = Math.ceil(depth * 1.7) + 12;
  for (let round = 0; round < rounds; round++) {
    for (const i of cells)
      h[i]! += omega * ((h[i - 1]! + h[i + 1]! + h[i - W]! + h[i + W]! + 1) / 4 - h[i]!);
  }
  // A light blur hides the pixel steps along the rim.
  const a = new Float32Array(h.length);
  const b = new Float32Array(h.length);
  for (let i = 1; i < h.length - 1; i++) a[i] = (h[i - 1]! + h[i]! * 2 + h[i + 1]!) / 4;
  for (let i = W; i < h.length - W; i++) b[i] = (a[i - W]! + a[i]! * 2 + a[i + W]!) / 4;
  return b;
}

/** Key light: upper right, in front. */
const LX = 0.44;
const LY = -0.6;
const LZ = 0.67;

type Picture = { href: string; pad: number };

const cache = new Map<string, Picture>();
/** Room around a body for its shadow, in drawing pixels. */
const PAD = 12;
/** Pictures stay below this many pixels; large bodies are smooth enough at less. */
const BUDGET = 130_000;

function paint(body: Body, pad: number): Picture {
  const w = body.width + pad * 2;
  const h = body.height + pad * 2;
  const scale = Math.min(3, Math.sqrt(BUDGET / (w * h)));
  const W = Math.max(4, Math.round(w * scale));
  const H = Math.max(4, Math.round(h * scale));
  const out = new Uint8ClampedArray(W * H * 4);
  const d = new Float32Array(W * H);
  body.layers.forEach((layer, n) => {
    const at = (px: number, py: number) =>
      layer.shape(body.x - pad + (px + 0.5) / scale, body.y - pad + (py + 0.5) / scale) * scale;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = at(x, y);
    const ramp = rampOf(layer.color);
    shadow(out, W, H, at, ramp, Math.min(body.height, body.width) * scale, n > 0);
    shade(out, W, H, d, ramp);
  });
  return { href: pngUrl(W, H, out), pad };
}

/** A soft shadow in the dark hue of the body, falling down and a little left. */
function shadow(
  out: Uint8ClampedArray,
  W: number,
  H: number,
  at: (x: number, y: number) => number,
  ramp: number[],
  size: number,
  onBody: boolean,
): void {
  const drop = Math.min(size * 0.09, 14);
  const blur = Math.min(size * 0.2, 24);
  const dark = new Uint8ClampedArray(3);
  writeRgb(dark, 0, ramp[0]! * 0.35, ramp[1]! * 0.4, ramp[2]! * 0.4);
  const strength = onBody ? 0.4 : 0.5;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = strength * smooth(blur, -blur * 0.4, at(x + drop * 0.35, y - drop));
      if (a <= 0.004) continue;
      blend(out, (y * W + x) * 4, dark[0]!, dark[1]!, dark[2]!, a);
    }
  }
}

/** Puts one pixel over what is there. */
function blend(
  out: Uint8ClampedArray,
  at: number,
  r: number,
  g: number,
  b: number,
  a: number,
): void {
  const under = (out[at + 3]! / 255) * (1 - a);
  const alpha = a + under;
  out[at] = (r * a + out[at]! * under) / alpha;
  out[at + 1] = (g * a + out[at + 1]! * under) / alpha;
  out[at + 2] = (b * a + out[at + 2]! * under) / alpha;
  out[at + 3] = alpha * 255;
}

function shade(
  out: Uint8ClampedArray,
  W: number,
  H: number,
  d: Float32Array,
  ramp: number[],
): void {
  const height = inflate(d, W, H);
  const rgb = new Uint8ClampedArray(3);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (d[i]! > 1.5) continue;
      const slope = Math.max(0.35, Math.hypot(d[i + 1]! - d[i - 1]!, d[i + W]! - d[i - W]!) / 2);
      const alpha = clamp01(0.5 - d[i]! / slope);
      if (!alpha) continue;

      const gx = (height[i - 1]! - height[i + 1]!) / 2;
      const gy = (height[i - W]! - height[i + W]!) / 2;
      const gz = Math.sqrt(Math.max(height[i]!, 0));
      const len = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
      const nx = gx / len;
      const ny = gy / len;
      const nz = gz / len;

      const facing = nx * LX + ny * LY + nz * LZ;
      const lit = clamp01((facing + 0.5) / 1.5);
      const rim = 1 - nz;
      const sheen = clamp01(rim * rim * rim * (0.14 + clamp01(0.5 + nx * 0.34 - ny * 0.5) * 1.12));
      const body = smooth(0.02, 0.62, lit);
      const light = smooth(0.6, 1, lit) * 0.6;
      const gloss = clamp01(facing) ** 26 * 0.3;

      const channel = (k: number, white: number) => {
        let v = ramp[k]! + (ramp[3 + k]! - ramp[k]!) * body;
        v += (ramp[6 + k]! - v) * light;
        v += (ramp[9 + k]! - v) * sheen;
        return v + (white - v) * gloss;
      };
      writeRgb(rgb, 0, channel(0, 0.99), channel(1, 0), channel(2, 0));
      blend(out, i * 4, rgb[0]!, rgb[1]!, rgb[2]!, alpha);
    }
  }
}

/**
 * The picture of a body, placed where its box is. `key` names the form and
 * colours; bodies with the same key are only worked out once.
 */
export function clayImage(key: string, body: Body): SVGImageElement {
  let picture = cache.get(key);
  if (!picture) {
    picture = paint(body, PAD);
    if (cache.size > 300) cache.clear();
    cache.set(key, picture);
  }
  const { pad } = picture;
  return el("image", {
    class: "clay-body",
    href: picture.href,
    x: body.x - pad,
    y: body.y - pad,
    width: body.width + pad * 2,
    height: body.height + pad * 2,
    preserveAspectRatio: "none",
  });
}
