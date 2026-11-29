import { GithubIcon } from "../shared/Nav";
import { formatStars, REPO_URL, useRepoInfo } from "../shared/lib";
import { Mark } from "./Mark";

const INK = "#1d1d1f";
/** Paper-coloured glow so text stays readable straight on the marbled ink. */
const HALO = "[text-shadow:0_0_2px_#f3eee3,0_0_6px_#f3eee3,0_0_12px_#f3eee3,0_0_18px_#f3eee3]";

/** A text link that gets circled in red ink on hover, like one of the marbled rings. */
function RingLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="cursor-target group relative px-2 py-2 text-[14px] font-medium tracking-[-0.01em] sm:px-3.5"
      style={{ color: INK }}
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

/** Ink-black "Star" button with the live star count on its own tab. */
function StarButton() {
  const { stars } = useRepoInfo();
  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noreferrer"
      className="cursor-target group flex h-9 items-center overflow-hidden rounded-full bg-[#1d1d1f] pl-3.5 text-[13.5px] font-medium text-[#f6f1e6] [text-shadow:none]"
    >
      <GithubIcon size={15} />
      <span className="ml-2 mr-3.5 sm:mr-0">Star</span>
      <span className="ml-3 hidden h-full items-center gap-1.5 border-l border-white/15 pl-3 pr-3.5 font-mono text-[12px] tabular-nums opacity-80 sm:flex">
        {stars ? formatStars(stars) : "GitHub"}
      </span>
    </a>
  );
}

/** No bar: the logo and links stand straight on the marbled paper. */
export function TopBar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-8 sm:pt-6">
      <div className={`mx-auto flex max-w-[1240px] items-center justify-between ${HALO}`}>
        <a href="/" className="cursor-target flex items-center gap-1.5 sm:gap-2">
          <Mark className="size-7 sm:size-8" />
          <span
            className="font-['Georgia',serif] text-[19px] font-bold tracking-[-0.02em] sm:text-[21px]"
            style={{ color: INK }}
          >
            Sketchy
          </span>
        </a>
        <nav className="flex items-center gap-1">
          <RingLink href="/docs/">Docs</RingLink>
          <RingLink href="#install">Install</RingLink>
          <span className="ml-2" />
          <StarButton />
        </nav>
      </div>
    </header>
  );
}
