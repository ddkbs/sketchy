import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Mascot } from "../../sketch/Mascot";
import { SketchBox } from "../../sketch/ui";

const ease = [0.22, 1, 0.36, 1] as const;

/** The visitor's question: a hand-drawn bubble on the right. */
export function Question({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end">
      <SketchBox
        fill="color-mix(in oklch, var(--marker) 70%, var(--card))"
        className="max-w-[85%] rounded-sm px-5 py-3 font-hand text-[20px] leading-snug text-foreground sm:text-[22px]"
      >
        {children}
      </SketchBox>
    </div>
  );
}

/** A plain chat turn without a drawing: the question and an answer made of any content. */
export function Exchange({ prompt, children }: { prompt: string; children: ReactNode }) {
  return (
    <div className="relative">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.5, ease }}
      >
        <Question>{prompt}</Question>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, delay: 0.25, ease }}
        className="mt-6 flex items-start gap-3"
      >
        <Mascot size={26} bubble={false} interactive={false} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1 text-[16px] leading-relaxed text-foreground sm:text-[17px]">
          {children}
        </div>
      </motion.div>
    </div>
  );
}
