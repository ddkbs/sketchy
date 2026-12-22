import { REPO_URL } from "../shared/lib";
import { Mark } from "./Mark";
import { RingLink } from "./TopBar";

const LINKS: [string, string][] = [
  ["/docs/", "Docs"],
  [`${REPO_URL}/blob/main/CHANGELOG.md`, "Changelog"],
  [REPO_URL, "GitHub"],
  ["https://www.npmjs.com/package/@ddkbs/sketchy", "npm"],
  ["https://www.producthunt.com/products/sketchy-2", "Product Hunt"],
  ["https://glama.ai/mcp/servers/ct4ltw7hro", "Glama"],
  ["https://davidkubus.dev/impressum", "Impressum"],
  ["https://davidkubus.dev/datenschutz", "Datenschutz"],
];

/** The page end on both pages: the mark, the licence and the links, circled in red on hover. */
export function Footer() {
  return (
    <footer className="relative z-10 mx-auto max-w-[1240px] px-4 pb-10 sm:px-8">
      <div className="flex flex-col items-center justify-between gap-5 border-t border-[#1d1d1f]/15 pt-8 sm:flex-row">
        <div className="flex items-center gap-2.5">
          <Mark className="size-6" />
          <span className="font-['Georgia',serif] text-[17px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
            Sketchy
          </span>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#1d1d1f]/50">
            · MIT · open source
          </span>
        </div>
        <nav className="flex flex-wrap justify-center gap-x-1">
          {LINKS.map(([href, text]) => (
            <RingLink key={text} href={href}>
              {text}
            </RingLink>
          ))}
        </nav>
      </div>
    </footer>
  );
}
