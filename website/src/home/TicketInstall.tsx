import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CLIENTS, act, shown, type Client } from "./install";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";

/** One accent band per ticket, from the page's few colours. */
const BANDS = ["#d6402a", "#3b6fb6", "#f6cf3a"];

/** The punched half-circles where the stub tears off, in the colour of the page behind. */
function Notches() {
  return (
    <>
      <span className="absolute -top-2.5 right-[92px] h-5 w-5 rounded-full bg-[#efe9df]" />
      <span className="absolute -bottom-2.5 right-[92px] h-5 w-5 rounded-full bg-[#efe9df]" />
      <span className="absolute inset-y-3 right-[101px] border-l-2 border-dotted border-[#1d1d1f]/30" />
    </>
  );
}

/** The ticket's face: band, client, what it admits. `big` adds the command and the note. */
function Face({ c, i, big = false }: { c: Client; i: number; big?: boolean }) {
  return (
    <div className="flex h-full">
      <div className="w-2.5 shrink-0" style={{ background: BANDS[i % BANDS.length] }} />
      <div className={`flex min-w-0 flex-1 flex-col justify-between py-4 pl-5 pr-[118px] ${SERIF}`}>
        <div>
          <div className={LABEL}>Admit one · No. {String(i + 1).padStart(3, "0")}</div>
          <div className={`mt-1 font-bold leading-[0.95] tracking-[-0.02em] text-[#1d1d1f] ${big ? "text-[34px]" : "text-[22px]"}`}>
            {c.name}
          </div>
        </div>
        {big ? (
          <div>
            <div className="mt-3 break-words rounded-sm bg-[#1d1d1f]/[.05] px-2.5 py-1.5 font-mono text-[12px] text-[#1d1d1f]">
              {c.kind === "copy" ? "$ " : "→ "}
              {shown(c)}
            </div>
            <p className="mt-2 text-[13px] leading-snug text-[#1d1d1f]/60">{c.note}</p>
          </div>
        ) : (
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1d1d1f]/45">sketchy</div>
        )}
      </div>
    </div>
  );
}

/** The stub on the right: drag it (or click it) to tear it off. */
function Stub({ c, onTear }: { c: Client; onTear: () => void }) {
  return (
    <motion.button
      type="button"
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.6}
      onDragEnd={(_, info) => info.offset.x > 50 && onTear()}
      onClick={onTear}
      exit={{ x: 140, y: 260, rotate: 32, opacity: 0, transition: { duration: 0.8, ease: [0.4, 0, 0.8, 0.4] } }}
      className="cursor-target absolute inset-y-0 right-0 flex w-[100px] cursor-grab flex-col items-center justify-center gap-2 bg-[#fffdf8] active:cursor-grabbing"
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#d6402a]">{c.verb}</span>
      <span className="text-[22px] leading-none text-[#1d1d1f]/70">✂</span>
      <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#1d1d1f]/40">tear →</span>
    </motion.button>
  );
}

/** One ticket, big enough to read: tear off its stub to copy the command or open the link. */
function Ticket({ c, i }: { c: Client; i: number }) {
  const [torn, setTorn] = useState(false);
  const tear = async () => {
    if (torn) return;
    setTorn(true);
    await act(c);
  };
  return (
    <motion.div
      initial={{ rotate: i ? 2.5 : -2.5 }}
      whileHover={{ rotate: 0, y: -6 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      className="relative h-[220px] w-full max-w-[500px] drop-shadow-[0_18px_18px_rgba(40,28,14,.25)]"
    >
      {/* Paper only left of the perforation, so the stub leaves a real gap when torn. */}
      <div className="absolute inset-y-0 left-0 right-[100px] bg-[#fffdf8]" />
      <div className="relative h-full">
        <Face c={c} i={i} big />
      </div>
      {!torn && <Notches />}
      <AnimatePresence>{!torn && <Stub key="stub" c={c} onTear={tear} />}</AnimatePresence>
      {torn && (
        <motion.button
          type="button"
          onClick={() => setTorn(false)}
          initial={{ opacity: 0, scale: 1.5, rotate: -20 }}
          animate={{ opacity: 1, scale: 1, rotate: -12 }}
          className="cursor-target absolute right-[118px] top-4 border-[3px] border-[#d6402a] bg-[#fffdf8]/70 px-3 py-1.5 font-mono text-[16px] font-bold tracking-[0.12em] text-[#d6402a]"
        >
          {c.kind === "copy" ? "COPIED" : "OPENED"}
        </motion.button>
      )}
    </motion.div>
  );
}

/**
 * Install as two tickets side by side: one for the Claude chat (the skill), one for every
 * other app (the MCP server). Tear off a stub to copy the command or open the download.
 */
export function TicketInstall() {
  return (
    <section id="install" className="mx-auto max-w-[1180px] px-4 sm:px-8">
      <div className={`mx-auto max-w-[760px] text-center ${SERIF}`}>
        <div className={LABEL}>Install</div>
        <h2 className="mt-3 text-[clamp(34px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.03em] text-[#1d1d1f]">
          Pick your ticket. <span className="text-[#d6402a]">Tear it off.</span>
        </h2>
        <p className="mt-4 text-[17px] leading-[1.55] text-[#1d1d1f]/70">Two ways in. Free, open source, no account.</p>
      </div>
      <div className="mt-14 flex flex-col items-center justify-center gap-10 lg:flex-row lg:gap-8">
        {CLIENTS.map((c, i) => (
          <Ticket key={c.id} c={c} i={i} />
        ))}
      </div>
    </section>
  );
}
