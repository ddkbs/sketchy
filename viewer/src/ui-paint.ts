/**
 * The UI pack's painter: turns laid-out screen boxes into clean, iOS,
 * Material or wireframe widgets, light or dark. This is the only place that
 * knows how the screens look; the layout only says where things go.
 */
import type { IconData } from "../../src/scene/laid-out.js";
import type { UiItem, UiPaint } from "../../src/packs/ui/layout.js";
import { el, FONT_STACK, opts, roundedRectPath, setSvgBody, type Pen } from "./draw.js";
import { drawing } from "./manner.js";
import { registerPainter, type CustomPrimitive } from "./painters.js";

export type Tokens = {
  font: string;
  sketch: boolean;
  bg: string;
  surface: string;
  fill: string;
  text: string;
  sub: string;
  line: string;
  primary: string;
  onPrimary: string;
  danger: string;
  /** Switch track when on. */
  on: string;
  card: number;
  control: number;
  pill: boolean;
  shadow: boolean;
  frame: string;
  inverse: string;
  onInverse: string;
};

const SANS =
  'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const APPLE =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", system-ui, sans-serif';
const ROBOTO = 'Roboto, "Google Sans", system-ui, "Segoe UI", Arial, sans-serif';

/** Every text pair here reaches WCAG AA (checked in test/ui.test.ts). */
export const UI_TOKENS: Record<string, Tokens> = {
  clean: {
    font: SANS,
    sketch: false,
    bg: "#f8fafc",
    surface: "#ffffff",
    fill: "#eef2f7",
    text: "#0f172a",
    sub: "#5b6475",
    line: "#e2e8f0",
    primary: "#4f46e5",
    onPrimary: "#ffffff",
    danger: "#c81e1e",
    on: "#4f46e5",
    card: 14,
    control: 10,
    pill: false,
    shadow: true,
    frame: "#cbd5e1",
    inverse: "#1e293b",
    onInverse: "#f8fafc",
  },
  "clean-dark": {
    font: SANS,
    sketch: false,
    bg: "#0b1120",
    surface: "#151e2e",
    fill: "#1e293b",
    text: "#f1f5f9",
    sub: "#a3adbf",
    line: "#273449",
    primary: "#a5b4fc",
    onPrimary: "#111827",
    danger: "#fca5a5",
    on: "#818cf8",
    card: 14,
    control: 10,
    pill: false,
    shadow: true,
    frame: "#334155",
    inverse: "#e2e8f0",
    onInverse: "#0f172a",
  },
  ios: {
    font: APPLE,
    sketch: false,
    bg: "#f2f2f7",
    surface: "#ffffff",
    fill: "#e7e7ec",
    text: "#000000",
    sub: "#636366",
    line: "#d1d1d6",
    primary: "#0062cc",
    onPrimary: "#ffffff",
    danger: "#d70015",
    on: "#34c759",
    card: 12,
    control: 12,
    pill: false,
    shadow: false,
    frame: "#c7c7cc",
    inverse: "#2c2c2e",
    onInverse: "#ffffff",
  },
  "ios-dark": {
    font: APPLE,
    sketch: false,
    bg: "#000000",
    surface: "#1c1c1e",
    fill: "#2c2c2e",
    text: "#ffffff",
    sub: "#aeaeb2",
    line: "#38383a",
    primary: "#4ba3ff",
    onPrimary: "#000000",
    danger: "#ff6961",
    on: "#30d158",
    card: 12,
    control: 12,
    pill: false,
    shadow: false,
    frame: "#3a3a3c",
    inverse: "#e5e5ea",
    onInverse: "#000000",
  },
  material: {
    font: ROBOTO,
    sketch: false,
    bg: "#fef7ff",
    surface: "#ffffff",
    fill: "#f3edf7",
    text: "#1d1b20",
    sub: "#49454f",
    line: "#cac4d0",
    primary: "#6750a4",
    onPrimary: "#ffffff",
    danger: "#b3261e",
    on: "#6750a4",
    card: 12,
    control: 20,
    pill: true,
    shadow: true,
    frame: "#cac4d0",
    inverse: "#322f35",
    onInverse: "#f5eff7",
  },
  "material-dark": {
    font: ROBOTO,
    sketch: false,
    bg: "#141218",
    surface: "#211f26",
    fill: "#2b2930",
    text: "#e6e0e9",
    sub: "#cac4d0",
    line: "#49454f",
    primary: "#d0bcff",
    onPrimary: "#381e72",
    danger: "#f2b8b5",
    on: "#d0bcff",
    card: 12,
    control: 20,
    pill: true,
    shadow: true,
    frame: "#49454f",
    inverse: "#e6e0e9",
    onInverse: "#322f35",
  },
  wireframe: {
    get font() {
      return FONT_STACK;
    },
    sketch: true,
    bg: "#ffffff",
    surface: "#ffffff",
    fill: "#efefef",
    text: "#222222",
    sub: "#5e5e5e",
    line: "#9a9a9a",
    primary: "#2b2b2b",
    onPrimary: "#ffffff",
    danger: "#2b2b2b",
    on: "#2b2b2b",
    card: 8,
    control: 7,
    pill: false,
    shadow: false,
    frame: "#444444",
    inverse: "#2b2b2b",
    onInverse: "#ffffff",
  },
  "wireframe-dark": {
    get font() {
      return FONT_STACK;
    },
    sketch: true,
    bg: "#1c1c1c",
    surface: "#242424",
    fill: "#333333",
    text: "#eeeeee",
    sub: "#b0b0b0",
    line: "#6e6e6e",
    primary: "#e8e8e8",
    onPrimary: "#1c1c1c",
    danger: "#e8e8e8",
    on: "#e8e8e8",
    card: 8,
    control: 7,
    pill: false,
    shadow: false,
    frame: "#8a8a8a",
    inverse: "#e8e8e8",
    onInverse: "#1c1c1c",
  },
};

const tokens = (d: UiPaint): Tokens => {
  const byName = (name: string) => UI_TOKENS[name] ?? UI_TOKENS.clean!;
  return drawing().screen?.(d, byName) ?? byName(`${d.style}${d.dark ? "-dark" : ""}`);
};

/** Last toggle and tab states per piece, so a step that flips one animates it. */
const memory = new Map<string, unknown>();

type Ctx = {
  g: SVGGElement;
  t: Tokens;
  d: UiPaint;
  pen: Pen;
  seed: string;
  fig: string;
};

function paint(g: SVGGElement, p: CustomPrimitive, pen: Pen, seed: string): void {
  const d = p.data as UiPaint;
  const t = tokens(d);
  const fig = seed.split(":")[0]!.replace(/[^\w-]/g, "_");
  g.setAttribute("data-part", d.part);
  g.setAttribute("data-page", String(d.page ?? 0));
  g.setAttribute("font-family", t.font);
  // The box is the origin; a clip keeps sliding pages inside the screen.
  const outer = el("g", { transform: `translate(${p.x} ${p.y})` });
  g.appendChild(outer);
  let host = outer;
  if (d.screen && d.part !== "device") {
    const id = `ui-clip-${seed.replace(/[^\w-]/g, "_")}`;
    const s = d.screen;
    outer.appendChild(
      el("clipPath", { id }, [
        el("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx: radiusOf(d) }),
      ]),
    );
    host = el("g", { "clip-path": `url(#${id})` });
    outer.appendChild(host);
  }
  const inner = el("g", { class: "ui-anim" });
  host.appendChild(inner);
  const ctx: Ctx = { g: inner, t, d, pen, seed, fig };
  const draw = PARTS[d.part];
  draw?.(ctx, p.w, p.h);
  if (d.loading && !["list", "card", "image"].includes(d.part)) skeleton(ctx, 0, 0, p.w, p.h);
  if (d.tap) tap(ctx, d.tap.x, d.tap.y);
}

function radiusOf(d: UiPaint): number {
  return d.device === "phone" ? 34 : d.device === "tablet" ? 22 : 10;
}

// ------------------------------------------------------------------ drawing helpers

function shadowId(c: Ctx): string {
  return `ui-shadow-${c.fig}-${c.d.dark ? "d" : "l"}`;
}

function box(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  o: {
    fill?: string;
    stroke?: string;
    width?: number;
    shadow?: boolean;
    cls?: string;
    opacity?: number;
  } = {},
  parent: SVGElement = c.g,
): SVGElement {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  if (c.t.sketch) {
    const g = el("g", o.cls ? { class: o.cls } : {});
    if (o.fill && o.fill !== "none")
      g.appendChild(
        el("rect", { x, y, width: w, height: h, rx: r, fill: o.fill, opacity: o.opacity }),
      );
    if (o.stroke)
      g.appendChild(
        c.pen.rc.path(
          roundedRectPath(x, y, w, h, Math.max(r, 0.5)),
          opts(c.pen, `${c.seed}:${x}:${y}`, {
            stroke: o.stroke,
            strokeWidth: o.width ?? 1.3,
            roughness: 0.55,
            bowing: 0.4,
            fill: undefined,
          }),
        ),
      );
    parent.appendChild(g);
    return g;
  }
  const rect = el("rect", {
    x,
    y,
    width: w,
    height: h,
    rx: r,
    fill: o.fill ?? "none",
    stroke: o.stroke,
    "stroke-width": o.stroke ? (o.width ?? 1) : undefined,
    filter: o.shadow && c.t.shadow ? `url(#${shadowId(c)})` : undefined,
    class: o.cls,
    opacity: o.opacity,
  });
  parent.appendChild(rect);
  return rect;
}

function line(c: Ctx, x1: number, y1: number, x2: number, y2: number, color = c.t.line, width = 1) {
  if (c.t.sketch) {
    c.g.appendChild(
      c.pen.rc.line(
        x1,
        y1,
        x2,
        y2,
        opts(c.pen, `${c.seed}:l:${x1}:${y1}`, {
          stroke: color,
          strokeWidth: width,
          roughness: 0.5,
        }),
      ),
    );
    return;
  }
  c.g.appendChild(el("line", { x1, y1, x2, y2, stroke: color, "stroke-width": width }));
}

function text(
  c: Ctx,
  x: number,
  y: number,
  value: string,
  o: {
    size?: number;
    weight?: number;
    fill?: string;
    anchor?: "start" | "middle" | "end";
    parent?: SVGElement;
  } = {},
): SVGTextElement {
  const size = o.size ?? 15;
  const node = el("text", {
    x,
    y,
    "font-size": c.t.sketch ? size * 1.08 : size,
    "font-weight": c.t.sketch ? Math.min(o.weight ?? 400, 700) : (o.weight ?? 400),
    fill: o.fill ?? c.t.text,
    "text-anchor": o.anchor ?? "start",
    "dominant-baseline": "middle",
  });
  node.textContent = value;
  (o.parent ?? c.g).appendChild(node);
  return node;
}

function lines(
  c: Ctx,
  x: number,
  y: number,
  values: string[],
  size: number,
  o: {
    weight?: number;
    fill?: string;
    anchor?: "start" | "middle" | "end";
    lineHeight?: number;
  } = {},
): number {
  const lh = o.lineHeight ?? Math.round(size * 1.4);
  values.forEach((v, i) => text(c, x, y + lh * i + lh / 2, v, { size, ...o }));
  return values.length * lh;
}

function icon(
  c: Ctx,
  data: IconData | undefined,
  x: number,
  y: number,
  size: number,
  color: string,
  parent: SVGElement = c.g,
) {
  if (!data) return;
  const g = el("g", {
    transform: `translate(${x} ${y}) scale(${size / data.width} ${size / data.height})`,
    color,
    "stroke-width": c.t.sketch ? 2.2 : 2,
  });
  // Icon bodies come from the bundled Lucide set, not from user input.
  setSvgBody(g, data.body);
  parent.appendChild(g);
}

function hover(c: Ctx, x: number, y: number, w: number, h: number, r: number, parent: SVGElement) {
  parent.appendChild(
    el("rect", { x, y, width: w, height: h, rx: r, class: "ui-hover", fill: c.t.text }),
  );
}

/** A clickable piece: hover tint and a small press. */
function pressable(c: Ctx, label: string): SVGGElement {
  const g = el("g", { class: "ui-press", role: "button", "aria-label": label });
  c.g.appendChild(g);
  return g;
}

function tap(c: Ctx, x: number, y: number) {
  const g = el("g", { class: "ui-tap", transform: `translate(${x} ${y})` });
  g.appendChild(el("circle", { r: 26, fill: c.t.text, opacity: 0.1, class: "ui-ripple" }));
  g.appendChild(
    el("circle", {
      r: 26,
      fill: "none",
      stroke: c.t.text,
      "stroke-opacity": 0.35,
      "stroke-width": 1.5,
      class: "ui-ripple",
    }),
  );
  g.appendChild(el("circle", { r: 9, fill: c.t.text, opacity: 0.28 }));
  c.g.appendChild(g);
}

function skeleton(c: Ctx, x: number, y: number, w: number, h: number) {
  const g = el("g", { class: "ui-skeleton" });
  const rows = Math.max(1, Math.floor(h / 26));
  for (let i = 0; i < rows; i++)
    g.appendChild(
      el("rect", {
        x: x + 4,
        y: y + 6 + i * 26,
        width: (w - 8) * (i % 3 === 2 ? 0.55 : 0.9),
        height: 12,
        rx: 6,
        fill: c.t.fill,
      }),
    );
  c.g.appendChild(g);
}

function primaryButton(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  kind: "primary" | "secondary" | "text",
  ic?: IconData,
  danger = false,
) {
  const t = c.t;
  const g = pressable(c, label);
  const r = t.pill ? h / 2 : t.control;
  const color = danger ? t.danger : t.primary;
  if (kind === "primary") box(c, x, y, w, h, r, { fill: t.sketch ? t.primary : color }, g);
  else if (kind === "secondary")
    box(
      c,
      x,
      y,
      w,
      h,
      r,
      c.d.style === "clean" || t.sketch
        ? { fill: t.surface, stroke: t.sketch ? t.text : t.line }
        : { fill: t.fill },
      g,
    );
  hover(c, x, y, w, h, r, g);
  const fg =
    kind === "primary" ? t.onPrimary : kind === "text" || c.d.style !== "clean" ? color : t.text;
  const tw = label.length * 7.6;
  if (ic) icon(c, ic, x + w / 2 - tw / 2 - 12, y + h / 2 - 8, 16, fg, g);
  text(c, x + w / 2 + (ic ? 10 : 0), y + h / 2, label, {
    size: 15,
    weight: 600,
    fill: fg,
    anchor: "middle",
    parent: g,
  });
}

const destructive = (s: string) =>
  /^(delete|remove|discard|erase|sign out|log out|löschen|entfernen)\b/i.test(s.trim());

// ------------------------------------------------------------------ parts

type PartFn = (c: Ctx, w: number, h: number) => void;

const PARTS: Record<string, PartFn> = {
  device(c, w, h) {
    const { t, d } = c;
    const r = radiusOf(d);
    const filter = el("filter", {
      id: shadowId(c),
      x: "-20%",
      y: "-20%",
      width: "140%",
      height: "160%",
    });
    filter.appendChild(
      el("feDropShadow", {
        dx: 0,
        dy: 2,
        stdDeviation: 3,
        "flood-color": "#000",
        "flood-opacity": d.dark ? 0.5 : 0.1,
      }),
    );
    const outer = el("filter", {
      id: `${shadowId(c)}-frame`,
      x: "-10%",
      y: "-10%",
      width: "120%",
      height: "120%",
    });
    outer.appendChild(
      el("feDropShadow", {
        dx: 0,
        dy: 8,
        stdDeviation: 12,
        "flood-color": "#000",
        "flood-opacity": d.dark ? 0.45 : 0.14,
      }),
    );
    c.g.appendChild(el("defs", {}, [filter, outer]));
    const frame = box(c, 0, 0, w, h, r, {
      fill: t.bg,
      stroke: t.frame,
      width: t.sketch ? 1.8 : 1.2,
    });
    if (!t.sketch) frame.setAttribute("filter", `url(#${shadowId(c)}-frame)`);
    if (d.device === "phone" || d.device === "tablet") {
      // Status bar: the time left, signal, Wi-Fi and battery right.
      text(c, 26, 16, "9:41", { size: 13, weight: 600 });
      const x = w - 24;
      for (let i = 0; i < 4; i++)
        c.g.appendChild(
          el("rect", {
            x: x - 52 + i * 4.5,
            y: 19 - (i + 1) * 2.5,
            width: 3,
            height: (i + 1) * 2.5,
            rx: 0.8,
            fill: t.text,
          }),
        );
      c.g.appendChild(
        el("path", {
          d: `M ${x - 30} 13.5 a 6 6 0 0 1 9 0 M ${x - 28.3} 15.8 a 3.2 3.2 0 0 1 5.6 0`,
          fill: "none",
          stroke: t.text,
          "stroke-width": 1.6,
          "stroke-linecap": "round",
        }),
      );
      c.g.appendChild(
        el("rect", {
          x: x - 20,
          y: 10.5,
          width: 18,
          height: 9,
          rx: 2.5,
          fill: "none",
          stroke: t.text,
          "stroke-width": 1,
          opacity: 0.5,
        }),
      );
      c.g.appendChild(
        el("rect", { x: x - 18.5, y: 12, width: 13, height: 6, rx: 1.5, fill: t.text }),
      );
      if (d.device === "phone") {
        if (d.style === "material")
          c.g.appendChild(el("circle", { cx: w / 2, cy: 15, r: 5, fill: "#111" }));
        else if (!t.sketch) box(c, w / 2 - 40, 8, 80, 22, 11, { fill: "#000" });
        else box(c, w / 2 - 34, 9, 68, 16, 8, { stroke: t.text });
      }
      if (d.style !== "material")
        box(c, w / 2 - 60, h - 9, 120, 4.5, 2.25, { fill: t.text, opacity: 0.85 });
    } else {
      // Browser and desktop windows: traffic lights; the browser gets an address bar.
      const top = d.device === "browser" ? 40 : 34;
      box(c, 0, 0, w, top, 0, { fill: t.surface });
      c.g.appendChild(
        el("path", { d: `M 0 ${top - 0.5} H ${w}`, stroke: t.line, "stroke-width": 1 }),
      );
      ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) =>
        c.g.appendChild(
          el("circle", {
            cx: 18 + i * 18,
            cy: top / 2,
            r: 5.5,
            fill: t.sketch ? "none" : col,
            stroke: t.sketch ? t.text : undefined,
          }),
        ),
      );
      if (d.device === "browser") {
        const bw = Math.min(360, w - 200);
        box(c, w / 2 - bw / 2, 8, bw, 24, 12, { fill: t.fill });
        text(
          c,
          w / 2,
          20,
          d.title ? `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com` : "example.com",
          { size: 12, fill: t.sub, anchor: "middle" },
        );
      } else if (d.title)
        text(c, w / 2, top / 2, d.title, { size: 13, weight: 600, fill: t.sub, anchor: "middle" });
    }
  },

  nav(c, w, h) {
    const { t, d } = c;
    const mobile = d.device === "phone" || d.device === "tablet";
    const title = d.lines?.[0] ?? "";
    box(c, 0, 0, w, h, 0, { fill: mobile && d.style === "ios" ? t.bg : t.surface });
    line(c, 0, h - 0.5, w, h - 0.5);
    if (mobile) {
      let tx = 16;
      if (d.back && d.icon) {
        icon(c, d.icon, 8, h / 2 - 12, 24, d.style === "ios" ? t.primary : t.text);
        tx = 44;
      } else if (d.icon) {
        icon(c, d.icon, 16, h / 2 - 11, 22, t.text);
        tx = 48;
      }
      const centered = d.style === "ios" || t.sketch;
      text(c, centered ? w / 2 : tx, h / 2, title, {
        size: d.style === "material" ? 20 : 17,
        weight: d.style === "material" ? 500 : 600,
        anchor: centered ? "middle" : "start",
      });
    } else {
      if (d.icon) icon(c, d.icon, 28, h / 2 - 11, 22, t.primary);
      text(c, d.icon ? 58 : 28, h / 2, title, { size: 18, weight: 700 });
    }
    const items = d.items ?? [];
    items.forEach((it, i) => {
      const g = pressable(c, it.text || "action");
      const cta =
        !mobile &&
        i === items.length - 1 &&
        /sign|log|start|try|join|get|buy|register|kontakt|contact/i.test(it.text);
      if (cta) {
        const bw = it.w - 4;
        box(c, it.x + 2, h / 2 - 17, bw, 34, t.pill ? 17 : t.control, { fill: t.primary }, g);
        hover(c, it.x + 2, h / 2 - 17, bw, 34, t.pill ? 17 : t.control, g);
        text(c, it.x + 2 + bw / 2, h / 2, it.text, {
          size: 14,
          weight: 600,
          fill: t.onPrimary,
          anchor: "middle",
          parent: g,
        });
        return;
      }
      hover(c, it.x, 6, it.w, h - 12, 8, g);
      if (it.icon && !it.text)
        icon(
          c,
          it.icon,
          it.x + it.w / 2 - 11,
          h / 2 - 11,
          22,
          mobile && d.style === "ios" ? t.primary : t.text,
          g,
        );
      else {
        text(c, it.x + it.w / 2, h / 2, it.text, {
          size: mobile ? 16 : 15,
          weight: it.active ? 600 : mobile && d.style === "ios" ? 400 : 500,
          fill: it.active || (mobile && d.style === "ios") ? t.primary : t.sub,
          anchor: "middle",
          parent: g,
        });
        if (it.active && !mobile)
          g.appendChild(
            el("rect", {
              x: it.x + 8,
              y: h - 3,
              width: it.w - 16,
              height: 2.5,
              rx: 1.25,
              fill: t.primary,
            }),
          );
      }
    });
  },

  header(c, w) {
    const { d } = c;
    const size = d.device === "phone" || d.device === "tablet" ? 24 : 30;
    const lh = Math.round(size * 1.25);
    const used = lines(c, 0, 0, d.lines ?? [], size, { weight: 700, lineHeight: lh });
    if (d.sub?.length) lines(c, 0, used + 4, d.sub, 15, { fill: c.t.sub });
    void w;
  },

  text(c) {
    lines(c, 0, 0, c.d.lines ?? [], 14, { fill: c.d.muted ? c.t.sub : c.t.sub });
  },

  input(c, w, h) {
    const { t, d } = c;
    let y = 0;
    if (d.sub?.length) {
      text(c, 2, 9, d.sub[0]!, { size: 12, weight: 500, fill: t.sub });
      y = 20;
    }
    const fh = h - y;
    const ios = d.style === "ios";
    box(
      c,
      0,
      y,
      w,
      fh,
      d.style === "material" ? 6 : t.control,
      ios
        ? { fill: t.surface }
        : {
            fill: t.surface,
            stroke: t.sketch ? t.text : d.style === "material" ? t.sub : t.line,
            width: d.style === "material" ? 1 : 1,
          },
    );
    let tx = 14;
    if (d.icon) {
      icon(c, d.icon, 12, y + fh / 2 - 9, 18, t.sub);
      tx = 40;
    }
    text(c, tx, y + fh / 2, d.lines?.[0] ?? "", { size: 15, fill: d.placeholder ? t.sub : t.text });
  },

  search(c, w, h) {
    const { t, d } = c;
    box(
      c,
      0,
      0,
      w,
      h,
      t.pill || d.style === "ios" ? (d.style === "ios" ? 10 : h / 2) : t.control,
      t.sketch ? { stroke: t.text } : { fill: t.fill },
    );
    icon(c, d.icon, 12, h / 2 - 9, 18, t.sub);
    text(c, 38, h / 2, d.lines?.[0] ?? "Search", { size: 15, fill: t.sub });
  },

  button(c, w, h) {
    const d = c.d;
    primaryButton(
      c,
      0,
      0,
      w,
      h,
      d.lines?.[0] ?? "",
      d.accent ? "primary" : "secondary",
      d.icon,
      !d.accent && destructive(d.lines?.[0] ?? ""),
    );
  },

  buttons(c) {
    for (const it of c.d.items ?? [])
      primaryButton(
        c,
        it.x,
        it.y,
        it.w,
        it.h,
        it.text,
        it.primary ? "primary" : "secondary",
        it.icon,
      );
  },

  image(c, w, h) {
    const { t, d } = c;
    const caption = d.lines?.filter(Boolean) ?? [];
    const ih = caption.length ? h - 6 - caption.length * 17 : h;
    box(c, 0, 0, w, ih, t.card, t.sketch ? { stroke: t.text } : { fill: t.fill });
    if (d.loading) skeleton(c, 0, 0, w, ih);
    else if (t.sketch) {
      line(c, 6, 6, w - 6, ih - 6, t.line);
      line(c, w - 6, 6, 6, ih - 6, t.line);
    } else {
      icon(c, d.icon, w / 2 - 16, ih / 2 - 16, 32, t.sub);
    }
    if (caption.length) lines(c, 0, ih + 6, caption, 12, { fill: t.sub, lineHeight: 17 });
  },

  list(c, w, h) {
    const { t, d } = c;
    const items = d.items ?? [];
    const ios = d.style === "ios";
    const plain = d.style === "material";
    if (!plain)
      box(c, 0, 0, w, h, t.card, {
        fill: t.surface,
        stroke: ios ? undefined : t.sketch ? t.text : t.line,
        shadow: false,
      });
    if (d.loading) {
      items.forEach((it) => {
        c.g.appendChild(
          el("circle", {
            cx: it.x + 32,
            cy: it.y + it.h / 2,
            r: 14,
            fill: t.fill,
            class: "ui-skeleton",
          }),
        );
        c.g.appendChild(
          el("rect", {
            x: it.x + 56,
            y: it.y + it.h / 2 - 6,
            width: it.w * 0.5,
            height: 12,
            rx: 6,
            fill: t.fill,
            class: "ui-skeleton",
          }),
        );
      });
      return;
    }
    items.forEach((it, i) => {
      const row = el("g", { class: "ui-row ui-press", role: "button", "aria-label": it.text });
      c.g.appendChild(row);
      hover(c, it.x, it.y, it.w, it.h, i === 0 || i === items.length - 1 ? t.card : 0, row);
      let tx = 16;
      if (it.icon) {
        if (ios) {
          box(c, 14, it.y + it.h / 2 - 15, 30, 30, 8, { fill: t.primary }, row);
          icon(c, it.icon, 21, it.y + it.h / 2 - 8, 16, t.onPrimary, row);
        } else {
          row.appendChild(el("circle", { cx: 32, cy: it.y + it.h / 2, r: 17, fill: t.fill }));
          icon(c, it.icon, 23, it.y + it.h / 2 - 9, 18, t.primary, row);
        }
        tx = 58;
      }
      if (it.sub) {
        text(c, tx, it.y + it.h / 2 - 9, it.text, { size: 15, weight: 600, parent: row });
        text(c, tx, it.y + it.h / 2 + 11, it.sub, { size: 13, fill: t.sub, parent: row });
      } else text(c, tx, it.y + it.h / 2, it.text, { size: 15, parent: row });
      let rx = it.w - (plain ? 16 : 30);
      if (!plain) icon(c, d.icon, it.w - 26, it.y + it.h / 2 - 8, 16, t.sub, row);
      if (it.badge) {
        const bw = Math.max(22, it.badge.length * 8 + 12);
        rx -= bw + 4;
        box(c, rx, it.y + it.h / 2 - 11, bw, 22, 11, { fill: t.primary }, row);
        text(c, rx + bw / 2, it.y + it.h / 2, it.badge, {
          size: 12,
          weight: 600,
          fill: t.onPrimary,
          anchor: "middle",
          parent: row,
        });
      }
      if (i < items.length - 1)
        line(c, plain ? 16 : tx, it.y + it.h - 0.5, it.w, it.y + it.h - 0.5);
    });
  },

  card(c, w, h) {
    const { t, d } = c;
    box(c, 0, 0, w, h, t.card, {
      fill: d.accent && d.style === "material" ? t.fill : t.surface,
      stroke: d.accent
        ? t.primary
        : t.sketch
          ? t.text
          : d.style === "clean" || d.dark
            ? t.line
            : undefined,
      width: d.accent ? 2 : 1,
      shadow: !d.accent,
    });
    if (d.loading) return skeleton(c, 12, 10, w - 24, h - 20);
    let x = 16;
    let y = 16;
    if (d.icon) {
      if (w > 200) {
        box(c, 16, 16, 40, 40, 10, { fill: t.fill });
        icon(c, d.icon, 26, 26, 20, t.primary);
        x = 70;
      } else {
        box(c, 16, 16, 28, 28, 8, { fill: t.fill });
        icon(c, d.icon, 22, 22, 16, t.primary);
        y = 52;
      }
    }
    const used = lines(c, x, y, d.lines ?? [], 15, { weight: 600 });
    if (d.sub?.length) lines(c, x, y + used + 4, d.sub, 14, { fill: t.sub });
  },

  toggle(c, w, h) {
    const { t, d } = c;
    lines(c, 0, h / 2 - ((d.lines?.length ?? 1) * 21) / 2, d.lines ?? [], 15);
    const ios = d.style === "ios";
    const tw = ios ? 51 : d.style === "material" ? 52 : 44;
    const th = ios ? 31 : d.style === "material" ? 32 : 24;
    const x = w - tw;
    const y = h / 2 - th / 2;
    const g = el("g", {
      class: "ui-toggle",
      role: "switch",
      tabindex: 0,
      "aria-label": d.lines?.join(" ") ?? "switch",
    });
    c.g.appendChild(g);
    const track = box(
      c,
      x,
      y,
      tw,
      th,
      th / 2,
      {
        fill: d.on ? t.on : t.fill,
        stroke: !d.on && (d.style === "material" || t.sketch) ? t.sub : undefined,
        width: 2,
        cls: "ui-track",
      },
      g,
    );
    const r = d.style === "material" ? (d.on ? 12 : 8) : th / 2 - 2.5;
    const off = x + th / 2;
    const dx = tw - th;
    const knob = el("circle", {
      cx: off,
      cy: y + th / 2,
      r,
      fill:
        d.style === "material" && !d.on ? t.sub : d.style === "material" ? t.onPrimary : "#ffffff",
      class: "ui-knob",
      filter: ios ? `url(#${shadowId(c)})` : undefined,
    });
    g.appendChild(knob);
    const set = (on: boolean, animate: boolean) => {
      g.setAttribute("aria-checked", String(on));
      knob.setAttribute("transform", `translate(${on ? dx : 0} 0)`);
      knob.style.transform = animate ? `translate(${on ? dx : 0}px, 0px)` : "";
      track.setAttribute("fill", on ? t.on : t.fill);
      track.querySelector?.("rect")?.setAttribute("fill", on ? t.on : t.fill);
    };
    const before = memory.get(c.seed) as boolean | undefined;
    set(before ?? !!d.on, false);
    memory.set(c.seed, !!d.on);
    if (before !== undefined && before !== !!d.on && typeof requestAnimationFrame === "function")
      requestAnimationFrame(() => requestAnimationFrame(() => set(!!d.on, true)));
    let on = !!d.on;
    const flip = () => {
      on = !on;
      set(on, true);
    };
    g.addEventListener("click", flip);
    g.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        flip();
      }
    });
  },

  checkbox(c, w, h) {
    check(c, w, h, false);
  },

  radio(c, w, h) {
    check(c, w, h, true);
  },

  tabs(c, w, h) {
    const { t, d } = c;
    const items = d.items ?? [];
    const segmented = d.style === "ios";
    const g = el("g", { class: "ui-tabs", role: "tablist" });
    c.g.appendChild(g);
    if (segmented) box(c, 0, 4, w, h - 8, 9, { fill: t.fill }, g);
    else line(c, 0, h - 0.5, w, h - 0.5);
    const indicator = segmented
      ? box(
          c,
          2,
          6,
          (items[0]?.w ?? w) - 4,
          h - 12,
          7,
          { fill: d.dark ? "#636366" : "#ffffff", shadow: true, cls: "ui-indicator" },
          g,
        )
      : (() => {
          const r = el("rect", {
            x: 0,
            y: h - 3,
            width: items[0]?.w ?? w,
            height: 3,
            rx: 1.5,
            fill: t.primary,
            class: "ui-indicator",
          });
          g.appendChild(r);
          return r;
        })();
    const labels: SVGTextElement[] = [];
    items.forEach((it, i) => {
      const tab = el("g", { class: "ui-press", role: "tab", tabindex: 0, "aria-label": it.text });
      g.appendChild(tab);
      hover(c, it.x, 4, it.w, h - 8, 8, tab);
      labels.push(
        text(c, it.x + it.w / 2, h / 2, it.text, {
          size: 14,
          weight: 600,
          anchor: "middle",
          parent: tab,
        }),
      );
      const choose = () => select(i, true);
      tab.addEventListener("click", choose);
      tab.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          choose();
        }
      });
    });
    const select = (i: number, animate: boolean) => {
      const it = items[i];
      if (!it) return;
      const x = segmented ? it.x + 2 : it.x;
      indicator.setAttribute("transform", `translate(${x - (segmented ? 2 : 0)} 0)`);
      if (animate)
        (indicator as SVGElement).style.transform = `translate(${x - (segmented ? 2 : 0)}px, 0px)`;
      labels.forEach((l, k) => {
        l.setAttribute("fill", k === i ? (segmented ? t.text : t.primary) : t.sub);
        l.parentElement?.setAttribute("aria-selected", String(k === i));
      });
    };
    const active = Math.max(
      0,
      items.findIndex((it) => it.active),
    );
    const before = memory.get(c.seed) as number | undefined;
    select(before ?? active, false);
    memory.set(c.seed, active);
    if (before !== undefined && before !== active && typeof requestAnimationFrame === "function")
      requestAnimationFrame(() => requestAnimationFrame(() => select(active, true)));
  },

  tabbar(c, w, h) {
    const { t, d } = c;
    const material = d.style === "material";
    box(c, 0, 0, w, h, 0, { fill: material ? t.fill : t.surface });
    line(c, 0, 0.5, w, 0.5);
    for (const it of d.items ?? []) {
      const g = pressable(c, it.text);
      const color = it.active ? (material ? t.text : t.primary) : t.sub;
      const cx = it.x + it.w / 2;
      if (material && it.active)
        box(c, cx - 30, 8, 60, 30, 15, { fill: d.dark ? "#4a4458" : "#e8def8" }, g);
      else hover(c, it.x + 6, 4, it.w - 12, it.h - 4, 10, g);
      icon(c, it.icon, cx - 11, material ? 12 : 9, 22, color, g);
      text(c, cx, material ? 47 : 41, it.text, {
        size: material ? 12 : 11,
        weight: it.active ? 600 : 500,
        fill: color,
        anchor: "middle",
        parent: g,
      });
      if (it.badge) {
        const bw = Math.max(16, it.badge.length * 7 + 8);
        box(
          c,
          cx + 5,
          4,
          bw,
          16,
          8,
          { fill: t.danger === t.primary ? t.primary : d.dark ? t.danger : "#d92d20" },
          g,
        );
        text(c, cx + 5 + bw / 2, 12, it.badge, {
          size: 10,
          weight: 700,
          fill: d.dark ? "#000000" : "#ffffff",
          anchor: "middle",
          parent: g,
        });
      }
    }
    if (d.style === "ios" && d.device === "phone")
      box(c, w / 2 - 60, h - 9, 120, 4.5, 2.25, { fill: t.text, opacity: 0.85 });
  },

  badge(c) {
    const { t } = c;
    for (const it of c.d.items ?? []) {
      const strong = it.active;
      box(
        c,
        it.x,
        it.y,
        it.w,
        it.h,
        it.h / 2,
        strong ? { fill: t.primary } : t.sketch ? { stroke: t.text } : { fill: t.fill },
      );
      let tx = it.x + it.w / 2;
      if (it.icon) {
        icon(c, it.icon, it.x + 9, it.y + it.h / 2 - 6, 12, strong ? t.onPrimary : t.sub);
        tx += 8;
      }
      text(c, tx, it.y + it.h / 2, it.text, {
        size: 12,
        weight: 600,
        fill: strong ? t.onPrimary : t.text,
        anchor: "middle",
      });
    }
  },

  avatar(c, w, h) {
    const { t, d } = c;
    const name = d.lines?.[0] ?? "";
    c.g.appendChild(
      el("circle", {
        cx: 22,
        cy: h / 2,
        r: 22,
        fill: t.fill,
        stroke: t.sketch ? t.text : undefined,
      }),
    );
    if (d.icon) icon(c, d.icon, 11, h / 2 - 11, 22, t.primary);
    else {
      const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]!.toUpperCase())
        .join("");
      text(c, 22, h / 2, initials || "?", {
        size: 15,
        weight: 700,
        fill: t.primary,
        anchor: "middle",
      });
    }
    if (d.sub?.length) {
      text(c, 56, h / 2 - 9, name, { size: 15, weight: 600 });
      text(c, 56, h / 2 + 11, d.sub[0]!, { size: 13, fill: t.sub });
    } else text(c, 56, h / 2, name, { size: 15, weight: 600 });
    void w;
  },

  divider(c, w) {
    line(c, 0, 0.5, w, 0.5);
  },

  modal(c, w, h) {
    const { t, d } = c;
    const p = d.panel!;
    c.g.appendChild(
      el("rect", {
        x: 0,
        y: 0,
        width: w,
        height: h,
        fill: "#000",
        opacity: d.dark ? 0.55 : 0.32,
        class: "ui-scrim",
      }),
    );
    const panel = el("g", { class: "ui-panel" });
    c.g.appendChild(panel);
    const sub = { ...c, g: panel };
    const ios = d.style === "ios";
    box(sub, p.x, p.y, p.w, p.h, ios ? 14 : d.style === "material" ? 28 : 16, {
      fill: t.surface,
      shadow: true,
      stroke: t.sketch ? t.text : undefined,
    });
    const center = ios || t.sketch;
    const tx = center ? p.x + p.w / 2 : p.x + 20;
    const used = lines(sub, tx, p.y + 22, d.lines ?? [], 17, {
      weight: 600,
      anchor: center ? "middle" : "start",
    });
    if (d.sub?.length)
      lines(sub, tx, p.y + 22 + used + 6, d.sub, 14, {
        fill: t.sub,
        anchor: center ? "middle" : "start",
      });
    const items = d.items ?? [];
    items.forEach((it) => {
      const danger = destructive(it.text);
      const kind = d.style === "material" || ios ? "text" : it.primary ? "primary" : "secondary";
      primaryButton(
        sub,
        p.x + it.x,
        p.y + it.y,
        it.w,
        it.h,
        it.text,
        kind,
        undefined,
        danger && kind !== "secondary",
      );
    });
  },

  sheet(c, w, h) {
    const { t, d } = c;
    const p = d.panel!;
    c.g.appendChild(
      el("rect", {
        x: 0,
        y: 0,
        width: w,
        height: h,
        fill: "#000",
        opacity: d.dark ? 0.55 : 0.32,
        class: "ui-scrim",
      }),
    );
    const panel = el("g", { class: "ui-panel ui-sheet" });
    c.g.appendChild(panel);
    const sub = { ...c, g: panel };
    const r = d.style === "material" ? 28 : 16;
    box(sub, p.x, p.y, p.w, p.h + r, r, {
      fill: t.surface,
      shadow: true,
      stroke: t.sketch ? t.text : undefined,
    });
    box(sub, p.x + p.w / 2 - 18, p.y + 8, 36, 5, 2.5, { fill: t.line });
    const used = lines(sub, p.x + 20, p.y + 28, d.lines ?? [], 17, { weight: 600 });
    if (d.sub?.length) lines(sub, p.x + 20, p.y + 28 + used + 4, d.sub, 14, { fill: t.sub });
    for (const it of d.items ?? []) {
      const row = el("g", { class: "ui-row ui-press", role: "button", "aria-label": it.text });
      panel.appendChild(row);
      hover(sub, p.x + it.x, p.y + it.y, it.w, it.h, 10, row);
      const color = destructive(it.text) ? t.danger : t.text;
      let tx = p.x + it.x + 12;
      if (it.icon) {
        icon(sub, it.icon, tx, p.y + it.y + it.h / 2 - 11, 22, color, row);
        tx += 36;
      }
      text(sub, tx, p.y + it.y + it.h / 2, it.text, { size: 16, fill: color, parent: row });
    }
  },

  toast(c) {
    const { t, d } = c;
    const p = d.panel!;
    const panel = el("g", { class: "ui-panel ui-toast" });
    c.g.appendChild(panel);
    const sub = { ...c, g: panel };
    box(sub, p.x, p.y, p.w, p.h, d.style === "material" ? 6 : 12, {
      fill: t.inverse,
      shadow: true,
    });
    let tx = p.x + 16;
    if (d.icon) {
      icon(sub, d.icon, tx, p.y + p.h / 2 - 9, 18, t.onInverse);
      tx += 28;
    }
    lines(sub, tx, p.y + p.h / 2 - ((d.lines?.length ?? 1) * 20) / 2, d.lines ?? [], 14, {
      fill: t.onInverse,
      lineHeight: 20,
    });
    for (const it of d.items ?? [])
      text(sub, p.x + it.x + it.w, p.y + p.h / 2, it.text, {
        size: 14,
        weight: 700,
        fill: d.dark ? t.primary : t.onInverse,
        anchor: "end",
      });
  },
};

function check(c: Ctx, w: number, h: number, radio: boolean) {
  const { t, d } = c;
  const s = d.style === "ios" ? 22 : 20;
  const y = h / 2 - s / 2;
  const g = el("g", {
    class: "ui-toggle ui-check",
    role: radio ? "radio" : "checkbox",
    tabindex: 0,
    "aria-label": d.lines?.join(" ") ?? "",
  });
  c.g.appendChild(g);
  const round = radio || d.style === "ios";
  const draw = (on: boolean) => {
    g.replaceChildren();
    g.setAttribute("aria-checked", String(on));
    box(
      c,
      0,
      y,
      s,
      s,
      round ? s / 2 : d.style === "material" ? 3 : 5,
      on && !radio
        ? { fill: t.on }
        : { fill: t.surface, stroke: on ? t.on : t.sketch ? t.text : t.sub, width: 2 },
      g,
    );
    if (on && radio)
      g.appendChild(el("circle", { cx: s / 2, cy: y + s / 2, r: s / 4, fill: t.on }));
    if (on && !radio)
      g.appendChild(
        el("path", {
          d: `M ${s * 0.27} ${y + s * 0.52} l ${s * 0.16} ${s * 0.17} l ${s * 0.32} ${-s * 0.36}`,
          fill: "none",
          stroke: d.style === "ios" ? "#ffffff" : t.onPrimary,
          "stroke-width": 2.4,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          class: "ui-tick",
        }),
      );
  };
  let on = !!d.on;
  draw(on);
  lines(c, s + 12, h / 2 - ((d.lines?.length ?? 1) * 21) / 2, d.lines ?? [], 15);
  const flip = () => {
    on = !on;
    draw(on);
  };
  g.addEventListener("click", flip);
  g.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      flip();
    }
  });
  void w;
}

// ------------------------------------------------------------------ motion

const calm = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function animate(
  node: SVGElement,
  from: string,
  to: string,
  ms: number,
  delay = 0,
  opacity = true,
) {
  node.style.transition = "none";
  node.style.transform = from;
  if (opacity) node.style.opacity = "0";
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      node.style.transition = `transform ${ms}ms cubic-bezier(.2,.8,.2,1) ${delay}ms, opacity ${Math.min(ms, 260)}ms ease ${delay}ms`;
      node.style.transform = to;
      if (opacity) node.style.opacity = "1";
    }),
  );
}

function leave(node: SVGElement, to: string, ms: number) {
  node.style.pointerEvents = "none";
  node.style.transition = `transform ${ms}ms cubic-bezier(.4,0,1,1), opacity ${ms}ms ease`;
  requestAnimationFrame(() => {
    node.style.transform = to;
    node.style.opacity = "0";
  });
}

const anim = (g: SVGGElement) => g.querySelector<SVGGElement>(".ui-anim");
const part = (g: SVGGElement) => g.querySelector("[data-part]")?.getAttribute("data-part") ?? "";
const pageOf = (g: SVGGElement) =>
  Number(g.querySelector("[data-page]")?.getAttribute("data-page") ?? 0);
const widthOf = (g: SVGGElement) => {
  const clip = g.querySelector("clipPath rect");
  return Number(clip?.getAttribute("width") ?? 300);
};

function transition(entering: SVGGElement[], leaving: SVGGElement[]): void {
  const done = (g: SVGGElement, ms: number) => setTimeout(() => g.remove(), ms + 40);
  if (calm() || typeof requestAnimationFrame !== "function") {
    for (const g of leaving) g.remove();
    return;
  }
  const from = leaving.length ? pageOf(leaving[0]!) : undefined;
  const to = entering.length ? pageOf(entering[0]!) : undefined;
  if (from !== undefined && to !== undefined && from !== to) {
    // Another page: the old one slides away, the new one comes in from the side.
    const dir = to > from ? 1 : -1;
    for (const g of leaving) {
      const a = anim(g);
      if (a) leave(a, `translate(${-dir * widthOf(g) * 0.3}px, 0px)`, 300);
      done(g, 300);
    }
    for (const g of entering) {
      const a = anim(g);
      if (a) animate(a, `translate(${dir * widthOf(g) * 0.6}px, 0px)`, "translate(0px, 0px)", 420);
    }
    return;
  }
  for (const g of leaving) {
    const a = anim(g);
    const sheet = a?.querySelector<SVGGElement>(".ui-sheet, .ui-toast");
    if (sheet) leave(sheet, "translate(0px, 60px)", 260);
    if (a) leave(a, "translate(0px, 0px)", 260);
    done(g, 260);
  }
  entering.forEach((g, i) => {
    const a = anim(g);
    if (!a) return;
    const kind = part(g);
    const panel = a.querySelector<SVGGElement>(".ui-panel");
    if (kind === "modal" && panel) {
      panel.style.transformBox = "fill-box";
      panel.style.transformOrigin = "center";
      animate(a, "none", "none", 220);
      animate(panel, "scale(0.92)", "scale(1)", 320, 40);
    } else if (kind === "sheet" && panel) {
      animate(a, "none", "none", 220);
      animate(panel, "translate(0px, 220px)", "translate(0px, 0px)", 420, 0, false);
    } else if (kind === "toast" && panel) {
      animate(a, "translate(0px, 24px)", "translate(0px, 0px)", 360);
    } else if (kind === "list") {
      a.querySelectorAll<SVGGElement>(".ui-row").forEach((row, k) =>
        animate(row, "translate(0px, 10px)", "translate(0px, 0px)", 360, 60 * k),
      );
    } else animate(a, "translate(0px, 8px)", "translate(0px, 0px)", 360, Math.min(i, 6) * 50);
  });
}

const CSS = `
.ui-hover{opacity:0;transition:opacity .15s ease;pointer-events:all}
.ui-press{cursor:pointer;transform-box:fill-box;transform-origin:center;transition:transform .12s ease}
.ui-press:hover>.ui-hover{opacity:.06}
.ui-press:active{transform:scale(.97)}
.ui-press:active>.ui-hover{opacity:.12}
.ui-toggle{cursor:pointer}
.ui-knob,.ui-indicator{transition:transform .22s cubic-bezier(.4,0,.2,1)}
.ui-track,.ui-track rect{transition:fill .22s ease}
.ui-toggle:focus-visible,.ui-press:focus-visible{outline:2px solid #4f46e5;outline-offset:2px}
.ui-ripple{transform-box:fill-box;transform-origin:center;animation:ui-ripple .9s ease-out 1}
.ui-skeleton{animation:ui-pulse 1.2s ease-in-out infinite}
@keyframes ui-ripple{from{transform:scale(.3);opacity:.5}to{transform:scale(1)}}
@keyframes ui-pulse{0%,100%{opacity:1}50%{opacity:.45}}
@media (prefers-reduced-motion: reduce){.ui-press,.ui-knob,.ui-indicator,.ui-track,.ui-hover{transition:none}.ui-ripple,.ui-skeleton{animation:none}.ui-press:active{transform:none}}
`;

registerPainter("ui", { paint, transition, css: CSS });

/** For tests: the token table and the list of looks. */
export const UI_LOOKS = Object.keys(UI_TOKENS);
export type { UiItem };
