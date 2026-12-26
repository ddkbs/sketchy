/**
 * Shapes as signed distance functions (negative inside), in drawing pixels.
 * The volume renderer inflates them into clay.
 */
export type Sdf = (x: number, y: number) => number;

export const ellipse =
  (cx: number, cy: number, rx: number, ry: number): Sdf =>
  (x, y) => {
    const px = x - cx;
    const py = y - cy;
    const a = Math.hypot(px / rx, py / ry);
    const b = Math.hypot(px / (rx * rx), py / (ry * ry));
    return b < 1e-6 ? -Math.min(rx, ry) : (a * (a - 1)) / b;
  };

export const box =
  (x0: number, y0: number, w: number, h: number, round: number): Sdf =>
  (x, y) => {
    const r = Math.min(round, w / 2, h / 2);
    const qx = Math.abs(x - x0 - w / 2) - w / 2 + r;
    const qy = Math.abs(y - y0 - h / 2) - h / 2 + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };

/** A polygon with its corners rounded by `round`; the points are where it ends up. */
export function polygon(points: [number, number][], round: number): Sdf {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
  // Pulled in by the rounding, so the outline keeps its size.
  const inner = points.map(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    const k = Math.max(0, 1 - (round * 1.4) / d);
    return [cx + (x - cx) * k, cy + (y - cy) * k] as const;
  });
  return (x, y) => {
    let d = Infinity;
    let sign = 1;
    for (let i = 0, j = inner.length - 1; i < inner.length; j = i++) {
      const [xi, yi] = inner[i]!;
      const [xj, yj] = inner[j]!;
      const ex = xj - xi;
      const ey = yj - yi;
      const wx = x - xi;
      const wy = y - yi;
      const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t));
      const above = y >= yi;
      const below = y < yj;
      const side = ex * wy > ey * wx;
      if ((above && below && side) || (!above && !below && !side)) sign = -sign;
    }
    return sign * d - round;
  };
}

/** Joins two shapes like wet clay; `k` is how far the seam spreads. */
export const melt =
  (k: number, a: Sdf, b: Sdf): Sdf =>
  (x, y) => {
    const d = a(x, y);
    const e = b(x, y);
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    return Math.min(d, e) - h * h * k * 0.25;
  };
