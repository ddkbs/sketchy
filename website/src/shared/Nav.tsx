import { useEffect, useState, type ReactNode } from "react";
import { Rough } from "../sketch/Rough";
import { SketchButton } from "../sketch/ui";
import { formatStars, REPO_URL, useRepoInfo } from "./lib";
import { Logo } from "./Logo";

export function GithubIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

/** "Star on GitHub" as a hand-drawn button; the count is live from the GitHub API. */
export function GithubButton({
  size = "sm",
  labelClassName = "",
}: {
  size?: "sm" | "md" | "lg";
  labelClassName?: string;
}) {
  const { stars } = useRepoInfo();
  return (
    <SketchButton href={REPO_URL} target="_blank" size={size} label="Star Sketchy on GitHub">
      <GithubIcon size={size === "lg" ? 20 : 16} />
      <span className={labelClassName}>Star</span>
      <svg
        className="size-4 text-faint transition-colors duration-300 group-hover:text-[#f0b400]"
        aria-hidden
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <path d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z" />
      </svg>
      {stars ? <span className="tabular-nums">{formatStars(stars)}</span> : null}
    </SketchButton>
  );
}

export function Nav({ home, docs, cta }: { home: string; docs: string; cta?: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 isolate transition-colors duration-300 ${
        scrolled ? "bg-background/90 backdrop-blur-sm" : ""
      }`}
    >
      {scrolled && <Rough shape="underline" strokeWidth={1.4} roughness={1.6} inset={0} />}
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5">
        <Logo href={home} />
        <nav className="flex items-center gap-2 text-foreground">
          <a
            href={docs}
            className="relative isolate px-3 py-1.5 font-hand text-[19px] font-bold hover:text-accent"
          >
            Docs
          </a>
          <GithubButton labelClassName="max-sm:hidden" />
          {cta && <div className="ml-1 hidden sm:block">{cta}</div>}
        </nav>
      </div>
    </header>
  );
}
