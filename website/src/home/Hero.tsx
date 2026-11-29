import type { RefObject } from "react";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";

function Sense({ n, label, children, example }: { n: number; label: string; children: string; example: string }) {
  return (
    <li className="grid grid-cols-[1.6em_1fr] gap-x-2">
      <span className="font-bold">{n}.</span>
      <p>
        <span className="mr-2 align-[2px] font-mono text-[11px] uppercase tracking-[0.16em] text-[#1d1d1f]/55">
          {label}
        </span>
        {children}{" "}
        <span className="italic text-[#1d1d1f]/60">“{example}”</span>
      </p>
    </li>
  );
}

/**
 * The hero as a dictionary entry: the name's everyday meaning first, then what it means here.
 * The marbled ink keeps clear of this block (see `clear` on Marble).
 */
export function Hero({ entry }: { entry: RefObject<HTMLDivElement | null> }) {
  return (
    <section className="mx-auto flex min-h-screen max-w-[1240px] items-center px-5 pb-16 pt-28 sm:px-8">
      <div ref={entry} className={`${SERIF} max-w-[680px] text-[#1d1d1f]`}>
        <h1 className="text-[clamp(76px,12.5vw,168px)] font-bold leading-[0.9] tracking-[-0.045em]">
          sketch<span className="text-[#d6402a]">·</span>y
        </h1>
        <p className="mt-5 flex flex-wrap items-baseline gap-x-4 text-[clamp(18px,1.8vw,22px)] text-[#1d1d1f]/60">
          <span>/ˈskɛtʃ.i/</span>
          <span className="italic">adjective</span>
        </p>

        <ol className="mt-8 space-y-5 text-[clamp(17px,1.6vw,20px)] leading-[1.55]">
          <Sense n={1} label="informal" example="a sketchy explanation.">
            Rough, unfinished; not quite to be trusted.
          </Sense>
          <Sense n={2} label="here" example="just make it sketchy.">
            Makes Claude draw its answers instead of writing walls of text: hand-drawn diagrams
            you click through step by step, right inside the chat.
          </Sense>
        </ol>

        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 font-sans">
          <a
            href="#install"
            className="cursor-target inline-flex h-11 items-center rounded-[8px] border-[1.5px] border-[#1d1d1f] bg-[#1d1d1f] px-5 text-[15px] font-semibold text-[#fbf8f1] shadow-[3px_3px_0_#d6402a] transition-[transform,box-shadow] duration-150 hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#d6402a] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#d6402a]"
          >
            Get Sketchy
          </a>
          <p className="font-mono text-[12px] text-[#1d1d1f]/55">
            Open source · Claude, Cursor &amp; VS Code
          </p>
        </div>
      </div>
    </section>
  );
}
