import { motion } from "motion/react";
import { PAGE_THEMES, setPageTheme, usePageTheme } from "../../sketch/store";
import { SketchButton, Tape } from "../../sketch/ui";

type Tile = { src: string; title: string; text: string };

/** What else Sketchy draws, as the answer to one more question in the chat. */
const TILES: Tile[] = [
  {
    src: "/gallery/recipe.png",
    title: "Kitchen",
    text: "Real things on a stage, a recipe card that ticks itself off.",
  },
  {
    src: "/gallery/stage.png",
    title: "Lab",
    text: "Glassware that fills, boils and changes color.",
  },
  {
    src: "/gallery/body.png",
    title: "Body",
    text: "Organs, cells and the way through them.",
  },
  {
    src: "/gallery/trading.png",
    title: "Trading",
    text: "Candles, trade plans and order books.",
  },
  {
    src: "/gallery/esp32.png",
    title: "Circuits",
    text: "50 real parts, wired pin by pin from your sketch.",
  },
  {
    src: "/gallery/request-step.png",
    title: "Systems",
    text: "Each step glows red and fades the rest.",
  },
];

const TILT = [-2.2, 1.6, -1.2, 2, -1.8, 1.2];

export function Gallery() {
  return (
    <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6">
      {TILES.map((t, i) => (
        <motion.a
          key={t.src}
          href={t.src}
          target="_blank"
          rel="noreferrer"
          initial={{ opacity: 0, y: 14, rotate: 0 }}
          whileInView={{ opacity: 1, y: 0, rotate: TILT[i] }}
          whileHover={{ rotate: 0, y: -4, scale: 1.03 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, delay: (i % 3) * 0.05 }}
          className="relative flex flex-col bg-white p-2 pb-3 shadow-[0_1px_0_rgb(0_0_0/0.08),0_12px_24px_-14px_rgb(0_0_0/0.35)]"
        >
          <Tape className="-top-3 left-1/2 -translate-x-1/2" style={{ rotate: `${-TILT[i]! * 2}deg` }} />
          <span className="block aspect-[4/3] overflow-hidden border border-black/5 bg-[#fffdf7]">
            <img
              src={t.src}
              alt={`${t.title}: ${t.text}`}
              loading="lazy"
              className="size-full object-contain p-1"
            />
          </span>
          <span className="mt-2 block px-1 font-hand text-[19px] font-bold leading-tight text-[#1d1d1f]">
            {t.title}
          </span>
          <span className="block px-1 font-hand text-[15px] leading-snug text-[#5c5f66]">
            {t.text}
          </span>
        </motion.a>
      ))}
    </div>
  );
}

/** One line changes the drawing's paper; here it changes this whole page, too. */
export function Themes() {
  const theme = usePageTheme();
  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-3" role="group" aria-label="Theme">
        {PAGE_THEMES.map((t) => (
          <SketchButton key={t} size="sm" pressed={t === theme} onClick={() => setPageTheme(t)}>
            theme {t}
          </SketchButton>
        ))}
      </div>
      <div className="relative mt-6">
        <Tape className="-top-3 left-8 -rotate-3" />
        <Tape className="-top-3 right-8 rotate-6" />
        <motion.img
          key={theme}
          initial={{ opacity: 0, rotate: -1 }}
          animate={{ opacity: 1, rotate: 0 }}
          src={`/gallery/theme-${theme}.png`}
          alt={`A small request diagram in the ${theme} theme`}
          className="block w-full shadow-[0_12px_30px_-16px_rgb(0_0_0/0.4)]"
        />
      </div>
    </div>
  );
}
