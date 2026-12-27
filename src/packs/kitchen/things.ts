import {
  bowlFill,
  defineThing,
  ellipseArc,
  numberProp,
  pts,
  type ThingPiece,
  type ThingProps,
} from "../stage/things.js";

/**
 * Kitchen things for stages: cookware with a fill level and a lid, a stove
 * and an oven that heat up, ingredients that crack, melt and get chopped.
 * Units are centimetres; every drawing is centred on 0,0.
 */

const PEN_COLORS = new Set(["yellow", "white", "blue", "red", "green", "orange", "purple", "gray"]);

/** A content or ingredient color from a prop; brown and the like fall back to orange. */
function colorOf(props: ThingProps, fallback: string): string {
  const raw = (props.color ?? fallback).toLowerCase();
  if (PEN_COLORS.has(raw)) return raw;
  if (raw === "brown" || raw === "golden") return "orange";
  if (raw === "black") return "gray";
  return fallback;
}

/** How full a container is, 0 to 1; a color alone fills it halfway. */
function fillOf(props: ThingProps): number {
  const fill = numberProp(props, "fill", props.color ? 0.5 : 0);
  return Math.max(0, Math.min(1, fill));
}

const on = (props: ThingProps, name: string) => /^(on|yes|true|1)$/.test(props[name] ?? "");

const state = (props: ThingProps) => (props.state ?? "").toLowerCase();

/** Pieces scattered in a small heap, the same every time. */
function heap(n: number, w: number, piece: (x: number, y: number, i: number) => string): string[] {
  return Array.from({ length: n }, (_, i) => {
    const x = ((i * 37) % 11) / 10 - 0.5;
    const row = Math.floor(i / 4);
    return piece(x * w, -row * 1.6 + ((i * 13) % 5) / 10, i);
  });
}

const CONTENT = "fill level 0..1 or a percentage, e.g. fill=60%";
const COLOR = "what is inside, e.g. color=yellow";

defineThing({
  name: "pot",
  aliases: ["saucepan", "casserole"],
  summary: "a cooking pot",
  props: { fill: CONTENT, color: COLOR, lid: "lid=on" },
  inside: { x: -12, y: -7, w: 24, h: 16.5 },
  opening: { x: 0, y: -7, w: 22 },
  top: -7,
  draw(props) {
    const f = fillOf(props);
    const out: ThingPiece[] = ["rect -13,-7 26 17 fill=white"];
    if (f > 0) {
      const h = 16.5 * f;
      out.push(
        `rect -12.4,${(9.6 - h).toFixed(1)} 24.8 ${h.toFixed(1)} fill=${colorOf(props, "blue")}`,
      );
    }
    out.push(
      "ellipse 0,-7 13.4 1.8",
      "rect -16.5,-5 3.5 2.4 fill=gray",
      "rect 13,-5 3.5 2.4 fill=gray",
    );
    if (on(props, "lid"))
      out.push(
        `shape ${pts(ellipseArc(0, -7.6, 13.6, 4.2, Math.PI, 2 * Math.PI))} fill=white`,
        "circle 0,-12.4 1.2 fill=gray",
      );
    return out;
  },
});

defineThing({
  name: "pan",
  aliases: ["frying-pan", "skillet"],
  summary: "a frying pan with a handle",
  props: { fill: "oil or batter in it, e.g. fill=30%", color: COLOR },
  inside: { x: -12, y: -9, w: 24, h: 11.5 },
  opening: { x: 0, y: -2, w: 24 },
  top: -2,
  draw(props) {
    const out: ThingPiece[] = [
      "shape -14,-2 14,-2 12,3 -12,3 fill=white",
      "shape 14,-1.4 29,-4.4 29.6,-2.6 14.6,0.6 fill=gray",
    ];
    if (fillOf(props) > 0)
      out.push(`shape -12.6,-1 12.6,-1 11,2.2 -11,2.2 fill=${colorOf(props, "yellow")}`);
    return out;
  },
});

defineThing({
  name: "bowl",
  aliases: ["mixing-bowl"],
  summary: "a mixing bowl",
  props: { fill: CONTENT, color: COLOR },
  inside: { x: -10, y: -5, w: 20, h: 9 },
  opening: { x: 0, y: -5, w: 24 },
  top: -5,
  draw(props) {
    const outline = ellipseArc(0, -5, 13, 11, 0, Math.PI, 20);
    const out: ThingPiece[] = [`shape ${pts(outline)} fill=white`];
    const f = fillOf(props);
    if (f > 0) {
      const fill = bowlFill(12.4, -5, 10.4, f);
      if (fill.length > 2) out.push(`shape ${pts(fill)} fill=${colorOf(props, "yellow")}`);
    }
    out.push("ellipse 0,-5 13 1.6");
    return out;
  },
});

defineThing({
  name: "plate",
  summary: "a plate",
  top: -1,
  draw: () => ["ellipse 0,0 16 2.6 fill=white", "ellipse 0,-0.3 10.5 1.5"],
});

defineThing({
  name: "glass",
  summary: "a drinking glass",
  props: { fill: CONTENT, color: COLOR },
  inside: { x: -3.6, y: -9, w: 7.2, h: 17.5 },
  opening: { x: 0, y: -9, w: 8 },
  draw(props) {
    const out: ThingPiece[] = ["shape -4.5,-9 4.5,-9 3.6,9 -3.6,9 fill=white"];
    const f = fillOf(props);
    if (f > 0) {
      const top = 8.6 - 17.2 * f;
      const half = (y: number) => 4.5 - (0.9 * (y + 9)) / 18 - 0.3;
      out.push(
        `shape ${pts([
          [-half(top), top],
          [half(top), top],
          [half(8.6), 8.6],
          [-half(8.6), 8.6],
        ])} fill=${colorOf(props, "blue")}`,
      );
    }
    return out;
  },
});

defineThing({
  name: "mug",
  aliases: ["cup"],
  summary: "a mug",
  props: { fill: CONTENT, color: COLOR },
  inside: { x: -4.5, y: -5, w: 9, h: 10.5 },
  opening: { x: 0, y: -5, w: 9 },
  draw(props) {
    const out: ThingPiece[] = [
      "curve 5,-3 8.8,-2 8.8,2.4 5,3.6 width=2",
      "rect -5,-5 10 11 fill=white",
    ];
    const f = fillOf(props);
    if (f > 0) {
      const h = 10.4 * f;
      out.push(
        `rect -4.6,${(5.6 - h).toFixed(1)} 9.2 ${h.toFixed(1)} fill=${colorOf(props, "orange")}`,
      );
    }
    return out;
  },
});

defineThing({
  name: "board",
  aliases: ["cutting-board", "chopping-board"],
  summary: "a cutting board",
  top: -1.5,
  draw: () => ["rect -20,-1.5 40 3 fill=orange", "circle 16,0 0.8"],
  solid: () => ["rect -20,-2 40 4 fill=orange"],
});

defineThing({
  name: "knife",
  summary: "a kitchen knife",
  draw: () => ["shape -12,-1.5 4,-1.5 4,1.2 -9,1.2 fill=white", "rect 4,-1.6 9 3 fill=gray"],
  solid: () => ["shape -12,-1.6 4,-1.6 4,1.4 -9,1.4 fill=gray", "rect 4,-1.8 9 3.4 fill=orange"],
});

defineThing({
  name: "spoon",
  aliases: ["wooden-spoon", "ladle"],
  summary: "a wooden spoon, standing (stir it with fx=stir)",
  draw: () => ["rect -0.8,-16 1.6 20 fill=orange", "ellipse 0,7 2.6 3.6 fill=orange"],
});

defineThing({
  name: "whisk",
  summary: "a whisk",
  draw: () => [
    "rect -0.9,-14 1.8 9 fill=gray",
    "curve -0.8,-5 -4,2 0,7 4,2 0.8,-5",
    "curve -0.4,-5 -2,2 0,7 2,2 0.4,-5",
  ],
});

defineThing({
  name: "stove",
  aliases: ["hob", "cooker", "range"],
  summary: "a stove with one burner and an oven below",
  props: { heat: "flame height 0 (off) to 3, e.g. heat=2" },
  top: -16,
  opening: { x: 0, y: -16, w: 22 },
  draw(props) {
    const heat = Math.max(0, Math.min(3, Math.round(numberProp(props, "heat", 0))));
    const out: ThingPiece[] = [
      "rect -30,-12 60 27 fill=white",
      "rect -20,-3 40 14",
      "line -16,-6 16,-6 width=2",
      "circle -24,-8.5 1.3 fill=gray",
      "circle 24,-8.5 1.3 fill=gray",
      `ellipse 0,-12.6 11 1.6 fill=${heat ? "red" : "gray"}`,
      "line -12,-12.6 -12,-16",
      "line 12,-12.6 12,-16",
      "line -13,-16 13,-16 width=1.6",
    ];
    if (heat) {
      const n = heat * 2 + 1;
      const size = 2.6 + heat * 0.9;
      for (let i = 0; i < n; i++) {
        const x = -8 + (16 * i) / (n - 1);
        out.push({
          lines: [
            `object flame ${x.toFixed(1)},${(-12.6 - size / 2).toFixed(1)} ${size.toFixed(1)}`,
          ],
          fx: "flicker",
        });
      }
    }
    return out;
  },
});

defineThing({
  name: "oven",
  summary: "an oven; things go in it",
  props: { heat: "0 (off) to 3; the window glows" },
  inside: { x: -18, y: -11, w: 36, h: 24 },
  top: -26,
  draw(props) {
    const heat = numberProp(props, "heat", 0) > 0;
    const out: ThingPiece[] = [
      "rect -28,-26 56 52 fill=white",
      heat ? "rect -20,-12 40 26 hatch=orange" : "rect -20,-12 40 26",
      "line -18,-16.5 18,-16.5 width=2.4",
      "circle -20,-22 1.4 fill=gray",
      "circle -14,-22 1.4 fill=gray",
    ];
    if (heat) out.push({ lines: ["line -14,11 14,11 color=red width=2.4"], fx: "flicker" });
    return out;
  },
});

defineThing({
  name: "table",
  aliases: ["counter", "worktop"],
  summary: "a table to put things on",
  top: -46,
  draw: () => [
    "rect -50,-46 100 4 fill=white",
    "line -44,-42 -44,0 width=2.4",
    "line 44,-42 44,0 width=2.4",
  ],
});

defineThing({
  name: "timer",
  aliases: ["clock"],
  summary: "a kitchen timer whose hand runs",
  draw: () => [
    "circle 0,0 4.5 fill=white",
    "rect -0.8,-6.4 1.6 1.4 fill=gray",
    { lines: ["line 0,-3.4 0,3.4 width=1.6", "circle 0,-3.2 0.5 fill=red"], fx: "spin" },
  ],
});

// Ingredients.

defineThing({
  name: "egg",
  summary: "an egg",
  props: { state: "whole, cracked, fried or scrambled" },
  // An egg is pale: solid white would be dark stone.
  solid: (props) => eggLines(props).map((line) => line.replace("fill=white", "fill=gray")),
  draw: eggLines,
});

function eggLines(props: ThingProps): string[] {
  switch (state(props)) {
    case "cracked":
      return [
        "shape -6,0 -2,0 -1.6,-1 -2.4,-2 -2,-3 -4,-3.6 -6,-2.6 fill=white",
        "shape 2,0 6,0 6,-2.6 4,-3.6 2,-3 2.4,-2 1.6,-1 fill=white",
        "circle 0,2 1.6 fill=yellow",
      ];
    case "fried":
      return [
        "blob -6,0 -3,-2 1,-1.6 5,-1.2 6,1 2,2 -3,1.8 fill=white",
        "circle 0,0 1.8 fill=yellow",
      ];
    case "scrambled":
      return [
        "blob -5,0 -3,-2 0,-1.4 3,-2.2 5,0 2,1.2 -2,1.2 fill=yellow",
        "blob -2,-2 0,-3.4 2,-2 0,-1.2 fill=yellow",
      ];
    default:
      return ["ellipse 0,0 3 4 fill=white"];
  }
}

defineThing({
  name: "butter",
  summary: "a block of butter",
  props: { state: "block, melted or sliced" },
  draw(props) {
    switch (state(props)) {
      case "melted":
        return ["blob -7,0.4 -3,-0.8 3,-0.6 7,0.4 3,1.2 -3,1.2 fill=yellow"];
      case "sliced":
        return ["rect -5,-1 4 2 fill=yellow", "rect 1,-1 4 2 fill=yellow"];
      default:
        return ["rect -5,-2.5 10 5 fill=yellow", "line -5,-0.6 5,-0.6 color=gray"];
    }
  },
});

defineThing({
  name: "onion",
  summary: "an onion",
  props: { state: "whole or chopped" },
  draw(props) {
    if (state(props) === "chopped")
      return heap(
        8,
        8,
        (x, y) => `rect ${(x - 0.8).toFixed(1)},${(y - 0.8).toFixed(1)} 1.6 1.6 fill=purple`,
      );
    return [
      "blob 0,-5 3.5,-2 4.5,1.5 2.5,4 -2.5,4 -4.5,1.5 -3.5,-2 fill=purple",
      "line 0,-5 0,-7.4",
      "curve 0,-4.6 1.4,-1 1.4,3.6",
    ];
  },
});

defineThing({
  name: "tomato",
  summary: "a tomato",
  props: { state: "whole, sliced or chopped" },
  draw(props) {
    switch (state(props)) {
      case "chopped":
        return heap(
          8,
          8,
          (x, y) => `rect ${(x - 0.8).toFixed(1)},${(y - 0.8).toFixed(1)} 1.6 1.6 fill=red`,
        );
      case "sliced":
        return [0, 1, 2].map((i) => `ellipse ${-4 + i * 4},0 2 1 fill=red`);
      default:
        return ["circle 0,0 3.6 fill=red", "shape -1.4,-3.4 0,-4.6 1.4,-3.4 0,-3 fill=green"];
    }
  },
});

defineThing({
  name: "carrot",
  summary: "a carrot",
  props: { state: "whole or chopped" },
  draw(props) {
    if (state(props) === "chopped")
      return heap(7, 8, (x, y) => `circle ${x.toFixed(1)},${y.toFixed(1)} 0.9 fill=orange`);
    return [
      "shape -1.8,-6 1.8,-6 0,8 fill=orange",
      "line 0,-6 -1.4,-9 color=green",
      "line 0,-6 1.2,-9.4 color=green",
    ];
  },
  solid(props) {
    if (state(props) === "chopped")
      return heap(7, 8, (x, y) => `circle ${x.toFixed(1)},${y.toFixed(1)} 0.9 fill=orange`);
    return [
      "ellipse -1.1,-7.6 0.9 2.4 fill=green rotate=-28",
      "ellipse 1.1,-7.8 0.9 2.4 fill=green rotate=28",
      "blob -2,-6.2 0,-6.6 2,-6.2 1.3,0 0,8 -1.3,0 fill=orange",
    ];
  },
});

defineThing({
  name: "potato",
  summary: "a potato",
  props: { state: "whole or chopped" },
  draw(props) {
    if (state(props) === "chopped")
      return heap(
        7,
        8,
        (x, y) => `rect ${(x - 0.9).toFixed(1)},${(y - 0.9).toFixed(1)} 1.8 1.8 fill=yellow`,
      );
    return [
      "blob -4.6,0 -3,-2.6 1,-3 4.6,-1 4,2.2 -1,3 fill=yellow",
      "circle -1.4,-0.6 0.3",
      "circle 1.6,0.6 0.3",
    ];
  },
});

defineThing({
  name: "garlic",
  summary: "a garlic bulb",
  draw: () => [
    "blob 0,-4 3.4,-1 3,2.6 -3,2.6 -3.4,-1 fill=white",
    "curve 0,-3.6 -1,0 0,2.6",
    "curve 0,-3.6 1.2,0 0.6,2.6",
  ],
});

defineThing({
  name: "cheese",
  summary: "a wedge of cheese",
  props: { state: "wedge or grated" },
  draw(props) {
    if (state(props) === "grated")
      return heap(
        10,
        9,
        (x, y, i) =>
          `line ${x.toFixed(1)},${y.toFixed(1)} ${(x + (i % 2 ? 1.2 : -1.2)).toFixed(1)},${(y - 0.6).toFixed(1)} color=orange width=1.4`,
      );
    return [
      "shape -6,3 6,3 6,-1 -6,-3 fill=yellow",
      "circle -2,0.6 0.8",
      "circle 2.6,1.2 0.6",
      "circle 1,-0.6 0.4",
    ];
  },
});

defineThing({
  name: "bread",
  aliases: ["loaf"],
  summary: "a loaf of bread",
  props: { state: "loaf or sliced" },
  draw(props) {
    if (state(props) === "sliced")
      return [0, 1, 2].map(
        (i) =>
          `blob ${-6 + i * 6},4 ${-8 + i * 6},0 ${-7 + i * 6},-3 ${-5 + i * 6},-3 ${-4 + i * 6},0 fill=orange`,
      );
    return [
      "blob -10,3 -9,-2 -4,-4.6 4,-4.6 9,-2 10,3 fill=orange",
      "curve -5,-3.6 -3.6,-1.6",
      "curve 0,-4 1.4,-2",
      "curve 5,-3.6 6.4,-1.6",
    ];
  },
});

defineThing({
  name: "flour",
  summary: "a bag of flour",
  draw: () => [
    "shape -5,-8 5,-8 6,8 -6,8 fill=white",
    "line -5,-5 5,-5",
    "shape -2.4,0 0,-2.6 2.4,0 0,2.6 fill=yellow",
  ],
});

defineThing({
  name: "sugar",
  summary: "sugar cubes",
  draw: () => [
    "rect -3.5,-1 3 3 fill=white",
    "rect 0.5,-1 3 3 fill=white",
    "rect -1.5,-4 3 3 fill=white",
  ],
});

defineThing({
  name: "salt",
  aliases: ["pepper"],
  summary: "a salt shaker",
  draw: () => [
    "rect -2.6,-3 5.2 8 fill=white",
    `shape ${pts(ellipseArc(0, -3, 2.6, 2.6, Math.PI, 2 * Math.PI, 10))} fill=gray`,
    "circle -0.8,-4.2 0.3",
    "circle 0.8,-4.2 0.3",
  ],
});

defineThing({
  name: "milk",
  summary: "a milk carton",
  draw: () => [
    "rect -4,-6 8 16 fill=white",
    "shape -4,-6 0,-10 4,-6 fill=white",
    "rect -4,0 8 4 fill=blue",
  ],
});

defineThing({
  name: "oil",
  aliases: ["bottle"],
  summary: "a bottle of oil",
  draw: () => [
    "shape -3,-2 -1,-6 -1,-10 1,-10 1,-6 3,-2 3,10 -3,10 fill=yellow",
    "rect -1.2,-11.4 2.4 1.6 fill=gray",
  ],
});

defineThing({
  name: "lemon",
  summary: "a lemon",
  draw: () => ["blob -4.4,0 -2,-2.6 2,-2.6 4.4,0 2,2.6 -2,2.6 fill=yellow"],
});

defineThing({
  name: "apple",
  summary: "an apple",
  props: { state: "whole or sliced" },
  draw(props) {
    if (state(props) === "sliced")
      return ["shape -5,0 -1,0 -3,-3.6 fill=red", "shape 1,0 5,0 3,-3.6 fill=red"];
    return [
      "blob 0,-3 3.6,-3.4 4.2,0.6 1.6,3.6 -1.6,3.6 -4.2,0.6 -3.6,-3.4 fill=red",
      "line 0,-3 0.4,-5",
      "blob 0.6,-4.6 2.6,-5.6 2,-4 fill=green",
    ];
  },
});

defineThing({
  name: "pasta",
  aliases: ["spaghetti", "noodles"],
  summary: "pasta",
  props: { state: "dry or cooked" },
  draw(props) {
    if (state(props) === "cooked")
      return [0, 1, 2, 3].map(
        (i) => `curve -5,${i - 1.5} -2,${i - 3} 1,${i} 4,${i - 2} 6,${i - 1} color=orange`,
      );
    return [-2, -1, 0, 1, 2].map((i) => `line ${i * 0.8},-10 ${i * 0.6},10 color=orange width=1.4`);
  },
});

defineThing({
  name: "meat",
  aliases: ["steak"],
  summary: "a piece of meat",
  props: { state: "raw or cooked" },
  draw(props) {
    const cooked = state(props) === "cooked";
    return [
      `blob -7,0 -5,-3 2,-3.4 7,-1 6,2.4 -3,2.6 fill=${cooked ? "orange" : "red"}`,
      "curve -4,-1 0,0.4 4,-0.6 color=white width=1.6",
    ];
  },
});

defineThing({
  name: "herbs",
  aliases: ["basil", "parsley"],
  summary: "a bunch of herbs",
  draw: () => [
    "line 0,6 0,-2 color=green",
    "blob 0,-2 -3,-5 -1,-7 0,-4 fill=green",
    "blob 0,-2 3,-5 1.4,-7.4 0,-4 fill=green",
    "blob 0,1 -3.6,-0.6 -2.6,2 fill=green",
  ],
});
