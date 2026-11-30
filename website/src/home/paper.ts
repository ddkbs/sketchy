/**
 * A ragged outline in percent for clip-path: every edge wobbles a little, the bottom is torn
 * off. `wobble` scales the side and top edges, `tear` the bottom (both in percent of the box).
 */
export function torn(seed: number, wobble = 1, tear = 2.6) {
  const r = (i: number) => Math.abs(Math.sin(i * 12.9898 + seed) * 43758.5453) % 1;
  const pts: string[] = [];
  for (let x = 0; x <= 100; x += 4) pts.push(`${x}% ${(r(x) * 0.8 * wobble).toFixed(2)}%`);
  for (let y = 4; y <= 96; y += 4)
    pts.push(`${(100 - r(y + 50) * 1.1 * wobble).toFixed(2)}% ${y}%`);
  for (let x = 100; x >= 0; x -= 2.5) pts.push(`${x}% ${(100 - r(x + 90) * tear).toFixed(2)}%`);
  for (let y = 96; y >= 4; y -= 4) pts.push(`${(r(y + 130) * 1.1 * wobble).toFixed(2)}% ${y}%`);
  return `polygon(${pts.join(",")})`;
}

/** Tape ends cut with scissors: a fine zigzag on the left and right. */
export const TAPE_EDGE = (() => {
  const pts: string[] = [];
  for (let y = 0; y <= 100; y += 12.5) pts.push(`${y % 25 === 0 ? 0 : 3}% ${y}%`);
  for (let y = 100; y >= 0; y -= 12.5) pts.push(`${y % 25 === 0 ? 100 : 97}% ${y}%`);
  return `polygon(${pts.join(",")})`;
})();

/** Yellow see-through tape, as Tailwind classes plus the style that cuts its ends. */
export const TAPE_CLASS = "bg-[#f6cf3a]/80 mix-blend-multiply shadow-[0_1px_2px_rgba(0,0,0,.12)]";
export const TAPE_STYLE = {
  clipPath: TAPE_EDGE,
  backgroundImage:
    "linear-gradient(180deg, rgba(255,255,255,.35), transparent 40%, rgba(0,0,0,.05))",
};
