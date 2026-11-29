import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { SketchFrame } from "../shared/demo/SketchFrame";
import { TAPE_CLASS, TAPE_STYLE, torn } from "./paper";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const SHEET_EDGE = torn(7.7, 0.35, 0.9);

type Chat = { id: string; tab: string; short: string; question: string; scene: string; blue?: boolean };

const CHATS: Chat[] = [
  { id: "llm", tab: "How an LLM works", short: "LLM", question: "How does an LLM pick the next word?", scene: "llm" },
  { id: "web", tab: "Opening a website", short: "Website", question: "What happens when I open a website?", scene: "request" },
  {
    id: "ship",
    tab: "Shipping a change",
    short: "Shipping",
    question: "How does a change get from a pull request to production?",
    scene: "process",
    blue: true,
  },
];

/** The answer a chat gives today, for the opening: correct, and far too long. */
const WALL =
  "Great question! A large language model generates text one token at a time. First, your prompt is split into tokens, which are small pieces of words. Each token is mapped to an embedding, a long vector of numbers that captures something about its meaning. These vectors then pass through many transformer layers. In every layer, a mechanism called self-attention lets each token weigh how relevant every earlier token is, so the representation of the last token gradually absorbs the context of the whole sentence. After the final layer, the model projects this representation onto its entire vocabulary and turns the scores into probabilities with a softmax. It then picks the next token, often the likeliest one, sometimes with a little randomness, appends it to the text, and repeats the whole process again for the following token, reusing cached keys and values so it does not recompute everything from scratch…";
const WALL_WORDS = WALL.split(" ");

type Phase = "ask" | "think" | "wall" | "crumple" | "draw";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Real chats on a taped sheet: pick a tab, the question types itself, and Claude answers with
 * a drawing in the real viewer. The very first answer starts as a wall of text that crumples
 * into a paper ball and rolls off the sheet.
 */
export function Chats() {
  const root = useRef<HTMLElement>(null);
  const near = useInView(root, { once: true, margin: "600px 0px" });
  const seen = useInView(root, { once: true, amount: 0.35 });
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [typed, setTyped] = useState(0);
  const [words, setWords] = useState(0);
  const intro = useRef(true);
  const chat = CHATS[index];

  // The answer keeps the height of the last drawing while the next question types, so the
  // page does not jump when you switch tabs.
  const answer = useRef<HTMLDivElement>(null);
  const [hold, setHold] = useState(0);
  useEffect(() => {
    const el = answer.current;
    if (!el || phase !== "draw") return;
    const ro = new ResizeObserver(() => setHold(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [phase]);

  // One run per tab: type the question, think, (the first time) write and crumple, then draw.
  useEffect(() => {
    if (!seen) return;
    let alive = true;
    const step = async () => {
      setPhase("ask");
      setTyped(0);
      setWords(0);
      for (let i = 1; i <= chat.question.length && alive; i++) {
        setTyped(i);
        await wait(24);
      }
      await wait(250);
      if (!alive) return;
      setPhase("think");
      await wait(700);
      if (!alive) return;
      if (intro.current) {
        intro.current = false;
        setPhase("wall");
        for (let i = 1; i <= WALL_WORDS.length && alive; i++) {
          setWords(i);
          await wait(16);
        }
        await wait(1100);
        if (!alive) return;
        setPhase("crumple");
        await wait(1500);
        if (!alive) return;
      }
      setPhase("draw");
    };
    void step();
    return () => {
      alive = false;
    };
  }, [seen, index, chat.question]);

  return (
    <section ref={root} id="chats" className="mx-auto max-w-[1120px] scroll-mt-10 px-3 pb-32 pt-10 sm:px-6">
      {/* Index tabs sticking out of the sheet's top edge. */}
      <div className="relative z-10 flex gap-1.5 pl-6 sm:gap-2 sm:pl-12" role="tablist" aria-label="Example chats">
        {CHATS.map((c, i) => {
          const on = i === index;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setIndex(i)}
              className={`cursor-target relative -mb-px rounded-t-[10px] px-3 pb-2.5 pt-2 text-[12.5px] font-semibold tracking-[-0.01em] transition-[transform,background-color] duration-200 sm:px-4 sm:text-[13.5px] ${
                on ? "translate-y-0" : "translate-y-1.5 hover:translate-y-0.5"
              } ${
                c.blue
                  ? on
                    ? "bg-[#fffdf8] text-[#1f4f8f]"
                    : "bg-[#2f5f9e] text-white/90"
                  : on
                    ? "bg-[#fffdf8] text-[#1d1d1f]"
                    : "bg-[#e9e2d2] text-[#1d1d1f]/70"
              } shadow-[0_-2px_6px_-2px_rgba(40,28,14,.25)]`}
            >
              <span className="sm:hidden">{c.short}</span>
              <span className="hidden sm:inline">{c.tab}</span>
            </button>
          );
        })}
      </div>

      <div className="relative drop-shadow-[0_22px_26px_rgba(40,28,14,.3)]">
        <div className="relative bg-[#fffdf8] px-4 pb-16 pt-8 sm:px-8 sm:pb-12" style={{ clipPath: SHEET_EDGE }}>
          <div className="mx-auto max-w-[980px] sm:min-h-[540px]">
            {/* The question. */}
            <div className="flex justify-end">
              <p className="max-w-[80%] rounded-2xl rounded-br-md bg-[#efeae0] px-4 py-2.5 text-[15px] text-[#1d1d1f]">
                {chat.question.slice(0, typed)}
                {phase === "ask" && <span className="ml-px inline-block h-[1.05em] w-[2px] translate-y-[3px] animate-pulse bg-[#1d1d1f]" />}
              </p>
            </div>

            {/* The answer. */}
            <div ref={answer} className="mt-6" style={phase === "draw" ? undefined : { minHeight: hold }}>
            {phase !== "ask" && (
              <>
                <p className="mb-2 flex items-center gap-2 font-mono text-[11.5px] text-[#1d1d1f]/55">
                  <span className="size-1.5 rounded-full bg-[#d6402a]" />
                  Claude
                  {phase === "draw" && (
                    <span className="rounded-md border border-[#1d1d1f]/15 px-1.5 py-0.5 text-[10.5px]">
                      used sketchy · sketch
                    </span>
                  )}
                </p>

                {phase === "think" && <Dots />}

                <AnimatePresence>
                  {(phase === "wall" || phase === "crumple") && <Wall key="wall" words={words} crumple={phase === "crumple"} />}
                </AnimatePresence>

                <motion.div
                  initial={false}
                  animate={{ opacity: phase === "draw" ? 1 : 0, y: phase === "draw" ? 0 : 8 }}
                  transition={{ duration: 0.4 }}
                  className={phase === "draw" ? "" : "pointer-events-none h-0 overflow-hidden"}
                >
                  <SketchFrame load={near} run={phase === "draw"} scene={chat.scene} />
                </motion.div>
              </>
            )}
            </div>
          </div>
        </div>

        {/* Tape on the two top corners, and a sticky note pointing at the drawing. */}
        <span aria-hidden className={`absolute -left-2 -top-2 h-6 w-16 -rotate-[32deg] sm:-left-3 sm:h-8 sm:w-28 ${TAPE_CLASS}`} style={TAPE_STYLE} />
        <span aria-hidden className={`absolute -right-2 -top-2 h-6 w-16 rotate-[30deg] sm:-right-3 sm:h-8 sm:w-28 ${TAPE_CLASS}`} style={TAPE_STYLE} />
        <div className="absolute -bottom-12 right-3 w-[150px] rotate-[3deg] bg-[#fde68a] px-3.5 pb-3.5 pt-2.5 sm:-bottom-14 sm:w-[176px] sm:px-4 sm:pb-4 sm:pt-3 shadow-[0_10px_16px_-8px_rgba(40,28,14,.45)] sm:-right-10">
          <p className="font-hand text-[15px] leading-[1.2] text-[#1d1d1f] sm:text-[17px]">
            This is the real viewer. Click through the steps ↑
          </p>
        </div>
      </div>
    </section>
  );
}

function Dots() {
  return (
    <div className="flex gap-1.5 py-2" aria-label="Claude is thinking">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-2 rounded-full bg-[#1d1d1f]/35"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
        />
      ))}
    </div>
  );
}

/**
 * The wall of text. When it crumples it squeezes into a ball of paper, which then rolls off
 * the right edge of the sheet.
 */
function Wall({ words, crumple }: { words: number; crumple: boolean }) {
  return (
    <div className="relative">
      <motion.div
        initial={false}
        animate={
          crumple
            ? { scaleX: 0.06, scaleY: 0.1, rotate: -24, opacity: 0, filter: "blur(2px)" }
            : { scaleX: 1, scaleY: 1, rotate: 0, opacity: 1, filter: "blur(0px)" }
        }
        transition={{ duration: 0.55, ease: [0.6, 0, 0.8, 0.4] }}
        className={`origin-[30%_40%] text-[15px] leading-[1.7] text-[#1d1d1f]/80 ${SERIF}`}
      >
        {WALL_WORDS.slice(0, words).join(" ")}
      </motion.div>
      {!crumple && words >= WALL_WORDS.length && (
        <motion.p
          initial={{ opacity: 0, rotate: -6, scale: 0.9 }}
          animate={{ opacity: 1, rotate: -6, scale: 1 }}
          className="absolute -top-3 right-0 font-hand text-[22px] text-[#d6402a]"
        >
          …too long.
        </motion.p>
      )}
      {crumple && <Ball />}
    </div>
  );
}

/** A crumpled paper ball that appears where the text was and rolls away. */
function Ball() {
  return (
    <motion.svg
      viewBox="0 0 64 64"
      className="absolute left-[24%] top-[30%] size-14"
      initial={{ scale: 0.3, opacity: 0, x: 0, rotate: 0 }}
      animate={{ scale: [0.3, 1, 1], opacity: [0, 1, 1], x: [0, 0, 900], rotate: [0, 0, 720], y: [0, 0, 30] }}
      transition={{ duration: 1.5, times: [0, 0.3, 1], ease: ["easeOut", "easeIn"] }}
      aria-hidden
    >
      <path
        d="M14 22 L24 10 L38 12 L50 18 L55 32 L50 46 L38 54 L24 53 L12 44 L9 31 Z"
        fill="#fffdf8"
        stroke="#1d1d1f"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M24 10 L28 26 L14 22 M28 26 L42 30 L50 18 M42 30 L50 46 M42 30 L34 42 L24 53 M34 42 L12 44 M28 26 L22 36 L9 31 M22 36 L34 42 M38 12 L42 30"
        fill="none"
        stroke="#1d1d1f"
        strokeOpacity=".35"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M28 26 L42 30 L34 42 L22 36 Z" fill="#1d1d1f" fillOpacity=".06" />
    </motion.svg>
  );
}
