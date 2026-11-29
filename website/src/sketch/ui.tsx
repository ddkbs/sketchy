import type { CSSProperties, ReactNode } from "react";
import { Rough, type Shape } from "./Rough";

/** A box with a hand-drawn border (and optional fill) around its content. */
export function SketchBox({
  children,
  className = "",
  fill,
  fillStyle = "solid",
  strokeWidth = 1.6,
  roughness,
  boil,
  as: Tag = "div",
  style,
}: {
  children?: ReactNode;
  className?: string;
  fill?: string;
  fillStyle?: "solid" | "hachure" | "cross-hatch" | "zigzag" | "dots";
  strokeWidth?: number;
  roughness?: number;
  boil?: boolean;
  as?: "div" | "section" | "aside" | "li" | "span";
  style?: CSSProperties;
}) {
  return (
    <Tag className={`relative isolate ${className}`} style={style}>
      <Rough
        fill={fill}
        fillStyle={fillStyle}
        strokeWidth={strokeWidth}
        roughness={roughness}
        boil={boil}
      />
      {children}
    </Tag>
  );
}

type ButtonLook = "primary" | "secondary" | "ghost";

const looks: Record<ButtonLook, { fill?: string; fillStyle: "solid" | "hachure"; text: string }> = {
  primary: { fill: "var(--accent)", fillStyle: "solid", text: "text-white" },
  secondary: { fill: "var(--card)", fillStyle: "solid", text: "text-foreground" },
  ghost: { fill: undefined, fillStyle: "solid", text: "text-foreground" },
};

/** A hand-drawn button or link: its lines boil on hover and it tilts a little. */
export function SketchButton({
  href,
  onClick,
  children,
  look = "secondary",
  size = "md",
  pressed,
  className = "",
  target,
  label,
}: {
  href?: string;
  onClick?: () => void;
  children: ReactNode;
  look?: ButtonLook;
  size?: "sm" | "md" | "lg";
  pressed?: boolean;
  className?: string;
  target?: string;
  label?: string;
}) {
  const l = looks[look];
  const sizes = {
    sm: "h-9 px-3.5 text-[17px]",
    md: "h-11 px-5 text-[19px]",
    lg: "h-14 px-7 text-[23px]",
  }[size];
  const cls = `group relative isolate inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-hand font-bold transition-transform duration-200 hover:-rotate-1 hover:scale-[1.03] active:scale-[0.98] ${sizes} ${l.text} ${className}`;
  const inner = (
    <>
      {look === "primary" && (
        <Rough
          fill="var(--foreground)"
          fillStyle="solid"
          strokeWidth={0}
          roughness={1}
          inset={0}
          style={{ transform: "translate(4px, 4px)", zIndex: -20 }}
        />
      )}
      <Rough
        fill={pressed ? "var(--marker)" : l.fill}
        fillStyle={l.fillStyle}
        strokeWidth={look === "primary" ? 2 : 1.6}
        roughness={1.4}
        boil
      />
      {children}
    </>
  );
  if (href)
    return (
      <a
        href={href}
        className={cls}
        target={target}
        rel={target ? "noreferrer" : undefined}
        aria-label={label}
      >
        {inner}
      </a>
    );
  return (
    <button type="button" onClick={onClick} className={cls} aria-pressed={pressed} aria-label={label}>
      {inner}
    </button>
  );
}

/** A word marked by hand: circled, underlined, struck through or highlighted. */
export function Mark({
  children,
  shape = "underline",
  color = "var(--accent)",
  delay = 0.6,
  strokeWidth = 2.4,
  inset,
  className = "",
}: {
  children: ReactNode;
  inset?: number;
  shape?: Shape;
  color?: string;
  delay?: number;
  strokeWidth?: number;
  className?: string;
}) {
  inset ??= shape === "circle" ? -10 : shape === "underline" ? -2 : 0;
  return (
    <span className={`relative isolate inline-block ${className}`}>
      <Rough
        shape={shape}
        stroke={shape === "marker" ? "var(--marker)" : color}
        strokeWidth={strokeWidth}
        roughness={shape === "circle" ? 1.6 : 1.2}
        inset={inset}
        draw
        delay={delay}
        style={shape === "underline" ? { transform: "translateY(6px)" } : undefined}
      />
      {children}
    </span>
  );
}

/** A note in the margin, in handwriting. */
export function Note({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <p className={`font-hand text-[19px] leading-snug text-note ${className}`} style={style}>
      {children}
    </p>
  );
}

/** A strip of tape, for pinning pictures to the page. */
export function Tape({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden
      className={`absolute z-10 block h-6 w-20 bg-[color-mix(in_oklch,var(--marker)_55%,transparent)] shadow-[0_1px_2px_rgb(0_0_0/0.08)] ${className}`}
      style={{
        clipPath:
          "polygon(2% 8%, 12% 0, 30% 6%, 48% 0, 66% 7%, 84% 0, 98% 6%, 100% 92%, 86% 100%, 68% 94%, 50% 100%, 32% 93%, 14% 100%, 0 94%)",
        ...style,
      }}
    />
  );
}
