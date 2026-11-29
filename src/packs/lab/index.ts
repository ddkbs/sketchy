import type { Pack } from "../../core/index.js";
import { reactionBlock } from "./reaction.js";
// Loading the pack puts its things on every stage.
import "./things.js";

/** Chemistry and school experiments on a stage, plus equation cards. */
export const lab: Pack = {
  manifest: {
    name: "lab",
    title: "Lab",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "chemistry and school experiments on a stage: glassware that fills and changes color, a burner, stands, instruments, and equation cards",
    blocks: [
      {
        name: "reaction",
        syntax: "reaction <id> [: title]",
        summary:
          "An equation card: reactants, products, optional condition and type (exothermic|endothermic); formulas get subscripts (H2O becomes H₂O), steps reveal reactants, arrow, products.",
      },
    ],
    docs: `Experiments are stages: stand the glassware on a tripod or in a rack, and let one @<n> line per step change what happens. Step N shows stage N.
Glassware: beaker, erlenmeyer (conical-flask), round-flask, test-tube, cylinder, funnel, petri-dish, watch-glass. Containers take fill=60% and color=purple (clear, pink and brown work too); a flat liquid level is drawn.
Heat and stands: burner (Bunsen; heat=0..3 grows a blue or orange flame), tripod (a burner goes in it, glassware on it), retort-stand (a flask put in it is held up), tube-rack (test tubes put in it stand in a row).
Instruments: thermometer (temp=0..100 raises the red column), balance (reading=yes lights the display; put things on it), microscope, pipette, dropper (drop=yes shows a drop under the tip; put it above a flask), mortar (with pestle), spatula, magnet, crystal.
Motion: fx=bubble on a boiling liquid, fx=steam above it, fx=sparkle on a crystal. "@2 g color=pink" changes the liquid; "@3 d drop=yes" lets a drop fall.
Put an equation card next to the stage: "reaction r : Burning hydrogen", then "reactants 2 H2 + O2", "products 2 H2O", optionally "condition heat" (over the arrow) and "type exothermic". Write plain formulas; subscripts are added. Step 1 shows the reactants, step 2 adds the arrow, step 3 the products; r[reactants], r[arrow] and r[products] highlight a part.`,
    examples: [
      {
        title: "Boiling water",
        scene: `stage k
tripod t ~ Tripod
burner b in t ~ Bunsen burner
beaker g on t fill=60% color=blue ~ Water
thermometer m in g temp=20
@1 b heat=3
@2 m temp=60
@3 m temp=100
@3 g fx=bubble,steam

step Light the burner: A blue flame under the tripod heats the beaker. | k[b]
step It warms up: The thermometer climbs as the water takes in heat. | k[m]:wiggle
step Boiling: At 100 degrees the water bubbles and turns to steam. | k[g]`,
      },
      {
        title: "Indicator turns pink",
        scene: `stage k
erlenmeyer e fill=50% color=clear ~ Base solution
dropper d above e color=purple ~ Indicator
@1 d drop=yes
@2 d drop=no
@2 e color=pink
@3 e color=red

step Add a drop: One drop of indicator falls into the clear solution. | k[d]
step Color change: The liquid turns pink where the drop mixed in. | k[e]
step More indicator: With more drops the pink gets deeper. | k[e]:pulse`,
      },
      {
        title: "Burning hydrogen",
        scene: `reaction r : Burning hydrogen
reactants 2 H2 + O2
products 2 H2O
condition heat
type exothermic

stage k
burner b ~ Burner
test-tube t above b ~ Test tube
@2 b heat=2
@3 t fill=15% color=blue fx=steam

step Reactants: Hydrogen and oxygen are the starting gases. | r[reactants] k[b]
step Ignite: Heat starts the reaction; it gives off energy. | r[arrow] k[b]
step Product: Water forms and collects in the cold tube. | r[products] k[t]`,
      },
    ],
  },
  figures: [reactionBlock],
};
