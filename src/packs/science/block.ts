import type { FigureBlock } from "../../core/index.js";
import type { MoleculeSpec } from "../../figures/types.js";
import { parseSmiles, SmilesError } from "./molecule.js";

/** `molecule <id> <SMILES> [full] [in <group>] [: title]`; no lines follow. */
export const moleculeBlock: FigureBlock<MoleculeSpec> = {
  keyword: "molecule",
  core: true,
  kind: "molecule",
  create(args, { fail }) {
    const m = args.match(/^(\S+?)(\s+full)?$/);
    if (!m) return fail("expected: molecule <id> <SMILES> [full] [in <group>] [: title]");
    try {
      parseSmiles(m[1]!);
    } catch (error) {
      if (error instanceof SmilesError) return fail(error.message);
      throw error;
    }
    return { kind: "molecule", smiles: m[1]!, ...(m[2] ? { full: true } : {}) };
  },
  line: () => false,
  layout: () => ({ width: 0, height: 0, prims: [] }),
};
