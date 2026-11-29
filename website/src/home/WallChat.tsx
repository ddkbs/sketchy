import { useInView } from "motion/react";
import { useRef, type ReactNode } from "react";
import { SketchFrame } from "../shared/demo/SketchFrame";
import { CHATS, type Chat } from "./chats";
import { TAPE_CLASS, TAPE_STYLE, torn } from "./paper";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";

/** A torn white note taped to the page, slightly askew. */
function Note({ children, seed, tilt, className = "" }: { children: ReactNode; seed: number; tilt: number; className?: string }) {
  return (
    <div className={`relative ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      <div className="drop-shadow-[0_16px_18px_rgba(40,28,14,.24)]">
        <div className="bg-[#fffdf8]" style={{ clipPath: torn(seed, 0.5, 1.6) }}>{children}</div>
      </div>
      <div aria-hidden className={`absolute -top-3.5 left-1/2 h-8 w-28 -translate-x-1/2 -rotate-[3deg] ${TAPE_CLASS}`} style={TAPE_STYLE} />
    </div>
  );
}

/** A hand-drawn arrow from the question down into the drawing; `flip` points it the other way. */
function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 120 80" className="hidden h-20 w-28 shrink-0 md:block" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M10 6 C 4 40, 50 66, 106 60" fill="none" stroke="#1d1d1f" strokeOpacity=".6" strokeWidth="1.7" strokeDasharray="4 5" strokeLinecap="round" />
      <path d="M94 52 L107 60 L95 69" fill="none" stroke="#1d1d1f" strokeOpacity=".6" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

/** One exchange: the question on a small note, the answer drawn on a big sheet beside it. */
function Thread({ chat, n }: { chat: Chat; n: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, margin: "500px 0px" });
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const flip = n % 2 === 1;

  return (
    // The sheet takes most of the width so wide drawings fit; the question overlaps its edge.
    <div ref={ref} className="relative flex flex-col gap-10 md:block">
      <Note
        seed={1.3 + n * 2.1}
        tilt={flip ? 2.2 : -2.4}
        className={`z-10 w-full max-w-[290px] md:absolute md:-top-24 md:w-[270px] ${flip ? "md:right-0" : "md:left-0"}`}
      >
        <div className={`px-7 pb-9 pt-8 ${SERIF}`}>
          <div className={LABEL}>You</div>
          <p className="mt-3 text-[21px] leading-[1.3] text-[#1d1d1f]">{chat.question}</p>
        </div>
      </Note>
      <div className={`absolute top-[110px] z-10 hidden md:block ${flip ? "right-[90px]" : "left-[90px]"}`}>
        <Arrow flip={flip} />
      </div>
      <Note seed={4.2 + n * 1.7} tilt={flip ? -0.7 : 0.7} className={`w-full md:w-[calc(100%-200px)] ${flip ? "md:mr-auto" : "md:ml-auto"}`}>
        <div className="px-5 pb-8 pt-7 sm:px-7">
          {/* Header text keeps clear of the question note that overlaps this corner. */}
          <div className={`flex items-baseline justify-between gap-4 px-1 ${flip ? "md:pr-[80px]" : "md:pl-[80px]"}`}>
            <div className={LABEL}>Claude · with Sketchy</div>
            <div className={`${LABEL} text-[#d6402a]/80`}>{chat.title}</div>
          </div>
          <p className={`mt-2 px-1 text-[16px] italic text-[#1d1d1f]/70 ${SERIF} ${flip ? "" : "md:pl-[80px]"}`}>{chat.reply}</p>
          <SketchFrame load={near} run={seen} scene={chat.scene} className="mt-4" />
        </div>
      </Note>
    </div>
  );
}

/**
 * The chat as a wall of notes: each question on a small torn note, Claude's answer drawn by the
 * real viewer on a big sheet beside it, the three exchanges zigzagging down the page.
 */
export function WallChat() {
  return (
    <section className="mx-auto max-w-[1240px] px-4 sm:px-8">
      <div className={`mb-20 max-w-[560px] ${SERIF}`}>
        <div className={LABEL}>Right inside the chat</div>
        <h2 className="mt-3 text-[clamp(34px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.03em] text-[#1d1d1f]">
          Ask the way you always do. <span className="text-[#d6402a]">Get a drawing back.</span>
        </h2>
        <p className="mt-4 text-[17px] leading-[1.55] text-[#1d1d1f]/70">
          These are real answers in the real viewer, exactly as Claude shows them. Click the steps.
        </p>
      </div>
      <div className="space-y-32">
        {CHATS.map((chat, n) => (
          <Thread key={chat.id} chat={chat} n={n} />
        ))}
      </div>
    </section>
  );
}
