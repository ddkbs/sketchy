import type { CSSProperties, ReactNode, RefObject } from "react";

/** Ways to keep the entry readable on the marble without putting it on a surface. */
export const TEXT_MODES = [
  ["invert", "Invertiert: Schrift kehrt sich auf der Tinte um"],
  ["hairline", "Haarlinien: Tinte wird unter dem Text fein"],
  ["print", "Druck: harte Papierkontur wie ein Aufkleber"],
  ["lens", "Linse: Marmor dahinter unscharf, ohne Farbe"],
] as const;
export type TextMode = (typeof TEXT_MODES)[number][0];

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const PAPER = "#f3eee3";

/**
 * Per mode: the text colour, the red of the syllable dot, and extra style for the text block.
 * "invert" blends by difference, so paper-coloured text turns ink on paper and paper on ink;
 * its dot is paper minus red, which comes out red again on the paper.
 */
function look(mode: TextMode): { ink: string; red: string; cls: string; style?: CSSProperties; head?: CSSProperties } {
  switch (mode) {
    case "invert":
      return { ink: PAPER, red: "#1daeba", cls: "mix-blend-difference" };
    case "print":
      return {
        ink: "#1d1d1f",
        red: "#d6402a",
        cls: "[paint-order:stroke_fill]",
        style: { WebkitTextStroke: `5px ${PAPER}` },
        head: { WebkitTextStroke: `14px ${PAPER}` },
      };
    default:
      return { ink: "#1d1d1f", red: "#d6402a", cls: "" };
  }
}

function Sense({ n, label, children, example }: { n: number; label: string; children: ReactNode; example: string }) {
  return (
    <li className="relative">
      {/* The number hangs in the margin, so every line starts on the headword's left edge. */}
      <span className="mr-2 font-bold md:absolute md:-left-8 md:mr-0">{n}.</span>
      <span className="mr-2 align-[2px] font-mono text-[12px] font-medium uppercase tracking-[0.14em] opacity-80">
        {label}
      </span>
      {children} <span className="italic opacity-80">“{example}”</span>
    </li>
  );
}

/** The hero as a dictionary entry: the name's everyday meaning first, then what it means here. */
export function Hero({ mode, entry }: { mode: TextMode; entry: RefObject<HTMLDivElement | null> }) {
  const { ink, red, cls, style, head } = look(mode);
  return (
    <section className="mx-auto flex min-h-svh max-w-[1240px] items-end px-4 pb-[12vh] pt-28 sm:px-8">
      <div ref={entry} className="relative w-full max-w-[640px]">
        {mode === "lens" && (
          <div
            aria-hidden
            className="absolute -inset-x-12 -inset-y-10 backdrop-blur-[7px]"
            style={{
              maskImage:
                "linear-gradient(to right, transparent, #000 56px, #000 calc(100% - 56px), transparent), linear-gradient(to bottom, transparent, #000 56px, #000 calc(100% - 56px), transparent)",
              maskComposite: "intersect",
            }}
          />
        )}

        <div className={`relative z-10 ${SERIF} ${cls}`} style={{ color: ink, ...style }}>
          <h1
            className="-ml-[0.04em] text-[clamp(76px,12.5vw,168px)] font-bold leading-[0.88] tracking-[-0.045em]"
            style={head}
          >
            sketch<span style={{ color: red }}>·</span>y
          </h1>

          <p
            className="mt-6 flex items-baseline gap-4 border-b pb-3 text-[clamp(17px,1.7vw,21px)]"
            style={{ borderColor: ink }}
          >
            <span>/ˈskɛtʃ.i/</span>
            <span className="italic">adjective</span>
          </p>

          <ol className="mt-6 max-w-[34em] space-y-4 text-[clamp(17px,1.5vw,19px)] leading-[1.55]">
            <Sense n={1} label="informal" example="a sketchy explanation.">
              Rough, unfinished; not quite to be trusted.
            </Sense>
            <Sense n={2} label="here" example="just make it sketchy.">
              Makes Claude draw its answers instead of writing walls of text: hand-drawn diagrams
              you click through step by step, right inside the chat.
            </Sense>
          </ol>
        </div>

        {/* Outside the blended text, so the button keeps its own colours in every mode. */}
        <div className="relative z-10 mt-9 flex flex-wrap items-center gap-x-6 gap-y-4 font-sans">
          <a
            href="#install"
            className="cursor-target inline-flex h-11 items-center rounded-[8px] border-[1.5px] border-[#1d1d1f] bg-[#1d1d1f] px-5 text-[15px] font-semibold text-[#fbf8f1] shadow-[3px_3px_0_#d6402a] transition-[transform,box-shadow] duration-150 hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#d6402a] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#d6402a]"
          >
            Get Sketchy
          </a>
          <p
            className={`font-mono text-[13px] ${cls}`}
            style={{ color: ink, ...(mode === "print" ? { WebkitTextStroke: `4px ${PAPER}` } : {}) }}
          >
            Open source · Claude, Cursor &amp; VS Code
          </p>
        </div>
      </div>
    </section>
  );
}
