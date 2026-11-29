/**
 * Hand-drawn wireframes: a phone, browser or desktop frame with widgets
 * stacked top to bottom, and notes in the margin that point at them.
 */
import type { FigureBlock } from "../../core/index.js";
import {
  FIG_FONT,
  finishFigure,
  textBox,
  wrappedText,
  type Primitive,
} from "../../core/figure-kit.js";

export const DEVICES = { phone: 240, browser: 460, desktop: 620 } as const;
type Device = keyof typeof DEVICES;

export const WIDGETS = [
  "nav",
  "header",
  "text",
  "input",
  "button",
  "buttons",
  "image",
  "list",
  "card",
  "toggle",
  "checkbox",
  "tabs",
  "note",
] as const;
type WidgetKind = (typeof WIDGETS)[number];

type Widget = { kind: WidgetKind; text: string; parts: string[]; accent?: boolean; on?: boolean };
export type Wireframe = { device: Device; widgets: Widget[] };

const WIDGET = new RegExp(`^(${WIDGETS.join("|")})(?:\\s+(.*))?$`);

export const wireframe: FigureBlock<Wireframe> = {
  keyword: "wireframe",
  create(args, { fail }) {
    const device = (args || "phone") as Device;
    if (!(device in DEVICES)) fail(`device must be ${Object.keys(DEVICES).join(", ")}`);
    return { device, widgets: [] };
  },
  line(data, line) {
    const m = line.match(WIDGET);
    if (!m) return false;
    let text = (m[2] ?? "").trim();
    const accent = /(?:^|\s)!accent$/.test(text);
    if (accent) text = text.replace(/\s*!accent$/, "");
    const on = /(?:^|\s)on$/.test(text) && (m[1] === "toggle" || m[1] === "checkbox");
    if (on) text = text.replace(/\s*on$/, "");
    const parts = text.split(m[1] === "list" ? /\s*,\s*/ : /\s*\|\s*/).filter(Boolean);
    data.widgets.push({
      kind: m[1] as WidgetKind,
      text,
      parts,
      ...(accent ? { accent } : {}),
      ...(on ? { on } : {}),
    });
    return true;
  },
  validate(data) {
    return data.widgets.some((w) => w.kind !== "note") ? [] : ["the wireframe has no widgets"];
  },
  layout(id, data, title, state) {
    return layoutWireframe(id, data, title, state);
  },
};

const PAD = 14;
const GAP = 10;
const NOTE_W = 150;

export function layoutWireframe(
  id: string,
  data: Wireframe,
  title: string | undefined,
  state: Record<string, string>,
) {
  const W = DEVICES[data.device];
  const inner = W - PAD * 2;
  const prims: (Primitive & { order?: number })[] = [];
  let y = data.device === "phone" ? 30 : data.device === "browser" ? 40 : 34;
  const notes: { y: number; text: string; order: number; key: string }[] = [];
  let last = { y: y, order: 0 };
  let n = 0;
  for (const w of data.widgets) {
    n++;
    const mark = { key: `${id}[${n}]`, move: `${id}-${n}`, order: n };
    if (w.kind === "note") {
      notes.push({ y: last.y, text: w.text, order: n, key: mark.key });
      continue;
    }
    // Tab bars sit at the bottom of the screen, drawn once its height is known.
    if (w.kind === "tabs") continue;
    const top = y;
    const out: Primitive[] = [];
    y += widget(w, PAD, y, inner, out) + GAP;
    for (const p of out) prims.push({ ...p, ...mark });
    last = { y: (top + y - GAP) / 2, order: n };
  }
  const tabs = data.widgets.findIndex((w) => w.kind === "tabs");
  const H = Math.max(y + PAD + (tabs >= 0 ? 40 : 0), data.device === "phone" ? 420 : 260);
  if (tabs >= 0) {
    const out: Primitive[] = [];
    widget(data.widgets[tabs]!, PAD, H - 40, inner, out);
    const n = tabs + 1;
    for (const p of out) prims.push({ ...p, key: `${id}[${n}]`, move: `${id}-${n}`, order: n });
  }
  frame(data.device, W, H, prims);
  // Notes in the right margin, each with a dashed pointer to its widget.
  let noteY = 0;
  for (const note of notes) {
    const t = textBox(note.text, FIG_FONT.small, NOTE_W);
    const ny = Math.max(noteY, note.y - t.h / 2);
    const out: Primitive[] = [];
    wrappedText(out, W + 30 + NOTE_W / 2, ny, note.text, FIG_FONT.small, NOTE_W, {
      color: "accent",
    });
    out.push({
      t: "line",
      x1: W + 26,
      y1: ny + t.h / 2,
      x2: W - PAD / 2,
      y2: note.y,
      stroke: "accent",
      dashed: true,
      arrow: "end",
      width: 1.2,
    });
    for (const p of out) prims.push({ ...p, key: note.key, order: note.order });
    noteY = ny + t.h + 8;
  }
  return finishFigure(id, prims, title, state);
}

function frame(
  device: Device,
  W: number,
  H: number,
  out: (Primitive & { order?: number })[],
): void {
  if (device === "phone") {
    out.unshift(
      { t: "rect", x: -8, y: -8, w: W + 16, h: H + 16, radius: 26, stroke: "ink", width: 2 },
      { t: "line", x1: W / 2 - 24, y1: 6, x2: W / 2 + 24, y2: 6, stroke: "ink", width: 3 },
    );
    return;
  }
  const bar = device === "browser" ? 28 : 22;
  out.unshift(
    { t: "rect", x: 0, y: 0, w: W, h: H, radius: 6, stroke: "ink", width: 2 },
    { t: "line", x1: 0, y1: bar, x2: W, y2: bar, stroke: "ink" },
    ...[0, 1, 2].map((i): Primitive => ({
      t: "circle",
      cx: 12 + i * 12,
      cy: bar / 2,
      r: 3.5,
      stroke: "soft",
    })),
  );
  if (device === "browser")
    out.unshift({ t: "rect", x: 56, y: 6, w: W - 72, h: bar - 12, radius: 7, stroke: "soft" });
}

/** Draws one widget at (x, y); returns its height. */
function widget(w: Widget, x: number, y: number, width: number, out: Primitive[]): number {
  const S = FIG_FONT.label;
  const label = (cx: number, cy: number, text: string, size: number = S, extra = {}) =>
    out.push({
      t: "text",
      x: cx,
      y: cy,
      text,
      size,
      anchor: "middle",
      baseline: "middle",
      ...extra,
    });
  switch (w.kind) {
    case "nav": {
      out.push({
        t: "line",
        x1: x - PAD,
        y1: y + 34,
        x2: x + width + PAD,
        y2: y + 34,
        stroke: "soft",
      });
      out.push(
        { t: "line", x1: x, y1: y + 11, x2: x + 16, y2: y + 11 },
        { t: "line", x1: x, y1: y + 17, x2: x + 16, y2: y + 17 },
        { t: "line", x1: x, y1: y + 23, x2: x + 16, y2: y + 23 },
      );
      label(x + width / 2, y + 17, w.text, S, { weight: 700 });
      return 38;
    }
    case "header":
      return wrappedText(out, x + width / 2, y, w.text, FIG_FONT.title, width, { weight: 700 });
    case "text":
      return wrappedText(out, x + width / 2, y, w.text, FIG_FONT.small, width, { color: "soft" });
    case "input": {
      out.push({ t: "rect", x, y, w: width, h: 34, radius: 5, stroke: "ink" });
      out.push({
        t: "text",
        x: x + 10,
        y: y + 17,
        text: w.text,
        size: FIG_FONT.small,
        anchor: "start",
        baseline: "middle",
        color: "muted",
      });
      return 34;
    }
    case "button":
    case "buttons": {
      const parts = w.kind === "button" ? [w.text] : w.parts;
      const gap = 10;
      const bw = (width - gap * (parts.length - 1)) / parts.length;
      parts.forEach((p, i) => {
        const accent = (w.accent && i === parts.length - 1) || false;
        out.push({
          t: "rect",
          x: x + i * (bw + gap),
          y,
          w: bw,
          h: 36,
          radius: 18,
          stroke: "ink",
          width: accent ? 2 : 1.4,
          ...(accent ? { fill: "accent" as const, hatch: true } : {}),
        });
        label(x + i * (bw + gap) + bw / 2, y + 18, p, S, accent ? { weight: 700 } : {});
      });
      return 36;
    }
    case "image": {
      const h = Math.round(width * 0.5);
      out.push(
        { t: "rect", x, y, w: width, h, stroke: "soft" },
        { t: "line", x1: x, y1: y, x2: x + width, y2: y + h, stroke: "grid" },
        { t: "line", x1: x + width, y1: y, x2: x, y2: y + h, stroke: "grid" },
      );
      if (w.text) label(x + width / 2, y + h / 2, w.text, FIG_FONT.small, { color: "soft" });
      return h;
    }
    case "list": {
      w.parts.forEach((p, i) => {
        const ry = y + i * 34;
        out.push({ t: "circle", cx: x + 12, cy: ry + 17, r: 9, stroke: "soft" });
        out.push({
          t: "text",
          x: x + 30,
          y: ry + 17,
          text: p,
          size: S,
          anchor: "start",
          baseline: "middle",
        });
        out.push({ t: "line", x1: x, y1: ry + 34, x2: x + width, y2: ry + 34, stroke: "grid" });
      });
      return w.parts.length * 34;
    }
    case "card": {
      const [head, body] = w.text.split(/\s+~\s+/);
      const inner: Primitive[] = [];
      let h =
        10 + wrappedText(inner, x + width / 2, y + 10, head ?? "", S, width - 20, { weight: 700 });
      if (body)
        h +=
          4 +
          wrappedText(inner, x + width / 2, y + h + 4, body, FIG_FONT.small, width - 20, {
            color: "soft",
          });
      h += 10;
      out.push(
        {
          t: "rect",
          x,
          y,
          w: width,
          h,
          radius: 8,
          stroke: "ink",
          ...(w.accent ? { fill: "accent" as const, hatch: true } : {}),
        },
        ...inner,
      );
      return h;
    }
    case "toggle":
    case "checkbox": {
      out.push({
        t: "text",
        x,
        y: y + 13,
        text: w.text,
        size: S,
        anchor: "start",
        baseline: "middle",
      });
      if (w.kind === "toggle") {
        out.push({
          t: "rect",
          x: x + width - 40,
          y: y + 3,
          w: 40,
          h: 20,
          radius: 10,
          stroke: "ink",
          ...(w.on ? { fill: "accent" as const } : {}),
        });
        out.push({
          t: "circle",
          cx: x + width - (w.on ? 10 : 30),
          cy: y + 13,
          r: 7,
          stroke: "ink",
          fill: "card",
        });
      } else {
        out.push({
          t: "rect",
          x: x + width - 20,
          y: y + 3,
          w: 20,
          h: 20,
          radius: 3,
          stroke: "ink",
        });
        if (w.on)
          out.push({
            t: "poly",
            points: [
              [x + width - 16, y + 13],
              [x + width - 11, y + 19],
              [x + width - 3, y + 6],
            ],
            stroke: "accent",
            width: 2.4,
          });
      }
      return 26;
    }
    case "tabs": {
      out.push({ t: "line", x1: x - PAD, y1: y, x2: x + width + PAD, y2: y, stroke: "soft" });
      const tw = width / Math.max(1, w.parts.length);
      w.parts.forEach((p, i) => {
        const active = p.startsWith("*");
        const text = active ? p.slice(1) : p;
        label(
          x + tw * i + tw / 2,
          y + 22,
          text,
          FIG_FONT.small,
          active ? { weight: 700, color: "accent" } : { color: "soft" },
        );
      });
      return 40;
    }
    default:
      return 0;
  }
}
