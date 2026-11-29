import type { ReactNode } from "react";
import { GithubIcon } from "../shared/Nav";
import { formatStars, REPO_URL, useRepoInfo } from "../shared/lib";
import { Mark } from "./Mark";

export const BAR_VARIANTS = [
  ["label", "Etikett (schwebende Pille)"],
  ["none", "Ohne Bar"],
  ["split", "Zwei Etiketten"],
  ["strip", "Papierstreifen oben"],
  ["ink", "Tinte (dunkle Pille)"],
  ["masthead", "Zeitungskopf"],
  ["torn", "Abgerissener Zettel"],
  ["dock", "Dock unten"],
] as const;

export type BarVariant = (typeof BAR_VARIANTS)[number][0];

type Tone = "ink" | "paper";

const INK = "#1d1d1f";
const PAPER = "#f6f1e6";
/** Paper-coloured glow so text stays readable straight on the marbled ink. */
const HALO = "[text-shadow:0_0_2px_#f3eee3,0_0_6px_#f3eee3,0_0_12px_#f3eee3,0_0_18px_#f3eee3]";

function Brand({ big = false, tone = "ink", className = "" }: { big?: boolean; tone?: Tone; className?: string }) {
  return (
    <a href="/" className={`cursor-target flex items-center gap-1.5 sm:gap-2 ${className}`}>
      <span className={tone === "paper" ? "rounded-md bg-[#f6f1e6] p-0.5" : ""}>
        <Mark className={big ? "size-9 sm:size-11" : "size-7 sm:size-8"} />
      </span>
      <span
        className={`font-['Georgia',serif] font-bold tracking-[-0.02em] ${
          big ? "text-[26px] sm:text-[34px]" : "text-[19px] sm:text-[21px]"
        }`}
        style={{ color: tone === "paper" ? PAPER : INK }}
      >
        Sketchy
      </span>
    </a>
  );
}

/** A text link that gets circled in red ink on hover, like one of the marbled rings. */
function RingLink({ href, children, tone = "ink", className = "" }: { href: string; children: string; tone?: Tone; className?: string }) {
  return (
    <a
      href={href}
      className={`cursor-target group relative px-2 py-2 text-[14px] font-medium tracking-[-0.01em] sm:px-3.5 ${className}`}
      style={{ color: tone === "paper" ? PAPER : INK }}
    >
      {children}
      <svg
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        aria-hidden
        className="pointer-events-none absolute -inset-x-0.5 -inset-y-0.5 h-[calc(100%+4px)] w-[calc(100%+4px)] overflow-visible"
      >
        <path
          d="M8 22 C 6 8, 90 4, 94 18 C 97 32, 20 38, 9 27 C 4 21, 30 9, 62 9"
          pathLength={1}
          fill="none"
          stroke="#d6402a"
          strokeWidth="1.6"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-500 ease-out group-hover:[stroke-dashoffset:0]"
        />
      </svg>
    </a>
  );
}

/** "Star" button with the live star count on its own tab. Ink on paper, or paper on ink. */
function StarButton({ tone = "ink" }: { tone?: Tone }) {
  const { stars } = useRepoInfo();
  const dark = tone === "ink";
  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noreferrer"
      className={`cursor-target group flex h-9 items-center overflow-hidden rounded-full pl-3.5 text-[13.5px] font-medium ${
        dark ? "shadow-[inset_0_1px_0_rgba(255,255,255,.12)]" : "shadow-[inset_0_-1px_0_rgba(0,0,0,.08)]"
      }`}
      style={{ background: dark ? INK : PAPER, color: dark ? PAPER : INK }}
    >
      <GithubIcon size={15} />
      <span className="ml-2 mr-3.5 sm:mr-0">Star</span>
      <span
        className={`ml-3 hidden h-full items-center gap-1.5 border-l pl-3 pr-3.5 font-mono text-[12px] tabular-nums opacity-80 sm:flex ${
          dark ? "border-white/15" : "border-black/15"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-3.5 text-[#d6402a] transition-transform duration-500 group-hover:rotate-[72deg] group-hover:scale-110"
          aria-hidden
        >
          <path fill="currentColor" d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
        </svg>
        {stars ? formatStars(stars) : "GitHub"}
      </span>
    </a>
  );
}

function Links({ tone = "ink", divider = true, className = "" }: { tone?: Tone; divider?: boolean; className?: string }) {
  return (
    <nav className={`flex items-center gap-1 ${className}`}>
      <RingLink href="/docs/" tone={tone}>
        Docs
      </RingLink>
      <RingLink href="#install" tone={tone}>
        Install
      </RingLink>
      {divider && (
        <span
          className={`mx-2 hidden h-5 w-px sm:block ${tone === "paper" ? "bg-white/20" : "bg-[#1d1d1f]/15"}`}
          aria-hidden
        />
      )}
      <StarButton tone={tone === "paper" ? "paper" : "ink"} />
    </nav>
  );
}

const GLASS =
  "border border-[#1d1d1f]/15 bg-[#f6f1e6]/80 shadow-[0_1px_0_rgba(255,255,255,.7)_inset,0_18px_40px_-22px_rgba(45,32,18,.55)] backdrop-blur-md backdrop-saturate-150";

function Fixed({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <header className={`fixed inset-x-0 top-0 z-50 ${className}`}>{children}</header>;
}

/** A jagged bottom edge, like paper torn off a pad. */
const TORN = (() => {
  const pts = ["0% 0%", "100% 0%"];
  for (let i = 100; i >= 0; i -= 1.25) {
    const y = 84 + 8 * Math.abs(Math.sin(i * 7.3)) + 6 * Math.abs(Math.sin(i * 2.1));
    pts.push(`${i}% ${Math.min(100, y).toFixed(1)}%`);
  }
  return `polygon(${pts.join(",")})`;
})();

/** The bar on top of the marbled paper, in one of several styles to choose from. */
export function TopBar({ variant = "label" }: { variant?: BarVariant }) {
  switch (variant) {
    case "none":
      return (
        <Fixed className="px-4 pt-4 sm:px-8 sm:pt-6">
          <div className={`mx-auto flex max-w-[1240px] items-center justify-between ${HALO}`}>
            <Brand />
            <Links divider={false} />
          </div>
        </Fixed>
      );

    case "split":
      return (
        <Fixed className="px-3 pt-3 sm:px-6 sm:pt-5">
          <div className="mx-auto flex max-w-[1180px] items-center justify-between">
            <div className={`flex h-14 items-center rounded-full pl-3 pr-4 ${GLASS}`}>
              <Brand />
            </div>
            <div className={`flex h-14 items-center rounded-full pl-2 pr-2 ${GLASS}`}>
              <Links />
            </div>
          </div>
        </Fixed>
      );

    case "strip":
      return (
        <Fixed>
          <div className="border-b border-[#1d1d1f]/20 bg-[#f6f1e6]/92 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-8">
              <Brand />
              <Links />
            </div>
          </div>
          {/* A second hairline, like the double rule on an old book label. */}
          <div className="h-[3px] border-b border-[#1d1d1f]/20 bg-[#f6f1e6]/70" />
        </Fixed>
      );

    case "ink":
      return (
        <Fixed className="px-3 pt-3 sm:px-6 sm:pt-5">
          <div className="mx-auto flex h-14 max-w-[1180px] items-center justify-between rounded-full bg-[#1d1d1f]/92 pl-3 pr-2 shadow-[0_18px_40px_-18px_rgba(0,0,0,.6)] backdrop-blur-md">
            <Brand tone="paper" />
            <Links tone="paper" />
          </div>
        </Fixed>
      );

    case "masthead":
      return (
        <Fixed>
          <div className="border-b-[3px] border-double border-[#1d1d1f]/60 bg-[#f6f1e6]/92 backdrop-blur-md">
            <div className="mx-auto grid h-[76px] max-w-[1240px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8">
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-[#1d1d1f]/60 sm:block">
                Visual answers · open source
              </span>
              <Brand big className="col-start-1 sm:col-start-2" />
              <Links className="justify-self-end" />
            </div>
          </div>
        </Fixed>
      );

    case "torn":
      return (
        <Fixed className="px-3 pt-2 sm:px-10">
          <div className="relative mx-auto max-w-[1160px] -rotate-[0.6deg] drop-shadow-[0_10px_14px_rgba(45,32,18,.28)]">
            <div className="bg-[#f8f3e8] pb-5 pt-3" style={{ clipPath: TORN }}>
              <div className="flex h-12 items-center justify-between px-4 sm:px-6">
                <Brand />
                <Links />
              </div>
            </div>
            {/* Two strips of tape holding the note to the page. */}
            <span className="absolute -top-2.5 left-8 h-6 w-20 -rotate-6 bg-[#d9c79c]/75 shadow-sm" />
            <span className="absolute -top-2.5 right-10 h-6 w-20 rotate-[5deg] bg-[#d9c79c]/75 shadow-sm" />
          </div>
        </Fixed>
      );

    case "dock":
      return (
        <>
          <Fixed className="px-4 pt-4 sm:px-8 sm:pt-6">
            <div className={`mx-auto flex max-w-[1240px] ${HALO}`}>
              <Brand />
            </div>
          </Fixed>
          <div className="fixed inset-x-0 bottom-5 z-50 flex justify-center px-3">
            <div className={`flex h-14 items-center rounded-full pl-2 pr-2 ${GLASS}`}>
              <Links />
            </div>
          </div>
        </>
      );

    default:
      return (
        <Fixed className="px-3 pt-3 sm:px-6 sm:pt-5">
          <div className={`mx-auto flex h-14 max-w-[1180px] items-center justify-between rounded-full pl-3 pr-2 ${GLASS}`}>
            <Brand className="pr-1 sm:pr-2" />
            <Links />
          </div>
        </Fixed>
      );
  }
}
