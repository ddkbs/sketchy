import { GithubIcon } from "../shared/GithubIcon";
import { formatStars, REPO_URL, useRepoInfo } from "../shared/lib";
import { Mark } from "./Mark";

const INK = "#1d1d1f";
/** Paper-coloured glow so text stays readable straight on the marbled ink. */
const HALO = "[text-shadow:0_0_2px_#f3eee3,0_0_6px_#f3eee3,0_0_12px_#f3eee3,0_0_18px_#f3eee3]";

/** A text link that gets circled in red ink on hover, like one of the marbled rings. */
export function RingLink({ href, children }: { href: string; children: string }) {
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
          className="opacity-0 [stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset,opacity] duration-500 ease-out group-hover:opacity-100 group-hover:[stroke-dashoffset:0]"
        />
      </svg>
    </a>
  );
}

/**
 * "Star" button as a printed paper label: solid paper, a crisp ink border and a hard offset
 * shadow, so it reads clearly on top of the busy marbled rings. It presses in when clicked.
 */
function StarButton() {
  const { stars } = useRepoInfo();
  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noreferrer"
      className="cursor-target group flex h-9 items-stretch rounded-[7px] border-[1.5px] border-[#1d1d1f] bg-[#fbf8f1] text-[13.5px] font-semibold text-[#1d1d1f] shadow-[3px_3px_0_#1d1d1f] transition-[transform,box-shadow] duration-150 [text-shadow:none] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#1d1d1f] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#1d1d1f]"
    >
      <span className="flex items-center gap-2 px-3">
        <GithubIcon size={16} />
        Star
      </span>
      <span className="hidden items-center gap-1.5 border-l-[1.5px] border-[#1d1d1f] px-3 font-mono text-[12.5px] font-medium tabular-nums sm:flex">
        <svg
          viewBox="0 0 24 24"
          className="size-[15px] text-[#d6402a] transition-transform duration-500 group-hover:rotate-[72deg]"
          aria-hidden
        >
          <path
            fill="currentColor"
            stroke="#1d1d1f"
            strokeWidth="1.4"
            strokeLinejoin="round"
            d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
          />
        </svg>
        {stars ? formatStars(stars) : "GitHub"}
      </span>
    </a>
  );
}

/**
 * No bar: the logo and links stand straight on the marbled paper and scroll away with it.
 * `install` is where the Install link goes, so other pages can point back to the home page.
 */
export function TopBar({ install = "#install" }: { install?: string }) {
  return (
    <header className="absolute inset-x-0 top-0 z-50 px-4 pt-4 sm:px-8 sm:pt-6">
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
          <RingLink href={install}>Install</RingLink>
          <span className="ml-2" />
          <StarButton />
        </nav>
      </div>
    </header>
  );
}
