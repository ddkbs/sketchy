import { motion, useReducedMotion } from "motion/react";
import rough from "roughjs";
import type { Options } from "roughjs/bin/core.js";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { useSeed } from "./store";

const gen = rough.generator();
type Path = { d: string; stroke: string; strokeWidth: number; fill?: string };

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h) % 100000;
};

/** A seed that is the page's seed plus something unique to this drawing (and its boil frame). */
export function useLocalSeed(boil = 0) {
  const page = useSeed();
  const id = useId();
  return 1 + ((hash(id) * 31 + page * 7919 + boil * 104729) % 2147483646);
}

/** Size of an element's parent, kept up to date. */
function useParentSize(ref: React.RefObject<Element | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const ro = new ResizeObserver(([e]) => {
      const box = e!.contentRect;
      const w = Math.round(parent.offsetWidth || box.width);
      const h = Math.round(parent.offsetHeight || box.height);
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    });
    ro.observe(parent);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** Lines "boil" while the parent is hovered: they are re-sketched a few times a second. */
function useBoil(ref: React.RefObject<Element | null>, on: boolean) {
  const [frame, setFrame] = useState(0);
  const still = useReducedMotion();
  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!on || still || !parent) return;
    let t: ReturnType<typeof setInterval> | undefined;
    const enter = () => {
      setFrame((f) => f + 1);
      t = setInterval(() => setFrame((f) => f + 1), 140);
    };
    const leave = () => clearInterval(t);
    parent.addEventListener("pointerenter", enter);
    parent.addEventListener("pointerleave", leave);
    return () => {
      clearInterval(t);
      parent.removeEventListener("pointerenter", enter);
      parent.removeEventListener("pointerleave", leave);
    };
  }, [ref, on, still]);
  return frame;
}

export type Shape = "rect" | "ellipse" | "circle" | "underline" | "marker" | "strike";

type RoughProps = {
  shape?: Shape;
  stroke?: string;
  fill?: string;
  fillStyle?: Options["fillStyle"];
  strokeWidth?: number;
  roughness?: number;
  hachureGap?: number;
  /** Space between the shape and the parent's edge, in px (negative draws outside). */
  inset?: number;
  /** Draw the lines in like a pen when the shape appears. */
  draw?: boolean;
  delay?: number;
  /** Re-sketch the lines while the parent is hovered. */
  boil?: boolean;
  className?: string;
  style?: CSSProperties;
};

/**
 * A hand-drawn shape that fills its parent (which needs `position: relative`). Drawn with
 * rough.js and the page seed, like Sketchy draws its scenes.
 */
export function Rough({
  shape = "rect",
  stroke = "var(--foreground)",
  fill,
  fillStyle = "hachure",
  strokeWidth = 1.5,
  roughness = 1.3,
  hachureGap,
  inset = 2,
  draw = false,
  delay = 0,
  boil = false,
  className = "",
  style,
}: RoughProps) {
  const ref = useRef<SVGSVGElement>(null);
  const { w, h } = useParentSize(ref);
  const frame = useBoil(ref, boil);
  const seed = useLocalSeed(frame);
  const still = useReducedMotion();

  const paths = useMemo<Path[]>(() => {
    if (!w || !h) return [];
    const o: Options = {
      seed,
      stroke,
      strokeWidth,
      roughness,
      fill,
      fillStyle,
      fillWeight: strokeWidth * 0.7,
      hachureGap: hachureGap ?? Math.max(5, strokeWidth * 4),
      bowing: 1.2,
      preserveVertices: false,
    };
    const i = inset;
    switch (shape) {
      case "rect":
        return gen.toPaths(gen.rectangle(i, i, w - 2 * i, h - 2 * i, o));
      case "ellipse":
        return gen.toPaths(gen.ellipse(w / 2, h / 2, w - 2 * i, h - 2 * i, o));
      case "circle":
        return gen.toPaths(gen.curve(loop(w, h, i, seed), { ...o, fill: undefined }));
      case "underline":
        return gen.toPaths(
          gen.curve(
            [
              [i, h - 3],
              [w * 0.35, h - 1],
              [w * 0.7, h - 4],
              [w - i, h - 2],
            ],
            { ...o, fill: undefined },
          ),
        );
      case "strike":
        return gen.toPaths(gen.line(i, h * 0.55, w - i, h * 0.45, o));
      case "marker":
        return gen.toPaths(
          gen.line(i, h * 0.62, w - i, h * 0.56, {
            ...o,
            stroke: stroke === "var(--foreground)" ? "var(--marker)" : stroke,
            strokeWidth: h * 0.55,
            roughness: 0.6,
            disableMultiStroke: true,
          }),
        );
    }
  }, [w, h, seed, shape, stroke, fill, fillStyle, strokeWidth, roughness, hachureGap, inset]);

  const animate = draw && !still;
  return (
    <svg
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute left-0 top-0 -z-10 overflow-visible ${className}`}
      width={w}
      height={h}
      style={{ ...style, opacity: shape === "marker" ? 0.85 : undefined }}
    >
      {paths.map((p, k) => {
        const filled = p.fill && p.fill !== "none";
        const look: CSSProperties = {
          stroke: p.stroke === "none" ? undefined : p.stroke,
          strokeWidth: p.strokeWidth,
          fill: filled ? p.fill : "none",
          strokeLinecap: "round",
          strokeLinejoin: "round",
        };
        if (!animate) return <path key={k} d={p.d} style={look} />;
        return (
          <motion.path
            key={`${k}-${seed}`}
            d={p.d}
            style={look}
            initial={filled ? { opacity: 0 } : { pathLength: 0 }}
            whileInView={filled ? { opacity: 1 } : { pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: filled ? 0.4 : 0.7, delay, ease: "easeInOut" }}
          />
        );
      })}
    </svg>
  );
}

/** A loop drawn around a word by hand: a bit more than once round, never quite closed. */
function loop(w: number, h: number, i: number, seed: number): [number, number][] {
  const pts: [number, number][] = [];
  const rx = w / 2 - i;
  const ry = h / 2 - i;
  const start = -2.4 + (seed % 7) * 0.05;
  for (let k = 0; k <= 13; k++) {
    const a = start + (k / 12) * Math.PI * 2.15;
    const wob = 1 + Math.sin(k * 1.7 + seed) * 0.05;
    pts.push([w / 2 + Math.cos(a) * rx * wob, h / 2 + Math.sin(a) * ry * wob + k * 0.4]);
  }
  return pts;
}

/**
 * A hand-drawn arrow in its own little SVG box (`w` × `h`), from one point to another with
 * a bend, drawn in when it scrolls into view.
 */
export function Arrow({
  w,
  h,
  from,
  to,
  bend = 0.25,
  stroke = "var(--foreground)",
  strokeWidth = 1.6,
  delay = 0,
  className = "",
}: {
  w: number;
  h: number;
  from: [number, number];
  to: [number, number];
  bend?: number;
  stroke?: string;
  strokeWidth?: number;
  delay?: number;
  className?: string;
}) {
  const seed = useLocalSeed();
  const still = useReducedMotion();
  const paths = useMemo(() => {
    const [x1, y1] = from;
    const [x2, y2] = to;
    const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
    const my = (y1 + y2) / 2 + (x2 - x1) * bend;
    const o: Options = { seed, stroke, strokeWidth, roughness: 1.1, bowing: 1 };
    const angle = Math.atan2(y2 - my, x2 - mx);
    const head = 11;
    const a1 = angle + Math.PI * 0.82;
    const a2 = angle - Math.PI * 0.82;
    return [
      ...gen.toPaths(
        gen.curve(
          [
            [x1, y1],
            [mx, my],
            [x2, y2],
          ],
          o,
        ),
      ),
      ...gen.toPaths(
        gen.linearPath(
          [
            [x2 + Math.cos(a1) * head, y2 + Math.sin(a1) * head],
            [x2, y2],
            [x2 + Math.cos(a2) * head, y2 + Math.sin(a2) * head],
          ],
          { ...o, roughness: 0.7 },
        ),
      ),
    ];
  }, [from, to, bend, seed, stroke, strokeWidth]);
  return (
    <svg
      aria-hidden
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className={`pointer-events-none overflow-visible ${className}`}
    >
      {paths.map((p, k) => (
        <motion.path
          key={`${k}-${seed}`}
          d={p.d}
          fill="none"
          style={{ stroke: p.stroke, strokeWidth: p.strokeWidth, strokeLinecap: "round" }}
          initial={still ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: k === 0 ? 0.8 : 0.25, delay: delay + (k === 0 ? 0 : 0.75) }}
        />
      ))}
    </svg>
  );
}
