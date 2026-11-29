const SERIF = "font-['Georgia','Times_New_Roman',serif]";
/** Paper-coloured glow: the text sits straight on the marbled ink and stays readable. */
const HALO =
  "[text-shadow:0_0_1px_#f3eee3,0_0_2px_#f3eee3,0_0_4px_#f3eee3,0_0_7px_#f3eee3,0_0_11px_#f3eee3,0_0_16px_#f3eee3,0_0_24px_#f3eee3]";

function Sense({ n, label, children, example }: { n: number; label: string; children: string; example: string }) {
  return (
    <li className="relative">
      {/* The number hangs in the margin, so every line starts on the headword's left edge. */}
      <span className="mr-2 font-bold md:absolute md:-left-8 md:mr-0">{n}.</span>
      <span className="mr-2 align-[2px] font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-[#1d1d1f]/75">
        {label}
      </span>
      {children} <span className="italic text-[#1d1d1f]/75">“{example}”</span>
    </li>
  );
}

/** The hero as a dictionary entry: the name's everyday meaning first, then what it means here. */
export function Hero() {
  return (
    <section className="mx-auto flex min-h-svh max-w-[1240px] items-end px-4 pb-[12vh] pt-28 sm:px-8">
      <div className={`${SERIF} ${HALO} w-full max-w-[640px] text-[#1d1d1f]`}>
        <h1 className="-ml-[0.04em] text-[clamp(76px,12.5vw,168px)] font-bold leading-[0.88] tracking-[-0.045em]">
          sketch<span className="text-[#d6402a]">·</span>y
        </h1>

        <p className="mt-6 flex items-baseline gap-4 border-b border-[#1d1d1f]/25 pb-3 text-[clamp(17px,1.7vw,21px)] text-[#1d1d1f]/80">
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

        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4 font-sans">
          <a
            href="#install"
            className="cursor-target inline-flex h-11 items-center rounded-[8px] border-[1.5px] border-[#1d1d1f] bg-[#1d1d1f] px-5 text-[15px] font-semibold text-[#fbf8f1] shadow-[3px_3px_0_#d6402a] transition-[transform,box-shadow] duration-150 [text-shadow:none] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#d6402a] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#d6402a]"
          >
            Get Sketchy
          </a>
          <p className="font-mono text-[13px] text-[#1d1d1f]/85">Open source · Claude, Cursor &amp; VS Code</p>
        </div>
      </div>
    </section>
  );
}
