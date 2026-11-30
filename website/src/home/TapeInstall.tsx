import { motion } from "motion/react";
import { useState } from "react";
import { CLIENTS, act, shown, type Client } from "./install";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";
const SIDES = [
  { letter: "A", band: "#d6402a" },
  { letter: "B", band: "#3b6fb6" },
];

/** A tape reel: a hub with six teeth; it spins while the tape turns over. */
function Reel({ spin }: { spin: number }) {
  return (
    <motion.svg
      viewBox="-20 -20 40 40"
      animate={{ rotate: spin * 540 }}
      transition={{ duration: 0.9, ease: "easeInOut" }}
      className="h-[46px] w-[46px]"
    >
      <circle r="17" fill="#fffdf8" stroke="#1d1d1f" strokeOpacity=".5" strokeWidth="1.2" />
      <circle r="7" fill="none" stroke="#1d1d1f" strokeOpacity=".7" strokeWidth="1.4" />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x="-1.2" y="-7" width="2.4" height="3" fill="#1d1d1f" fillOpacity=".7" transform={`rotate(${i * 60})`} />
      ))}
    </motion.svg>
  );
}

/** One side of the tape: shell, paper label with what this side is for, window and reels. */
function Side({ c, i, spin, flip }: { c: Client; i: number; spin: number; flip: () => void }) {
  const [did, setDid] = useState(false);
  const s = SIDES[i];
  return (
    <div
      className="absolute inset-0 rounded-[18px] bg-[linear-gradient(170deg,#3a3936,#22211f)] p-[14px] shadow-[inset_0_1px_0_rgba(255,255,255,.15),0_24px_30px_-18px_rgba(40,28,14,.6)]"
      style={{ backfaceVisibility: "hidden", transform: i ? "rotateY(180deg)" : undefined }}
    >
      {/* Screws in the corners. */}
      {["left-2 top-2", "right-2 top-2", "left-2 bottom-2", "right-2 bottom-2"].map((p) => (
        <span key={p} className={`absolute ${p} h-2 w-2 rounded-full bg-[#55534e] shadow-[inset_0_1px_1px_rgba(0,0,0,.6)]`} />
      ))}
      <div className="relative flex h-[76%] flex-col overflow-hidden rounded-[8px] bg-[#fffdf8]">
        <div className="h-2.5" style={{ background: s.band }} />
        <div className={`flex items-start justify-between px-4 pt-2 ${SERIF}`}>
          <div className="min-w-0">
            <div className={LABEL}>Side {s.letter} · sketchy</div>
            <div className="font-hand text-[26px] leading-tight text-[#1d1d1f]">{c.name}</div>
          </div>
          <span className="font-bold text-[40px] leading-none tracking-[-0.04em]" style={{ color: s.band }}>
            {s.letter}
          </span>
        </div>
        {/* The window with both reels. */}
        <div className="mx-auto mt-1 flex h-[58px] w-[62%] items-center justify-between rounded-full bg-[#1d1d1f]/85 px-3 shadow-[inset_0_2px_6px_rgba(0,0,0,.6)]">
          <Reel spin={spin} />
          <div className="mx-2 h-[26px] flex-1 rounded-sm bg-[#5a3a22]/80" />
          <Reel spin={spin} />
        </div>
        {/* The track list line is the command: click it to copy or open. */}
        <button
          type="button"
          onClick={async () => {
            await act(c);
            setDid(true);
          }}
          className="cursor-target group mx-4 mt-auto mb-3 flex items-center gap-2 rounded-sm border-b border-dashed border-[#1d1d1f]/30 pb-1 text-left"
        >
          <span className="min-w-0 flex-1 break-words font-mono text-[11px] leading-snug text-[#1d1d1f]">
            {c.kind === "copy" ? "$ " : "→ "}
            {shown(c)}
          </span>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: s.band }}>
            {did ? (c.kind === "copy" ? "copied ✓" : "opened ✓") : `${c.verb} ▶`}
          </span>
        </button>
      </div>
      {/* Bottom of the shell: the head opening, where you flip it. */}
      <button
        type="button"
        onClick={flip}
        className="cursor-target mx-auto mt-[10px] flex h-[calc(24%-24px)] w-[66%] items-center justify-center rounded-t-[10px] bg-[#2c2b28] font-mono text-[10px] uppercase tracking-[0.18em] text-white/55 shadow-[inset_0_2px_4px_rgba(0,0,0,.5)] [clip-path:polygon(8%_0,92%_0,100%_100%,0_100%)] hover:text-white"
      >
        ↻ flip to side {SIDES[1 - i].letter}
      </button>
    </div>
  );
}

/**
 * Install on a cassette: side A is the Claude chat skill, side B the MCP server for every other
 * app. Flip the tape to switch; the line on the label copies the command or opens the download.
 */
export function TapeInstall() {
  const [side, setSide] = useState(0);
  const [turns, setTurns] = useState(0);
  const flip = () => {
    setSide((s) => 1 - s);
    setTurns((t) => t + 1);
  };

  return (
    <section id="install" className="mx-auto max-w-[1180px] px-4 sm:px-8">
      <div className={`mx-auto max-w-[760px] text-center ${SERIF}`}>
        <div className={LABEL}>Install</div>
        <h2 className="mt-3 text-[clamp(34px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.03em] text-[#1d1d1f]">
          Side A or B. <span className="text-[#d6402a]">Press play.</span>
        </h2>
        <p className="mt-4 text-[17px] leading-[1.55] text-[#1d1d1f]/70">
          A for the Claude chat, B for everything else. Free, open source, no account.
        </p>
      </div>

      <div className="mx-auto mt-12 w-full max-w-[480px] [perspective:1400px]">
        <motion.div
          animate={{ rotateY: side * 180 }}
          transition={{ type: "spring", stiffness: 120, damping: 16 }}
          className="relative aspect-[1.6] w-full"
          style={{ transformStyle: "preserve-3d" }}
        >
          {CLIENTS.map((c, i) => (
            <Side key={c.id} c={c} i={i} spin={turns} flip={flip} />
          ))}
        </motion.div>
      </div>
      <p className={`mt-6 text-center text-[15px] leading-snug text-[#1d1d1f]/55 ${SERIF}`}>
        {CLIENTS[side].note}
      </p>
    </section>
  );
}
