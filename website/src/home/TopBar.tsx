import { GithubIcon } from "../shared/Nav";
import { formatStars, REPO_URL, useRepoInfo } from "../shared/lib";
import { Mark } from "./Mark";

/** A text link that gets circled in red ink on hover, like one of the marbled rings. */
function RingLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="cursor-target group relative px-2 py-2 text-[14px] sm:px-3.5 font-medium tracking-[-0.01em] text-[#1d1d1f]"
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

/** Ink-black "Star" button with the live star count on its own paper tab. */
function StarButton() {
  const { stars } = useRepoInfo();
  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noreferrer"
      className="cursor-target group flex h-9 items-center overflow-hidden rounded-full bg-[#1d1d1f] pl-3.5 text-[13.5px] font-medium text-[#f6f1e6] shadow-[inset_0_1px_0_rgba(255,255,255,.12)]"
    >
      <GithubIcon size={15} />
      <span className="ml-2 mr-3.5 sm:mr-0">Star</span>
      <span className="ml-3 hidden h-full items-center gap-1.5 border-l border-white/15 pl-3 pr-3.5 font-mono sm:flex text-[12px] tabular-nums text-[#f6f1e6]/80">
        <svg
          viewBox="0 0 24 24"
          className="size-3.5 text-[#d6402a] transition-transform duration-500 group-hover:rotate-[72deg] group-hover:scale-110"
          aria-hidden
        >
          <path
            fill="currentColor"
            d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
          />
        </svg>
        {stars ? formatStars(stars) : "GitHub"}
      </span>
    </a>
  );
}

/**
 * The bar on top of the marbled paper: a cream label floating on the ink, like the paper slip
 * glued onto an old marbled book cover.
 */
export function TopBar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-5">
      <div className="mx-auto flex h-14 max-w-[1180px] items-center justify-between rounded-full border border-[#1d1d1f]/15 bg-[#f6f1e6]/80 pl-3 pr-2 shadow-[0_1px_0_rgba(255,255,255,.7)_inset,0_18px_40px_-22px_rgba(45,32,18,.55)] backdrop-blur-md backdrop-saturate-150">
        <a href="/" className="cursor-target flex items-center gap-1.5 pr-1 sm:gap-2 sm:pr-2">
          <Mark className="size-7 sm:size-8" />
          <span className="font-['Georgia',serif] text-[19px] font-bold sm:text-[21px] tracking-[-0.02em] text-[#1d1d1f]">
            Sketchy
          </span>
        </a>
        <nav className="flex items-center gap-1">
          <RingLink href="/docs/">Docs</RingLink>
          <RingLink href="#install">Install</RingLink>
          <span className="mx-2 hidden h-5 w-px bg-[#1d1d1f]/15 sm:block" aria-hidden />
          <StarButton />
        </nav>
      </div>
    </header>
  );
}
