import { defineThing, numberProp, pts, type ThingPiece, type ThingProps } from "../stage/things.js";

/**
 * Hardware that runs AI models, for stages: a GPU whose fans spin up with
 * load, racks and server nodes, a switch, cables, memory, drives, a power
 * supply and a radiator. Units are centimetres; every drawing is centred on 0,0.
 */

const PEN_COLORS = new Set(["yellow", "white", "blue", "red", "green", "orange", "purple", "gray"]);

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/** How busy a thing is, 0 to 1 (load=0.8 or load=80%). */
const loadOf = (props: ThingProps, fallback = 0) => clamp01(numberProp(props, "load", fallback));

const on = (props: ThingProps, name: string, fallback = false) =>
  props[name] === undefined ? fallback : /^(on|yes|true|1)$/.test(props[name]!);

const LOAD = "how busy it is, 0..1 or a percentage, e.g. load=80%";

/** Green when idle, yellow when busy, red when maxed out. */
function loadColor(load: number): string {
  return load < 0.4 ? "green" : load < 0.75 ? "yellow" : "red";
}

/** A pen color from a prop, with a fallback. */
function colorOf(props: ThingProps, fallback: string): string {
  const raw = (props.color ?? fallback).toLowerCase();
  if (PEN_COLORS.has(raw)) return raw;
  return raw === "black" ? "gray" : fallback;
}

/** An ellipse as a closed point list, turned by `turn` radians. */
function ovalPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  turn = 0,
  n = 10,
): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    return [
      cx + x * Math.cos(turn) - y * Math.sin(turn),
      cy + x * Math.sin(turn) + y * Math.cos(turn),
    ] as [number, number];
  });
}

/** The blades and hub of a fan; an even count keeps the middle of the bunch still. */
function blades(cx: number, cy: number, r: number, count = 6): string[] {
  const out: string[] = [];
  for (let k = 0; k < count; k++) {
    const a = (2 * Math.PI * k) / count;
    const d = r * 0.58;
    out.push(
      `shape ${pts(ovalPoints(cx + d * Math.cos(a), cy + d * Math.sin(a), r * 0.44, r * 0.17, a + 0.6))} fill=white`,
    );
  }
  out.push(`circle ${cx},${cy} ${(r * 0.2).toFixed(2)} fill=gray`);
  return out;
}

/** The pieces of one fan: all of them together, so they spin as one. */
function fan(cx: number, cy: number, r: number, spinning: boolean, count = 6): ThingPiece[] {
  const lines = blades(cx, cy, r, count);
  return spinning ? [{ lines, fx: "spin" }] : lines;
}

defineThing({
  name: "gpu",
  aliases: ["graphics-card"],
  summary: "a graphics card with two fans that spin up with load, and a load bar",
  props: { load: LOAD },
  draw(props) {
    const load = loadOf(props);
    const spinning = load > 0;
    const out: ThingPiece[] = [
      "rect -14.6,-5.6 1.2 11.2 fill=gray",
      "rect -13.4,-5 27.4 9.4 fill=white",
      "rect -6,4.4 13 1.1 fill=yellow",
      "circle -8,-0.3 3.9",
      "circle 0.2,-0.3 3.9",
      ...fan(-8, -0.3, 3.5, spinning),
      ...fan(0.2, -0.3, 3.5, spinning),
      "rect 8.4,-3.8 2.8 7.6 fill=white",
    ];
    if (load > 0)
      out.push(
        `rect 8.4,${(3.8 - 7.6 * load).toFixed(2)} 2.8 ${(7.6 * load).toFixed(2)} fill=${loadColor(load)}`,
      );
    out.push("line 12.2,-3 13.2,-3 color=gray", "line 12.2,0 13.2,0 color=gray");
    return out;
  },
});

defineThing({
  name: "cpu",
  aliases: ["processor"],
  summary: "a processor chip with pins; the die shows how busy it is",
  props: { load: LOAD },
  draw(props) {
    const load = loadOf(props);
    const out: ThingPiece[] = ["rect -2,-2 4 4 fill=white", "shape -2,-2 -1,-2 -2,-1 fill=gray"];
    for (let i = 0; i < 5; i++) {
      const p = -1.6 + i * 0.8;
      out.push(
        `line ${p},-2 ${p},-2.6`,
        `line ${p},2 ${p},2.6`,
        `line -2,${p} -2.6,${p}`,
        `line 2,${p} 2.6,${p}`,
      );
    }
    out.push(`rect -1,-1 2 2 fill=${load > 0 ? loadColor(load) : "gray"}`);
    return out;
  },
});

defineThing({
  name: "ram",
  aliases: ["memory", "dimm"],
  summary: "a memory stick",
  draw: () => [
    "rect -6.7,-1.6 13.4 3.2 fill=white",
    ...[-6, -4, -2, 2.6, 4.6].map((x) => `rect ${x},-1.1 1.6 1.5 fill=gray`),
    "rect -6.5,1.1 13 0.4 fill=yellow",
    "shape 0.4,1.6 1.4,1.6 0.9,1 fill=white",
  ],
});

defineThing({
  name: "ssd",
  aliases: ["nvme"],
  summary: "a solid-state drive",
  draw: () => [
    "rect -5,-3.5 10 7 fill=white",
    "rect -3.6,-2.6 7.2 3 fill=gray",
    "line -3,2 1,2",
    "circle 3.3,2 0.4 fill=green",
    "rect -3.5,3.5 7 0.9 fill=yellow",
  ],
});

defineThing({
  name: "rack",
  aliases: ["server-rack"],
  summary:
    "a tall server rack; things put in it stand on its bottom shelf, nodes stack on each other",
  inside: { x: -26, y: -46, w: 52, h: 90 },
  top: -50,
  draw() {
    const out: ThingPiece[] = [
      "rect -30,-50 60 98 fill=white",
      "rect -30,-50 60 4 fill=gray",
      "line -27,-46 -27,44",
      "line 27,-46 27,44",
    ];
    for (let y = -38; y <= 38; y += 8.9)
      out.push(
        `line -28.6,${y.toFixed(1)} -25.4,${y.toFixed(1)}`,
        `line 25.4,${y.toFixed(1)} 28.6,${y.toFixed(1)}`,
      );
    out.push(
      "line -27,44 27,44 width=2.4",
      "rect -30,44 60 4 fill=gray",
      "circle -26,49.6 1.4 fill=gray",
      "circle 26,49.6 1.4 fill=gray",
    );
    return out;
  },
});

/** The front of a rack server `u` units high; an open one is an empty bay. */
function nodeFront(u: number, open: boolean, state: string): ThingPiece[] {
  const h = 4.45 * u;
  const y0 = -h / 2;
  const f = (n: number) => n.toFixed(2);
  const led = state === "error" ? "red" : "green";
  const out: ThingPiece[] = [
    `rect -24,${f(y0)} 48 ${f(h)} fill=white`,
    `rect -25.6,${f(y0)} 1.6 ${f(h)} fill=gray`,
    `rect 24,${f(y0)} 1.6 ${f(h)} fill=gray`,
  ];
  if (open) {
    out.push(`rect -22,${f(y0 + 1)} 41 ${f(h - 2)} --dashed`);
  } else if (u === 1) {
    for (let i = 0; i < 4; i++) out.push(`rect ${-21 + i * 4.4},-1 3.6 2 fill=gray`);
    for (let i = 0; i < 5; i++) out.push(`line ${2 + i * 3},-1.2 ${2 + i * 3},1.2`);
  } else {
    const rows = u >= 3 ? 2 : 1;
    const rowH = (h - 2.4) / rows;
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < 4; i++)
        out.push(`rect ${-21 + i * 4.4},${f(y0 + 1.2 + r * rowH)} 3.6 ${f(rowH - 0.6)} fill=gray`);
    for (let i = 0; i < 6; i++) out.push(`line ${i * 3},${f(y0 + 1.2)} ${i * 3},${f(-y0 - 1.2)}`);
  }
  const ly = u === 1 ? 0 : y0 + 1.4;
  out.push(
    state === "off"
      ? `circle 21.4,${f(ly)} 0.6 fill=gray`
      : { lines: [`circle 21.4,${f(ly)} 0.6 fill=${led}`], fx: "flicker" },
  );
  return out;
}

const NODE_STATE = "on (green LED, blinking), off or error (red LED)";

defineThing({
  name: "node",
  aliases: ["server-node"],
  summary: "a rack server, 1U to 3U, with drive bays, vents and a blinking LED",
  props: { u: "height in rack units, 1..3 (default 2)", state: NODE_STATE },
  draw: (props) =>
    nodeFront(
      Math.max(1, Math.min(3, Math.round(numberProp(props, "u", 2)))),
      false,
      (props.state ?? "on").toLowerCase(),
    ),
});

defineThing({
  name: "gpu-node",
  aliases: ["gpu-server"],
  summary: "a 4U rack server with an open bay: put gpus in it (they stand side by side)",
  props: { state: NODE_STATE },
  inside: { x: -22, y: -7.9, w: 41, h: 15.8 },
  draw: (props) => nodeFront(4, true, (props.state ?? "on").toLowerCase()),
});

defineThing({
  name: "network-switch",
  aliases: ["net-switch"],
  summary: "a 1U network switch with rows of ports and blinking link LEDs",
  draw() {
    const out: ThingPiece[] = [
      "rect -24,-2.2 48 4.4 fill=white",
      "rect -25.6,-2.2 1.6 4.4 fill=gray",
      "rect 24,-2.2 1.6 4.4 fill=gray",
    ];
    for (let i = 0; i < 12; i++) {
      const x = -20.5 + i * 2.9;
      out.push(
        `rect ${x.toFixed(1)},-1.5 1.9 1.2 fill=gray`,
        `rect ${x.toFixed(1)},0.3 1.9 1.2 fill=gray`,
      );
    }
    out.push({
      lines: [-17.6, -9, -3.2, 5.6, 14.3].map((x) => `circle ${x},-1.85 0.28 fill=green`),
      fx: "flicker",
    });
    return out;
  },
});

defineThing({
  name: "cable",
  aliases: ["network-cable"],
  summary: "a coil of cable with a plug at each end; flow=yes sends data along it",
  props: { color: "e.g. color=blue", flow: "flow=yes runs data along the leads" },
  draw(props) {
    const c = colorOf(props, "blue");
    const flow = on(props, "flow");
    const leadA = `curve 2.6,-1 5.4,-3.4 8,-3 color=${c} width=2`;
    const leadB = `curve 2.9,1.2 5.6,3.4 8,3.4 color=${c} width=2`;
    const out: ThingPiece[] = [
      `ellipse -3,0 6 3.8 color=${c} width=2`,
      `ellipse -3,0 4.4 2.7 color=${c} width=2`,
      `ellipse -3,0 2.8 1.6 color=${c} width=2`,
      "rect 8,-4.1 2.6 2.2 fill=gray",
      "rect 8,2.3 2.6 2.2 fill=gray",
    ];
    if (flow) out.push({ lines: [leadA, leadB], fx: "flow" });
    else out.push(leadA, leadB);
    return out;
  },
});

defineThing({
  name: "fan",
  aliases: ["case-fan"],
  summary: "a case fan; it spins unless load=0",
  props: { load: "speed, 0..1 (default 1); 0 stops it" },
  draw(props) {
    const spinning = loadOf(props, 1) > 0;
    return [
      "rect -6,-6 12 12 fill=white",
      "circle 0,0 5.3",
      "circle -4.8,-4.8 0.5 fill=gray",
      "circle 4.8,-4.8 0.5 fill=gray",
      "circle -4.8,4.8 0.5 fill=gray",
      "circle 4.8,4.8 0.5 fill=gray",
      ...fan(0, 0, 4.7, spinning),
    ];
  },
});

defineThing({
  name: "chip",
  aliases: ["die", "silicon"],
  summary: "a bare silicon die with a grid of cores; load lights them up",
  props: { load: LOAD },
  draw(props) {
    const lit = Math.round(loadOf(props) * 9);
    const out: ThingPiece[] = ["rect -1.5,-1.5 3 3 fill=white"];
    for (let i = 0; i < 9; i++) {
      const x = -1.15 + (i % 3) * 0.8;
      const y = -1.15 + Math.floor(i / 3) * 0.8;
      out.push(`rect ${x.toFixed(2)},${y.toFixed(2)} 0.6 0.6 fill=${i < lit ? "yellow" : "gray"}`);
    }
    for (let k = 0; k < 3; k++) {
      const p = -0.85 + k * 0.85;
      out.push(
        `line ${p},-1.5 ${p},-2`,
        `line ${p},1.5 ${p},2`,
        `line -1.5,${p} -2,${p}`,
        `line 1.5,${p} 2,${p}`,
      );
    }
    return out;
  },
});

defineThing({
  name: "power-supply",
  aliases: ["psu"],
  summary: "a power supply box with a fan grille and a bolt",
  props: { load: "load=0..1 spins its fan" },
  draw(props) {
    const spinning = loadOf(props) > 0;
    return [
      "rect -7.5,-4.3 15 8.6 fill=white",
      "circle -2.6,0 3.4",
      ...fan(-2.6, 0, 2.9, spinning),
      "shape 4.6,-3.2 6.4,-3.2 5.6,-0.8 6.8,-0.8 4.8,3 5.2,0.6 4,0.6 fill=yellow",
      "rect 7.5,-1.2 1.4 2.4 fill=gray",
    ];
  },
});

defineThing({
  name: "cooling",
  aliases: ["radiator", "water-cooling"],
  summary: "a liquid-cooling radiator; flow=yes (the default) runs coolant through it",
  props: { flow: "flow=no stops the coolant" },
  draw(props) {
    const wave: string[] = [];
    for (let i = 0; i < 8; i++) {
      const x = -9 + i * 2.57;
      wave.push(`${x.toFixed(2)},${i % 2 ? 5 : -5}`, `${(x + 2.57).toFixed(2)},${i % 2 ? 5 : -5}`);
    }
    const tube = `line ${wave.join(" ")} color=blue width=2.2`;
    return [
      "rect -12,-7 24 14 fill=white",
      "rect -14.4,-6 2.4 2 fill=gray",
      "rect -14.4,4 2.4 2 fill=gray",
      on(props, "flow", true) ? { lines: [tube], fx: "flow" } : tube,
    ];
  },
});
