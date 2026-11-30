import { useEffect, useRef, type ReactNode } from "react";
import { TAPE_CLASS, TAPE_STYLE, torn } from "./paper";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";

const PAPER_EDGE = torn(3.1);

/**
 * The note sways very gently around its tape, and barely stirs when the pointer sweeps past.
 */
function useSwing(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let angle = 0,
      vel = 0,
      raf = 0,
      lastX = 0,
      lastT = 0;
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      const b = el.getBoundingClientRect();
      const near =
        e.clientX > b.left - 160 &&
        e.clientX < b.right + 160 &&
        e.clientY > b.top - 60 &&
        e.clientY < b.bottom + 120;
      if (near && lastT) {
        const vx = (e.clientX - lastX) / Math.max(8, now - lastT);
        vel += Math.max(-0.04, Math.min(0.04, vx * 0.015));
      }
      lastX = e.clientX;
      lastT = now;
    };
    const tick = (ms: number) => {
      const rest = -1.2 + Math.sin(ms / 3600) * 0.3;
      vel += (rest - angle) * 0.006;
      vel *= 0.92;
      angle += vel;
      el.style.transform = `rotate(${angle.toFixed(3)}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [ref]);
}

function Sense({
  n,
  label,
  children,
  example,
}: {
  n: number;
  label: string;
  children: ReactNode;
  example: string;
}) {
  return (
    <li className="grid grid-cols-[1.3em_1fr] gap-x-1.5">
      <span className="font-bold">{n}.</span>
      <p>
        <span className="mr-1.5 align-[1px] font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#1d1d1f]/55">
          {label}
        </span>
        {children} <span className="italic text-[#1d1d1f]/60">“{example}”</span>
      </p>
    </li>
  );
}

/**
 * The hero: a dictionary entry for "sketchy" on a torn white note, hung on the marbled page
 * with a strip of yellow tape. Nothing else: no button, no fine print.
 */
export function Hero() {
  const note = useRef<HTMLDivElement>(null);
  useSwing(note);

  return (
    <section className="mx-auto flex min-h-svh max-w-[1240px] items-center px-4 pb-[14vh] pt-32 sm:px-8">
      <div
        ref={note}
        className="relative w-full max-w-[410px] origin-[50%_0] will-change-transform"
      >
        {/* The paper, with its shadow on the marble. */}
        <div className="drop-shadow-[0_18px_22px_rgba(40,28,14,.32)]">
          <div
            className={`relative bg-[#fffdf8] px-8 pb-10 pt-11 text-[#1d1d1f] sm:px-10 ${SERIF}`}
            style={{ clipPath: PAPER_EDGE }}
          >
            {/* A faint crease and the lower corner curling up. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(104deg, transparent 47%, rgba(0,0,0,.035) 49.5%, rgba(255,255,255,.6) 50.5%, transparent 53%), linear-gradient(160deg, transparent 62%, rgba(80,60,30,.07) 100%)",
              }}
            />

            <h1 className="relative -ml-[0.04em] text-[clamp(54px,6.4vw,84px)] font-bold leading-[0.9] tracking-[-0.045em]">
              sketch<span className="text-[#d6402a]">·</span>y
            </h1>
            <p className="relative mt-4 flex items-baseline gap-3 border-b border-[#1d1d1f]/20 pb-2.5 text-[16px] text-[#1d1d1f]/65">
              <span>/ˈskɛtʃ.i/</span>
              <span className="italic">adjective</span>
            </p>
            <ol className="relative mt-5 space-y-3.5 text-[15.5px] leading-[1.55]">
              <Sense n={1} label="informal" example="a sketchy map on a napkin.">
                Drawn by hand, quick and loose, like a sketch.
              </Sense>
              <Sense n={2} label="here" example="just make it sketchy.">
                Makes Claude draw its answers instead of writing walls of text: hand-drawn diagrams
                you click through step by step, right inside the chat.
              </Sense>
            </ol>
          </div>
        </div>

        {/* The yellow tape it hangs from, see-through like real tape. */}
        <div
          aria-hidden
          className={`absolute -top-4 left-1/2 h-9 w-32 -translate-x-1/2 -rotate-[4deg] ${TAPE_CLASS}`}
          style={TAPE_STYLE}
        />
      </div>
    </section>
  );
}
