import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CLIENTS, act, shown, type Client } from "./install";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";

/** One accent band per ticket, from the page's few colours. */
const BANDS = ["#d6402a", "#1d1d1f", "#f6cf3a", "#3b6fb6", "#2f7a5b", "#8a5cc2"];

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
            {/* In the hand only the left edge shows, so each word gets its own line there. */}
            {big ? c.name : c.name.split(" ").map((w) => <div key={w}>{w}</div>)}
          </div>
        </div>
        {big ? (
          <div>
            <div className="mt-3 break-all rounded-sm bg-[#1d1d1f]/[.05] px-2.5 py-1.5 font-mono text-[12px] text-[#1d1d1f]">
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

/**
 * Install as tickets: one perforated ticket per client, fanned out like a hand of cards. Pick
 * one and it flies to the front; tear off its stub to copy the command or open the link.
 */
export function TicketInstall() {
  const [pick, setPick] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [torn, setTorn] = useState(false);
  const n = CLIENTS.length;

  const choose = (i: number) => {
    setTorn(false);
    setPick(i);
  };
  const tear = async () => {
    if (pick === null || torn) return;
    setTorn(true);
    await act(CLIENTS[pick]);
  };

  return (
    <section id="install" className="mx-auto max-w-[1180px] px-4 sm:px-8">
      <div className={`mx-auto max-w-[760px] text-center ${SERIF}`}>
        <div className={LABEL}>Install</div>
        <h2 className="mt-3 text-[clamp(34px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.03em] text-[#1d1d1f]">
          Pick your ticket. <span className="text-[#d6402a]">Tear it off.</span>
        </h2>
        <p className="mt-4 text-[17px] leading-[1.55] text-[#1d1d1f]/70">One ticket per place you work. Free, open source, no account.</p>
      </div>

      {/* The chosen ticket, front and centre. */}
      <div className="mt-10 flex h-[230px] items-center justify-center">
        <AnimatePresence mode="wait">
          {pick === null ? (
            <motion.p key="hint" exit={{ opacity: 0 }} className={`text-[19px] italic text-[#1d1d1f]/55 ${SERIF}`}>
              ↓ pick a ticket from the hand
            </motion.p>
          ) : (
            <motion.div
              key={CLIENTS[pick].id}
              layoutId={`ticket-${CLIENTS[pick].id}`}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              className="relative h-[210px] w-full max-w-[560px] drop-shadow-[0_18px_18px_rgba(40,28,14,.28)]"
            >
              {/* Paper only left of the perforation, so the stub leaves a real gap when torn. */}
              <div className="absolute inset-y-0 left-0 right-[100px] bg-[#fffdf8]" />
              <div className="relative h-full">
                <Face c={CLIENTS[pick]} i={pick} big />
              </div>
              {!torn && <Notches />}
              <AnimatePresence>{!torn && <Stub key="stub" c={CLIENTS[pick]} onTear={tear} />}</AnimatePresence>
              {torn && (
                <motion.div
                  initial={{ opacity: 0, scale: 1.5, rotate: -20 }}
                  animate={{ opacity: 1, scale: 1, rotate: -12 }}
                  className="absolute right-[124px] top-1/2 -translate-y-1/2 border-[3px] bg-[#fffdf8]/60 border-[#d6402a] px-3 py-1.5 font-mono text-[18px] font-bold tracking-[0.12em] text-[#d6402a]"
                >
                  {CLIENTS[pick].kind === "copy" ? "COPIED" : "OPENED"}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* The hand: tickets fanned from a point below, the hovered one lifted. */}
      <div className="relative mx-auto mt-6 h-[230px] max-w-[1000px]">
        {CLIENTS.map((c, i) => {
          if (i === pick) return null;
          // The hand closes up around the gap the picked ticket leaves.
          const k = pick !== null && i > pick ? i - 1 : i;
          const mid = (pick === null ? n - 1 : n - 2) / 2;
          const angle = (k - mid) * 5;
          const lifted = hover === i;
          return (
            <motion.button
              key={c.id}
              type="button"
              layoutId={`ticket-${c.id}`}
              onClick={() => choose(i)}
              onHoverStart={() => setHover(i)}
              onHoverEnd={() => setHover(null)}
              animate={{ rotate: angle, x: (k - mid) * 112, y: lifted ? -34 : Math.abs(k - mid) * 12 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className="cursor-target absolute bottom-0 left-1/2 -ml-[170px] h-[150px] w-[340px] bg-[#fffdf8] text-left shadow-[0_12px_24px_-12px_rgba(40,28,14,.45),0_1px_2px_rgba(0,0,0,.08)]"
              style={{ transformOrigin: "50% 260%", zIndex: lifted ? 20 : i }}
            >
              <Face c={c} i={i} />
              <Notches />
              <span className="absolute inset-y-0 right-0 flex w-[100px] items-center justify-center font-mono text-[9px] uppercase tracking-[0.16em] text-[#1d1d1f]/40 [writing-mode:vertical-rl]">
                stub · sketchy
              </span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
