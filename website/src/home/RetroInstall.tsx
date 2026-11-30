import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CLIENTS, act, type Client } from "./install";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";
const GLOW = "0 0 6px rgba(125,255,168,.55), 0 0 1px rgba(125,255,168,.9)";

const BOOT = [
  "SKETCHY BIOS v1.0",
  "checking pencils ........ ok",
  "loading paper ........... ok",
  "",
];

/** What the screen prints once a way is picked. */
const ANSWER: Record<string, string[]> = {
  chat: [
    "OK. YOU NEED THE SKILL.",
    "",
    "1  download the zip",
    "2  Settings > Capabilities > Skills",
    "3  upload it. works on your phone too.",
    "",
  ],
  mcp: [
    "OK. ONE LINE IN YOUR TERMINAL:",
    "",
    `$ ${CLIENTS[1].value}`,
    "",
    "cursor, vs code, codex:",
    "  npx -y @ddkbs/sketchy as mcp server",
    "",
  ],
};

/** Reveals `lines` a character at a time; `done` once everything is on screen. */
function useTyped(lines: string[], run: boolean, speed = 14) {
  const text = lines.join("\n");
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (!run) return;
    const id = setInterval(() => setN((k) => (k >= text.length ? k : k + 2)), speed);
    return () => clearInterval(id);
  }, [text, run, speed]);
  return { shown: text.slice(0, n), done: n >= text.length };
}

function Cursor() {
  return (
    <motion.span
      animate={{ opacity: [1, 1, 0, 0] }}
      transition={{ duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
      className="ml-0.5 inline-block h-[1em] w-[0.6em] translate-y-[2px] bg-[#7dffa8]"
    />
  );
}

/** The menu: two ways, picked by click, hover + Enter, the number keys or the arrows. */
function Menu({
  sel,
  setSel,
  pick,
}: {
  sel: number;
  setSel: (i: number) => void;
  pick: (i: number) => void;
}) {
  const labels = ["Claude chat (also phone)", "Claude Code, Cursor & co"];
  return (
    <div className="mt-1">
      <div>WHERE DO YOU USE SKETCHY?</div>
      <div className="mt-2">
        {labels.map((l, i) => (
          <button
            key={l}
            type="button"
            onMouseEnter={() => setSel(i)}
            onClick={() => pick(i)}
            className={`cursor-target block w-full whitespace-pre px-1 text-left ${sel === i ? "bg-[#7dffa8] text-[#0b1f13] [text-shadow:none]" : ""}`}
          >
            {sel === i ? ">" : " "} {i + 1} {l}
          </button>
        ))}
      </div>
      <div className="mt-3 opacity-60">
        press 1 or 2<Cursor />
      </div>
    </div>
  );
}

/** The answer: what to do, plus the one action (copy or open) and a way back. */
function Answer({ c, back }: { c: Client; back: () => void }) {
  const { shown, done } = useTyped(ANSWER[c.id], true, 10);
  const [did, setDid] = useState(false);
  const go = async () => {
    await act(c);
    setDid(true);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Enter") go();
      if (e.key === "Escape" || e.key === "Backspace") back();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div>
      <div className="whitespace-pre-wrap break-words">
        {shown}
        {!done && <Cursor />}
      </div>
      {done && (
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={go}
            className="cursor-target bg-[#7dffa8] px-1.5 text-[#0b1f13] [text-shadow:none]"
          >
            [ENTER]{" "}
            {did
              ? c.kind === "copy"
                ? "COPIED ✓"
                : "DOWNLOADING ✓"
              : c.kind === "copy"
                ? "COPY"
                : "DOWNLOAD ZIP"}
          </button>
          <button
            type="button"
            onClick={back}
            className="cursor-target opacity-60 hover:opacity-100"
          >
            [ESC] back
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Install on an old tube computer: it switches on as it scrolls in, boots, asks where you use
 * Sketchy and answers with the one thing you need, the skill download or the MCP command.
 */
export function RetroInstall() {
  const root = useRef<HTMLDivElement>(null);
  const on = useInView(root, { once: true, amount: 0.5 });
  const [warm, setWarm] = useState(false);
  const boot = useTyped(BOOT, warm, 12);
  const [sel, setSel] = useState(0);
  const [way, setWay] = useState<number | null>(null);

  // The tube needs a moment to warm up after the line opens.
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => setWarm(true), 700);
    return () => clearTimeout(t);
  }, [on]);

  const asking = boot.done && way === null;
  useEffect(() => {
    if (!asking) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "1" || e.key === "2") setWay(Number(e.key) - 1);
      if (e.key === "ArrowUp" || e.key === "ArrowDown") setSel((s) => 1 - s);
      if (e.key === "Enter") setWay(sel);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [asking, sel]);

  return (
    <section id="install" className="mx-auto max-w-[1180px] px-4 sm:px-8">
      <div className={`mx-auto max-w-[760px] text-center ${SERIF}`}>
        <div className={LABEL}>Install</div>
        <h2 className="mt-3 text-[clamp(34px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.03em] text-[#1d1d1f]">
          One question. <span className="text-[#d6402a]">One line.</span>
        </h2>
        <p className="mt-4 text-[17px] leading-[1.55] text-[#1d1d1f]/70">
          Free, open source, no account.
        </p>
      </div>

      <div ref={root} className="mx-auto mt-12 w-full max-w-[460px]">
        {/* The case: cream plastic, a dark bezel, the tube inside. */}
        <div className="relative rounded-[42px_42px_34px_34px] bg-[linear-gradient(160deg,#f7f3ea,#e4ddcc_70%,#d8d0bd)] p-5 pb-0 shadow-[inset_0_2px_0_rgba(255,255,255,.8),inset_0_-6px_14px_rgba(80,60,30,.12),0_30px_40px_-24px_rgba(40,28,14,.55)] sm:p-7 sm:pb-0">
          <div className="rounded-[26px] bg-[linear-gradient(180deg,#3a3936,#252422)] p-3 shadow-[inset_0_3px_8px_rgba(0,0,0,.6)] sm:p-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[22px/26px] bg-[radial-gradient(ellipse_at_50%_45%,#123222,#071a0f_70%,#030a06)] shadow-[inset_0_0_40px_rgba(0,0,0,.85)]">
              {/* Switching on: a bright line that opens into the picture. */}
              <motion.div
                initial={{ scaleY: 0.004, scaleX: 0, opacity: 0 }}
                animate={
                  on ? { scaleX: [0, 1, 1], scaleY: [0.004, 0.004, 1], opacity: [1, 1, 1] } : {}
                }
                transition={{ duration: 0.7, times: [0, 0.45, 1], ease: "easeOut" }}
                className="absolute inset-0 origin-center"
              >
                <motion.div
                  animate={{ opacity: [1, 0.94, 1, 0.97, 1] }}
                  transition={{ duration: 0.25, repeat: Infinity, repeatType: "mirror" }}
                  className="h-full overflow-hidden p-4 font-mono text-[clamp(10.5px,2.6vw,13px)] leading-[1.55] text-[#7dffa8] sm:p-5"
                  style={{ textShadow: GLOW }}
                >
                  {way === null ? (
                    <>
                      <div className="whitespace-pre-wrap">{boot.shown}</div>
                      {asking && <Menu sel={sel} setSel={setSel} pick={setWay} />}
                    </>
                  ) : (
                    <Answer key={way} c={CLIENTS[way]} back={() => setWay(null)} />
                  )}
                </motion.div>
              </motion.div>
              {/* Scanlines, the curved glass and its reflection. */}
              <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,.28)_0_1px,transparent_1px_3px)]" />
              <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_60px_18px_rgba(0,0,0,.55)]" />
              <div className="pointer-events-none absolute -left-[10%] -top-[30%] h-[70%] w-[80%] rotate-[-18deg] rounded-full bg-[radial-gradient(ellipse,rgba(255,255,255,.09),transparent_65%)]" />
            </div>
          </div>

          {/* The chin: name, disk slot, speaker slits and the power light. */}
          <div className="flex h-[70px] items-center justify-between px-2 sm:h-[78px]">
            <span className="font-hand text-[22px] leading-none text-[#1d1d1f]/70">sketchy</span>
            <span className="hidden h-[7px] w-[96px] rounded-full bg-[#1d1d1f]/70 shadow-[inset_0_2px_2px_rgba(0,0,0,.6),0_1px_0_rgba(255,255,255,.7)] sm:block" />
            <div className="flex items-center gap-3">
              <div className="flex gap-[3px]">
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i} className="h-[18px] w-[3px] rounded-full bg-[#1d1d1f]/25" />
                ))}
              </div>
              <motion.span
                animate={on ? { backgroundColor: "#d6402a", boxShadow: "0 0 8px #d6402a" } : {}}
                transition={{ delay: 0.1 }}
                className="h-2.5 w-2.5 rounded-full bg-[#8a8070]"
              />
            </div>
          </div>
        </div>

        {/* Neck and foot. */}
        <div className="mx-auto h-[26px] w-[34%] bg-[linear-gradient(180deg,#d4ccb8,#e4ddcc)] [clip-path:polygon(12%_0,88%_0,100%_100%,0_100%)]" />
        <div className="mx-auto h-[18px] w-[62%] rounded-[50%/100%_100%_40%_40%] bg-[linear-gradient(180deg,#eee8db,#d6cebb)] shadow-[0_16px_20px_-10px_rgba(40,28,14,.5)]" />
      </div>

      <AnimatePresence>
        {asking && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`mt-6 text-center text-[17px] italic text-[#1d1d1f]/55 ${SERIF}`}
          >
            ↑ click an answer, or type 1 or 2
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}
