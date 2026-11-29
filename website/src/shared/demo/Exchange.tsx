import { motion } from "motion/react";
import type { ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

/** A plain chat turn without a drawing: the question and an answer made of any content. */
export function Exchange({ prompt, children }: { prompt: string; children: ReactNode }) {
  return (
    <div className="relative">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.5, ease }}
        className="flex justify-end"
      >
        <p className="max-w-[85%] rounded-3xl rounded-br-lg bg-white/[0.09] px-4 py-2.5 text-[15px] sm:text-[16px]">
          {prompt}
        </p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, delay: 0.25, ease }}
        className="mt-6 flex items-start gap-3"
      >
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-border-strong bg-white/[0.04]">
          <span className="size-2 rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
        </span>
        <div className="min-w-0 flex-1 text-[15px] leading-relaxed text-foreground/90 sm:text-[16px]">
          {children}
        </div>
      </motion.div>
    </div>
  );
}
