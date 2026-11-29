import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Mascot } from "../../sketch/Mascot";
import { Rough } from "../../sketch/Rough";
import { setMood } from "../../sketch/store";
import { SketchBox, Tape } from "../../sketch/ui";
import { Question } from "./Exchange";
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
 * The landing page's demo: a hand-drawn chat window with a few conversations to switch
 * between. Every drawing is the real Sketchy viewer, fed by this page the way the chat app
 * feeds it. The pencil mascot thinks, draws and cheers along.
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
    setMood("thinking");
    void (async () => {
      await wait(900);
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

  const onCall = (state: "calling" | "done") => {
    setPhase(state);
    if (state === "calling") setMood("drawing");
    else setMood("proud", 2400);
  };

  const answered = phase !== "typing";
  const drawing = phase === "calling" || phase === "done";
  const done = phase === "done";

  return (
    <div ref={root} className="relative">
      <SketchBox fill="var(--card)" strokeWidth={2} roughness={1} className="rounded-sm">
        {/* A second, offset outline: the window looks drawn twice, like a quick sketch. */}
        <Rough
          strokeWidth={1}
          roughness={2}
          inset={-5}
          stroke="color-mix(in oklch, var(--foreground) 45%, transparent)"
        />
        <div className="grid md:grid-cols-[230px_minmax(0,1fr)]">
          <aside className="relative isolate hidden flex-col p-4 md:flex">
            <div className="pointer-events-none absolute inset-y-4 right-0 w-px border-r-[1.5px] border-dashed border-foreground/30" />
            <div className="px-2 pb-2 font-hand text-[16px] font-bold text-faint">chats</div>
            <nav className="flex flex-col gap-1" aria-label="Example chats">
              {DEMOS.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={i === index}
                  className={`relative isolate flex items-center gap-2.5 px-2.5 py-2 text-left font-hand text-[18px] leading-tight transition-transform hover:translate-x-1 ${
                    i === index ? "font-bold text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {i === index && <Rough shape="marker" inset={0} />}
                  <Icon d={d.icon} className={i === index ? "text-accent" : ""} />
                  <span>{d.title}</span>
                </button>
              ))}
            </nav>
            <div className="mt-auto flex items-end gap-1 pt-8">
              <Mascot size={58} bubble={false} interactive={false} className="shrink-0" />
              <p className="pb-2 font-hand text-[16px] leading-snug text-note">
                Real viewer, not a video. Click the drawing!
              </p>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col">
            {/* Phones: the chats become a row of tabs. */}
            <div className="flex gap-2 overflow-x-auto border-b-[1.5px] border-dashed border-foreground/30 px-3 py-3 md:hidden">
              {DEMOS.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={i === index}
                  className={`relative isolate inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 font-hand text-[17px] ${
                    i === index ? "font-bold text-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Rough
                    fill={i === index ? "var(--marker)" : undefined}
                    fillStyle="solid"
                    strokeWidth={1.3}
                  />
                  <Icon d={d.icon} className={i === index ? "text-accent" : ""} />
                  {d.title}
                </button>
              ))}
            </div>

            <div className="mx-auto w-full max-w-[780px] px-4 pb-6 pt-7 sm:px-8 sm:pt-9 md:min-h-[720px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={demo.id}
                  initial={{ opacity: 0, y: 8, rotate: 1 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3, ease }}
                >
                  <Question>{demo.prompt}</Question>
                </motion.div>
              </AnimatePresence>

              <div className="mt-6 flex items-start gap-3 text-[16px] leading-relaxed text-foreground sm:text-[17px]">
                <Mascot size={26} bubble={false} interactive={false} className="mt-0.5 shrink-0 md:hidden" />
                <div className="min-w-0 flex-1">
                  <div className="min-h-[28px]">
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
                      <span className="font-hand text-[18px] text-muted-foreground" aria-label="Thinking">
                        thinking
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            animate={{ opacity: [0.2, 1, 0.2] }}
                            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                          >
                            .
                          </motion.span>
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
                      className="group inline-flex items-center gap-2 whitespace-nowrap py-1 pr-2 font-hand text-[17px] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {done ? (
                        <svg viewBox="0 0 16 16" className="size-4 text-accent" aria-label="done">
                          <path
                            d="m2.5 8.8 3.6 3.4 7.4-8.6"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : (
                        <motion.svg
                          viewBox="0 0 16 16"
                          className="size-4 text-accent"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                          aria-hidden
                        >
                          <path d="M8 2a6 6 0 1 1-5.6 3.9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </motion.svg>
                      )}
                      <span>
                        {done ? "drew it with" : "drawing with"}{" "}
                        <span className="font-bold text-foreground">Sketchy</span>
                      </span>
                      <svg
                        viewBox="0 0 16 16"
                        className={`size-3 transition-transform ${source ? "rotate-90" : ""}`}
                        aria-hidden
                      >
                        <path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                      {!source && done && (
                        <span className="text-[15px] text-note max-sm:hidden">(peek at the code)</span>
                      )}
                    </button>
                    <AnimatePresence initial={false}>
                      {source && <SceneSource id={scene} />}
                    </AnimatePresence>
                  </motion.div>

                  {/* No transform on the frame's ancestors: its fullscreen mode is position: fixed. */}
                  <motion.div
                    initial={false}
                    animate={{ opacity: drawing ? 1 : 0 }}
                    transition={{ duration: 0.5, ease }}
                    className="relative mt-3"
                  >
                    <Tape className="-top-3 left-6 -rotate-6" />
                    <Tape className="-top-3 right-6 rotate-3" />
                    <div className="rounded-[14px] shadow-[0_2px_0_color-mix(in_oklch,var(--foreground)_25%,transparent),0_10px_30px_-18px_rgb(0_0_0/0.35)]">
                      <SketchFrame load={near} run={run} scene={scene} onCall={onCall} />
                    </div>
                  </motion.div>

                  <motion.p
                    initial={false}
                    animate={{ opacity: done ? 1 : 0 }}
                    transition={{ duration: 0.45, delay: done ? 0.25 : 0 }}
                    className="mt-5"
                  >
                    {demo.outro}
                  </motion.p>
                </div>
              </div>
            </div>

            {/* The composer suggests the next chat; sending it switches over. */}
            <div className="px-3 pb-4 sm:px-6 sm:pb-6">
              <button
                type="button"
                onClick={() => setIndex((index + 1) % DEMOS.length)}
                className="group relative isolate mx-auto flex w-full max-w-[780px] items-center gap-3 py-3 pl-5 pr-3 text-left"
              >
                <Rough fill="var(--background)" fillStyle="solid" strokeWidth={1.6} boil />
                <span className="min-w-0 flex-1 truncate font-hand text-[18px] text-muted-foreground group-hover:text-foreground">
                  {next.prompt}
                </span>
                <span className="relative isolate grid size-10 shrink-0 place-items-center text-white transition-transform group-hover:-rotate-6">
                  <Rough shape="ellipse" fill="var(--accent)" fillStyle="solid" strokeWidth={1.8} inset={1} />
                  <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
                    <path
                      d="M8 13V3m0 0L4 7m4-4 4 4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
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
      </SketchBox>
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
      className="mb-2 mt-1 max-h-[260px] overflow-auto rounded-md border-[1.5px] border-dashed border-foreground/35 bg-background p-3.5 font-mono text-[12px] leading-relaxed text-muted-foreground"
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
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
