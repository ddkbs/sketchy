import { motion } from "motion/react";
import { useState } from "react";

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

const THEMES = ["paper", "whiteboard", "blueprint", "chalk"] as const;

export function Gallery() {
  return (
    <div className="mt-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {TILES.map((t, i) => (
          <motion.a
            key={t.src}
            href={t.src}
            target="_blank"
            rel="noreferrer"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, delay: (i % 3) * 0.06 }}
            className="cursor-target group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] transition-colors hover:border-white/25"
          >
            <span className="block aspect-[4/3] overflow-hidden bg-paper">
              <img
                src={t.src}
                alt={`${t.title}: ${t.text}`}
                loading="lazy"
                className="size-full object-contain p-1.5 transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </span>
            <span className="block px-3 py-2.5">
              <span className="block text-[13.5px] font-medium text-foreground">{t.title}</span>
              <span className="block text-[12.5px] leading-snug text-muted-foreground">
                {t.text}
              </span>
            </span>
          </motion.a>
        ))}
      </div>
    </div>
  );
}

/** One drawing, four looks: the reader picks the theme. */
export function Themes() {
  const [theme, setTheme] = useState<(typeof THEMES)[number]>("blueprint");
  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTheme(t)}
            aria-pressed={t === theme}
            className={`cursor-target rounded-full border px-3 py-1 font-mono text-[12.5px] transition-colors ${
              t === theme
                ? "border-accent/50 bg-accent/[0.14] text-foreground"
                : "border-white/10 text-muted-foreground hover:text-foreground"
            }`}
          >
            theme {t}
          </button>
        ))}
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
        <img
          key={theme}
          src={`/gallery/theme-${theme}.png`}
          alt={`A small request diagram in the ${theme} theme`}
          className="block w-full"
        />
      </div>
    </div>
  );
}
