/** The Sketchy mark: a little pencil, drawn at an angle, its tip on the page. */
export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <g stroke="#1d1d1f" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M4 28l2.6-8.2L21.4 5a2.8 2.8 0 0 1 4 0l1.6 1.6a2.8 2.8 0 0 1 0 4L12.2 25.4z" fill="#ffd54a" />
        <path d="M4 28l2.6-8.2 5.6 5.6z" fill="#f3d6a4" />
        <path d="M4 28l1.1-3.5 2.4 2.4z" fill="#1d1d1f" />
        <path d="M21.4 5a2.8 2.8 0 0 1 4 0l1.6 1.6a2.8 2.8 0 0 1 0 4l-1.8 1.8-5.6-5.6z" fill="#f4a3b4" />
      </g>
      <path d="M3 30.5c4-1.2 8-.4 12-1.2" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", className = "" }: { href?: string; className?: string }) {
  return (
    <a
      href={href}
      className={`group flex items-center gap-2 font-hand text-[26px] font-bold leading-none ${className}`}
    >
      <LogoMark className="size-8 transition-transform duration-300 group-hover:-rotate-12" />
      Sketchy
    </a>
  );
}
