import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { SketchFrame } from "../shared/demo/SketchFrame";
import { CHATS } from "./chats";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";

function Question({ text }: { text: string }) {
  return (
    <div className="ml-auto w-fit max-w-[85%] rounded-2xl bg-[#1d1d1f]/[.06] px-4 py-2.5 text-[15px] text-[#1d1d1f]">{text}</div>
  );
}

/**
 * Scrollytelling: the chat window stays put on the right while the three examples scroll past on
 * the left. Whichever is in the middle of the screen is the one the chat answers, as a new call
 * to the real viewer. On small screens each example carries its own chat below it.
 */
export function ScrollyChat() {
  const root = useRef<HTMLElement>(null);
  const near = useInView(root, { once: true, margin: "600px 0px" });
  const [active, setActive] = useState(0);
  const [started, setStarted] = useState(false);
  const steps = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          setActive(Number((e.target as HTMLElement).dataset.i));
          setStarted(true);
        }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const chat = CHATS[active];
  return (
    <section ref={root} className="mx-auto max-w-[1440px] px-4 sm:px-8">
      <div className={`max-w-[560px] ${SERIF}`}>
        <div className={LABEL}>Right inside the chat</div>
        <h2 className="mt-3 text-[clamp(34px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.03em] text-[#1d1d1f]">
          Ask the way you always do. <span className="text-[#d6402a]">Get a drawing back.</span>
        </h2>
      </div>

      {/* The chat column gets the room: the widest drawing needs about 920 px to show whole. */}
      <div className="grid gap-10 md:grid-cols-[minmax(0,360px)_1fr]">
        <div>
          {CHATS.map((c, i) => (
            <div
              key={c.id}
              ref={(el) => {
                steps.current[i] = el;
              }}
              data-i={i}
              className="flex min-h-[85vh] flex-col justify-center py-12"
            >
              <div className={`transition-opacity duration-500 ${i === active ? "md:opacity-100" : "md:opacity-25"} ${SERIF}`}>
                <div className={`${LABEL} text-[#d6402a]/80`}>0{i + 1} · {c.title}</div>
                <p className="mt-4 text-[clamp(24px,2.4vw,32px)] font-bold leading-[1.15] tracking-[-0.02em] text-[#1d1d1f]">
                  “{c.question}”
                </p>
                <p className="mt-4 max-w-[400px] text-[16.5px] leading-[1.6] text-[#1d1d1f]/70">{c.blurb}</p>
              </div>
              {/* Small screens: the chat sits right under its example. */}
              <div className="mt-8 rounded-2xl border border-black/10 bg-white/85 p-4 md:hidden">
                <Question text={c.question} />
                <SketchFrame load={near} run={near} scene={c.scene} className="mt-4" />
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block">
          <div className="sticky top-[10vh] overflow-hidden rounded-2xl border border-black/10 bg-white/90 shadow-[0_40px_60px_-30px_rgba(40,28,14,.5)] backdrop-blur-sm">
            <div className="flex items-center gap-2 border-b border-black/5 px-4 py-3">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2.5 w-2.5 rounded-full bg-black/10" />
              ))}
              <span className="ml-3 truncate font-mono text-[11px] text-black/40">{chat.title}</span>
              <span className="ml-auto flex gap-1.5">
                {CHATS.map((c, i) => (
                  <span key={c.id} className={`h-1.5 w-5 rounded-full transition-colors ${i === active ? "bg-[#d6402a]" : "bg-black/10"}`} />
                ))}
              </span>
            </div>
            <div className="max-h-[80vh] overflow-y-auto px-3 py-4">
              <div className="px-2"><Question text={chat.question} /></div>
              <p className={`mt-4 px-2 text-[15px] italic text-[#1d1d1f]/70 ${SERIF}`}>{chat.reply}</p>
              <SketchFrame load={near} run={started} scene={chat.scene} className="mt-3" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
