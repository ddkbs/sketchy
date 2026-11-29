import type { CSSProperties, ReactNode } from "react";

/** A note in the margin, in handwriting. */
export function Note({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <p className={`font-hand text-[17px] leading-snug text-note ${className}`} style={style}>
      {children}
    </p>
  );
}

/** A strip of tape, for pinning pictures to the page. */
export function Tape({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden
      className={`absolute z-10 block h-6 w-20 bg-[color-mix(in_oklch,var(--marker)_55%,transparent)] ${className}`}
      style={{
        clipPath:
          "polygon(2% 8%, 12% 0, 30% 6%, 48% 0, 66% 7%, 84% 0, 98% 6%, 100% 92%, 86% 100%, 68% 94%, 50% 100%, 32% 93%, 14% 100%, 0 94%)",
        ...style,
      }}
    />
  );
}
