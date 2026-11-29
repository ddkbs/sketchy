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
