import { AnimatePresence, motion, useInView } from "motion/react";
import { useRef, useState } from "react";
import { CLIENTS, act, shown, type Client } from "./install";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const MONO = "font-mono";
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";

/** The torn-off bottom of a receipt: a fine zigzag. */
const ZIGZAG = (() => {
  const pts = ["0% 0%", "100% 0%"];
  for (let x = 100; x >= 0; x -= 2.5) pts.push(`${x}% ${x % 5 === 0 ? 100 : "calc(100% - 7px)"}`);
  return `polygon(${pts.join(",")})`;
})();

/** Thermal printers move the paper in small jerks. */
const jerky = (t: number) => Math.floor(t * 16) / 16;

/** A barcode drawn from the text; it is really a link to the repository. */
function Barcode({ text }: { text: string }) {
  const bars = Array.from(text.padEnd(48, "#")).slice(0, 48).map((ch, i) => ((ch.charCodeAt(0) * (i + 7)) % 4) + 1);
  return (
    <a href="https://github.com/ddkbs/sketchy" target="_blank" rel="noopener" className="cursor-target mt-1 block" aria-label="Sketchy on GitHub">
      <div className="flex h-10 items-stretch justify-center gap-[1.5px]">
        {bars.map((w, i) => (
          <span key={i} className="bg-[#1d1d1f]" style={{ width: w, opacity: i % 9 === 4 ? 0 : 1 }} />
        ))}
      </div>
      <div className={`mt-1 text-center text-[10px] tracking-[0.3em] ${MONO}`}>github.com/ddkbs/sketchy</div>
    </a>
  );
}

function Row({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex gap-2">
      <span>{left}</span>
      <span className="min-w-4 flex-1 overflow-hidden whitespace-nowrap text-[#1d1d1f]/35">{".".repeat(60)}</span>
      <span>{right}</span>
    </div>
  );
}

function Receipt({ client, no, onTear }: { client: Client; no: number; onTear: () => void }) {
  const date = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  return (
    <div
      className={`w-[320px] bg-[#fdfcf8] px-6 pb-8 pt-5 text-[12.5px] leading-[1.6] text-[#1d1d1f] ${MONO}`}
      style={{ clipPath: ZIGZAG, backgroundImage: "linear-gradient(180deg, rgba(0,0,0,.06), transparent 18px)" }}
    >
      <div className="text-center">
        <div className={`text-[22px] font-bold tracking-[-0.02em] ${SERIF}`}>
          sketch<span className="text-[#d6402a]">·</span>y
        </div>
        <div className="text-[10.5px] text-[#1d1d1f]/55">open source · draws, not writes</div>
        <div className="text-[10.5px] text-[#1d1d1f]/55">{date} · No. {String(no).padStart(4, "0")}</div>
      </div>
      <div className="my-3 border-t border-dashed border-[#1d1d1f]/40" />
      <Row left="SKETCHY" right="1×" />
      <Row left="CLIENT" right={client.name.toUpperCase()} />
      <Row left="STEP MODE" right="INCL." />
      <Row left="EXPORT SVG/PNG" right="INCL." />
      <div className="my-3 border-t border-dashed border-[#1d1d1f]/40" />
      <div className="break-all rounded-sm bg-[#1d1d1f]/[.05] px-2 py-1.5 text-[12px]">
        {client.kind === "copy" ? "$ " : "→ "}
        {shown(client)}
      </div>
      <p className="mt-2 text-[11px] leading-[1.5] text-[#1d1d1f]/60">{client.note}</p>
      <div className="my-3 border-t border-dashed border-[#1d1d1f]/40" />
      <div className="flex justify-between text-[15px] font-bold">
        <span>TOTAL</span>
        <span>0.00</span>
      </div>
      <Row left="LICENSE" right="MIT" />
      <div className="mt-3 text-center text-[11px]">*** THANK YOU · JUST MAKE IT SKETCHY ***</div>
      <Barcode text={client.value} />
      <button
        type="button"
        onClick={onTear}
        className="cursor-target mt-5 w-full border-t-2 border-dotted border-[#1d1d1f]/40 pt-3 text-[12px] uppercase tracking-[0.18em] text-[#d6402a] hover:text-[#1d1d1f]"
      >
        ✂ tear off · {client.verb}
      </button>
    </div>
  );
}

/**
 * Install as a receipt printer: pick where you work, and a receipt with the one command (or
 * link) you need jerks out of the slot. Tearing it off copies the command and lets it drop.
 */
export function ReceiptInstall() {
  const [pick, setPick] = useState(2);
  const [no, setNo] = useState(1);
  const [torn, setTorn] = useState<number | null>(null);
  const [printed, setPrinted] = useState(0);
  const client = CLIENTS[pick];
  // The first receipt prints once the printer is on screen.
  const printer = useRef<HTMLDivElement>(null);
  const seen = useInView(printer, { once: true, amount: 0.4 });

  const choose = (i: number) => {
    setPick(i);
    setNo((n) => n + 1);
    setTorn(null);
  };
  const tear = async () => {
    await act(client);
    setTorn(no);
  };

  return (
    <section id="install" className="mx-auto grid max-w-[1180px] items-start gap-16 px-4 sm:px-8 md:grid-cols-[1fr_auto]">
      <div className={`md:pt-16 ${SERIF}`}>
        <div className={LABEL}>Install</div>
        <h2 className="mt-3 text-[clamp(34px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.03em] text-[#1d1d1f]">
          Where do you work? <span className="text-[#d6402a]">Print your receipt.</span>
        </h2>
        <p className="mt-4 max-w-[440px] text-[17px] leading-[1.55] text-[#1d1d1f]/70">
          One line for your setup. Free, open source, and no account.
        </p>
        <ul className="mt-8 grid max-w-[460px] grid-cols-2 gap-x-6 gap-y-2.5">
          {CLIENTS.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => choose(i)}
                className={`cursor-target flex items-center gap-2.5 text-[18px] ${i === pick ? "text-[#1d1d1f]" : "text-[#1d1d1f]/55 hover:text-[#1d1d1f]"}`}
              >
                <span className="relative grid h-[18px] w-[18px] place-items-center border-[1.5px] border-[#1d1d1f]/70">
                  {i === pick && (
                    <svg viewBox="0 0 20 20" className="absolute -left-0.5 -top-1.5 h-6 w-6 overflow-visible">
                      <path d="M3 11 L8 16 L19 2" fill="none" stroke="#d6402a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* The printer: a dark slot the receipt feeds out of. */}
      <div ref={printer} className="relative mx-auto w-[360px]">
        <div className="relative z-10 rounded-[14px] bg-[#2a2a2c] px-5 pb-4 pt-3 shadow-[0_18px_30px_-14px_rgba(0,0,0,.55),inset_0_1px_0_rgba(255,255,255,.08)]">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
            <span>sketchy · thermal</span>
            <span className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${printed === no || !seen ? "bg-[#7fc48f]" : "animate-pulse bg-[#e8553e]"}`} />
              {printed === no || !seen ? "ready" : "printing"}
            </span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-black shadow-[inset_0_2px_3px_rgba(0,0,0,.9)]" />
        </div>
        <div className="relative -mt-2 flex min-h-[640px] items-start justify-center overflow-hidden">
          <AnimatePresence mode="popLayout">
            {!seen ? null : torn !== no ? (
              <motion.div
                key={no}
                initial={{ y: "-100%" }}
                animate={{ y: 0 }}
                exit={{ y: 260, rotate: 9, opacity: 0, transition: { duration: 0.7, ease: [0.5, 0, 0.75, 0] } }}
                transition={{ duration: 2.2, ease: jerky }}
                onAnimationComplete={() => setPrinted(no)}
                className="drop-shadow-[0_10px_12px_rgba(40,28,14,.22)]"
              >
                <Receipt client={client} no={no} onTear={tear} />
              </motion.div>
            ) : (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 1.4, rotate: -14 }}
                animate={{ opacity: 1, scale: 1, rotate: -8 }}
                className={`mt-16 border-[3px] border-[#d6402a] px-5 py-3 text-center text-[#d6402a] ${MONO}`}
              >
                <div className="text-[22px] font-bold tracking-[0.12em]">{client.kind === "copy" ? "COPIED" : "OPENED"}</div>
                <button type="button" onClick={() => choose(pick)} className="cursor-target mt-1 text-[11px] uppercase tracking-[0.18em] underline">
                  print again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
