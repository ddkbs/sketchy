import {
  defineThing,
  ellipseArc,
  numberProp,
  pts,
  type Thing,
  type ThingPiece,
  type ThingProps,
} from "../stage/things.js";

/**
 * Workshop things for stages: furniture and containers, hand and power tools,
 * fasteners, materials, paint, an electronics bench and safety gear. Units are
 * centimetres; small parts (screws, LEDs) are drawn a little larger than life
 * so they stay readable. Every drawing stands on its lowest point.
 */

type P = [number, number];

/** Every workshop thing, in order; the tests and the docs read this list. */
export const WORKSHOP_THINGS: Thing[] = [];

function define(thing: Thing): void {
  WORKSHOP_THINGS.push(thing);
  defineThing(thing);
}

const PEN_COLORS = new Set(["yellow", "white", "blue", "red", "green", "orange", "purple", "gray"]);

/** A color prop in the pen colors; brown and the like fall back to orange. */
function colorOf(props: ThingProps, fallback: string, black = false): string {
  const raw = (props.color ?? fallback).toLowerCase();
  if (PEN_COLORS.has(raw)) return raw;
  if (raw === "black") return black ? "black" : "gray";
  if (raw === "brown" || raw === "golden" || raw === "copper") return "orange";
  if (raw === "grey" || raw === "silver") return "gray";
  return fallback;
}

const on = (props: ThingProps, name: string) => /^(on|yes|true|1)$/.test(props[name] ?? "");
const state = (props: ThingProps) => (props.state ?? "").toLowerCase();

/** How full a container is, 0 to 1; a color alone fills it halfway. */
function fillOf(props: ThingProps): number {
  const fill = numberProp(props, "fill", props.color ? 0.5 : 0);
  return Math.max(0, Math.min(1, fill));
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

// Small line builders, so computed shapes stay readable.
const num = (n: number) => String(Math.round(n * 100) / 100);
const rect = (x: number, y: number, w: number, h: number, o = "") =>
  `rect ${num(x)},${num(y)} ${num(w)} ${num(h)}${o ? ` ${o}` : ""}`;
const circle = (x: number, y: number, r: number, o = "") =>
  `circle ${num(x)},${num(y)} ${num(r)}${o ? ` ${o}` : ""}`;
const ellipse = (x: number, y: number, rx: number, ry: number, o = "") =>
  `ellipse ${num(x)},${num(y)} ${num(rx)} ${num(ry)}${o ? ` ${o}` : ""}`;
const shape = (points: P[], o = "") => `shape ${pts(points)}${o ? ` ${o}` : ""}`;
const blob = (points: P[], o = "") => `blob ${pts(points)}${o ? ` ${o}` : ""}`;
const line = (points: P[], o = "") => `line ${pts(points)}${o ? ` ${o}` : ""}`;
const curve = (points: P[], o = "") => `curve ${pts(points)}${o ? ` ${o}` : ""}`;

/** Points turned by `deg` degrees (clockwise on screen) about a centre. */
function turned(points: P[], deg: number, ox = 0, oy = 0): P[] {
  const a = (deg * Math.PI) / 180;
  return points.map(([x, y]) => [
    ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a),
    oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a),
  ]);
}

/** A ring of dashes with spokes around a point: it reads as spinning when it turns. */
function spinner(x: number, y: number, r: number): ThingPiece {
  const spokes = [0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    return line(
      [
        [x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35],
        [x + Math.cos(a) * r, y + Math.sin(a) * r],
      ],
      "width=1.4",
    );
  });
  return { lines: [circle(x, y, r, "--dashed"), ...spokes], fx: "spin" };
}

/** Two wisps of smoke rising from a point. */
function smokeAt(x: number, y: number, s = 1): ThingPiece[] {
  return [-1, 1].map((side) => ({
    lines: [
      curve(
        [
          [x + side * 0.6 * s, y],
          [x + side * 2 * s, y - 3 * s],
          [x - side * 1 * s, y - 6 * s],
          [x + side * 1.6 * s, y - 9 * s],
        ],
        "color=gray width=2",
      ),
    ],
    fx: "smoke" as const,
  }));
}

/** A cord: a gentle curve between two points that hangs a little. */
const cord = (a: P, b: P, sag: number, o = ""): string =>
  curve([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag], b], o);

/** Wood tones: end grain and top. */
const WOOD = "orange";
const WOOD_TOP = "yellow";

// Furniture and containers.

define({
  name: "workbench",
  aliases: ["bench"],
  summary: "a sturdy workbench with a lower shelf; things go on its top",
  top: -90,
  draw: () => [
    rect(-72, -90, 144, 6, `fill=${WOOD_TOP}`),
    rect(-66, -84, 132, 5, `fill=${WOOD}`),
    rect(-64, -79, 6, 79, `fill=${WOOD}`),
    rect(58, -79, 6, 79, `fill=${WOOD}`),
    rect(-58, -30, 116, 4, `fill=${WOOD}`),
    rect(-50, -79, 52, 14, "fill=white"),
    rect(-28, -73, 8, 2, "fill=gray"),
    line(
      [
        [-58, -79],
        [-40, -30],
      ],
      "width=1.4",
    ),
    line(
      [
        [58, -79],
        [40, -30],
      ],
      "width=1.4",
    ),
  ],
});

define({
  name: "toolbox",
  summary: "an open toolbox with a handle; tools go in it",
  inside: { x: -18, y: -4, w: 36, h: 12 },
  top: -4,
  draw: () => [
    curve(
      [
        [-9, -4],
        [-8, -12],
        [8, -12],
        [9, -4],
      ],
      "width=2",
    ),
    shape(
      [
        [-21, -4],
        [21, -4],
        [19, 10],
        [-19, 10],
      ],
      "fill=red",
    ),
    line(
      [
        [-20.4, 1],
        [20.4, 1],
      ],
      "color=white",
    ),
    rect(-3, -1, 6, 4, "fill=gray"),
  ],
});

define({
  name: "bucket",
  aliases: ["pail"],
  summary: "a bucket with a handle; fill=60% color=blue puts water in it",
  props: { fill: "fill level 0..1 or a percentage", color: "what is inside, e.g. color=blue" },
  inside: { x: -12, y: -12, w: 24, h: 24 },
  opening: { x: 0, y: -15, w: 26 },
  top: -15,
  draw(props) {
    const f = fillOf(props);
    // The wall tapers from 14 to 11 cm half width.
    const half = (y: number) => 14 - (3 * (y + 15)) / 30;
    const out: ThingPiece[] = [
      curve(
        [
          [-13.4, -14],
          [-12, -24],
          [12, -24],
          [13.4, -14],
        ],
        "width=1.6",
      ),
      shape(
        [
          [-14, -15],
          [14, -15],
          [11, 15],
          [-11, 15],
        ],
        "fill=gray",
      ),
    ];
    if (f > 0) {
      const top = 14.4 - 28 * f;
      out.push(
        shape(
          [
            [-half(top) + 0.5, top],
            [half(top) - 0.5, top],
            [half(14.4) - 0.5, 14.4],
            [-half(14.4) + 0.5, 14.4],
          ],
          `fill=${colorOf(props, "blue")}`,
        ),
      );
    }
    out.push(ellipse(0, -15, 14, 2));
    return out;
  },
});

define({
  name: "shelf",
  aliases: ["wall-shelf"],
  summary: "a wall shelf on two brackets; things go on its board",
  top: -3.5,
  draw: () => [
    rect(-30, -3.5, 60, 3.5, `fill=${WOOD}`),
    shape(
      [
        [-24, 0],
        [-24, 14],
        [-10, 0],
      ],
      "fill=gray",
    ),
    shape(
      [
        [24, 0],
        [24, 14],
        [10, 0],
      ],
      "fill=gray",
    ),
  ],
});

define({
  name: "wall",
  summary: "a wall as backdrop; things put in it hang on it at working height (state=plain|brick)",
  props: { state: "plain or brick" },
  inside: { x: -56, y: -62, w: 112, h: 32 },
  draw(props) {
    const out: ThingPiece[] = [rect(-60, -80, 120, 80, "fill=white")];
    if (state(props) === "brick") {
      for (let row = 1; row < 8; row++)
        out.push(
          line(
            [
              [-60, -80 + row * 10],
              [60, -80 + row * 10],
            ],
            "color=gray width=1",
          ),
        );
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 7; col++) {
          const x = -60 + (row % 2 ? 10 : 20) + col * 20;
          if (x > -60 && x < 60)
            out.push(
              line(
                [
                  [x, -80 + row * 10],
                  [x, -70 + row * 10],
                ],
                "color=gray width=1",
              ),
            );
        }
    } else {
      out.push(
        line(
          [
            [-52, -68],
            [-36, -68],
          ],
          "color=gray width=1",
        ),
        line(
          [
            [24, -50],
            [46, -50],
          ],
          "color=gray width=1",
        ),
        line(
          [
            [-44, -26],
            [-28, -26],
          ],
          "color=gray width=1",
        ),
        rect(-60, -6, 120, 6, "fill=gray"),
      );
    }
    return out;
  },
});

define({
  name: "ladder",
  aliases: ["stepladder"],
  summary: "a ladder with seven rungs",
  draw: () => {
    const out: ThingPiece[] = [
      line(
        [
          [-17, 90],
          [-13, -90],
        ],
        "width=2.4",
      ),
      line(
        [
          [17, 90],
          [13, -90],
        ],
        "width=2.4",
      ),
    ];
    for (let i = 0; i < 8; i++) {
      const y = -78 + i * 22;
      const half = 13 + (4 * (y + 90)) / 180;
      out.push(
        line(
          [
            [-half, y],
            [half, y],
          ],
          "width=2",
        ),
      );
    }
    return out;
  },
});

define({
  name: "sawhorse",
  aliases: ["trestle"],
  summary: "a sawhorse: a beam on splayed legs; things go on its beam",
  top: -30,
  draw: () => [
    rect(-38, -30, 76, 6, `fill=${WOOD}`),
    line(
      [
        [-30, -24],
        [-38, 30],
      ],
      "width=2.4",
    ),
    line(
      [
        [-24, -24],
        [-16, 30],
      ],
      "width=2.4",
    ),
    line(
      [
        [30, -24],
        [38, 30],
      ],
      "width=2.4",
    ),
    line(
      [
        [24, -24],
        [16, 30],
      ],
      "width=2.4",
    ),
    line(
      [
        [-34, 6],
        [-20, 6],
      ],
      "width=1.4",
    ),
    line(
      [
        [34, 6],
        [20, 6],
      ],
      "width=1.4",
    ),
  ],
});

// Hand tools.

define({
  name: "hammer",
  aliases: ["claw-hammer"],
  summary: "a claw hammer",
  draw: () => [
    rect(-1.5, -8, 3, 24, `fill=${WOOD}`),
    rect(-5, -14, 11, 6, "fill=gray"),
    rect(6, -14.6, 2.6, 7.2, "fill=gray"),
    shape(
      [
        [-5, -14],
        [-11, -12],
        [-13.4, -7.6],
        [-11.2, -8.4],
        [-8, -10.6],
        [-5, -9],
      ],
      "fill=gray",
    ),
    line(
      [
        [-1.5, 10],
        [1.5, 10],
      ],
      "width=1.2",
    ),
    line(
      [
        [-1.5, 13],
        [1.5, 13],
      ],
      "width=1.2",
    ),
  ],
});

define({
  name: "mallet",
  aliases: ["rubber-mallet"],
  summary: "a mallet with a wooden head",
  draw: () => [
    rect(-1.5, -3, 3, 20, `fill=${WOOD}`),
    rect(-7.5, -12, 15, 9, `fill=${WOOD_TOP}`),
    line(
      [
        [-5, -12],
        [-5, -3],
      ],
      "width=1.4",
    ),
    line(
      [
        [5, -12],
        [5, -3],
      ],
      "width=1.4",
    ),
  ],
});

define({
  name: "screwdriver",
  summary: "a screwdriver, tip down (state=flat|phillips)",
  props: { state: "flat or phillips tip" },
  draw(props) {
    const tip: ThingPiece[] =
      state(props) === "flat"
        ? [
            shape(
              [
                [-0.6, 9],
                [0.6, 9],
                [1.4, 12],
                [-1.4, 12],
              ],
              "fill=gray",
            ),
          ]
        : [
            shape(
              [
                [-0.9, 9],
                [0.9, 9],
                [0, 12],
              ],
              "fill=gray",
            ),
            line(
              [
                [-0.5, 9.4],
                [0.5, 9.4],
              ],
              "width=1",
            ),
          ];
    return [
      rect(-0.6, -3, 1.2, 12, "fill=gray"),
      ellipse(0, -10, 3.2, 7, "fill=blue"),
      line(
        [
          [-2.4, -8],
          [2.4, -8],
        ],
        "width=1.2",
      ),
      line(
        [
          [-2.8, -12],
          [2.8, -12],
        ],
        "width=1.2",
      ),
      ...tip,
    ];
  },
});

define({
  name: "wrench",
  aliases: ["spanner"],
  summary: "an open-end wrench",
  draw: () => [
    rect(-1.7, -3, 3.4, 18, "fill=gray"),
    shape(
      [
        [-5.6, -6],
        [-5, -12],
        [-2.6, -15.6],
        [-2, -15.6],
        [-2, -9.4],
        [2, -9.4],
        [2, -15.6],
        [2.6, -15.6],
        [5, -12],
        [5.6, -6],
        [3, -2],
        [-3, -2],
      ],
      "fill=gray",
    ),
    circle(0, 12.4, 0.9, "fill=white"),
  ],
});

define({
  name: "pliers",
  summary: "a pair of pliers with red grips",
  draw: () => [
    shape(
      [
        [-2.6, -2],
        [-0.4, -13],
        [0, -13],
        [0, -2],
      ],
      "fill=gray",
    ),
    shape(
      [
        [2.6, -2],
        [0.4, -13],
        [0, -13],
        [0, -2],
      ],
      "fill=gray",
    ),
    shape(
      [
        [-1, 1],
        [-3.6, 16],
        [-7, 15.4],
        [-3.4, 0.4],
      ],
      "fill=red",
    ),
    shape(
      [
        [1, 1],
        [3.6, 16],
        [7, 15.4],
        [3.4, 0.4],
      ],
      "fill=red",
    ),
    line(
      [
        [-1.6, 2],
        [1.6, -2],
      ],
      "width=1.4",
    ),
    line(
      [
        [1.6, 2],
        [-1.6, -2],
      ],
      "width=1.4",
    ),
    circle(0, 0, 1.1, "fill=white"),
  ],
});

define({
  name: "saw",
  aliases: ["handsaw"],
  summary: "a hand saw with a toothed blade and a wooden handle",
  draw() {
    const teeth: P[] = [];
    for (let x = -26; x <= 10; x += 2.4)
      teeth.push([x, 6 + (Math.round((x + 26) / 2.4) % 2) * 1.6]);
    return [
      shape(
        [
          [-26, 6],
          [10, 6],
          [10, -5],
          [-26, 2],
        ],
        "fill=white",
      ),
      line(teeth, "width=1.2"),
      shape(
        [
          [10, -7],
          [22, -7],
          [25, 0],
          [21, 8],
          [10, 8],
        ],
        `fill=${WOOD}`,
      ),
      ellipse(17, 0.4, 3, 2.8, "fill=white"),
    ];
  },
});

define({
  name: "hacksaw",
  summary: "a hacksaw: a bow frame with a thin blade",
  draw: () => [
    line(
      [
        [-19, 4],
        [-19, -8],
        [14, -8],
      ],
      "width=2",
    ),
    shape(
      [
        [14, -9],
        [21, -9],
        [23, 5],
        [15, 5],
      ],
      "fill=red",
    ),
    line(
      [
        [-19, 3],
        [16, 3],
      ],
      "color=gray width=1.4",
    ),
    circle(-19, 3, 0.9, "fill=gray"),
  ],
});

define({
  name: "chisel",
  summary: "a wood chisel, edge down",
  draw: () => [
    rect(-2.2, -14, 4.4, 12, `fill=${WOOD}`),
    line(
      [
        [-2.2, -3.4],
        [2.2, -3.4],
      ],
      "width=1.4",
    ),
    shape(
      [
        [-2, -2],
        [2, -2],
        [2.4, 12],
        [-2.4, 12],
      ],
      "fill=gray",
    ),
    line(
      [
        [-2.4, 10],
        [2.4, 12],
      ],
      "width=1.2",
    ),
  ],
});

define({
  name: "file",
  aliases: ["rasp"],
  summary: "a metal file with a handle",
  draw() {
    const ticks = [0, 1, 2, 3, 4, 5].map((i) =>
      line(
        [
          [-1.8, 0 + i * 2.6],
          [1.8, 1.2 + i * 2.6],
        ],
        "width=1",
      ),
    );
    return [
      shape(
        [
          [-1.6, -4],
          [1.6, -4],
          [2.2, -12],
          [-2.2, -12],
        ],
        `fill=${WOOD}`,
      ),
      shape(
        [
          [-2.4, -4],
          [2.4, -4],
          [1.6, 16],
          [-1.6, 16],
        ],
        "fill=gray",
      ),
      ...ticks,
    ];
  },
});

define({
  name: "tape-measure",
  aliases: ["measuring-tape"],
  summary: "a tape measure; out=1 pulls the tape out",
  props: { out: "how far the tape is pulled out, 0..1" },
  draw(props) {
    const out: ThingPiece[] = [
      rect(-4.5, -4.5, 9, 9, "fill=yellow"),
      circle(0, 0, 1.6, "fill=white"),
      rect(-3.2, 3.2, 6.4, 1.3, "fill=gray"),
    ];
    const length = 32 * clamp(numberProp(props, "out", 0), 0, 1);
    if (length > 1) {
      out.push(
        rect(4.5, 3, length, 1.2, "fill=white"),
        rect(4.5 + length, 2.4, 0.9, 2.4, "fill=gray"),
      );
      for (let x = 7; x < length; x += 3)
        out.push(
          line(
            [
              [4.5 + x, 3],
              [4.5 + x, 4.2],
            ],
            "width=1",
          ),
        );
    }
    return out;
  },
});

define({
  name: "ruler",
  summary: "a 30 cm ruler lying flat",
  draw() {
    const ticks: ThingPiece[] = [];
    for (let i = 0; i <= 30; i++)
      ticks.push(
        line(
          [
            [-15 + i, -1.2],
            [-15 + i, i % 5 === 0 ? 0 : -0.2],
          ],
          "width=1",
        ),
      );
    return [rect(-15.5, -1.4, 31, 2.8, "fill=yellow"), ...ticks];
  },
});

define({
  name: "spirit-level",
  aliases: ["level"],
  summary: "a spirit level; tilt=-5..5 moves the bubble, green when level",
  props: { tilt: "-5 to 5; 0 is level" },
  draw(props) {
    const tilt = clamp(numberProp(props, "tilt", 0), -5, 5);
    const level = Math.abs(tilt) < 0.3;
    return [
      rect(-30, -3.4, 60, 6.8, "fill=yellow"),
      rect(-25, -1.2, 6, 2.4, "fill=white"),
      rect(19, -1.2, 6, 2.4, "fill=white"),
      rect(-8, -2, 16, 4, "fill=white"),
      line(
        [
          [-2, -2],
          [-2, 2],
        ],
        "width=1",
      ),
      line(
        [
          [2, -2],
          [2, 2],
        ],
        "width=1",
      ),
      ellipse(tilt * 0.9, 0, 1.6, 1.1, `fill=${level ? "green" : "orange"}`),
    ];
  },
});

define({
  name: "square",
  aliases: ["set-square", "try-square"],
  summary: "a carpenter's square (an L with a scale)",
  draw() {
    const ticks = [0, 1, 2, 3, 4, 5, 6].map((i) =>
      line(
        [
          [-9, -12 + i * 3.4],
          [-7, -12 + i * 3.4],
        ],
        "width=1",
      ),
    );
    return [
      shape(
        [
          [-9, -15],
          [-5.4, -15],
          [-5.4, 11.4],
          [10, 11.4],
          [10, 15],
          [-9, 15],
        ],
        "fill=white",
      ),
      ...ticks,
    ];
  },
});

define({
  name: "clamp",
  aliases: ["g-clamp"],
  summary: "a G-clamp with a screw and a handle",
  draw: () => [
    shape(
      [
        [8, -11],
        [-6.4, -11],
        [-10, -7.4],
        [-10, 7.4],
        [-6.4, 11],
        [8, 11],
        [8, 8],
        [-5.4, 8],
        [-7, 6.4],
        [-7, -6.4],
        [-5.4, -8],
        [8, -8],
      ],
      "fill=gray",
    ),
    line(
      [
        [0, -14],
        [0, 1],
      ],
      "width=2",
    ),
    line(
      [
        [-3.8, -14],
        [3.8, -14],
      ],
      "width=2.4",
    ),
    rect(-2.6, 1, 5.2, 1.8, "fill=gray"),
  ],
});

define({
  name: "vise",
  aliases: ["vice"],
  summary: "a bench vise; things put in it are held between the jaws, things on it sit on top",
  inside: { x: -5, y: -6, w: 10, h: 10 },
  top: -6,
  draw: () => [
    shape(
      [
        [-15, 12],
        [15, 12],
        [13, 4],
        [-13, 4],
      ],
      "fill=gray",
    ),
    rect(-13, -6, 8, 11, "fill=gray"),
    rect(5, -6, 8, 11, "fill=gray"),
    rect(-22, 3, 8, 3.4, "fill=gray"),
    line(
      [
        [13, -0.6],
        [24, -0.6],
      ],
      "width=2",
    ),
    circle(25, -0.6, 1.6, "fill=gray"),
  ],
});

define({
  name: "utility-knife",
  aliases: ["box-cutter", "stanley-knife"],
  summary: "a utility knife with a snap-off blade",
  draw: () => [
    rect(-9, -2.2, 14, 4.4, "fill=yellow"),
    rect(-9, -2.2, 3, 4.4, "fill=orange"),
    shape(
      [
        [5, -2.2],
        [12, -2.2],
        [14.4, 2.2],
        [5, 2.2],
      ],
      "fill=gray",
    ),
    line(
      [
        [8, -2.2],
        [8, 2.2],
      ],
      "width=1",
    ),
    rect(-1, -3, 4, 1, "fill=gray"),
  ],
});

define({
  name: "scissors",
  summary: "a pair of scissors with red handles",
  draw: () => [
    shape(
      [
        [-4.8, -14],
        [-3.2, -14],
        [3.6, 4],
        [1.6, 5.2],
      ],
      "fill=gray",
    ),
    shape(
      [
        [4.8, -14],
        [3.2, -14],
        [-3.6, 4],
        [-1.6, 5.2],
      ],
      "fill=gray",
    ),
    ellipse(4, 9, 3, 4, "fill=red"),
    ellipse(-4, 9, 3, 4, "fill=red"),
    circle(0, -4.5, 0.9, "fill=white"),
  ],
});

define({
  name: "allen-key",
  aliases: ["hex-key"],
  summary: "an allen (hex) key",
  draw: () => [
    shape(
      [
        [-6.8, -14],
        [-5.2, -14],
        [-5.2, 8.2],
        [11, 8.2],
        [11, 9.8],
        [-6.8, 9.8],
      ],
      "fill=gray",
    ),
  ],
});

define({
  name: "pencil",
  aliases: ["carpenter-pencil"],
  summary: "a carpenter's pencil, tip down",
  draw: () => [
    shape(
      [
        [-1.1, -9],
        [1.1, -9],
        [1.1, 6],
        [0, 8.4],
        [-1.1, 6],
      ],
      "fill=red",
    ),
    shape(
      [
        [-1.1, 6],
        [1.1, 6],
        [0, 8.4],
      ],
      "fill=orange",
    ),
    line(
      [
        [-0.2, 7.6],
        [0.2, 7.6],
      ],
      "width=1.2",
    ),
    line(
      [
        [-1.1, -6],
        [1.1, -6],
      ],
      "width=1",
    ),
  ],
});

define({
  name: "staple-gun",
  aliases: ["tacker"],
  summary: "a staple gun",
  draw: () => [
    rect(-9, 0, 18, 3.4, "fill=gray"),
    shape(
      [
        [-10, 0],
        [-9, -4],
        [4, -6],
        [10, 0],
      ],
      "fill=red",
    ),
    circle(8, -0.4, 0.9, "fill=white"),
    rect(9, 0.6, 2, 2.8, "fill=gray"),
  ],
});

// Power tools.

define({
  name: "drill",
  aliases: ["power-drill"],
  summary: "a cordless drill; on=yes spins the bit (state=drill|driver)",
  props: { on: "on=yes spins the bit", state: "drill (long bit) or driver (screw bit)" },
  draw(props) {
    const driver = state(props) === "driver";
    const tipX = driver ? 20.5 : 25;
    const out: ThingPiece[] = [
      shape(
        [
          [-13, -7],
          [5, -7],
          [9, -5],
          [9, 1],
          [-13, 1],
        ],
        "fill=blue",
      ),
      rect(9, -5.4, 4, 5, "fill=gray"),
      shape(
        [
          [-6, 1],
          [4, 1],
          [2, 15],
          [-8, 15],
        ],
        "fill=blue",
      ),
      shape(
        [
          [-9, 15],
          [5, 15],
          [5, 19.5],
          [-9, 19.5],
        ],
        "fill=gray",
      ),
      shape(
        [
          [4.4, 3],
          [8, 3],
          [7.6, 6.4],
          [4.4, 6],
        ],
        "fill=gray",
      ),
    ];
    if (driver)
      out.push(
        line(
          [
            [13, -2.9],
            [19, -2.9],
          ],
          "width=2.4 color=gray",
        ),
        shape(
          [
            [19, -3.8],
            [21, -2.9],
            [19, -2],
          ],
          "fill=gray",
        ),
      );
    else {
      out.push(
        line(
          [
            [13, -2.9],
            [tipX, -2.9],
          ],
          "width=1.6",
        ),
      );
      for (let x = 15; x < tipX - 1; x += 2.6)
        out.push(
          line(
            [
              [x, -3.8],
              [x + 1.4, -2],
            ],
            "width=1",
          ),
        );
    }
    if (on(props, "on")) out.push(spinner(tipX + 1.6, -2.9, 2.4));
    return out;
  },
});

define({
  name: "jigsaw",
  summary: "a jigsaw; on=yes makes the blade chatter",
  props: { on: "on=yes shakes the blade" },
  draw(props) {
    const blade = [
      line(
        [
          [6, 13],
          [6, 20],
        ],
        "color=gray width=1.4",
      ),
    ];
    return [
      line(
        [
          [-9, -7],
          [-7, -14.4],
          [4, -14.4],
          [7.4, -8],
        ],
        "width=3",
      ),
      shape(
        [
          [-12, 11],
          [-12, -3],
          [-7, -9],
          [9, -9],
          [11, -3],
          [11, 11],
        ],
        "fill=green",
      ),
      rect(-14, 11, 28, 2.4, "fill=gray"),
      circle(-3, 1, 1.4, "fill=white"),
      line(
        [
          [3, -4],
          [7, -4],
        ],
        "color=white",
      ),
      on(props, "on") ? { lines: blade, fx: "sizzle" } : blade[0]!,
    ];
  },
});

define({
  name: "sander",
  aliases: ["orbital-sander"],
  summary: "an orbital sander; on=yes throws up dust",
  props: { on: "on=yes sends up dust" },
  draw(props) {
    const out: ThingPiece[] = [
      rect(-12, 6, 24, 3, "fill=gray"),
      rect(-12, 9, 24, 1.6, "fill=orange"),
      blob(
        [
          [-10, 6],
          [-9, -3],
          [-3, -7],
          [3, -7],
          [9, -3],
          [10, 6],
        ],
        "fill=blue",
      ),
      ellipse(0, -9.4, 3.4, 2, "fill=gray"),
      line(
        [
          [-6, 0],
          [6, 0],
        ],
        "color=white",
      ),
    ];
    if (on(props, "on"))
      for (const side of [-1, 1])
        out.push({
          lines: [
            circle(side * 14.5, 6.6, 0.5, "fill=gray"),
            circle(side * 16.4, 4.4, 0.4, "fill=gray"),
            circle(side * 14, 3.4, 0.4, "fill=gray"),
          ],
          fx: "sparkle",
        });
    return out;
  },
});

define({
  name: "glue-gun",
  aliases: ["hot-glue-gun"],
  summary: "a hot glue gun; on=yes lets a drop of glue run out",
  props: { on: "on=yes lets glue run" },
  draw(props) {
    const out: ThingPiece[] = [
      rect(7, -6.4, 9, 2.6, "fill=white"),
      shape(
        [
          [-6, -9],
          [6, -9],
          [8, -2],
          [-6, -2],
        ],
        "fill=green",
      ),
      shape(
        [
          [-6, -2],
          [-1, -2],
          [-2, 11],
          [-7, 11],
        ],
        "fill=green",
      ),
      shape(
        [
          [-6, -7],
          [-12, -5],
          [-15, -3.4],
          [-15, -2],
          [-6, -2],
        ],
        "fill=gray",
      ),
      line(
        [
          [-3, 1],
          [0, 3],
        ],
        "width=1.6",
      ),
      line(
        [
          [-15, -2],
          [-15, 11],
        ],
        "width=1.6",
      ),
      line(
        [
          [-17.4, 11],
          [-12.6, 11],
        ],
        "width=1.6",
      ),
    ];
    if (on(props, "on"))
      out.push({
        lines: [
          line(
            [
              [-15, -1],
              [-15, 5],
            ],
            "color=yellow width=2.6",
          ),
        ],
        fx: "flow",
      });
    return out;
  },
});

// Fasteners and hardware.

define({
  name: "screw",
  summary: "a wood screw (state=driven shows only the head)",
  props: { state: "loose or driven" },
  draw(props) {
    if (state(props) === "driven")
      return [
        rect(-1.5, -0.8, 3, 1.4, "fill=gray"),
        line(
          [
            [-1, -0.1],
            [1, -0.1],
          ],
          "width=1",
        ),
      ];
    const out: ThingPiece[] = [
      shape(
        [
          [-1.5, -3.6],
          [1.5, -3.6],
          [0.5, -2.2],
          [-0.5, -2.2],
        ],
        "fill=gray",
      ),
      shape(
        [
          [-0.5, -2.2],
          [0.5, -2.2],
          [0.5, 2.6],
          [0, 3.6],
          [-0.5, 2.6],
        ],
        "fill=gray",
      ),
      line(
        [
          [-0.9, -3.2],
          [0.9, -3.2],
        ],
        "width=1",
      ),
    ];
    for (let y = -1.4; y < 2.4; y += 1.1)
      out.push(
        line(
          [
            [-0.8, y],
            [0.8, y + 0.5],
          ],
          "width=1",
        ),
      );
    return out;
  },
});

define({
  name: "nail",
  summary: "a nail (state=driven shows only the head)",
  props: { state: "loose or driven" },
  draw(props) {
    if (state(props) === "driven") return [rect(-1.2, -0.6, 2.4, 1, "fill=gray")];
    return [
      rect(-1.3, -3.6, 2.6, 0.9, "fill=gray"),
      shape(
        [
          [-0.4, -2.7],
          [0.4, -2.7],
          [0.4, 3],
          [0, 4],
          [-0.4, 3],
        ],
        "fill=gray",
      ),
    ];
  },
});

define({
  name: "bolt",
  summary: "a hex bolt",
  draw() {
    const threads = [0, 1, 2, 3, 4].map((i) =>
      line(
        [
          [-1, -0.6 + i * 1.1],
          [1, -0.1 + i * 1.1],
        ],
        "width=1",
      ),
    );
    return [
      shape(
        [
          [-2.2, -4],
          [2.2, -4],
          [2.4, -2],
          [-2.4, -2],
        ],
        "fill=gray",
      ),
      rect(-1, -2, 2, 7, "fill=gray"),
      ...threads,
    ];
  },
});

define({
  name: "nut",
  aliases: ["hex-nut"],
  summary: "a hex nut",
  draw() {
    const hex: P[] = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3;
      return [Math.cos(a) * 2.4, Math.sin(a) * 2.4] as P;
    });
    return [shape(hex, "fill=gray"), circle(0, 0, 1.1, "fill=white")];
  },
});

define({
  name: "washer",
  summary: "a flat washer",
  draw: () => [circle(0, 0, 2.6, "fill=gray"), circle(0, 0, 1.2, "fill=white")],
});

define({
  name: "dowel",
  aliases: ["wood-dowel"],
  summary: "a fluted wooden dowel",
  draw: () => [
    rect(-0.9, -2.6, 1.8, 5.2, `fill=${WOOD_TOP}`),
    line(
      [
        [-0.9, -1.2],
        [0.9, -1.2],
      ],
      "width=1",
    ),
    line(
      [
        [-0.9, 0],
        [0.9, 0],
      ],
      "width=1",
    ),
    line(
      [
        [-0.9, 1.2],
        [0.9, 1.2],
      ],
      "width=1",
    ),
  ],
});

define({
  name: "wall-plug",
  aliases: ["rawlplug", "anchor"],
  summary: "a ribbed wall plug",
  draw: () => [
    rect(-1.7, -3.2, 3.4, 0.8, "fill=white"),
    shape(
      [
        [-1, -2.4],
        [1, -2.4],
        [1, 2.8],
        [-1, 2.8],
      ],
      "fill=white",
    ),
    line(
      [
        [0, -2.4],
        [0, 1.6],
      ],
      "width=1",
    ),
    line(
      [
        [-1, -0.8],
        [1, -0.4],
      ],
      "width=1",
    ),
    line(
      [
        [-1, 0.6],
        [1, 1],
      ],
      "width=1",
    ),
    line(
      [
        [-1, 2],
        [1, 2.4],
      ],
      "width=1",
    ),
  ],
});

define({
  name: "hinge",
  summary: "a butt hinge with two leaves",
  draw: () => [
    rect(-5.6, -3, 4.8, 6, "fill=gray"),
    rect(0.8, -3, 4.8, 6, "fill=gray"),
    rect(-0.9, -3.2, 1.8, 6.4, "fill=white"),
    circle(-3.8, -1.4, 0.4),
    circle(-3.8, 1.4, 0.4),
    circle(3.8, -1.4, 0.4),
    circle(3.8, 1.4, 0.4),
  ],
});

define({
  name: "bracket",
  aliases: ["angle-bracket"],
  summary: "an L-shaped metal bracket with a brace",
  draw: () => [
    shape(
      [
        [-5, -9],
        [-2.6, -9],
        [-2.6, 4.6],
        [8, 4.6],
        [8, 7],
        [-5, 7],
      ],
      "fill=gray",
    ),
    line(
      [
        [-2.6, -1],
        [5, 4.6],
      ],
      "width=1.4",
    ),
    circle(-3.8, -6, 0.5, "fill=white"),
    circle(-3.8, 0, 0.5, "fill=white"),
    circle(3, 5.8, 0.5, "fill=white"),
  ],
});

define({
  name: "cable-tie",
  aliases: ["zip-tie"],
  summary: "a cable tie lying flat",
  draw() {
    const teeth = [-4, -2.4, -0.8, 0.8, 2.4, 4, 5.6].map((x) =>
      line(
        [
          [x, -0.6],
          [x + 0.6, 0.6],
        ],
        "width=1",
      ),
    );
    return [
      shape(
        [
          [-5.4, -0.6],
          [8, -0.6],
          [9.6, 0],
          [8, 0.6],
          [-5.4, 0.6],
        ],
        "fill=white",
      ),
      ...teeth,
      rect(-8.2, -1.5, 3.2, 3, "fill=white"),
      rect(-7.2, -0.6, 1.2, 1.2, "fill=gray"),
    ];
  },
});

// Materials.

/** A board seen from the front and a little above: grain, cut or holes. */
function board(props: ThingProps, length: number, depth: number, thick: number): ThingPiece[] {
  const paint = props.color ? colorOf(props, "orange") : undefined;
  const front = paint ?? WOOD;
  const top = paint ?? WOOD_TOP;
  const half = length / 2;
  const slant = 4;
  const piece = (x0: number, x1: number, gap0: number, gap1: number): ThingPiece[] => [
    rect(x0, -thick, x1 - x0 - gap1, thick, `fill=${front}`),
    shape(
      [
        [x0, -thick],
        [x0 + slant, -thick - depth],
        [x1 + slant - gap1 - gap0 * 0, -thick - depth],
        [x1 - gap1, -thick],
      ],
      `fill=${top}`,
    ),
  ];
  const s = state(props);
  if (s === "cut") {
    return [
      ...piece(-half, 4, 0, 0),
      ...piece(10, half, 0, 0),
      line(
        [
          [1, -thick - depth * 0.5],
          [1, -thick - depth * 0.5],
        ],
        "width=1",
      ),
    ];
  }
  const out = [...piece(-half, half, 0, 0)];
  if (!paint) {
    out.push(
      curve(
        [
          [-half + 4, -thick * 0.65],
          [-half * 0.4, -thick * 0.4],
          [-8, -thick * 0.7],
        ],
        "width=1",
      ),
      curve(
        [
          [8, -thick * 0.4],
          [half * 0.5, -thick * 0.7],
          [half - 4, -thick * 0.45],
        ],
        "width=1",
      ),
    );
  }
  if (s === "drilled")
    for (const x of [-half * 0.6, 0, half * 0.6])
      out.push(ellipse(x + slant / 2, -thick - depth / 2, 1.3, 0.8, "fill=gray"));
  return out;
}

define({
  name: "plank",
  aliases: ["lumber", "timber"],
  summary: "a wooden plank lying flat (state=whole|cut|drilled, color= paints it)",
  props: { state: "whole, cut or drilled", color: "paint color, e.g. color=blue" },
  top: -5.5,
  draw: (props) => board(props, 60, 4, 2.5),
});

define({
  name: "panel",
  aliases: ["plywood"],
  summary: "a plywood or drywall panel standing upright (color= paints it)",
  props: { color: "paint color" },
  draw: (props) => [
    rect(-25, -70, 50, 70, `fill=${props.color ? colorOf(props, "white") : WOOD_TOP}`),
    rect(-25, -72.4, 50, 2.4, `fill=${WOOD}`),
    line(
      [
        [-25, -72.4 + 0.8],
        [25, -72.4 + 0.8],
      ],
      "width=1",
    ),
    ...(props.color
      ? []
      : [
          curve(
            [
              [-18, -56],
              [-6, -52],
              [8, -57],
              [20, -54],
            ],
            "width=1",
          ),
          curve(
            [
              [-20, -22],
              [-4, -26],
              [10, -20],
              [21, -24],
            ],
            "width=1",
          ),
        ]),
  ],
});

define({
  name: "brick",
  summary: "a brick",
  draw: () => [
    rect(-10.5, -6.5, 21, 6.5, "fill=red"),
    shape(
      [
        [-10.5, -6.5],
        [-6.5, -10],
        [14.5, -10],
        [10.5, -6.5],
      ],
      "fill=orange",
    ),
    shape(
      [
        [10.5, 0],
        [14.5, -3.5],
        [14.5, -10],
        [10.5, -6.5],
      ],
      "fill=red",
    ),
    line(
      [
        [-6, -3.2],
        [-3, -3.2],
      ],
      "color=white width=1",
    ),
    line(
      [
        [3, -3.2],
        [6, -3.2],
      ],
      "color=white width=1",
    ),
  ],
});

define({
  name: "pipe",
  aliases: ["tube"],
  summary: "a pipe (state=straight|elbow, color=orange for copper)",
  props: { state: "straight or elbow", color: "e.g. orange for copper" },
  draw(props) {
    const c = props.color ? colorOf(props, "white") : "white";
    if (state(props) === "elbow")
      return [
        shape(
          [
            [-18, 0],
            [2.6, 0],
            [2.6, -22],
            [-2.6, -22],
            [-2.6, -5.2],
            [-18, -5.2],
          ],
          `fill=${c}`,
        ),
        ellipse(-18, -2.6, 1.2, 2.6),
        ellipse(0, -22, 2.6, 1.2),
        line(
          [
            [-2.6, -5.2],
            [2.6, 0],
          ],
          "width=1",
        ),
      ];
    return [
      rect(-20, -2.6, 40, 5.2, `fill=${c}`),
      ellipse(20, 0, 1.2, 2.6),
      line(
        [
          [-17, -2.6],
          [-17, 2.6],
        ],
        "width=1",
      ),
    ];
  },
});

define({
  name: "tile",
  aliases: ["ceramic-tile"],
  summary: "a ceramic tile (color= glazes it)",
  props: { color: "glaze, e.g. color=blue" },
  draw: (props) => [
    rect(-7.5, -15, 15, 15, `fill=${colorOf(props, "white")}`),
    rect(-6, -13.5, 12, 12, "width=1"),
    line(
      [
        [-4.6, -3],
        [3, -11.4],
      ],
      "color=white width=1.4",
    ),
  ],
});

define({
  name: "rope",
  aliases: ["cord"],
  summary: "a coil of rope",
  draw() {
    const ticks = [-6, -3, 0, 3, 6].map((x) =>
      line(
        [
          [x - 0.8, -1.4],
          [x + 0.8, 2.6],
        ],
        "width=1",
      ),
    );
    return [
      rect(-9, -3, 18, 4.6, "fill=yellow"),
      ellipse(0, 1.6, 9, 3.6, "fill=yellow"),
      ellipse(0, -3, 9, 3.6, "fill=yellow"),
      ellipse(0, -3, 4.4, 1.6, "fill=white"),
      ...ticks,
      curve(
        [
          [8, 3],
          [12, 5],
          [14.4, 6.6],
        ],
        "width=1.6",
      ),
    ];
  },
});

define({
  name: "tape",
  aliases: ["duct-tape", "masking-tape"],
  summary: "a roll of tape (color= tints it)",
  props: { color: "tape color, e.g. color=gray" },
  draw: (props) => [
    circle(0, 0, 5.5, `fill=${colorOf(props, "yellow")}`),
    circle(0, 0, 3.2, "fill=white"),
    curve(
      [
        [3.8, 4],
        [5.4, 5.6],
        [8, 5.6],
      ],
      "width=1.6",
    ),
  ],
});

define({
  name: "glue",
  aliases: ["wood-glue"],
  summary: "a bottle of wood glue",
  draw: () => [
    shape(
      [
        [-1.2, -13],
        [1.2, -13],
        [2, -9],
        [-2, -9],
      ],
      "fill=orange",
    ),
    rect(-2, -9, 4, 2.4, "fill=white"),
    shape(
      [
        [-2, -6.6],
        [2, -6.6],
        [4, -4],
        [4.4, 7],
        [-4.4, 7],
        [-4, -4],
      ],
      "fill=white",
    ),
    rect(-4.2, -2, 8.4, 6, "fill=yellow"),
  ],
});

define({
  name: "sandpaper",
  summary: "a sheet of sandpaper",
  draw() {
    const dots = [
      [-6, -1.2],
      [-2, -2.4],
      [2, -1.6],
      [6, -2.6],
      [-4, -0.8],
      [0, -1],
      [5, -1],
    ].map(([x, y]) => circle(x!, y!, 0.25, "fill=gray"));
    return [
      shape(
        [
          [-12, 0],
          [-8, -4],
          [12, -4],
          [8, 0],
        ],
        "fill=orange",
      ),
      rect(-12, 0, 20, 0.8, "fill=gray"),
      ...dots,
    ];
  },
});

// Paint.

define({
  name: "paint-can",
  aliases: ["paint-pot"],
  summary: "a can of paint; open=yes shows the paint, color= says which",
  props: {
    open: "open=yes takes the lid off",
    fill: "how full, e.g. fill=60%",
    color: "paint color",
  },
  inside: { x: -6, y: -9, w: 12, h: 12 },
  opening: { x: 0, y: -8, w: 14 },
  top: -8,
  draw(props) {
    const c = colorOf(props, "blue");
    const open = on(props, "open");
    const out: ThingPiece[] = [
      curve(
        [
          [-8, -6],
          [-9, -14],
          [9, -14],
          [8, -6],
        ],
        "width=1.4",
      ),
      rect(-8, -8, 16, 18, "fill=gray"),
      rect(-8, -2, 16, 8, `fill=${c}`),
      ellipse(0, 10, 8, 1.6, "fill=gray"),
    ];
    if (open) {
      const f = props.fill === undefined && !props.color ? 0.8 : fillOf(props) || 0.8;
      out.push(
        ellipse(0, -8, 8, 2.2, "fill=white"),
        ellipse(0, -8 + (1 - f) * 1.2, 6.8, 1.5, `fill=${c}`),
        curve(
          [
            [5, -7.4],
            [5.6, -4],
            [5.2, -2.4],
          ],
          `color=${c} width=2`,
        ),
      );
    } else out.push(ellipse(0, -8, 8, 2.2, "fill=gray"), ellipse(0, -8, 5, 1.2));
    return out;
  },
});

define({
  name: "brush",
  aliases: ["paintbrush"],
  summary: "a paintbrush, bristles down (color= puts paint on the tip)",
  props: { color: "paint on the bristles" },
  draw(props) {
    const out: ThingPiece[] = [
      shape(
        [
          [-1.2, -16],
          [1.2, -16],
          [1.6, -5],
          [-1.6, -5],
        ],
        `fill=${WOOD}`,
      ),
      rect(-2.2, -5, 4.4, 5.4, "fill=gray"),
      line(
        [
          [-2.2, -2.8],
          [2.2, -2.8],
        ],
        "width=1",
      ),
      shape(
        [
          [-2.2, 0.4],
          [2.2, 0.4],
          [2, 6],
          [-2, 6],
        ],
        "fill=white",
      ),
    ];
    if (props.color)
      out.push(
        shape(
          [
            [-2.1, 3.2],
            [2.1, 3.2],
            [2, 6],
            [0, 7.4],
            [-2, 6],
          ],
          `fill=${colorOf(props, "blue")}`,
        ),
      );
    else
      out.push(
        line(
          [
            [-1, 1],
            [-1, 5.6],
          ],
          "width=1",
        ),
        line(
          [
            [1, 1],
            [1, 5.6],
          ],
          "width=1",
        ),
      );
    return out;
  },
});

define({
  name: "roller",
  aliases: ["paint-roller"],
  summary: "a paint roller on a frame (color= paints the roller)",
  props: { color: "paint on the roller" },
  draw: (props) => [
    rect(-10, -16, 20, 7.4, `fill=${props.color ? colorOf(props, "white") : "white"}`),
    line(
      [
        [-8, -14],
        [-8, -11],
      ],
      "color=white width=1.2",
    ),
    line(
      [
        [10, -12.3],
        [12.6, -12.3],
        [12.6, -4],
        [0, -2],
      ],
      "color=gray width=1.8",
    ),
    line(
      [
        [0, -2],
        [0, 3],
      ],
      "color=gray width=1.8",
    ),
    rect(-1.8, 3, 3.6, 12, `fill=${WOOD}`),
  ],
});

define({
  name: "paint-tray",
  aliases: ["tray"],
  summary: "a paint tray with a ramp (fill=, color= for the paint)",
  props: { fill: "how much paint, e.g. fill=50%", color: "paint color" },
  inside: { x: -8, y: -3, w: 16, h: 8 },
  opening: { x: 0, y: -3, w: 20 },
  top: -3,
  draw(props) {
    const f = fillOf(props);
    const out: ThingPiece[] = [
      shape(
        [
          [-16, -3],
          [16, -3],
          [13, 5],
          [-13, 5],
        ],
        "fill=gray",
      ),
      shape(
        [
          [-14, -2.4],
          [-3, -2.4],
          [-3, 4.4],
          [-12, 4.4],
        ],
        "fill=white",
      ),
      line(
        [
          [-12, -1.4],
          [-4, -1.4],
        ],
        "color=gray width=1",
      ),
      line(
        [
          [-11, 0.2],
          [-4, 0.2],
        ],
        "color=gray width=1",
      ),
      line(
        [
          [-10, 1.8],
          [-4, 1.8],
        ],
        "color=gray width=1",
      ),
    ];
    if (f > 0) {
      const top = 4.4 - 6 * f;
      out.push(
        shape(
          [
            [-2.6, top],
            [14, top],
            [12.6, 4.4],
            [-2.6, 4.4],
          ],
          `fill=${colorOf(props, "blue")}`,
        ),
      );
    }
    return out;
  },
});

// Electronics bench.

define({
  name: "breadboard",
  summary: "a solderless breadboard; parts put in it are plugged into its holes",
  inside: { x: -8, y: -7, w: 16, h: 5 },
  top: -2,
  draw() {
    const rows: ThingPiece[] = [-5.4, -4.7, -4, -3.1, -2.4, -1.7].map((y) =>
      line(
        [
          [-7.6, y],
          [7.6, y],
        ],
        "color=gray --dashed width=1",
      ),
    );
    return [
      rect(-9, -8, 18, 6.6, "fill=white"),
      rect(-9, -1.4, 18, 1.4, "fill=gray"),
      line(
        [
          [-8, -7.4],
          [8, -7.4],
        ],
        "color=red width=1.2",
      ),
      line(
        [
          [-8, -1.9],
          [8, -1.9],
        ],
        "color=blue width=1.2",
      ),
      line(
        [
          [-8, -3.6],
          [8, -3.6],
        ],
        "color=gray width=1.4",
      ),
      ...rows,
    ];
  },
});

define({
  name: "soldering-iron",
  aliases: ["solder-iron"],
  summary: "a soldering iron aimed at its work; heat=0..1 glows the tip and smokes",
  props: { heat: "0 (cold) to 1 (hot)" },
  draw(props) {
    const heat = clamp(numberProp(props, "heat", 0), 0, 1);
    const at = (points: P[]) => turned(points, 38);
    const out: ThingPiece[] = [
      shape(
        at([
          [-2.4, -24],
          [2.4, -24],
          [2, -9],
          [-2, -9],
        ]),
        "fill=orange",
      ),
    ];
    out.push(
      shape(
        at([
          [-1.4, -9],
          [1.4, -9],
          [1, -3.4],
          [-1, -3.4],
        ]),
        "fill=gray",
      ),
      shape(
        at([
          [-0.9, -3.4],
          [0.9, -3.4],
          [0.2, 0],
          [-0.2, 0],
        ]),
        `fill=${heat > 0.05 ? "red" : "gray"}`,
      ),
      line(
        at([
          [-2, -20],
          [2, -20],
        ]),
        "width=1.2",
      ),
      line(
        at([
          [-2.1, -16],
          [2.1, -16],
        ]),
        "width=1.2",
      ),
      cord(at([[0, -24]])[0]!, [22, -12], 8, "width=1.6"),
    );
    if (heat > 0.3) out.push(...smokeAt(-1.4, -1, 1.1 + heat * 0.4));
    return out;
  },
});

define({
  name: "solder",
  aliases: ["solder-spool"],
  summary: "a spool of solder wire",
  draw: () => [
    circle(0, 0, 6, "fill=white"),
    circle(0, 0, 4.8, "fill=gray"),
    circle(0, 0, 1.8, "fill=white"),
    curve(
      [
        [1, 4.6],
        [5, 7],
        [9, 6.4],
        [12, 5],
      ],
      "color=gray width=1.4",
    ),
    curve(
      [
        [-2.6, -4],
        [2, -3.6],
        [3.4, 1],
      ],
      "color=white width=1",
    ),
  ],
});

define({
  name: "multimeter",
  aliases: ["meter"],
  summary: "a multimeter with a dial and two probes (state=off|on)",
  props: { state: "off or on (the display lights and the dial turns)" },
  draw(props) {
    const lit = state(props) === "on";
    const dial = lit ? -50 : 200;
    const a = (dial * Math.PI) / 180;
    return [
      curve(
        [
          [-2.4, 6.4],
          [-8, 9.4],
          [-11, 3.6],
          [-11, -2],
        ],
        "color=red width=1.6",
      ),
      curve(
        [
          [2.4, 6.4],
          [8, 9.4],
          [11, 3.6],
          [11, -2],
        ],
        "color=black width=1.6",
      ),
      rect(-12, -4.4, 2, 2.4, "fill=red"),
      rect(10, -4.4, 2, 2.4, "fill=gray"),
      rect(-4.5, -8.5, 9, 17, "fill=yellow"),
      rect(-3.2, -7.4, 6.4, 3.6, `fill=${lit ? "green" : "white"}`),
      ...(lit
        ? [
            line(
              [
                [-2, -5.6],
                [-0.8, -5.6],
              ],
              "width=1.2",
            ),
            line(
              [
                [0.6, -5.6],
                [2, -5.6],
              ],
              "width=1.2",
            ),
          ]
        : []),
      circle(0, 0, 3, "fill=white"),
      line(
        [
          [0, 0],
          [Math.cos(a) * 2.8, Math.sin(a) * 2.8],
        ],
        "width=1.6",
      ),
      circle(-2.4, 6.4, 0.8, "fill=red"),
      circle(2.4, 6.4, 0.8, "fill=gray"),
    ];
  },
});

define({
  name: "battery-pack",
  aliases: ["battery-holder"],
  summary: "a battery pack with a red and a black lead",
  draw: () => [
    curve(
      [
        [-6, -5],
        [-6.6, -11],
        [-3, -12.6],
      ],
      "color=red width=1.6",
    ),
    curve(
      [
        [-3, -5],
        [-3, -9],
        [0.4, -10],
      ],
      "color=black width=1.6",
    ),
    rect(-9, -5, 18, 10, "fill=gray"),
    rect(-7.6, -3.6, 15.2, 3, "fill=white"),
    rect(-7.6, 0.6, 15.2, 3, "fill=white"),
    rect(7.6, -2.6, 1, 1, "fill=gray"),
    rect(7.6, 1.6, 1, 1, "fill=gray"),
  ],
});

define({
  name: "led",
  aliases: ["diode"],
  summary: "an LED; on=yes lights it with a glow (color= its color)",
  props: { on: "on=yes lights it", color: "red, green, yellow, blue" },
  draw(props) {
    const lit = on(props, "on");
    const dome = ellipseArc(0, -1.4, 1.5, 1.7, Math.PI, 2 * Math.PI, 12);
    const out: ThingPiece[] = [
      line(
        [
          [-0.7, 0.8],
          [-0.7, 5],
        ],
        "width=1.2",
      ),
      line(
        [
          [0.7, 0.8],
          [0.7, 4],
        ],
        "width=1.2",
      ),
      shape(
        [[-1.5, -1.4], ...dome, [1.5, -1.4], [1.7, 0.4], [-1.7, 0.4]],
        `fill=${lit ? "yellow" : colorOf(props, "red")}`,
      ),
    ];
    if (lit) {
      const rays: string[] = [];
      for (const deg of [-150, -120, -90, -60, -30, 0, 180]) {
        const a = (deg * Math.PI) / 180;
        rays.push(
          line(
            [
              [Math.cos(a) * 3.4, -1.2 + Math.sin(a) * 3.4],
              [Math.cos(a) * 5.2, -1.2 + Math.sin(a) * 5.2],
            ],
            "color=yellow width=1.8",
          ),
        );
      }
      out.push({ lines: rays, fx: "flicker" });
    }
    return out;
  },
});

define({
  name: "resistor",
  summary: "a resistor with colour bands",
  draw: () => [
    line(
      [
        [-7, 0],
        [-3, 0],
      ],
      "width=1.2",
    ),
    line(
      [
        [3, 0],
        [7, 0],
      ],
      "width=1.2",
    ),
    blob(
      [
        [-3.4, 0],
        [-2.6, -1.4],
        [2.6, -1.4],
        [3.4, 0],
        [2.6, 1.4],
        [-2.6, 1.4],
      ],
      "fill=yellow",
    ),
    line(
      [
        [-1.8, -1.4],
        [-1.8, 1.4],
      ],
      "color=red width=1.6",
    ),
    line(
      [
        [-0.6, -1.4],
        [-0.6, 1.4],
      ],
      "color=purple width=1.6",
    ),
    line(
      [
        [0.6, -1.4],
        [0.6, 1.4],
      ],
      "color=orange width=1.6",
    ),
    line(
      [
        [2, -1.4],
        [2, 1.4],
      ],
      "color=gray width=1.6",
    ),
  ],
});

define({
  name: "capacitor",
  summary: "an electrolytic capacitor",
  draw: () => [
    line(
      [
        [-0.9, 0],
        [-0.9, 5],
      ],
      "width=1.2",
    ),
    line(
      [
        [0.9, 0],
        [0.9, 4],
      ],
      "width=1.2",
    ),
    rect(-2.4, -7, 4.8, 7, "fill=blue"),
    ellipse(0, -7, 2.4, 0.7, "fill=white"),
    rect(-2.4, -6.4, 1.2, 6.4, "fill=white"),
  ],
});

define({
  name: "switch",
  summary: "a lever switch (state=on|off)",
  props: { state: "on or off" },
  draw(props) {
    const lit = state(props) === "on";
    return [
      rect(-5, -1, 10, 4, "fill=gray"),
      circle(-3.6, 1, 0.7, "fill=white"),
      circle(3.6, 1, 0.7, "fill=white"),
      line(
        [
          [0, -1],
          [lit ? 2.4 : -2.4, -7],
        ],
        "width=2",
      ),
      circle(lit ? 2.4 : -2.4, -7, 1.3, `fill=${lit ? "green" : "red"}`),
    ];
  },
});

define({
  name: "wire",
  aliases: ["wire-spool"],
  summary: "a spool of hookup wire (color= the wire)",
  props: { color: "wire color, e.g. color=red" },
  draw(props) {
    const c = colorOf(props, "red", true);
    const wraps = [-3, -1, 1, 3].map((x) =>
      line(
        [
          [x, -4.2],
          [x, 4.2],
        ],
        "width=1",
      ),
    );
    return [
      rect(-5, -6.4, 1.6, 12.8, "fill=white"),
      rect(3.4, -6.4, 1.6, 12.8, "fill=white"),
      rect(-3.4, -4.6, 6.8, 9.2, `fill=${c}`),
      ...wraps,
      curve(
        [
          [0, 4.6],
          [4, 6.4],
          [8, 5.8],
          [10.6, 3],
        ],
        `color=${c} width=1.8`,
      ),
    ];
  },
});

define({
  name: "pcb",
  aliases: ["circuit-board"],
  summary: "a printed circuit board (state=blank|populated)",
  props: { state: "blank or populated" },
  inside: { x: -5, y: -2, w: 10, h: 8 },
  draw(props) {
    const out: ThingPiece[] = [
      rect(-6, -8, 12, 16, "fill=green"),
      line(
        [
          [-4, -6],
          [-4, 0],
          [-1, 3],
        ],
        "color=white width=1",
      ),
      line(
        [
          [4, -6],
          [4, 1],
          [1, 4],
        ],
        "color=white width=1",
      ),
      line(
        [
          [-4, 6],
          [4, 6],
        ],
        "color=white width=1",
      ),
    ];
    for (const [x, y] of [
      [-4, -6],
      [4, -6],
      [-4, 6],
      [4, 6],
      [0, 3.5],
    ] as P[])
      out.push(circle(x, y, 0.9, "fill=yellow"));
    if (state(props) !== "blank")
      out.push(
        rect(-2.6, -3.4, 5.2, 5.4, "fill=black"),
        line(
          [
            [-2.6, -2.2],
            [-3.6, -2.2],
          ],
          "color=gray width=1",
        ),
        line(
          [
            [-2.6, 0.4],
            [-3.6, 0.4],
          ],
          "color=gray width=1",
        ),
        line(
          [
            [2.6, -2.2],
            [3.6, -2.2],
          ],
          "color=gray width=1",
        ),
        line(
          [
            [2.6, 0.4],
            [3.6, 0.4],
          ],
          "color=gray width=1",
        ),
        rect(-4.8, 4.8, 3.2, 1.6, "fill=orange"),
      );
    return out;
  },
});

define({
  name: "motor",
  aliases: ["dc-motor"],
  summary: "a small DC motor; on=yes spins its shaft",
  props: { on: "on=yes spins the shaft" },
  draw(props) {
    const out: ThingPiece[] = [
      rect(-9, -3.6, 14, 7.2, "fill=gray"),
      rect(-10.6, -3.6, 1.6, 7.2, "fill=yellow"),
      line(
        [
          [-10.6, -1.6],
          [-12.4, -1.6],
        ],
        "color=red width=1.4",
      ),
      line(
        [
          [-10.6, 1.6],
          [-12.4, 1.6],
        ],
        "color=black width=1.4",
      ),
      rect(5, -0.7, 4, 1.4, "fill=white"),
      line(
        [
          [-6, -3.6],
          [-6, 3.6],
        ],
        "width=1",
      ),
    ];
    out.push(on(props, "on") ? spinner(9.8, 0, 2.6) : circle(9.8, 0, 0.8, "fill=white"));
    return out;
  },
});

define({
  name: "servo",
  summary: "a hobby servo; angle=0..180 turns its horn",
  props: { angle: "horn angle in degrees, 0..180" },
  draw(props) {
    const a = (clamp(numberProp(props, "angle", 90), 0, 180) * Math.PI) / 180;
    return [
      rect(-10, -5, 20, 10, "fill=blue"),
      rect(-14, 1.6, 28, 2, "fill=blue"),
      circle(-12, 2.6, 0.5, "fill=white"),
      circle(12, 2.6, 0.5, "fill=white"),
      rect(-4, -8, 6, 3, "fill=blue"),
      line(
        [
          [-1, -8],
          [-1, -10],
        ],
        "width=2",
      ),
      circle(-1, -10, 1.6, "fill=white"),
      line(
        [
          [-1 - Math.cos(a) * 1.2, -10],
          [-1 + Math.cos(a) * 9, -10 - Math.sin(a) * 4],
        ],
        "width=2.4",
      ),
    ];
  },
});

define({
  name: "microcontroller",
  aliases: ["arduino"],
  summary: "an Arduino-style microcontroller board; on=yes lights its LED",
  props: { on: "on=yes lights the power LED" },
  draw(props) {
    return [
      rect(-3.6, -2.7, 7.2, 5.4, "fill=blue"),
      rect(-4.3, -2.2, 2.6, 2.6, "fill=gray"),
      rect(-4, 0.8, 1.6, 1.4, "fill=black"),
      rect(-2, -2.4, 5.2, 0.5, "fill=black"),
      rect(-2.4, 1.9, 5.6, 0.5, "fill=black"),
      rect(0.4, -0.8, 2.4, 1.4, "fill=black"),
      circle(-1, 0, 0.35, "fill=red"),
      on(props, "on")
        ? { lines: [circle(2.7, 0.3, 0.55, "fill=yellow")], fx: "flicker" as const }
        : circle(2.7, 0.3, 0.55, "fill=gray"),
    ];
  },
});

define({
  name: "usb-cable",
  aliases: ["usb"],
  summary: "a USB cable with a plug",
  draw: () => [
    rect(-5.4, -1.3, 2.8, 2.6, "fill=gray"),
    rect(-2.6, -1.8, 3.4, 3.6, "fill=white"),
    curve(
      [
        [0.8, 0],
        [5, 0],
        [7, 4],
        [4, 7],
        [-1, 6.4],
        [-4, 7.4],
        [-3, 9.4],
      ],
      "width=1.8",
    ),
    rect(-5, 9.4, 4, 2.2, "fill=gray"),
  ],
});

// Safety gear.

define({
  name: "gloves",
  aliases: ["glove", "work-gloves"],
  summary: "a work glove (color= its color)",
  props: { color: "glove color" },
  draw(props) {
    const c = colorOf(props, "yellow");
    const fingers = [0, 1, 2, 3].map((i) => {
      const h = [6.4, 7.6, 7, 5.6][i]!;
      return rect(-3.6 + i * 1.85, -3 - h, 1.7, h + 1, `fill=${c}`);
    });
    return [
      shape(
        [
          [-4.6, 0],
          [-8, -2],
          [-8.4, -5.4],
          [-6.2, -4.6],
          [-4.2, -2.4],
        ],
        `fill=${c}`,
      ),
      ...fingers,
      blob(
        [
          [-4.4, 6],
          [-4.8, 0],
          [-3.6, -3],
          [3.6, -3],
          [4.8, 0],
          [4.4, 6],
        ],
        `fill=${c}`,
      ),
      rect(-4.6, 6, 9.2, 3.2, "fill=gray"),
    ];
  },
});

define({
  name: "goggles",
  aliases: ["safety-glasses"],
  summary: "safety goggles",
  draw: () => [
    line(
      [
        [-9, -0.4],
        [-12, 0.4],
      ],
      "width=2",
    ),
    line(
      [
        [9, -0.4],
        [12, 0.4],
      ],
      "width=2",
    ),
    blob(
      [
        [-8.6, 0],
        [-8, -3.2],
        [-1.4, -3.4],
        [-0.6, 0],
        [-1.6, 3.2],
        [-7.8, 3.4],
      ],
      "fill=white",
    ),
    blob(
      [
        [8.6, 0],
        [8, -3.2],
        [1.4, -3.4],
        [0.6, 0],
        [1.6, 3.2],
        [7.8, 3.4],
      ],
      "fill=white",
    ),
    line(
      [
        [-0.8, -0.6],
        [0.8, -0.6],
      ],
      "width=1.6",
    ),
    line(
      [
        [-7, -1.8],
        [-4.6, -2.2],
      ],
      "color=gray width=1",
    ),
    line(
      [
        [4.6, -2.2],
        [7, -1.8],
      ],
      "color=gray width=1",
    ),
  ],
});

define({
  name: "ear-muffs",
  aliases: ["earmuffs", "ear-defenders"],
  summary: "ear defenders",
  draw: () => [
    curve(ellipseArc(0, 0, 9.4, 9, Math.PI, 2 * Math.PI, 12), "width=2"),
    ellipse(-9.4, 1.6, 3, 4.6, "fill=red"),
    ellipse(9.4, 1.6, 3, 4.6, "fill=red"),
    ellipse(-9.4, 1.6, 1.4, 3, "fill=white"),
    ellipse(9.4, 1.6, 1.4, 3, "fill=white"),
  ],
});

define({
  name: "mask",
  aliases: ["dust-mask", "respirator"],
  summary: "a dust mask with straps and a valve",
  draw: () => [
    curve(
      [
        [-7, -1],
        [-11, -3],
        [-12, 1],
      ],
      "width=1.2",
    ),
    curve(
      [
        [7, -1],
        [11, -3],
        [12, 1],
      ],
      "width=1.2",
    ),
    curve(
      [
        [-7, 2],
        [-11, 5],
        [-12, 1],
      ],
      "width=1.2",
    ),
    curve(
      [
        [7, 2],
        [11, 5],
        [12, 1],
      ],
      "width=1.2",
    ),
    blob(
      [
        [-7, -1],
        [-5, -4],
        [5, -4],
        [7, -1],
        [6, 3],
        [0, 7],
        [-6, 3],
      ],
      "fill=white",
    ),
    circle(0, 1, 1.6, "fill=gray"),
    line(
      [
        [-4, -2.4],
        [4, -2.4],
      ],
      "color=gray width=1",
    ),
  ],
});
