import type { Pack } from "../../core/index.js";
import { recipeBlock } from "./recipe.js";
// Loading the pack puts its things on every stage.
import "./things.js";

/** Cooking on a stage: cookware, a stove and an oven, ingredients with states. */
export const kitchen: Pack = {
  manifest: {
    name: "kitchen",
    title: "Kitchen",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "cooking and recipes on a stage: pot, pan, bowl, stove, oven and ingredients that fill, heat, crack, melt and get chopped",
    blocks: [
      {
        name: "recipe",
        syntax: "recipe <id> [: title]",
        summary:
          "An ingredient card: serves <n>, then [- ]<amount> [unit] <name> [@<step>] [~ note]; ticks off what a step uses, scales with a servings slider.",
      },
    ],
    docs: `Recipes are stages: put the cookware on the stove, the ingredients beside it, and let one @<n> line per step change what happens. Step N shows stage N.
Cookware: pot, pan, bowl, glass, mug, plate, board, knife, spoon, whisk, stove (heat=0..3 lights the flames), oven (heat=1 makes it glow), table, timer.
Containers take fill=60% and color=yellow (what is inside); pot takes lid=on.
Ingredients: egg (state=cracked|fried|scrambled), butter (melted|sliced), onion, tomato, carrot, potato (chopped), cheese (grated), bread (sliced), apple (sliced), pasta (cooked), meat (cooked), garlic, flour, sugar, salt, milk, oil, lemon, herbs.
Motion: fx=steam on a hot pot, fx=bubble on boiling water, fx=sizzle in a pan, fx=stir on a spoon in a pot. "@3 bowl b over p color=yellow" pours from b into p.
Highlight the thing a step is about (k[p]); its lines glow.
Put a recipe card next to the stage: "recipe r : Pancakes", "serves 2", then one ingredient per line ("200 g flour @1", "- a pinch of salt @2 ~ to taste"; multi-word lines without an amount start with "- "). @<step> ticks it off from that step on; r[2] lights the 2nd ingredient. Readers drag the servings slider and the amounts scale.`,
    examples: [
      {
        title: "Scrambled eggs",
        scene: `recipe r : Scrambled eggs
serves 2
4 eggs @2
20 g butter @1
- a pinch of salt @3 ~ to taste

stage k
stove s ~ Stove
pan p on s
butter u right of s ~ Butter
bowl b right of u
egg e1 in b
egg e2 in b ~ Eggs
@1 s heat=2
@1 u in p state=melted
@2 b over p color=yellow
@2 e1 gone
@2 e2 gone
@2 p fill=40% color=yellow fx=sizzle
@3 spoon w in p fx=stir
@3 b right of s
@4 s heat=0
@4 p fx=steam

step Heat the pan: Put the pan on the stove and melt a knob of butter. | k[s] k[u] r[2]
step Pour in the eggs: Beat them in the bowl, then pour them into the pan. | k[b]:pulse r[1]
step Stir: Keep the eggs moving so they set softly. | k[w]:wiggle r[3]
step Off the heat: Take them off while they still look a little wet. | k[p]`,
      },
      {
        title: "A cup of tea",
        scene: `stage t : A cup of tea
stove s ~ Stove
pot p on s fill=70% color=blue ~ Water
mug m right of s ~ Mug
@1 s heat=3
@2 p fx=bubble,steam
@3 s heat=0
@3 p over m color=blue
@3 m fill=80% color=orange
@4 p on s
@4 m fx=steam

step Heat: Put the water on full heat. | t[s]
step Boil: Bubbles and steam: it boils. | t[p]:pulse
step Pour: Pour the water over the tea. | t[m]
step Steep: Let it steep for three minutes. | t[m]:wiggle`,
      },
      {
        title: "Chopping vegetables",
        scene: `stage c : Mise en place
board b
onion o on b ~ Onion
carrot r on b ~ Carrot
knife k right of b
@1 k on b
@2 o state=chopped
@3 r state=chopped
@3 k right of b

step Knife: Take the knife to the board. | c[k]
step Onion: Chop the onion finely. | c[o]:pulse:orange
step Carrot: Then the carrot. | c[r]`,
      },
      {
        title: "Pancakes with a recipe card",
        scene: `recipe r : Pancakes
serves 2
200 g flour @1
2 eggs @1
300 ml milk @2
- a little oil @3 ~ for the pan

stage k
bowl b ~ Bowl
flour f right of b
egg e right of f
milk m right of e
stove s right of m
pan p on s
@1 f gone
@1 e gone
@1 b fill=50% color=yellow
@2 m over b color=white
@2 b fill=80%
@3 m floor
@3 s heat=2
@3 p fill=20% color=yellow fx=sizzle
@4 b over p color=yellow
@4 b fill=40%
@4 p fill=50%

step Dry first: Flour and eggs into the bowl. | k[b] r[1] r[2]
step Milk: Whisk in the milk until smooth. | k[m] r[3]
step Hot pan: A little oil, medium heat. | k[p] r[4]
step Bake: Pour in a ladle and wait for bubbles. | k[p]:pulse`,
      },
    ],
  },
  figures: [recipeBlock],
};
