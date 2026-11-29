import { useEffect, useRef, type ReactNode } from "react";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";

/** A ragged outline in percent: every edge wobbles a little, the bottom is torn off. */
function torn(seed: number) {
  const r = (i: number) => Math.abs(Math.sin(i * 12.9898 + seed) * 43758.5453) % 1;
  const pts: string[] = [];
  for (let x = 0; x <= 100; x += 4) pts.push(`${x}% ${(r(x) * 0.8).toFixed(2)}%`);
  for (let y = 4; y <= 96; y += 4) pts.push(`${(100 - r(y + 50) * 1.1).toFixed(2)}% ${y}%`);
  for (let x = 100; x >= 0; x -= 2.5) pts.push(`${x}% ${(100 - r(x + 90) * 2.6).toFixed(2)}%`);
  for (let y = 96; y >= 4; y -= 4) pts.push(`${(r(y + 130) * 1.1).toFixed(2)}% ${y}%`);
  return `polygon(${pts.join(",")})`;
}
const PAPER_EDGE = torn(3.1);
/** Tape ends are cut with scissors: a fine zigzag on the left and right. */
const TAPE_EDGE = (() => {
  const pts: string[] = [];
  for (let y = 0; y <= 100; y += 12.5) pts.push(`${y % 25 === 0 ? 0 : 3}% ${y}%`);
  for (let y = 100; y >= 0; y -= 12.5) pts.push(`${y % 25 === 0 ? 100 : 97}% ${y}%`);
  return `polygon(${pts.join(",")})`;
})();

/**
 * The note swings around its tape like a spring: a slow idle sway, plus a push whenever the
 * pointer sweeps past it.
 */
function useSwing(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let angle = 0, vel = 0, raf = 0, lastX = 0, lastT = 0;
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      const b = el.getBoundingClientRect();
      const near = e.clientX > b.left - 160 && e.clientX < b.right + 160 && e.clientY > b.top - 60 && e.clientY < b.bottom + 120;
      if (near && lastT) {
        const vx = (e.clientX - lastX) / Math.max(8, now - lastT);
        vel += Math.max(-0.5, Math.min(0.5, vx * 0.12));
      }
      lastX = e.clientX;
      lastT = now;
    };
    const tick = (ms: number) => {
      const rest = -1.6 + Math.sin(ms / 1900) * 0.9;
      vel += (rest - angle) * 0.012;
      vel *= 0.965;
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

function Sense({ n, label, children, example }: { n: number; label: string; children: ReactNode; example: string }) {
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
 * with a strip of yellow tape. It swings a little.
 */
export function Hero() {
  const note = useRef<HTMLDivElement>(null);
  useSwing(note);

  return (
    <section className="mx-auto flex min-h-svh max-w-[1240px] items-center px-4 pb-16 pt-28 sm:px-8">
      <div ref={note} className="relative w-full max-w-[440px] origin-[50%_0] will-change-transform sm:ml-[3vw]">
        {/* The paper, with its shadow on the marble. */}
        <div className="drop-shadow-[0_18px_22px_rgba(40,28,14,.32)]">
          <div
            className={`relative bg-[#fffdf8] px-8 pb-9 pt-11 text-[#1d1d1f] sm:px-10 ${SERIF}`}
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
              <Sense n={1} label="informal" example="a sketchy explanation.">
                Rough, unfinished; not quite to be trusted.
              </Sense>
              <Sense n={2} label="here" example="just make it sketchy.">
                Makes Claude draw its answers instead of writing walls of text: hand-drawn
                diagrams you click through step by step, right inside the chat.
              </Sense>
            </ol>
            <div className="relative mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 font-sans">
              <a
                href="#install"
                className="cursor-target inline-flex h-10 items-center rounded-[7px] border-[1.5px] border-[#1d1d1f] bg-[#1d1d1f] px-4 text-[14px] font-semibold text-[#fbf8f1] shadow-[3px_3px_0_#d6402a] transition-[transform,box-shadow] duration-150 hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#d6402a] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#d6402a]"
              >
                Get Sketchy
              </a>
              <span className="font-mono text-[11.5px] text-[#1d1d1f]/55">
                Open source · Claude, Cursor &amp; VS Code
              </span>
            </div>
          </div>
        </div>

        {/* The yellow tape it hangs from, see-through like real tape. */}
        <div
          aria-hidden
          className="absolute -top-4 left-1/2 h-9 w-32 -translate-x-1/2 -rotate-[4deg] bg-[#f6cf3a]/80 mix-blend-multiply shadow-[0_1px_2px_rgba(0,0,0,.12)]"
          style={{
            clipPath: TAPE_EDGE,
            backgroundImage: "linear-gradient(180deg, rgba(255,255,255,.35), transparent 40%, rgba(0,0,0,.05))",
          }}
        />
      </div>
    </section>
  );
}
