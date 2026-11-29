import type { Pack } from "../../core/index.js";
import type { SceneFigure } from "../../figures/types.js";
import { drawIssues, layoutDraw } from "./draw.js";
import { layoutSeq } from "./seq.js";
import { layoutData, layoutTree } from "./structures.js";
import { layoutTemplate } from "./templates.js";

type Kind = SceneFigure["spec"]["kind"];
const spec = <K extends Kind>(fig: SceneFigure) =>
  fig.spec as Extract<SceneFigure["spec"], { kind: K }>;
const structure = (fig: SceneFigure, state: Record<string, string>) =>
  layoutData(fig.id, spec<"array" | "list" | "stack" | "queue">(fig), fig.title, state);

/** The fallback pack: boxes, arrows, groups and the ready-made explanation shapes. */
export const general: Pack = {
  manifest: {
    name: "general",
    title: "General",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "boxes, arrows, groups, free drawings, timelines, cycles, pyramids, funnels, Venn, mind maps, trees, sequences, data structures",
    blocks: [
      {
        name: "draw",
        syntax: "draw <id> [WxH] [in <group>] [: title]",
        summary: "Free drawing on its own canvas with shapes, objects and sliders.",
      },
      {
        name: "timeline",
        syntax: "timeline <id> [scroll] [: title], then <when> | <what> [~ small print]",
        summary:
          "Events in order. Readers open the small print by hovering or clicking; scroll keeps a long one readable.",
      },
      {
        name: "cycle",
        syntax: "cycle <id> [: title], then one entry per line",
        summary: "Steps that repeat.",
      },
      {
        name: "pyramid",
        syntax: "pyramid <id> [: title], top entry first",
        summary: "Layers by importance.",
      },
      {
        name: "funnel",
        syntax: "funnel <id> [: title], top entry first",
        summary: "Something that narrows down.",
      },
      {
        name: "venn",
        syntax: "venn <id>, then set a Cats / a,b | shared",
        summary: "Overlapping sets (2 or 3).",
      },
      {
        name: "mindmap",
        syntax: "mindmap <id>, then centre, - branch, -- sub-branch",
        summary: "Ideas around a centre.",
      },
      {
        name: "tree",
        syntax: "tree <id> <values>",
        summary: "A binary tree from level-order values.",
      },
      {
        name: "array",
        syntax: "array <id> <values>",
        summary: "An array with pointers (also list, stack, queue).",
      },
      { name: "list", syntax: "list <id> <values>", summary: "A linked list." },
      { name: "stack", syntax: "stack <id> <values>", summary: "A stack." },
      { name: "queue", syntax: "queue <id> <values>", summary: "A queue." },
      {
        name: "seq",
        syntax: "seq <id> [: title], then A -> B: message",
        summary: "A sequence diagram between actors.",
      },
    ],
    docs: `The fallback for everything. Nodes are "<id> <label> [@icon] [(shape)] [in <group>] [!accent]", arrows "a -> b [label]" (--> dashed, <-> both ways), groups "group <id> <label>". Anything no other pack knows is drawn with these.
Use the ready-made shapes for timelines, cycles, pyramids, funnels, Venn diagrams and mind maps instead of building them from boxes. A draw block draws the thing itself (atoms, forces, machines).`,
    examples: [
      {
        title: "How DNS works",
        scene:
          "title DNS\nbrowser Browser @globe\ndns DNS @book-open !accent\nbrowser -> dns lookup",
      },
      { title: "Seasons", scene: "cycle s : Seasons\nSpring\nSummer\nAutumn\nWinter" },
    ],
  },
  layouts: {
    draw: (fig, state, live) => layoutDraw(fig.id, spec<"draw">(fig), fig.title, state, live),
    template: (fig, state) => layoutTemplate(fig.id, spec<"template">(fig), fig.title, state),
    seq: (fig) => layoutSeq(spec<"seq">(fig), fig.title),
    tree: (fig, state) => layoutTree(fig.id, spec<"tree">(fig), fig.title, state),
    array: structure,
    list: structure,
    stack: structure,
    queue: structure,
  },
  checks: {
    draw: (fig, states) => drawIssues(fig.id, spec<"draw">(fig), states),
  },
};
