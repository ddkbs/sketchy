import type { ReactNode } from "react";

/** A plain button or link: solid ink for the main action, an outline for the rest. */
export function Button({
  href,
  onClick,
  children,
  primary = false,
  size = "md",
  pressed,
  target,
  className = "",
}: {
  href?: string;
  onClick?: () => void;
  children: ReactNode;
  primary?: boolean;
  size?: "sm" | "md";
  pressed?: boolean;
  target?: string;
  className?: string;
}) {
  const cls = `cursor-target inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors ${
    size === "sm" ? "h-8 px-3 text-[13.5px]" : "h-11 px-5 text-[15px]"
  } ${
    primary
      ? "bg-foreground text-background hover:bg-foreground/85"
      : pressed
        ? "border border-foreground bg-foreground/[0.06] text-foreground"
        : "border border-border-strong bg-card/70 text-foreground hover:border-foreground/60"
  } ${className}`;
  if (href)
    return (
      <a href={href} className={cls} target={target} rel={target ? "noreferrer" : undefined}>
        {children}
      </a>
    );
  return (
    <button type="button" onClick={onClick} className={cls} aria-pressed={pressed}>
      {children}
    </button>
  );
}
