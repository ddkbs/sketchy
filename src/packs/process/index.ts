import type { Pack } from "../../core/index.js";
import { flowchart } from "./flowchart.js";

/** Business processes and algorithms as flowcharts, optionally in swimlanes. */
export const processPack: Pack = {
  manifest: {
    name: "process",
    title: "Processes",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "flowcharts and swimlane processes with start/end, tasks, decisions, input/output, events and timers",
    layout: { direction: "right" },
    blocks: [
      {
        name: "flowchart",
        syntax: "flowchart <id> [in <group>] [: title], then item and arrow lines",
        summary: "A flowchart; add lane lines for swimlanes (who does what).",
      },
    ],
    docs: `Inside a flowchart, one line per item: start <id> [label], task <id> <label>, decision <id> <question>, io <id> <label> (input/output), event <id> <label>, timer <id> <label>, end <id> [label]. Any item may end with !accent or !muted and "~ small print" shown under its label. Arrows after the items: a -> b [label] (--> dashed). "lane <name>" puts the items below it into that swimlane.
Sketchy ranks the items left to right along the arrows, keeps the first arrow out of a decision on the main line and routes loops underneath. Flowcharts stay on the default paper; write a theme line only when the user asks for that look. Every decision needs two ways out (yes/no). Steps light items up as f[pay] and reveal them in order with f=3.`,
    examples: [
      {
        title: "Order",
        scene: `flowchart f : Order
lane Customer
start s Order placed
task pay Pay
lane Shop
decision ok In stock?
task ship Ship !accent
task refund Refund
end e Done
s -> pay
pay -> ok
ok -> ship yes
ok -> refund no
ship -> e
refund -> e`,
      },
    ],
  },
  figures: [flowchart],
};
