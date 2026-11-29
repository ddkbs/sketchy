import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import rough from "roughjs";
import type { Options } from "roughjs/bin/core.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalSeed } from "./Rough";
import { getMood, setMood, useMood, type Mood } from "./store";

const gen = rough.generator();
const INK = "#1d1d1f";
const YELLOW = "#ffd54a";
const PINK = "#f4a3b4";
const WOOD = "#f3d6a4";
const METAL = "#c9ccd3";

type P = { d: string; stroke: string; strokeWidth: number; fill?: string };
const paths = (d: ReturnType<typeof gen.rectangle>): P[] => gen.toPaths(d);

/** Arms per mood: two strokes from the shoulders, each ending in a little hand. */
const ARMS: Record<Mood | "poke", [number, number, number, number][]> = {
  idle: [
    [38, 104, 24, 122],
    [82, 104, 96, 122],
  ],
  thinking: [
    [38, 104, 24, 122],
    [82, 104, 74, 112],
  ],
  drawing: [
    [38, 104, 26, 92],
    [82, 104, 98, 112],
  ],
  proud: [
    [38, 100, 18, 76],
    [82, 100, 102, 76],
  ],
  sleepy: [
    [38, 106, 30, 128],
    [82, 106, 90, 128],
  ],
  broken: [
    [38, 100, 20, 84],
    [82, 100, 100, 84],
  ],
  poke: [
    [38, 104, 22, 112],
    [82, 104, 98, 112],
  ],
};

const SAYINGS = [
  "Hi! I'm Sketchy.",
  "Claude picks what. I pick where.",
  "Straight lines? Never heard of them.",
  "Poke me. Go on.",
  "Psst: try redraw, bottom left.",
  "Every line here is drawn by me.",
];

const LINES: Partial<Record<Mood, string>> = {
  thinking: "Hmm, let me think…",
  drawing: "Drawing… don't look!",
  proud: "Ta-da!",
  sleepy: "Zzz… poke me",
  broken: "Ouch! My tip!",
};

/**
 * Sketchy, the pencil: it follows the pointer with its eyes, thinks while Claude writes,
 * draws while the drawing appears, cheers when it's done and dozes off when nothing
 * happens. Poke it and the tip breaks off.
 */
export function Mascot({
  size = 150,
  bubble = true,
  interactive = true,
  className = "",
}: {
  size?: number;
  bubble?: boolean;
  interactive?: boolean;
  className?: string;
}) {
  const mood = useMood();
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const [frame, setFrame] = useState(0);
  const [saying, setSaying] = useState<string | null>(bubble ? SAYINGS[0]! : null);
  const [sharpening, setSharpening] = useState(false);
  const seed = useLocalSeed(frame);

  // Line boil: the outline is re-sketched a few times a second, like hand-drawn animation.
  useEffect(() => {
    if (still) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % 4), mood === "drawing" ? 120 : 260);
    return () => clearInterval(t);
  }, [still, mood]);

  // Blinks now and then.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(
        () => {
          setBlink(true);
          setTimeout(() => setBlink(false), 140);
          loop();
        },
        2400 + Math.random() * 2800,
      );
    };
    loop();
    return () => clearTimeout(t);
  }, []);

  // Eyes follow the pointer; no pointer for a while sends it to sleep.
  useEffect(() => {
    if (!interactive) return;
    let idle: ReturnType<typeof setTimeout>;
    const nap = () => {
      clearTimeout(idle);
      idle = setTimeout(() => getMood() === "idle" && setMood("sleepy"), 30000);
    };
    const move = (e: PointerEvent) => {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.42);
      const len = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, len / 300);
      setLook({ x: (dx / len) * 2.8 * k, y: (dy / len) * 2.8 * k });
      if (getMood() === "sleepy") {
        setMood("idle");
        setSaying("Huh? Oh, hi!");
      }
      nap();
    };
    nap();
    addEventListener("pointermove", move, { passive: true });
    return () => {
      clearTimeout(idle);
      removeEventListener("pointermove", move);
    };
  }, [interactive]);

  // The bubble says what the pencil is doing, or one of its sayings now and then.
  useEffect(() => {
    if (!bubble) return;
    const line = LINES[mood];
    if (line) {
      setSaying(line);
      return;
    }
    const t = setTimeout(() => setSaying(null), 3200);
    return () => clearTimeout(t);
  }, [bubble, mood, saying]);

  const poke = () => {
    if (!interactive || mood === "broken" || sharpening) return;
    setMood("broken");
    setTimeout(() => {
      setSharpening(true);
      setSaying("Hold on, sharpening…");
    }, 1300);
    setTimeout(() => {
      setSharpening(false);
      setMood("idle");
      setSaying("Better. Again?");
    }, 2600);
  };

  const sayRandom = () => {
    if (!bubble || LINES[mood]) return;
    setSaying(SAYINGS[1 + Math.floor(Math.random() * (SAYINGS.length - 1))]!);
  };

  const broken = mood === "broken" || sharpening;
  const outline = useMemo(() => {
    const o: Options = { seed, stroke: INK, strokeWidth: 2, roughness: 0.9, bowing: 0.8 };
    const solid = (fill: string): Options => ({ ...o, fill, fillStyle: "solid" });
    const cone: [number, number][] = broken
      ? [
          [38, 140],
          [82, 140],
          [66.6, 168.5],
          [53.4, 168.5],
        ]
      : [
          [38, 140],
          [82, 140],
          [60, 182],
        ];
    return [
      ...paths(gen.path("M38 34 V22 Q38 8 60 8 Q82 8 82 22 V34 Z", solid(PINK))),
      ...paths(gen.rectangle(38, 32, 44, 13, solid(METAL))),
      ...paths(gen.line(38, 38.5, 82, 38.5, { ...o, strokeWidth: 1.2 })),
      ...paths(gen.polygon(cone, solid(WOOD))),
      ...(broken ? [] : paths(gen.polygon([[53.4, 168.5], [66.6, 168.5], [60, 182]], solid(INK)))),
      ...paths(gen.rectangle(38, 45, 44, 95, solid(YELLOW))),
      ...paths(gen.line(52.7, 46, 52.7, 139, { ...o, strokeWidth: 1.1, stroke: "#c9a227" })),
      ...paths(gen.line(67.3, 46, 67.3, 139, { ...o, strokeWidth: 1.1, stroke: "#c9a227" })),
      ...(ARMS[mood] ?? ARMS.idle).flatMap(([x1, y1, x2, y2]) =>
        paths(gen.line(x1, y1, x2, y2, { ...o, strokeWidth: 2.2 })),
      ),
    ];
  }, [seed, broken, mood]);

  // Face: eyes, pupils, mouth.
  const happy = mood === "proud";
  const closed = mood === "sleepy" || blink;
  const shocked = mood === "broken" && !sharpening;
  const eye =
    mood === "thinking"
      ? { x: 2.4, y: -2.6 }
      : mood === "drawing"
        ? { x: 1.2, y: 2.6 }
        : look;
  const mouth = shocked
    ? "M57 104 a3 3.6 0 1 0 6 0 a3 3.6 0 1 0 -6 0"
    : happy
      ? "M51 99 Q60 112 69 99 Z"
      : mood === "thinking"
        ? "M55 104 L64 103"
        : mood === "sleepy"
          ? "M58 104 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0"
          : mood === "drawing"
            ? "M53 101 Q60 107 67 101"
            : "M52 100 Q60 108 68 100";

  const body = {
    idle: { rotate: 0, x: 0, y: [0, -3, 0] },
    thinking: { rotate: -6, x: 0, y: [0, -2, 0] },
    drawing: { rotate: 26, x: [-12, 12, -12], y: [0, 2, 0] },
    proud: { rotate: 0, x: 0, y: [0, -16, 0, -8, 0] },
    sleepy: { rotate: -10, x: 0, y: [0, 1.5, 0] },
    broken: { rotate: sharpening ? [0, -8, 8, -8, 8, 0] : 0, x: 0, y: 0 },
  }[mood];

  const h = (size * 200) / 120;
  return (
    <div
      ref={box}
      className={`relative select-none ${className}`}
      style={{ width: size, height: h }}
    >
      {bubble && (
        <AnimatePresence>
          {saying && (
            <motion.div
              key={saying}
              initial={{ opacity: 0, scale: 0.8, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
              className="pointer-events-none absolute bottom-[84%] right-[52%] z-10 w-max max-w-[200px] origin-bottom-right"
            >
              <div className="relative rounded-[18px_18px_4px_18px] border-2 border-[#1d1d1f] bg-white px-3.5 py-2 font-hand text-[17px] font-bold leading-tight text-[#1d1d1f] shadow-[3px_3px_0_#1d1d1f]">
                {saying}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <motion.button
        type="button"
        onClick={poke}
        onPointerEnter={sayRandom}
        disabled={!interactive}
        aria-label="Sketchy the pencil. Poke it."
        className="block size-full disabled:cursor-default"
        animate={still ? undefined : body}
        transition={{
          rotate: { type: "spring", stiffness: 200, damping: 14 },
          x: { duration: 0.9, repeat: Infinity, ease: "easeInOut" },
          y: {
            duration: mood === "proud" ? 0.9 : mood === "drawing" ? 0.45 : 2.6,
            repeat: mood === "proud" ? 0 : Infinity,
            ease: "easeInOut",
          },
        }}
        style={{ originX: 0.5, originY: 0.9 }}
      >
        <svg viewBox="0 0 120 200" className="size-full overflow-visible" aria-hidden>
          {outline.map((p, i) => (
            <path
              key={i}
              d={p.d}
              stroke={p.stroke === "none" ? undefined : p.stroke}
              strokeWidth={p.strokeWidth}
              fill={p.fill && p.fill !== "none" ? p.fill : "none"}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {(ARMS[mood] ?? ARMS.idle).map(([, , x, y], i) => (
            <circle key={i} cx={x} cy={y} r={3.6} fill={INK} />
          ))}

          {/* cheeks */}
          <ellipse cx={45} cy={97} rx={4.5} ry={2.6} fill={PINK} opacity={0.75} />
          <ellipse cx={75} cy={97} rx={4.5} ry={2.6} fill={PINK} opacity={0.75} />

          {/* eyes */}
          {[51, 69].map((cx) =>
            happy ? (
              <path
                key={cx}
                d={`M${cx - 6} ${86} Q${cx} ${77} ${cx + 6} ${86}`}
                fill="none"
                stroke={INK}
                strokeWidth={2.6}
                strokeLinecap="round"
              />
            ) : closed ? (
              <path
                key={cx}
                d={`M${cx - 6} 84 Q${cx} 88 ${cx + 6} 84`}
                fill="none"
                stroke={INK}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            ) : (
              <g key={cx}>
                <ellipse cx={cx} cy={83} rx={7} ry={shocked ? 9 : 8} fill="#fff" stroke={INK} strokeWidth={2} />
                <circle cx={cx + eye.x} cy={84 + eye.y} r={shocked ? 2.2 : 3.4} fill={INK} />
                <circle cx={cx + eye.x + 1.2} cy={82.6 + eye.y} r={1} fill="#fff" />
              </g>
            ),
          )}
          <path
            d={mouth}
            fill={happy || shocked || mood === "sleepy" ? INK : "none"}
            stroke={INK}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {mood === "drawing" && <path d="M60 104 q2 5 4 0" fill={PINK} stroke={INK} strokeWidth={1.4} />}
        </svg>
      </motion.button>

      {/* What goes on around the pencil: thought dots, scribbles, sparkles, zzz, shavings. */}
      <svg
        viewBox="0 0 120 200"
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
        aria-hidden
      >
        <AnimatePresence>
          {mood === "thinking" &&
            [0, 1, 2].map((i) => (
              <motion.circle
                key={`t${i}`}
                cx={92 + i * 9}
                cy={40 - i * 9}
                r={2.5 + i * 1.4}
                fill="#fff"
                stroke={INK}
                strokeWidth={1.6}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: [0, 1, 1], scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: i * 0.25, duration: 0.3 }}
              />
            ))}
          {mood === "drawing" && (
            <motion.path
              key="scribble"
              d="M8 196 q10 -10 18 0 t18 0 t18 0 t18 0 t18 0 t18 0"
              fill="none"
              stroke={INK}
              strokeWidth={1.8}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: [0, 1], opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.4 } }}
              transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 0.2 }}
            />
          )}
          {mood === "proud" &&
            [
              [10, 50],
              [108, 40],
              [16, 140],
              [106, 150],
            ].map(([x, y], i) => (
              <motion.path
                key={`s${i}`}
                d={`M${x} ${y! - 8} L${x! + 2} ${y! - 2} L${x! + 8} ${y} L${x! + 2} ${y! + 2} L${x} ${y! + 8} L${x! - 2} ${y! + 2} L${x! - 8} ${y} L${x! - 2} ${y! - 2} Z`}
                fill="#ffd54a"
                stroke={INK}
                strokeWidth={1.4}
                initial={{ scale: 0, rotate: -40, opacity: 0 }}
                animate={{ scale: [0, 1.2, 1], rotate: 0, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
                style={{ originX: `${x}px`, originY: `${y}px` }}
              />
            ))}
          {mood === "sleepy" &&
            [0, 1, 2].map((i) => (
              <motion.text
                key={`z${i}`}
                x={90}
                y={50}
                fontFamily="Kalam, cursive"
                fontWeight={700}
                fontSize={14 + i * 4}
                fill={INK}
                initial={{ opacity: 0, x: 88, y: 56 }}
                animate={{ opacity: [0, 1, 0], x: 96 + i * 8, y: 30 - i * 14 }}
                transition={{ duration: 2.4, delay: i * 0.8, repeat: Infinity }}
              >
                z
              </motion.text>
            ))}
          {mood === "broken" && !sharpening && (
            <motion.path
              key="tip"
              d="M53.4 168.5 L66.6 168.5 L60 182 Z"
              fill={INK}
              stroke={INK}
              strokeWidth={1.5}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: 26, y: 22, rotate: 160, opacity: [1, 1, 0] }}
              transition={{ duration: 0.9, ease: "easeIn" }}
              style={{ originX: "60px", originY: "175px" }}
            />
          )}
          {sharpening &&
            [0, 1, 2, 3].map((i) => (
              <motion.path
                key={`c${i}`}
                d="M0 0 q4 -4 8 0 q-4 4 -6 1"
                fill="none"
                stroke="#c08a4a"
                strokeWidth={1.6}
                initial={{ x: 60, y: 172, opacity: 1 }}
                animate={{ x: 30 + i * 18, y: 198, opacity: [1, 1, 0], rotate: 180 * (i % 2 ? 1 : -1) }}
                transition={{ duration: 1, delay: i * 0.18 }}
              />
            ))}
        </AnimatePresence>
      </svg>
    </div>
  );
}
