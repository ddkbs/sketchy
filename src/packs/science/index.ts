import type { Pack } from "../../core/index.js";
import { moleculeBlock } from "./block.js";
import type { MoleculeSpec } from "../../figures/types.js";
import { layoutMoleculeFigure } from "./molecule.js";

/** Chemistry and physics. */
export const science: Pack = {
  manifest: {
    name: "science",
    title: "Science",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "structural formulas from SMILES; physics and geometry go into draw blocks with angle, measure, brace and axes",
    blocks: [
      {
        name: "molecule",
        syntax: "molecule <id> <SMILES> [full] [: title]",
        summary: "A structural formula.",
      },
    ],
    docs: `Chemistry: "molecule eth CCO : Ethanol"; add "full" to write out every C and H; steps circle atoms as eth[2] in SMILES order.
Physics and geometry: a general draw block with arrow (forces), angle, measure, brace and axes lines, plus sliders for motion.`,
    examples: [{ title: "Ethanol", scene: "molecule eth CCO : Ethanol" }],
  },
  figures: [moleculeBlock],
  layouts: {
    molecule: (fig) => layoutMoleculeFigure(fig.id, fig.spec as MoleculeSpec, fig.title),
  },
};
