import type { ReactNode } from "react";

/** The visitor's question: a plain bubble on the right, like in a chat app. */
export function Question({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] rounded-2xl rounded-br-md bg-foreground/[0.06] px-4 py-2.5 text-[15px] leading-relaxed">
        {children}
      </p>
    </div>
  );
}

/** Claude's side of the chat: a small mark instead of an avatar. */
export function Avatar() {
  return (
    <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full border border-border-strong bg-card">
      <span className="size-2 rounded-full bg-accent" />
    </span>
  );
}
