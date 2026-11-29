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
 * Lab things for stages: glassware with a flat liquid level, a Bunsen burner
 * that heats, stands, a thermometer, a dropper and a microscope.
 * Units are centimetres; every drawing is centred on 0,0.
 */

const PEN_COLORS = new Set(["yellow", "blue", "red", "green", "orange", "purple", "gray", "white"]);

/** A liquid color from a prop; "clear" is white, pink reads as red, brown as orange. */
function colorOf(props: ThingProps, fallback: string): string {
  const raw = (props.color ?? fallback).toLowerCase();
  if (PEN_COLORS.has(raw)) return raw;
  if (raw === "clear" || raw === "colorless" || raw === "colourless") return "white";
  if (raw === "pink" || raw === "magenta") return "red";
  if (raw === "brown" || raw === "golden") return "orange";
  if (raw === "violet") return "purple";
  if (raw === "cyan" || raw === "water") return "blue";
  if (raw === "black") return "gray";
  return fallback;
}

/** How full a container is, 0 to 1; a color alone fills it halfway. */
function fillOf(props: ThingProps): number {
  const fill = numberProp(props, "fill", props.color ? 0.5 : 0);
  return Math.max(0, Math.min(1, fill));
}

const state = (props: ThingProps) => (props.state ?? "").toLowerCase();
const yes = (props: ThingProps, name: string) => /^(on|yes|true|1)$/.test(props[name] ?? "");

const FILL = "fill level 0..1 or a percentage, e.g. fill=60%";
const COLOR = "the liquid, e.g. color=purple (clear, pink and brown work too)";

/** The level of a liquid that fills `f` of the space between `top` and `bottom`. */
const levelOf = (f: number, top: number, bottom: number) => bottom - (bottom - top) * f;

/** A liquid between `level` and `bottom` in a vessel whose half width at y is `hw(y)`; flat on top. */
function liquid(
  hw: (y: number) => number,
  level: number,
  bottom: number,
  color: string,
  breaks: number[] = [],
): string {
  const ys = [
    level,
    ...breaks.filter((y) => y > level && y < bottom).sort((a, b) => a - b),
    bottom,
  ];
  const right = ys.map((y) => [hw(y), y] as [number, number]);
  const left = [...right].reverse().map(([x, y]) => [-x, y] as [number, number]);
  return `shape ${pts([...right, ...left])} fill=${color}`;
}

/** The piece of a round vessel (radius r, centred on 0,0) below a flat level. */
function diskFill(r: number, level: number): [number, number][] {
  const l = Math.max(-r * 0.92, Math.min(r, level));
  const a = Math.asin(l / r);
  return ellipseArc(0, 0, r, r, a, Math.PI - a, 20);
}

/** A flame outline: teardrop with its base on y=0, tip `h` above. */
function flame(x: number, base: number, h: number, w: number, color: string): ThingPiece {
  const p: [number, number][] = [
    [x - w / 2, base],
    [x - w * 0.62, base - h * 0.3],
    [x - w * 0.3, base - h * 0.68],
    [x, base - h],
    [x + w * 0.3, base - h * 0.68],
    [x + w * 0.62, base - h * 0.3],
    [x + w / 2, base],
  ];
  return { lines: [`blob ${pts(p)} fill=${color}`], fx: "flicker" };
}

// Glassware.

defineThing({
  name: "beaker",
  aliases: ["glass-beaker"],
  summary: "a beaker with a spout and a scale",
  props: { fill: FILL, color: COLOR },
  inside: { x: -3.2, y: -4.2, w: 6.4, h: 8.4 },
  opening: { x: 0, y: -4.5, w: 6.4 },
  top: -4.5,
  draw(props) {
    const out: ThingPiece[] = ["rect -3.5,-4.5 7 9 fill=white", "line -3.5,-4.5 -4.3,-5.2"];
    const f = fillOf(props);
    if (f > 0) {
      const level = levelOf(f, -4.2, 4.2);
      out.push(
        `rect -3.2,${level.toFixed(2)} 6.4 ${(4.2 - level).toFixed(2)} fill=${colorOf(props, "blue")}`,
      );
    }
    for (const y of [-2.4, 0, 2.4]) out.push(`line 1.6,${y} 3.5,${y}`);
    return out;
  },
});

defineThing({
  name: "erlenmeyer",
  aliases: ["conical-flask", "erlenmeyer-flask"],
  summary: "a conical (Erlenmeyer) flask",
  props: { fill: FILL, color: COLOR },
  inside: { x: -4, y: -2, w: 8, h: 6.7 },
  opening: { x: 0, y: -7.4, w: 3 },
  top: -7.4,
  draw(props) {
    const out: ThingPiece[] = [
      "shape -1.5,-7 1.5,-7 1.5,-4 5,5 -5,5 -1.5,-4 fill=white",
      "rect -2.1,-7.5 4.2 0.8 fill=white",
    ];
    const f = fillOf(props);
    if (f > 0) {
      const hw = (y: number) => (y <= -4 ? 1.15 : 1.15 + (3.5 * (y + 4)) / 9);
      out.push(liquid(hw, levelOf(f, -6.6, 4.7), 4.7, colorOf(props, "blue"), [-4]));
    }
    return out;
  },
});

defineThing({
  name: "round-flask",
  aliases: ["round-bottom-flask", "boiling-flask"],
  summary: "a round-bottom flask on a cork ring",
  props: { fill: FILL, color: COLOR },
  inside: { x: -3, y: -2, w: 6, h: 6.5 },
  opening: { x: 0, y: -10.3, w: 3 },
  top: -10.3,
  draw(props) {
    const r = 5.5;
    const a = -Math.atan2(Math.sqrt(r * r - 1.5 * 1.5), 1.5);
    const arc = ellipseArc(0, 0, r, r, a, Math.PI - a, 28);
    const out: ThingPiece[] = [
      "ellipse 0,5.4 3.4 0.7 fill=orange",
      `shape -1.5,-10 1.5,-10 ${pts(arc)} fill=white`,
      "rect -2,-10.6 4 0.8 fill=white",
    ];
    const f = fillOf(props);
    if (f > 0) {
      const body = diskFill(5.1, levelOf(f, -5.1, 5.1));
      if (body.length > 2) out.push(`shape ${pts(body)} fill=${colorOf(props, "blue")}`);
    }
    return out;
  },
});

defineThing({
  name: "test-tube",
  aliases: ["tube", "reagent-tube"],
  summary: "a test tube",
  props: { fill: FILL, color: COLOR },
  inside: { x: -0.9, y: -7, w: 1.8, h: 13.9 },
  opening: { x: 0, y: -8, w: 2.4 },
  top: -8,
  draw(props) {
    const bottom = ellipseArc(0, 6, 1.2, 1.2, Math.PI, 0, 8);
    const out: ThingPiece[] = [`shape -1.2,-8 ${pts(bottom)} 1.2,-8 fill=white`];
    const f = fillOf(props);
    if (f > 0) {
      const hw = (y: number) => (y <= 6 ? 0.9 : Math.sqrt(Math.max(0, 0.81 - (y - 6) ** 2)));
      out.push(
        liquid(hw, levelOf(f, -7.7, 6.9), 6.9, colorOf(props, "blue"), [6, 6.3, 6.6, 6.8, 6.88]),
      );
    }
    out.push("ellipse 0,-8 1.3 0.3");
    return out;
  },
});

defineThing({
  name: "tube-rack",
  aliases: ["test-tube-rack", "rack"],
  summary: "a wooden rack; test tubes put in it stand in a row",
  inside: { x: -10.5, y: -12, w: 21, h: 11.2 },
  top: -6.6,
  draw: () => [
    "rect -11.5,-0.8 23 1.6 fill=orange",
    "rect -11.5,-6.6 1.2 6 fill=orange",
    "rect 10.3,-6.6 1.2 6 fill=orange",
    "rect -11.5,-6.6 23 1.4 fill=orange",
    ...[-8, -4, 0, 4, 8].map((x) => `ellipse ${x},-5.9 1.2 0.35 fill=gray`),
  ],
});

defineThing({
  name: "cylinder",
  aliases: ["graduated-cylinder", "measuring-cylinder"],
  summary: "a graduated cylinder",
  props: { fill: FILL, color: COLOR },
  inside: { x: -1.4, y: -9.7, w: 2.8, h: 18.1 },
  opening: { x: 0, y: -10, w: 3.4 },
  top: -10,
  draw(props) {
    const out: ThingPiece[] = [
      "shape -3.6,10 3.6,10 2.2,8.6 -2.2,8.6 fill=white",
      "rect -1.7,-10 3.4 18.6 fill=white",
    ];
    const f = fillOf(props);
    if (f > 0) {
      const level = levelOf(f, -9.7, 8.4);
      out.push(
        `rect -1.4,${level.toFixed(2)} 2.8 ${(8.4 - level).toFixed(2)} fill=${colorOf(props, "blue")}`,
      );
    }
    for (let i = 0; i < 7; i++) {
      const y = (-7 + i * 2.4).toFixed(1);
      out.push(`line ${i % 2 ? 0.6 : 0},${y} 1.7,${y}`);
    }
    return out;
  },
});

defineThing({
  name: "funnel",
  summary: "a glass funnel",
  opening: { x: 0, y: -5, w: 10 },
  top: -5,
  draw: () => [
    "shape -5,-5 5,-5 0.7,1.5 0.7,7 -0.7,7 -0.7,1.5 fill=white",
    "ellipse 0,-5 5 0.8 fill=white",
  ],
});

defineThing({
  name: "petri-dish",
  aliases: ["petri", "culture-dish"],
  summary: "a Petri dish with a layer of agar",
  props: {
    fill: "agar or liquid, e.g. fill=yes (a color alone shows it too)",
    color: COLOR,
    state: "clear or colonies (bacteria spots)",
  },
  top: -2.4,
  draw(props) {
    const bottom = ellipseArc(0, 0, 5, 1.3, Math.PI, 0, 14);
    const out: ThingPiece[] = [
      `shape -5,-1.4 ${pts(bottom)} 5,-1.4 fill=white`,
      "ellipse 0,-1.4 5 1.3 fill=white",
    ];
    const colonies = state(props) === "colonies";
    if (fillOf(props) > 0 || colonies || props.color)
      out.push(`ellipse 0,-1.2 4.4 1 fill=${colorOf(props, "yellow")}`);
    if (colonies)
      for (const [x, y, r] of [
        [-2.4, -1.3, 0.5],
        [-0.8, -0.8, 0.4],
        [1.2, -1.5, 0.45],
        [2.5, -1, 0.35],
        [0.1, -1.4, 0.3],
        [-1.5, -1.7, 0.3],
      ] as const)
        out.push(`circle ${x},${y} ${r} fill=white`);
    return out;
  },
});

defineThing({
  name: "watch-glass",
  aliases: ["watchglass"],
  summary: "a watch glass, a shallow glass dish",
  props: { fill: FILL, color: COLOR },
  inside: { x: -3, y: -3, w: 6, h: 3.4 },
  opening: { x: 0, y: -1.5, w: 9 },
  top: -2.2,
  draw(props) {
    const out: ThingPiece[] = [
      `shape ${pts(ellipseArc(0, -1.5, 5, 2.2, 0, Math.PI, 18))} fill=white`,
    ];
    const fill = bowlFill(4.6, -1.5, 1.9, fillOf(props));
    if (fill.length > 2) out.push(`shape ${pts(fill)} fill=${colorOf(props, "blue")}`);
    out.push("ellipse 0,-1.5 5 0.7");
    return out;
  },
});

// Heating and stands.

defineThing({
  name: "burner",
  aliases: ["bunsen-burner", "bunsen"],
  summary: "a Bunsen burner; the flame grows with heat",
  props: { heat: "flame 0 (off) to 3: 1 small orange, 2 blue, 3 roaring blue" },
  draw(props) {
    const heat = Math.max(0, Math.min(3, Math.round(numberProp(props, "heat", 0))));
    const out: ThingPiece[] = [
      "curve 0.9,-2.2 4,-3 6.5,-2 7.5,-0.2 color=gray width=2",
      "ellipse 0,-0.8 4.2 0.9 fill=gray",
      "rect -0.9,-9.5 1.8 8.5 fill=white",
      "rect -1.4,-5.4 2.8 1.8 fill=gray",
    ];
    if (heat === 1) {
      out.push(flame(0, -9.5, 4.2, 1.8, "orange"));
      out.push(flame(0, -9.5, 2, 0.9, "yellow"));
    } else if (heat === 2) {
      out.push(flame(0, -9.5, 7, 2.4, "blue"));
      out.push(flame(0, -9.5, 3.6, 1.1, "white"));
      out.push(flame(0, -16.2, 1.6, 0.8, "orange"));
    } else if (heat === 3) {
      out.push(flame(0, -9.5, 10, 3.2, "blue"));
      out.push(flame(0, -9.5, 5.4, 1.5, "white"));
      out.push(flame(0, -19, 1.8, 1, "orange"));
    }
    return out;
  },
});

defineThing({
  name: "tripod",
  aliases: ["tripod-stand"],
  summary: "a tripod with a wire gauze; things stand on it, a burner goes in it",
  inside: { x: -8, y: -20, w: 16, h: 20 },
  top: -23,
  draw: () => [
    "line -6.5,-21.5 -9.5,0",
    "line 6.5,-21.5 9.5,0",
    "line -10.5,0 -8.5,0 width=2",
    "line 8.5,0 10.5,0 width=2",
    "ellipse 0,-22 7.2 1.1 fill=white",
    "ellipse 0,-22.4 6 0.8 hatch=gray",
  ],
});

defineThing({
  name: "retort-stand",
  aliases: ["stand", "clamp-stand"],
  summary: "a retort stand with a clamp; a flask put in it is held up",
  inside: { x: 0, y: -34, w: 12, h: 12 },
  top: -1.5,
  draw: () => [
    "rect -9,-1.5 18 1.5 fill=gray",
    "line -6,-1.5 -6,-45 width=2",
    "rect -7.3,-32.7 2.6 2.6 fill=gray",
    "line -5,-31.5 5.5,-31.5 width=2",
    "curve 5.5,-33.2 8.6,-33.2 8.6,-29.8 5.5,-29.8",
  ],
});

// Measuring.

defineThing({
  name: "thermometer",
  summary: "a thermometer; temp=0..100 raises the red column",
  props: { temp: "0 to 100, how high the red column stands" },
  draw(props) {
    const t = Math.max(0, Math.min(100, numberProp(props, "temp", 20))) / 100;
    const h = 0.4 + 11.6 * t;
    const out: ThingPiece[] = ["rect -0.5,-15 1 13.6"];
    for (let i = 0; i < 5; i++) out.push(`line -1.4,${-4 - i * 2.4} -0.5,${-4 - i * 2.4} width=1`);
    out.push(
      "circle 0,-0.9 1 fill=red",
      `rect -0.25,${(-1.5 - h).toFixed(2)} 0.5 ${(h + 0.4).toFixed(2)} fill=red`,
    );
    return out;
  },
});

defineThing({
  name: "pipette",
  summary: "a long glass pipette with a rubber bulb",
  props: { fill: FILL, color: COLOR },
  draw(props) {
    const out: ThingPiece[] = ["shape -0.5,-10 0.5,-10 0.5,6 0.1,10 -0.1,10 -0.5,6 fill=white"];
    const f = fillOf(props);
    if (f > 0) {
      const hw = (y: number) => (y <= 6 ? 0.3 : Math.max(0.05, 0.3 - (y - 6) * 0.06));
      out.push(liquid(hw, levelOf(f, -9.5, 9.6), 9.6, colorOf(props, "blue"), [6]));
    }
    for (const y of [-6, -3, 0, 3]) out.push(`line -0.5,${y} -1.2,${y} width=1`);
    out.push("rect -0.7,-10.8 1.4 0.9 fill=gray", "ellipse 0,-13 1.3 2.2 fill=red");
    return out;
  },
});

defineThing({
  name: "dropper",
  aliases: ["dropper-bottle"],
  summary: "a dropper; drop=yes lets a drop fall from its tip",
  props: { drop: "drop=yes shows a drop under the tip", color: "the drop and the liquid in it" },
  draw(props) {
    const out: ThingPiece[] = ["shape -0.8,-3.8 0.8,-3.8 0.8,2 0.15,6 -0.15,6 -0.8,2 fill=white"];
    if (props.color)
      out.push("shape -0.55,0 0.55,0 0.1,5.4 -0.1,5.4 fill=" + colorOf(props, "blue"));
    out.push("rect -1,-4.6 2 1 fill=gray", "ellipse 0,-7 1.5 2.6 fill=gray");
    if (yes(props, "drop"))
      out.push(
        `shape 0,7.2 0.65,8.4 0.55,9.5 0,9.9 -0.55,9.5 -0.65,8.4 fill=${colorOf(props, "blue")}`,
      );
    return out;
  },
});

defineThing({
  name: "balance",
  aliases: ["scale", "lab-scale"],
  summary: "a lab balance with a pan on top and a display (reading=yes lights it)",
  props: { reading: "reading=yes lights the display" },
  top: -7.4,
  draw(props) {
    const on = yes(props, "reading");
    const out: ThingPiece[] = [
      "shape -10,0 10,0 9,-4.5 -9,-4.5 fill=white",
      `rect -6,-3.8 7.4 2.4 fill=${on ? "green" : "white"}`,
      "circle 5.5,-2.6 0.9 fill=gray",
      "rect -0.7,-6.5 1.4 2 fill=gray",
      "ellipse 0,-7 7.5 1 fill=white",
    ];
    if (on)
      for (let i = 0; i < 4; i++) out.push(`rect ${(-5.2 + i * 1.7).toFixed(1)},-3.2 1.1 1.4`);
    return out;
  },
});

defineThing({
  name: "microscope",
  summary: "a light microscope",
  draw: () => [
    "curve 4,-2 8.5,-6 10,-17 1.6,-23 width=3",
    "line 4,-8.4 8.6,-8.4 width=2",
    "shape -7,0 7,0 6,-2 -6,-2 fill=gray",
    "ellipse 0,-3.2 2.6 1 fill=yellow",
    "rect -2,-27 3.6 14 fill=white",
    "rect -1.4,-31 2.4 4 fill=gray",
    "rect -1,-13 2 2.5 fill=gray",
    "rect -6,-9 10 1.2 fill=white",
    "rect -2.5,-9.8 5 0.8 fill=white",
    "circle 6.4,-13 1.4 fill=gray",
  ],
});

// Small tools and finds.

defineThing({
  name: "mortar",
  aliases: ["mortar-and-pestle", "pestle"],
  summary: "a mortar with a pestle",
  props: { fill: "powder in it, e.g. fill=yes", color: "the powder, e.g. color=white" },
  inside: { x: -4, y: -5, w: 8, h: 4.5 },
  opening: { x: 0, y: -4, w: 10 },
  top: -5.2,
  draw(props) {
    const out: ThingPiece[] = [
      "shape -2.5,1.9 2.5,1.9 3,3.2 -3,3.2 fill=white",
      `shape ${pts(ellipseArc(0, -4, 5.5, 6, 0, Math.PI, 20))} fill=white`,
      "ellipse 0,-4 5.5 1.2 fill=white",
    ];
    if (fillOf(props) > 0 || props.color)
      out.push(`blob -3.4,-3.7 -1,-4.4 1.6,-4.3 3.4,-3.7 0,-2.9 fill=${colorOf(props, "white")}`);
    out.push(
      "shape 0.6,-3.4 1.8,-3.9 6.8,-11.2 5.6,-12 fill=white",
      "circle 6.4,-11.9 1.3 fill=white",
    );
    return out;
  },
});

defineThing({
  name: "spatula",
  aliases: ["lab-spoon"],
  summary: "a lab spatula, lying down",
  draw: () => [
    "rect -8,-0.35 12 0.7 fill=gray",
    "shape 4,-0.4 8.5,-1.4 8.5,1.1 4,0.4 fill=white",
    "shape -9.2,-0.9 -8,-0.5 -8,0.5 -9.2,0.9 fill=white",
  ],
});

defineThing({
  name: "magnet",
  aliases: ["horseshoe-magnet"],
  summary: "a horseshoe magnet with red and blue poles",
  draw: () => {
    const outer = ellipseArc(0, 0, 5, 5, Math.PI, 0, 14);
    const inner = ellipseArc(0, 0, 2.4, 2.4, 0, Math.PI, 12);
    return [
      `shape -5,-6 ${pts(outer)} 5,-6 2.4,-6 ${pts(inner)} -2.4,-6 fill=gray`,
      "rect -5,-6 2.6 2.6 fill=red",
      "rect 2.4,-6 2.6 2.6 fill=blue",
    ];
  },
});

defineThing({
  name: "crystal",
  aliases: ["gem"],
  summary: "a crystal cluster (color=purple, fx=sparkle makes it glitter)",
  props: { color: "the crystal, e.g. color=blue" },
  draw(props) {
    const c = colorOf(props, "purple");
    return [
      `shape -2,4 2,4 2.8,-1 0,-6 -2.8,-1 fill=${c}`,
      "line 0,-6 0,4",
      "line -2.8,-1 0,0.6",
      "line 0,0.6 2.8,-1",
      `shape 2.2,4 4.8,4 4.4,0 3.2,-2.2 2.2,0 fill=${c}`,
      "line 3.2,-2.2 3.4,4",
    ];
  },
});
