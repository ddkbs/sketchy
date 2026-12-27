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
  /** SVG shapes of the silhouette, in the same coordinates. */
  flat: string;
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

/** Linear light to sRGB bytes; a table, because `**` per pixel is slow in WebKit. */
const GAMMA = Uint8ClampedArray.from({ length: 4096 }, (_, i) => {
  const c = i / 4095;
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
});
const byte = (c: number) => GAMMA[(clamp01(c) * 4095) | 0]!;

function writeRgb(out: Uint8ClampedArray, at: number, L: number, a: number, b: number): void {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  out[at] = byte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  out[at + 1] = byte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  out[at + 2] = byte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}

/** Degrees the hue leans in shade: blue to indigo, yellow to orange, pink to red. */
function shadeTurn(hue: number): number {
  if (hue < 20 || hue >= 310) return 10;
  if (hue < 110) return -9;
  if (hue < 200) return 5;
  return hue < 285 ? 12 : -6;
}

/**
 * Shade, base, light and rim of a colour: twelve OKLab numbers. Matte clay
 * stays close to its own colour: a hint of another hue below, a soft lift
 * towards the light.
 */
function rampOf(color: string): number[] {
  const [L, a, b] = toLab(color);
  const chroma = Math.hypot(a, b);
  const hue = (Math.atan2(b, a) * 180) / Math.PI;
  const turn = shadeTurn((hue + 360) % 360);
  const at = (l: number, c: number, by: number) => {
    const h = ((hue + by) * Math.PI) / 180;
    return [Math.min(0.97, l), Math.cos(h) * c, Math.sin(h) * c];
  };
  // Near-black clay needs more lift than colour to show its form.
  const lift = L < 0.35 ? 0.16 : (1 - L) * 0.34;
  return [
    ...at(L * 0.9, chroma, turn),
    L,
    a,
    b,
    ...at(L + lift * 0.55, chroma * 0.95, -turn * 0.4),
    ...at(L + lift, chroma * 0.78, -turn * 0.7),
  ];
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
  const inside = Int32Array.from(cells);
  const omega = 2 / (1 + Math.sin(Math.PI / (2.4 * depth + 4)));
  const rounds = Math.ceil(depth * 1.5) + 8;
  for (let round = 0; round < rounds; round++) {
    for (let k = 0; k < inside.length; k++) {
      const i = inside[k]!;
      h[i]! += omega * ((h[i - 1]! + h[i + 1]! + h[i - W]! + h[i + W]! + 1) / 4 - h[i]!);
    }
  }
  return h;
}

/** A light 3×3 blur: hides the pixel steps along the rim. */
function soften(h: Float32Array, W: number): Float32Array {
  const a = new Float32Array(h.length);
  const b = new Float32Array(h.length);
  for (let i = 1; i < h.length - 1; i++) a[i] = (h[i - 1]! + h[i]! * 2 + h[i + 1]!) / 4;
  for (let i = W; i < h.length - W; i++) b[i] = (a[i - W]! + a[i]! * 2 + a[i + W]!) / 4;
  return b;
}

/** Reads a grid of a `k`th of the resolution at full resolution. */
function upsample(
  small: Float32Array,
  w: number,
  h: number,
  W: number,
  H: number,
  k: number,
): Float32Array {
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const sy = Math.min(h - 1.001, Math.max(0, (y + 0.5) / k - 0.5));
    const y0 = sy | 0;
    const fy = sy - y0;
    for (let x = 0; x < W; x++) {
      const sx = Math.min(w - 1.001, Math.max(0, (x + 0.5) / k - 0.5));
      const x0 = sx | 0;
      const fx = sx - x0;
      const i = y0 * w + x0;
      out[y * W + x] =
        (small[i]! * (1 - fx) + small[i + 1]! * fx) * (1 - fy) +
        (small[i + w]! * (1 - fx) + small[i + w + 1]! * fx) * fy;
    }
  }
  return out;
}

/** Volumes are smooth, so they are solved on a coarse grid. */
function volume(d: Float32Array, W: number, H: number): Float32Array {
  let deepest = 0;
  for (let i = 0; i < d.length; i++) if (-d[i]! > deepest) deepest = -d[i]!;
  const k = Math.min(4, Math.max(1, Math.round(deepest / 14)));
  if (k === 1) return soften(inflate(d, W, H), W);
  const w = Math.ceil(W / k) + 1;
  const h = Math.ceil(H / k) + 1;
  const small = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(H - 1, Math.floor(y * k + k / 2));
    for (let x = 0; x < w; x++)
      small[y * w + x] = d[sy * W + Math.min(W - 1, Math.floor(x * k + k / 2))]! / k;
  }
  const heights = upsample(inflate(small, w, h), w, h, W, H, k);
  // A height is in square pixels.
  for (let i = 0; i < heights.length; i++) heights[i]! *= k * k;
  return soften(heights, W);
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
const BUDGET = 40_000;

function paint(body: Body, pad: number): Picture {
  const w = body.width + pad * 2;
  const h = body.height + pad * 2;
  const scale = Math.min(2.5, Math.sqrt(BUDGET / (w * h)));
  const W = Math.max(4, Math.round(w * scale));
  const H = Math.max(4, Math.round(h * scale));
  const out = new Uint8ClampedArray(W * H * 4);
  // Distance fields are smooth too: every other pixel is measured.
  const hw = (W >> 1) + 1;
  const hh = (H >> 1) + 1;
  const half = new Float32Array(hw * hh);
  body.layers.forEach((layer, n) => {
    for (let y = 0; y < hh; y++) {
      for (let x = 0; x < hw; x++)
        half[y * hw + x] =
          layer.shape(body.x - pad + (x * 2 + 1) / scale, body.y - pad + (y * 2 + 1) / scale) *
          scale;
    }
    const d = upsample(half, hw, hh, W, H, 2);
    const ramp = rampOf(layer.color);
    shadow(out, W, H, d, ramp, Math.min(body.height, body.width) * scale, n > 0);
    shade(out, W, H, d, ramp);
  });
  return { href: pngUrl(W, H, out), pad };
}

/** A soft shadow in the dark hue of the body, falling down and a little left. */
function shadow(
  out: Uint8ClampedArray,
  W: number,
  H: number,
  d: Float32Array,
  ramp: number[],
  size: number,
  onBody: boolean,
): void {
  const drop = Math.round(Math.min(size * 0.09, 14));
  const side = Math.round(drop * 0.35);
  const blur = Math.min(size * 0.2, 24);
  const dark = new Uint8ClampedArray(3);
  writeRgb(dark, 0, ramp[0]! * 0.35, ramp[1]! * 0.4, ramp[2]! * 0.4);
  const strength = onBody ? 0.24 : 0.3;
  for (let y = drop; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const distance = d[(y - drop) * W + Math.min(W - 1, x + side)]!;
      if (distance >= blur) continue;
      const a = strength * smooth(blur, -blur * 0.4, distance);
      if (a > 0.004) blend(out, (y * W + x) * 4, dark[0]!, dark[1]!, dark[2]!, a);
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
  const height = volume(d, W, H);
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
      // Below, away from the light, the colour leans to its shade.
      const under = smooth(0.68, -0.15, facing);
      // One broad, soft light from the upper right; no spot.
      const light = smooth(0.62, 1, facing) * 0.55;
      // The rim is a little lighter all the way round.
      const rim = smooth(0.3, 0.98, 1 - nz) * (0.42 + clamp01(0.5 + nx * 0.35 - ny * 0.45) * 0.3);

      const channel = (k: number) => {
        let v = ramp[3 + k]! + (ramp[k]! - ramp[3 + k]!) * under;
        v += (ramp[6 + k]! - v) * light;
        return v + (ramp[9 + k]! - v) * rim;
      };
      writeRgb(rgb, 0, channel(0), channel(1), channel(2));
      blend(out, i * 4, rgb[0]!, rgb[1]!, rgb[2]!, alpha);
    }
  }
}

type Job = { key: string; body: Body; images: SVGImageElement[] };

const waiting = new Map<string, Job>();
let scheduled = false;
/** How long one slice of painting may keep the page busy, in milliseconds. */
const SLICE = 14;

function remember(key: string, body: Body): Picture {
  let picture = cache.get(key);
  if (!picture) {
    picture = paint(body, PAD);
    if (cache.size > 300) cache.clear();
    cache.set(key, picture);
  }
  return picture;
}

function finishJob(job: Job): void {
  // Taken off the list first: a body that fails keeps its flat shape and stops nothing.
  waiting.delete(job.key);
  const picture = remember(job.key, job.body);
  for (const image of job.images) image.setAttribute("href", picture.href);
}

/** Paints a few bodies, then lets the page breathe. */
function work(): void {
  const start = performance.now();
  for (const job of waiting.values()) {
    finishJob(job);
    if (performance.now() - start > SLICE) break;
  }
  scheduled = waiting.size > 0;
  if (scheduled) setTimeout(work, 0);
}

/** Paints everything still waiting, for an export that cannot wait. */
export function settle(): void {
  for (const job of [...waiting.values()]) finishJob(job);
}

/** The body's flat silhouette, shown until its picture is ready. */
function silhouette(body: Body): string {
  const { x, y, width, height } = body;
  const view = `${x - PAD} ${y - PAD} ${width + PAD * 2} ${height + PAD * 2}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${body.flat}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * The picture of a body, placed where its box is. `key` names the form and
 * colours; bodies with the same key are only worked out once. In a page the
 * painting happens in slices; without one (server renders) it happens now.
 */
export function clayImage(key: string, body: Body): SVGImageElement {
  const image = el("image", {
    class: "clay-body",
    x: body.x - PAD,
    y: body.y - PAD,
    width: body.width + PAD * 2,
    height: body.height + PAD * 2,
    preserveAspectRatio: "none",
  });
  if (cache.has(key) || typeof requestAnimationFrame !== "function") {
    image.setAttribute("href", remember(key, body).href);
    return image;
  }
  image.setAttribute("href", silhouette(body));
  let job = waiting.get(key);
  if (!job) waiting.set(key, (job = { key, body, images: [] }));
  job.images.push(image);
  if (!scheduled) {
    scheduled = true;
    setTimeout(work, 0);
  }
  return image;
}
