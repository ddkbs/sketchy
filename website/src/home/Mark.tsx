import { useId } from "react";

const S = {
  x: 256,
  y: 372,
  textAnchor: "middle",
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontWeight: 700,
  fontSize: 330,
} as const;

/**
 * The Sketchy mark: one S, half typeset and half drawn. The left half is crisp serif type, the
 * right half the same letter as a rough hatched sketch, split by a red dotted line.
 */
export function Mark({ className = "size-7" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="96 80 320 352" className={className} aria-hidden>
      <defs>
        <pattern
          id={`${id}h`}
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(40)"
        >
          <path d="M0 11 H22" stroke="#1d1d1f" strokeWidth="7" />
        </pattern>
        <filter id={`${id}r`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7" />
          <feDisplacementMap
            in="SourceGraphic"
            scale="9"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <clipPath id={`${id}l`}>
          <rect x="0" y="0" width="256" height="512" />
        </clipPath>
        <clipPath id={`${id}g`}>
          <rect x="256" y="0" width="256" height="512" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}l)`}>
        <text {...S} fill="#1d1d1f">
          S
        </text>
      </g>
      <g clipPath={`url(#${id}g)`} filter={`url(#${id}r)`}>
        <text {...S} fill={`url(#${id}h)`} stroke="#1d1d1f" strokeWidth="11" strokeLinejoin="round">
          S
        </text>
      </g>
      <path
        d="M256 96 V416"
        stroke="#d6402a"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray="1 26"
      />
    </svg>
  );
}
