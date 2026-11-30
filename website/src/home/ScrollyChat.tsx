import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { SketchFrame, loadScene } from "../shared/demo/SketchFrame";
import { CHATS } from "./chats";

const SERIF = "font-['Georgia','Times_New_Roman',serif]";
/** Height of the chat window's scroll area, and what the chat and the viewer take besides the drawing. */
const WINDOW = "80vh";
const CHROME = 290;
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50";

function Question({ text }: { text: string }) {
  return (
    <div className="ml-auto w-fit max-w-[85%] rounded-2xl bg-[#3a3a38] px-4 py-2.5 font-sans text-[15px] text-[#f2f2f0]">
      {text}
    </div>
  );
}

/**
 * Scrollytelling: the chat window stays put on the right while the examples scroll past on
 * the left. Whichever is in the middle of the screen is the one the chat answers, as a new call
 * to the real viewer. On small screens each example carries its own chat below it.
 */
export function ScrollyChat() {
  const root = useRef<HTMLElement>(null);
  const near = useInView(root, { once: true, margin: "600px 0px" });
  const [active, setActive] = useState(0);
  const [started, setStarted] = useState(false);
  const steps = useRef<(HTMLDivElement | null)[]>([]);

  // The chat switches to an example once its text has scrolled up to about the middle of the
  // screen, not as soon as the example's (much taller) section touches the middle.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.55;
      let next = 0;
      let seen = false;
      steps.current.forEach((el, i) => {
        const text = el?.querySelector<HTMLElement>("[data-text]");
        if (!text) return;
        const r = text.getBoundingClientRect();
        if (r.top + r.height / 2 <= line) next = i;
        if (r.top < window.innerHeight * 0.9 && r.bottom > 0) seen = true;
      });
      setActive(next);
      if (seen) setStarted(true);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const chat = CHATS[active];

  // Tall drawings get a narrower frame, so drawing and step bar fit the window without scrolling.
  const [aspect, setAspect] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!near) return;
    for (const c of CHATS)
      void loadScene(c.scene).then((file) => {
        const { width, height } = file.scene as { width: number; height: number };
        setAspect((a) => ({ ...a, [c.scene]: width / height }));
      });
  }, [near]);
  const ratio = aspect[chat.scene];
  const fit = ratio ? `calc((${WINDOW} - ${CHROME}px) * ${ratio.toFixed(3)})` : undefined;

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
              <div
                data-text
                className={`transition-opacity duration-500 ${i === active ? "md:opacity-100" : "md:opacity-25"} ${SERIF}`}
              >
                <div className={`${LABEL} text-[#d6402a]/80`}>
                  0{i + 1} · {c.title}
                </div>
                <p className="mt-4 text-[clamp(24px,2.4vw,32px)] font-bold leading-[1.15] tracking-[-0.02em] text-[#1d1d1f]">
                  “{c.question}”
                </p>
                <p className="mt-4 max-w-[400px] text-[16.5px] leading-[1.6] text-[#1d1d1f]/70">
                  {c.blurb}
                </p>
              </div>
              {/* Small screens: the chat sits right under its example. */}
              <div className="mt-8 rounded-2xl border border-white/10 bg-[#202020] p-4 shadow-[0_30px_50px_-30px_rgba(20,14,8,.7)] md:hidden">
                <Question text={c.question} />
                <SketchFrame load={near} run={near} scene={c.scene} className="mt-4" />
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block">
          <div className="sticky top-[8vh] mx-auto w-full 2xl:w-[85%] overflow-hidden rounded-2xl border border-white/10 bg-[#202020] shadow-[0_40px_60px_-30px_rgba(20,14,8,.75)]">
            <div className="flex items-center gap-2 border-b border-white/[.06] px-4 py-3">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2.5 w-2.5 rounded-full bg-white/15" />
              ))}
            </div>
            <div className="max-h-[80vh] overflow-y-auto px-3 py-4" data-chat-scroll>
              <div className="px-2">
                <Question text={chat.question} />
              </div>
              <p className="mt-4 px-2 font-sans text-[15px] text-[#ececea]">{chat.reply}</p>
              <div
                className="mx-auto mt-3 transition-[max-width] duration-500"
                style={{ maxWidth: fit }}
              >
                <SketchFrame load={near} run={started} scene={chat.scene} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
