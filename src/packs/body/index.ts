import type { Pack } from "../../core/index.js";
import { bodyBlock } from "./body.js";
import { cellBlock } from "./cell.js";

/** The human body and the cell, step by step. */
export const body: Pack = {
  manifest: {
    name: "body",
    title: "Body",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "the human body with organs in place and flows between them (food, blood, air), and animal and plant cells with their organelles",
    blocks: [
      {
        name: "body",
        syntax: "body <id> [: title]",
        summary:
          "A front view of the body with organs: show <organ …|all>, <organ> [!accent] [~ label], flow <name>: <organ> -> <organ> … [color=red] [@<step>], @<step> <organ>.",
      },
      {
        name: "cell",
        syntax: "cell <id> [animal|plant] [: title]",
        summary:
          "A cell with its organelles: <organelle> [!accent] [~ label] puts a label beside it, @<step> <organelle> makes it appear at a step.",
      },
    ],
    docs: `body draws a friendly front view of the human body. Organs: brain, eyes, mouth, trachea, esophagus, lungs, heart, liver, gallbladder, stomach, spleen, pancreas, kidneys, small-intestine, large-intestine, bladder, spine; also bones and muscles when asked for.
Without a show line all organs are drawn, the ones you do not mention softly. "show heart lungs" draws only those (plus everything you label, step or flow through); "show all" names every organ; "show bones" adds the skeleton.
A line with just an organ labels it: "heart ~ Pump" or "heart" (its name); !accent stresses it. Labels stand beside the body on the left or right with a leader line, clear of each other.
"flow food: mouth -> esophagus -> stomach -> small-intestine -> large-intestine color=green @2" draws an animated path with an arrowhead through the organs' places (lungs and kidneys are visited on both sides, so "heart -> lungs -> heart" is a loop). Colors: red blue green orange yellow. @<n> shows it from step n on.
"@3 liver" makes the liver appear at step 3 and stresses it there. Step N shows stage N, and the figure shows everything before the first step. Steps highlight parts as b[heart] or b[food] (an organ or a flow name).
cell draws an animal (default) or plant cell: membrane, cytoplasm, nucleus, nucleolus, mitochondria, ribosomes, rough-er, smooth-er, golgi, lysosome, vacuole; plant cells add cell-wall and chloroplasts and have one big central vacuole (no lysosome). Label with "nucleus ~ Control centre" and bring organelles in step by step with "@2 mitochondria"; steps highlight c[nucleus].`,
    examples: [
      {
        title: "The way of food",
        scene: `body b : The way of food
show mouth esophagus stomach liver pancreas small-intestine large-intestine
mouth ~ Mouth
stomach ~ Stomach
small-intestine ~ Small intestine
large-intestine ~ Large intestine
flow chew: mouth -> esophagus color=green @1
flow food: mouth -> esophagus -> stomach -> small-intestine -> large-intestine color=green @2
@3 liver
@3 pancreas

step Bite and swallow: Teeth and saliva break food down, then it slides down the esophagus. | b[chew]
step To the stomach: Acid and muscles churn it into a paste. | b[stomach]:pulse
step Nutrients go into the blood: The small intestine does most of the absorbing, helped by liver and pancreas. | b[small-intestine] b[liver] b[pancreas]
step What is left: The large intestine takes back water and the rest leaves the body. | b[large-intestine]`,
      },
      {
        title: "Blood circuit",
        scene: `body b : Blood circuit
show heart lungs
heart ~ Heart
lungs ~ Lungs
flow oxygen: heart -> lungs -> heart color=blue @1
flow head: heart -> brain -> heart color=red @2
flow filter: heart -> kidneys -> heart color=red @2

step To the lungs: Blood without oxygen is pumped to the lungs and comes back red with oxygen. | b[oxygen] b[lungs]
step Around the body: The heart pushes the fresh blood out to the brain and everything else. | b[head] b[filter] b[heart]:pulse`,
      },
      {
        title: "Plant cell",
        scene: `cell c plant : A plant cell
cell-wall ~ Cell wall
membrane ~ Cell membrane
nucleus ~ Nucleus
nucleolus ~ Nucleolus
chloroplasts ~ Chloroplast
vacuole ~ Central vacuole
mitochondria ~ Mitochondrion
golgi ~ Golgi apparatus
rough-er ~ Rough ER
@1 cell-wall
@2 nucleus
@3 chloroplasts
@4 vacuole

step Wall and membrane: A stiff wall holds the shape, the membrane inside decides what gets in. | c[cell-wall] c[membrane]
step The nucleus: It keeps the genes and runs the cell. | c[nucleus]:pulse
step Chloroplasts: They turn light into sugar. | c[chloroplasts]
step The big vacuole: It stores water and pushes the cell against its wall. | c[vacuole]`,
      },
    ],
  },
  figures: [bodyBlock, cellBlock],
};
