import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { loadScene, SketchFrame } from "./SketchFrame";

const ease = [0.22, 1, 0.36, 1] as const;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Demo = {
  /** Scene file in public/scenes. */
  id: string;
  /** Chat title in the sidebar. */
  title: string;
  icon: string;
  prompt: string;
  answer: ReactNode;
  outro: ReactNode;
};

/** The conversations of the demo, each one real tool call with a laid-out scene. */
const DEMOS: Demo[] = [
  {
    id: "llm",
    title: "Next-word prediction",
    icon: "M4 7h4v4H4zM10 7h4v4h-4zM16 7h4v4h-4zM6 11v3h12v-3M12 14v4",
    prompt: "How does a language model pick the next word?",
    answer:
      "It never sees whole words, only tokens, and then it bets on what comes next. Here is one pass:",
    outro:
      "Every token runs through the same layers. The model scores all words it knows, takes one and starts over with the longer text. Click through the five steps.",
  },
  {
    id: "indicator",
    title: "Indicator turns pink",
    icon: "M10 3h4M10.5 3v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L13.5 9V3M7.5 15h9",
    prompt: "Why does phenolphthalein turn pink?",
    answer: "Because the base pulls a proton off the indicator. Here is the experiment:",
    outro:
      "In acid the molecule stays colorless. Above pH 8 it loses a proton, changes shape and absorbs green light, so you see pink.",
  },
  {
    id: "shelf",
    title: "Hang a shelf",
    icon: "M3 21h18M5 21V5h14v16M5 12h14M9 8h2M9 16h2",
    prompt: "How do I hang a shelf on a brick wall?",
    answer: "Five steps, and the drill does most of the work. Here is what you need:",
    outro:
      "The list ticks itself off as you go. Use plugs made for brick, and drill without the hammer setting near the edge of a stone.",
  },
  {
    id: "solder",
    title: "Solder an LED",
    icon: "M4 20l6-6M10 14l7-7 3 3-7 7zM15 5l4 4",
    prompt: "I've never soldered. How do I solder an LED onto a board?",
    answer: "It's easier than it looks. Four steps:",
    outro:
      "Heat the joint, not the solder, and keep the tip on for about two seconds. Shiny and cone-shaped means it's good.",
  },
];

type Phase = "typing" | "answered" | "calling" | "done";

/**
 * The landing page's demo: a chat window with a few conversations to switch between. Every
 * drawing is the real Sketchy viewer, fed by this page the way the chat app feeds it.
 */
export function ChatDemo() {
  const root = useRef<HTMLDivElement>(null);
  const near = useInView(root, { once: true, margin: "800px 0px" });
  const seen = useInView(root, { once: true, amount: 0.2 });
  const [index, setIndex] = useState(0);
  const [scene, setScene] = useState(DEMOS[0]!.id);
  const [phase, setPhase] = useState<Phase>("typing");
  const [run, setRun] = useState(false);
  const [source, setSource] = useState(false);
  const demo = DEMOS[index]!;
  const next = DEMOS[(index + 1) % DEMOS.length]!;

  // Fetch every scene early, so switching is instant.
  useEffect(() => {
    if (near) for (const d of DEMOS) void loadScene(d.id);
  }, [near]);

  // Each conversation plays like a chat: the question, a moment of thought, the answer, the call.
  useEffect(() => {
    if (!seen) return;
    let alive = true;
    setPhase("typing");
    setSource(false);
    void (async () => {
      await wait(550);
      if (!alive) return;
      setPhase("answered");
      await wait(300);
      if (!alive) return;
      setScene(DEMOS[index]!.id);
      setRun(true);
    })();
    return () => {
      alive = false;
    };
  }, [seen, index]);

  const answered = phase !== "typing";
  const drawing = phase === "calling" || phase === "done";
  const done = phase === "done";

  return (
    <div
      ref={root}
      className="overflow-hidden rounded-[22px] border border-white/10 bg-[#111113] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]"
    >
      <div className="grid md:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="hidden flex-col border-r border-white/[0.06] bg-white/[0.02] p-3 md:flex">
          <div className="px-2.5 pb-2 pt-1 text-[12px] font-medium text-faint">Chats</div>
          <nav className="flex flex-col gap-0.5" aria-label="Example chats">
            {DEMOS.map((d, i) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index}
                className={`cursor-target flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] transition-colors ${
                  i === index
                    ? "bg-white/[0.08] text-foreground"
                    : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                }`}
              >
                <Icon d={d.icon} className={i === index ? "text-accent" : ""} />
                <span className="truncate">{d.title}</span>
              </button>
            ))}
          </nav>
          <p className="mt-auto px-2.5 pb-1 pt-6 text-[12px] leading-relaxed text-faint">
            Every drawing here is the real viewer, not a video. Click it.
          </p>
        </aside>

        <div className="flex min-w-0 flex-col">
          {/* Phones: the chats become a row of tabs. */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-white/[0.06] px-3 py-2.5 md:hidden">
            {DEMOS.map((d, i) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] ${
                  i === index
                    ? "border-accent/40 bg-accent/[0.12] text-foreground"
                    : "border-white/10 text-muted-foreground"
                }`}
              >
                <Icon d={d.icon} className={i === index ? "text-accent" : ""} />
                {d.title}
              </button>
            ))}
          </div>

          <div className="mx-auto w-full max-w-[760px] px-4 pb-6 pt-7 sm:px-8 sm:pt-9 md:min-h-[720px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={demo.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease }}
                className="flex justify-end"
              >
                <p className="max-w-[85%] rounded-2xl rounded-br-md bg-white/[0.09] px-4 py-2.5 text-[15px] leading-relaxed">
                  {demo.prompt}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 text-[15px] leading-relaxed text-foreground/90">
              <div className="min-h-[26px]">
                {answered ? (
                  <motion.p
                    key={demo.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.35 }}
                  >
                    {demo.answer}
                  </motion.p>
                ) : (
                  <span className="inline-flex gap-1 pt-2" aria-label="Thinking">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="size-1.5 animate-pulse rounded-full bg-white/40"
                        style={{ animationDelay: `${i * 150}ms` }}
                      />
                    ))}
                  </span>
                )}
              </div>

              <motion.div
                initial={false}
                animate={{ opacity: drawing ? 1 : 0 }}
                transition={{ duration: 0.25 }}
                className="mt-3"
              >
                <button
                  type="button"
                  onClick={() => setSource((s) => !s)}
                  aria-expanded={source}
                  className="cursor-target group inline-flex items-center gap-2 rounded-lg py-1 pr-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  {done ? (
                    <svg viewBox="0 0 16 16" className="size-3.5 text-accent" aria-label="done">
                      <path
                        d="m3.5 8.3 2.8 2.8 6.2-6.4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <span className="size-3 animate-spin rounded-full border-[1.5px] border-white/20 border-t-accent" />
                  )}
                  <span>
                    {done ? "Drew it with" : "Drawing with"}{" "}
                    <span className="text-foreground/80">Sketchy</span>
                  </span>
                  <svg
                    viewBox="0 0 16 16"
                    className={`size-3 transition-transform ${source ? "rotate-90" : ""}`}
                    aria-hidden
                  >
                    <path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </button>
                <AnimatePresence initial={false}>
                  {source && <SceneSource id={scene} />}
                </AnimatePresence>
              </motion.div>

              <motion.div
                initial={false}
                animate={{ opacity: drawing ? 1 : 0, y: drawing ? 0 : 10 }}
                transition={{ duration: 0.5, ease }}
                className="mt-2"
              >
                <SketchFrame
                  load={near}
                  run={run}
                  scene={scene}
                  onCall={(state) => setPhase(state)}
                />
              </motion.div>

              <motion.p
                initial={false}
                animate={{ opacity: done ? 1 : 0 }}
                transition={{ duration: 0.45, delay: done ? 0.25 : 0 }}
                className="mt-4"
              >
                {demo.outro}
              </motion.p>
            </div>
          </div>

          {/* The composer suggests the next chat; sending it switches over. */}
          <div className="px-3 pb-3 sm:px-6 sm:pb-5">
            <button
              type="button"
              onClick={() => setIndex((index + 1) % DEMOS.length)}
              className="cursor-target group mx-auto flex w-full max-w-[760px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] py-2.5 pl-4 pr-2.5 text-left transition-colors hover:border-white/20"
            >
              <span className="min-w-0 flex-1 truncate text-[14.5px] text-muted-foreground group-hover:text-foreground/80">
                {next.prompt}
              </span>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-white transition-transform group-hover:-translate-y-px">
                <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
                  <path
                    d="M8 13V3m0 0L4 7m4-4 4 4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="sr-only">Ask the next example</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** What Claude actually wrote: the scene in Sketchy's compact syntax. */
function SceneSource({ id }: { id: string }) {
  const [text, setText] = useState("");
  useEffect(() => {
    let alive = true;
    void loadScene(id).then((file) => alive && setText(file.input));
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <motion.pre
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease }}
      className="mb-2 mt-1 max-h-[260px] overflow-auto rounded-xl border border-white/[0.08] bg-black/40 p-3.5 font-mono text-[12px] leading-relaxed text-muted-foreground"
    >
      {text}
    </motion.pre>
  );
}

function Icon({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`size-4 shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
