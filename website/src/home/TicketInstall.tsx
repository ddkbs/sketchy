import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CLIENTS, act, shown } from "./install";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";

/**
 * Install as one ticket: pick where you work from a row of words, and the ticket shows the one
 * line you need. Tear off the stub (drag or click) to copy the command or open the link.
 */
export function TicketInstall() {
  const [pick, setPick] = useState(2);
  const [torn, setTorn] = useState(false);
  const c = CLIENTS[pick];

  const choose = (i: number) => {
    setPick(i);
    setTorn(false);
  };
  const tear = async () => {
    if (torn) return;
    setTorn(true);
    await act(c);
  };

  return (
    <section id="install" className="mx-auto max-w-[760px] px-4 text-center sm:px-8">
      <div className={SERIF}>
        <div className={LABEL}>Install</div>
        <h2 className="mt-3 text-[clamp(34px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.03em] text-[#1d1d1f]">
          Your ticket. <span className="text-[#d6402a]">Tear it off.</span>
        </h2>
      </div>

      {/* Where you work: plain words, the chosen one underlined in red. */}
      <div className={`mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[17px] ${SERIF}`}>
        {CLIENTS.map((x, i) => (
          <button
            key={x.id}
            type="button"
            onClick={() => choose(i)}
            className={`cursor-target border-b-2 pb-0.5 transition-colors ${
              i === pick ? "border-[#d6402a] text-[#1d1d1f]" : "border-transparent text-[#1d1d1f]/50 hover:text-[#1d1d1f]"
            }`}
          >
            {x.name}
          </button>
        ))}
      </div>

      {/* The ticket: paper left of the perforation, the stub right of it. */}
      <div className="relative mx-auto mt-10 flex h-[170px] max-w-[580px] text-left drop-shadow-[0_18px_18px_rgba(40,28,14,.26)]">
        <div className="relative flex min-w-0 flex-1 flex-col justify-center bg-[#fffdf8] py-5 pl-7 pr-6">
          <div className={LABEL}>Admit one · {c.name}</div>
          <div className="mt-3 break-all font-mono text-[13px] leading-[1.5] text-[#1d1d1f]">
            {c.kind === "copy" ? "$ " : "→ "}
            {shown(c)}
          </div>
          <p className={`mt-2 text-[14px] leading-snug text-[#1d1d1f]/60 ${SERIF}`}>{c.note}</p>
          {torn && (
            <motion.div
              initial={{ opacity: 0, scale: 1.5, rotate: -20 }}
              animate={{ opacity: 1, scale: 1, rotate: -10 }}
              className="absolute bottom-3 right-5 border-[2.5px] bg-[#fffdf8]/70 border-[#d6402a] px-2.5 py-1 font-mono text-[14px] font-bold tracking-[0.12em] text-[#d6402a]"
            >
              {c.kind === "copy" ? "COPIED" : "OPENED"}
            </motion.div>
          )}
        </div>
        <div className="relative w-[96px] shrink-0">
          {/* Perforation, with the punched half-circles at both ends. */}
          {!torn && (
            <>
              <span className="absolute inset-y-3 left-0 z-10 border-l-2 border-dotted border-[#1d1d1f]/25" />
              <span className="absolute -left-2.5 -top-2.5 z-10 h-5 w-5 rounded-full bg-[#efe9df]" />
              <span className="absolute -bottom-2.5 -left-2.5 z-10 h-5 w-5 rounded-full bg-[#efe9df]" />
            </>
          )}
          <AnimatePresence>
            {!torn && (
              <motion.button
                key={c.id}
                type="button"
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.6}
                onDragEnd={(_, info) => info.offset.x > 40 && tear()}
                onClick={tear}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ x: 120, y: 220, rotate: 30, opacity: 0, transition: { duration: 0.8, ease: [0.4, 0, 0.8, 0.4] } }}
                className="cursor-target absolute inset-0 flex cursor-grab flex-col items-center justify-center gap-1.5 bg-[#fffdf8] active:cursor-grabbing"
              >
                <span className="text-[22px] leading-none text-[#d6402a]">✂</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1d1d1f]/60">{c.verb}</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <p className={`mt-6 text-[15px] italic text-[#1d1d1f]/50 ${SERIF}`}>Free and open source. No account.</p>
    </section>
  );
}
