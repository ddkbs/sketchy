import { useEffect, useRef, useState, type ReactNode } from "react";
import { TAPE_CLASS, TAPE_STYLE, torn } from "./paper";

/*
 * Blank layout drafts for the chat section: grey boxes and lines only, so the arrangement can
 * be judged before any content goes in. Dev-only; one of them becomes the real section.
 */

export type ChatLayout = "notebook" | "wall" | "margin" | "scrolly" | "cutout";

export const CHAT_LAYOUTS: [ChatLayout, string][] = [
  ["notebook", "Aufgeschlagenes Heft: Frage links, Zeichnung rechts, Lesezeichen als Tabs"],
  ["wall", "Zettelwand: der Chatverlauf als angeklebte Zettel mit Pfeilen"],
  ["margin", "Randnotizen: echtes Chatfenster, handschriftlich kommentiert"],
  ["scrolly", "Scrollytelling: Chat bleibt stehen, Schritte scrollen vorbei"],
  ["cutout", "Ausgerissen: der Chat liegt unter einem Loch im Papier"],
];

const MONO = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/45";
const HAND = "font-['Georgia',serif] italic text-[#1d1d1f]/70";

/** A placeholder area: dashed ink frame, faint hatching, a label in the middle. */
function Box({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div
      className={`flex items-center justify-center rounded-[3px] border-[1.5px] border-dashed border-[#1d1d1f]/30 ${className}`}
      style={{ backgroundImage: "repeating-linear-gradient(135deg, rgba(29,29,31,.045) 0 1px, transparent 1px 9px)" }}
    >
      <span className={MONO}>{label}</span>
    </div>
  );
}

/** Grey bars standing in for lines of text. */
function Lines({ n = 3, className = "" }: { n?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="h-2 rounded-full bg-[#1d1d1f]/12" style={{ width: `${i === n - 1 ? 55 : 92 - i * 6}%` }} />
      ))}
    </div>
  );
}

function Bubble({ who, right = false, n = 2 }: { who: string; right?: boolean; n?: number }) {
  return (
    <div className={`max-w-[78%] ${right ? "ml-auto" : ""}`}>
      <div className={`mb-1 ${MONO} ${right ? "text-right" : ""}`}>{who}</div>
      <div className={`rounded-2xl px-4 py-3 ${right ? "bg-[#1d1d1f]/[.07]" : "border border-[#1d1d1f]/12 bg-white/70"}`}>
        <Lines n={n} />
      </div>
    </div>
  );
}

function Heading({ center = false }: { center?: boolean }) {
  return (
    <div className={`mb-12 ${center ? "mx-auto text-center" : ""} max-w-[560px]`}>
      <div className={MONO}>Überschrift der Sektion</div>
      <div className={`mt-3 h-8 rounded bg-[#1d1d1f]/15 ${center ? "mx-auto" : ""}`} style={{ width: "80%" }} />
      <Lines n={2} className={`mt-4 ${center ? "[&>div]:mx-auto" : ""}`} />
    </div>
  );
}

const EXAMPLES = ["How an LLM works", "Opening a website", "A real process"];

/** Example switcher drawn as words; `style` changes how the active one is marked. */
function Picker({ active, onPick, style }: { active: number; onPick: (i: number) => void; style: "tabs" | "ring" }) {
  return (
    <div className={`flex flex-wrap ${style === "tabs" ? "gap-1" : "gap-6"}`}>
      {EXAMPLES.map((e, i) => (
        <button
          key={e}
          onClick={() => onPick(i)}
          className={
            style === "tabs"
              ? `cursor-target rounded-t-md px-4 pb-3 pt-2 text-[13px] transition-transform ${
                  i === active ? "-translate-y-1 bg-[#f6cf3a]/90" : "bg-[#fbf8f1] text-[#1d1d1f]/60"
                } shadow-[0_-1px_0_rgba(0,0,0,.06)]`
              : `cursor-target relative text-[17px] ${HAND} ${i === active ? "text-[#1d1d1f]" : ""}`
          }
        >
          {e}
          {style === "ring" && i === active && (
            <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute -inset-x-3 -inset-y-2 h-[calc(100%+16px)] w-[calc(100%+24px)] overflow-visible">
              <path d="M8 18 C 10 4, 88 2, 94 13 S 40 31, 6 20 S 30 2, 60 4" fill="none" stroke="#d6402a" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
        </button>
      ))}
    </div>
  );
}

/* ---------- 1. Notebook spread ---------- */

function Notebook() {
  const [ex, setEx] = useState(0);
  return (
    <section className="mx-auto max-w-[1180px] px-4 sm:px-8">
      <Heading center />
      <div className="relative mx-auto">
        {/* Bookmark tabs sticking out above the pages. */}
        <div className="flex justify-end pr-10">
          <Picker active={ex} onPick={setEx} style="tabs" />
        </div>
        <div className="grid overflow-hidden rounded-md bg-[#fbf8f1] shadow-[0_30px_50px_-25px_rgba(40,28,14,.45),0_2px_6px_rgba(0,0,0,.08)] md:grid-cols-[0.8fr_1.2fr]">
          <div
            className="relative p-10"
            style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, rgba(60,90,160,.13) 31px 32px)" }}
          >
            <div className={MONO}>Linke Seite · die Frage</div>
            <div className="mt-8"><Bubble who="You" right n={2} /></div>
            <div className="mt-8"><Lines n={4} /></div>
            <div className={`mt-10 ${HAND}`}>kurzer Text, was hier passiert …</div>
          </div>
          {/* The spine: a soft shadow where the pages meet. */}
          <div className="relative p-10 before:absolute before:inset-y-0 before:left-0 before:w-10 before:bg-gradient-to-r before:from-black/10 before:to-transparent">
            <div className={MONO}>Rechte Seite · die Antwort</div>
            <Box label={`Sketchy-Viewer · ${EXAMPLES[ex]}`} className="mt-6 h-[380px]" />
            <div className="mt-4 flex items-center justify-between">
              <div className="flex gap-2">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-2 w-2 rounded-full ${i ? "bg-[#1d1d1f]/20" : "bg-[#d6402a]"}`} />)}</div>
              <span className={MONO}>Schritt 1 / 4 →</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 2. Wall of notes ---------- */

function Note({ children, className = "", seed, tilt }: { children: ReactNode; className?: string; seed: number; tilt: number }) {
  return (
    <div className={`relative ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      <div className="drop-shadow-[0_14px_16px_rgba(40,28,14,.25)]">
        <div className="bg-[#fffdf8] p-7 pb-9" style={{ clipPath: torn(seed) }}>{children}</div>
      </div>
      <div aria-hidden className={`absolute -top-3.5 left-1/2 h-8 w-28 -translate-x-1/2 -rotate-[3deg] ${TAPE_CLASS}`} style={TAPE_STYLE} />
    </div>
  );
}

function Arrow({ className, flip = false }: { className: string; flip?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 120 80" className={`h-20 w-32 ${className}`} style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M6 10 C 50 4, 96 20, 108 66" fill="none" stroke="#1d1d1f" strokeOpacity=".55" strokeWidth="1.6" strokeDasharray="4 5" />
      <path d="M98 58 L108 68 L113 55" fill="none" stroke="#1d1d1f" strokeOpacity=".55" strokeWidth="1.6" />
    </svg>
  );
}

function Wall() {
  return (
    <section className="mx-auto max-w-[1180px] px-4 sm:px-8">
      <Heading />
      <div className="grid items-center gap-y-16 md:grid-cols-12">
        <Note seed={1.3} tilt={-2} className="md:col-span-4">
          <div className={MONO}>You</div>
          <Lines n={2} className="mt-4" />
        </Note>
        <Arrow className="hidden justify-self-center md:col-span-2 md:block" />
        <Note seed={4.2} tilt={1.2} className="md:col-span-6 md:mt-24">
          <div className={MONO}>Claude · zeichnet</div>
          <Box label="Diagramm 1" className="mt-4 h-[300px]" />
        </Note>
        <Note seed={2.7} tilt={2.4} className="md:col-span-4 md:col-start-2">
          <div className={MONO}>You · Rückfrage</div>
          <Lines n={1} className="mt-4" />
        </Note>
        <Arrow className="hidden justify-self-center md:col-span-1 md:block" />
        <Note seed={6.1} tilt={-1.4} className="md:col-span-6 md:mt-20">
          <div className={MONO}>Claude · Schritt weiter</div>
          <Box label="Diagramm 2" className="mt-4 h-[220px]" />
        </Note>
      </div>
    </section>
  );
}

/* ---------- 3. Margin notes around a real chat window ---------- */

function Annotation({ children, className, path }: { children: ReactNode; className: string; path: string }) {
  return (
    <div className={`absolute hidden w-44 lg:block ${className}`}>
      <div className={`text-[17px] leading-snug ${HAND}`}>{children}</div>
      <svg aria-hidden viewBox="0 0 160 90" className="mt-1 h-16 w-40 overflow-visible">
        <path d={path} fill="none" stroke="#d6402a" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function Margin() {
  const [ex, setEx] = useState(0);
  return (
    <section className="mx-auto max-w-[1240px] px-4 sm:px-8">
      <Heading center />
      <div className="mb-10 flex justify-center"><Picker active={ex} onPick={setEx} style="ring" /></div>
      <div className="relative mx-auto max-w-[760px]">
        <Annotation className="-left-56 top-16" path="M10 10 C 60 0, 120 20, 150 60 M140 48 L150 62 L156 46">du fragst ganz normal</Annotation>
        <Annotation className="-right-56 top-44" path="M150 10 C 100 0, 40 20, 10 60 M20 48 L10 62 L4 46">Claude entscheidet, was gezeichnet wird</Annotation>
        <Annotation className="-left-56 top-[340px]" path="M10 10 C 60 0, 120 30, 150 70 M140 58 L150 72 L156 56">Sketchy entscheidet, wo alles hinkommt</Annotation>
        <Annotation className="-right-56 bottom-16" path="M150 10 C 100 10, 40 30, 10 70 M20 58 L10 72 L4 56">durchklicken, Schritt für Schritt</Annotation>
        {/* The chat window itself stays clean and real. */}
        <div className="-rotate-[0.6deg] overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_40px_60px_-30px_rgba(40,28,14,.5)]">
          <div className="flex items-center gap-2 border-b border-black/5 px-4 py-3">
            {[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-black/10" />)}
            <span className={`ml-3 ${MONO}`}>Chat-App</span>
          </div>
          <div className="space-y-5 p-6">
            <Bubble who="You" right n={1} />
            <Box label={`Sketchy-Viewer · ${EXAMPLES[ex]}`} className="h-[340px]" />
            <Lines n={2} className="w-2/3" />
          </div>
          <div className="m-4 mt-0 rounded-xl border border-black/10 px-4 py-3"><div className="h-2 w-1/3 rounded-full bg-black/10" /></div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 4. Scrollytelling ---------- */

function Scrolly() {
  const [step, setStep] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setStep(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <section className="mx-auto max-w-[1180px] px-4 sm:px-8">
      <Heading />
      <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr]">
        <div>
          {EXAMPLES.map((e, i) => (
            <div key={e} ref={(el) => { refs.current[i] = el; }} data-i={i} className="flex min-h-[80vh] flex-col justify-center">
              <div className={`transition-opacity duration-500 ${i === step ? "opacity-100" : "opacity-30"}`}>
                <div className={MONO}>0{i + 1} · {e}</div>
                <div className="mt-3 h-6 w-3/4 rounded bg-[#1d1d1f]/15" />
                <Lines n={4} className="mt-4" />
              </div>
            </div>
          ))}
        </div>
        <div className="hidden md:block">
          <div className="sticky top-[12vh] rounded-2xl border border-black/10 bg-white/85 p-6 shadow-[0_30px_50px_-30px_rgba(40,28,14,.45)]">
            <Bubble who="You" right n={1} />
            <Box label={`Chat · ${EXAMPLES[step]}`} className="mt-5 h-[52vh]" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 5. Torn hole in the paper ---------- */

const HOLE = torn(8.4, 3, 3.5);

function Cutout() {
  const [ex, setEx] = useState(0);
  return (
    <section className="mx-auto max-w-[1180px] px-4 sm:px-8">
      <Heading center />
      <div className="mb-8 flex justify-center"><Picker active={ex} onPick={setEx} style="ring" /></div>
      <div className="relative mx-auto max-w-[920px]">
        {/* The hole: below the paper sits the chat, with the torn edge casting a shadow inward. */}
        <div className="relative bg-[#ebe6dc] p-10 sm:p-14" style={{ clipPath: HOLE, boxShadow: "inset 0 10px 24px rgba(40,28,14,.35)" }}>
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_14px_30px_rgba(40,28,14,.3),inset_0_-6px_16px_rgba(40,28,14,.15)]" />
          <div className="relative rounded-xl bg-white p-6 shadow-sm">
            <Bubble who="You" right n={1} />
            <Box label={`Sketchy-Viewer · ${EXAMPLES[ex]}`} className="mt-5 h-[360px]" />
          </div>
        </div>
        {/* The torn-off flap, curled back at the corner. */}
        <div
          aria-hidden
          className="absolute -right-6 -top-8 h-28 w-40 rotate-[18deg] bg-[#fbf8f1] shadow-[-6px_8px_14px_rgba(40,28,14,.25)]"
          style={{ clipPath: torn(2.2, 2, 6) }}
        />
      </div>
    </section>
  );
}

export function ChatSection({ layout }: { layout: ChatLayout }) {
  const C = { notebook: Notebook, wall: Wall, margin: Margin, scrolly: Scrolly, cutout: Cutout }[layout];
  return <C />;
}
