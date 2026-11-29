import { useEffect, useRef, useState } from "react";
import { redraw, setMood } from "./store";

/** The mouse is a pencil: its tip is the hot spot. */
const CURSOR = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30"><g stroke="#1d1d1f" stroke-width="1.4" stroke-linejoin="round"><path d="M2 28l2.4-7.6L20.6 4.2a2.6 2.6 0 0 1 3.7 0l1.5 1.5a2.6 2.6 0 0 1 0 3.7L9.6 25.6z" fill="#ffe58a"/><path d="M2 28l2.4-7.6 5.2 5.2z" fill="#f3d6a4"/><path d="M2 28l1-3.2 2.2 2.2z" fill="#1d1d1f"/><path d="M18.4 6.4l5.2 5.2" fill="none"/><path d="M20.6 4.2a2.6 2.6 0 0 1 3.7 0l1.5 1.5a2.6 2.6 0 0 1 0 3.7l-1.6 1.6-5.2-5.2z" fill="#f4a3b4"/></g></svg>`,
)}") 2 28, auto`;

/**
 * A faint graphite line follows the pointer and fades, as if the visitor were sketching on
 * the page. Mouse and pen only, and never with reduced motion.
 */
export function PencilTrail({ on }: { on: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const fine = matchMedia("(pointer: fine)").matches;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine) return;
    document.documentElement.style.cursor = CURSOR;
    const style = document.createElement("style");
    style.textContent = `a,button,[role=button]{cursor:${CURSOR}}`;
    document.head.appendChild(style);
    if (calm || !on) {
      return () => {
        document.documentElement.style.cursor = "";
        style.remove();
      };
    }

    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => {
      c.width = innerWidth * dpr;
      c.height = innerHeight * dpr;
    };
    size();
    const points: { x: number; y: number; t: number }[] = [];
    let raf = 0;
    const ink = () => getComputedStyle(document.documentElement).getPropertyValue("--foreground").trim() || "#1d1d1f";
    let color = ink();

    const paint = () => {
      const now = performance.now();
      while (points.length && now - points[0]!.t > 700) points.shift();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.lineCap = "round";
      ctx.strokeStyle = color;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1]!;
        const b = points[i]!;
        const life = 1 - (now - b.t) / 700;
        ctx.globalAlpha = Math.max(0, life) * 0.4;
        ctx.lineWidth = 0.6 + life * 1.1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      raf = points.length ? requestAnimationFrame(paint) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const jitter = () => (Math.random() - 0.5) * 0.8;
      points.push({ x: e.clientX + jitter(), y: e.clientY + jitter(), t: performance.now() });
      if (!raf) {
        color = ink();
        raf = requestAnimationFrame(paint);
      }
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      removeEventListener("resize", size);
      ctx.clearRect(0, 0, c.width, c.height);
      document.documentElement.style.cursor = "";
      style.remove();
    };
  }, [on]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60] h-screen w-screen"
    />
  );
}

/** The little toolbox in the corner: re-sketch the page, or put the pencil away. */
export function Toolbox() {
  const [trail, setTrail] = useState(() => localStorage.getItem("sketchy-trail") !== "off");
  const [spin, setSpin] = useState(0);
  useEffect(() => localStorage.setItem("sketchy-trail", trail ? "on" : "off"), [trail]);
  return (
    <>
      <PencilTrail on={trail} />
      <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 font-hand text-[16px]">
        <button
          type="button"
          onClick={() => {
            redraw();
            setSpin((s) => s + 1);
            setMood("proud", 1600);
          }}
          className="group flex items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-card px-3 py-1 font-bold text-foreground shadow-[2px_2px_0_var(--foreground)] transition-transform hover:-rotate-2 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          title="Draw the whole page again, a little differently"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-4 transition-transform duration-500"
            style={{ transform: `rotate(${spin * 360}deg)` }}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
          </svg>
          redraw
        </button>
        <button
          type="button"
          onClick={() => setTrail((t) => !t)}
          aria-pressed={trail}
          className="hidden rounded-full border-[1.5px] border-foreground/40 bg-card/80 px-3 py-1 text-muted-foreground transition-colors hover:text-foreground [@media(pointer:fine)]:block"
          title="Pencil trail on or off"
        >
          {trail ? "pencil on" : "pencil off"}
        </button>
      </div>
    </>
  );
}
