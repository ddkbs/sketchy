/**
 * Places a screen's widgets: device frame, stacked widgets, a tab bar at the
 * bottom, overlays (modal, sheet, toast) on top and notes in the margin. It
 * decides where everything goes and how text wraps; the viewer's UI painter
 * decides how it looks. All geometry inside a widget is relative to its box.
 */
import {
  FIG_FONT,
  finishFigure,
  textBox,
  wrappedText,
  type Primitive,
} from "../../core/figure-kit.js";
import type { IconData } from "../../scene/laid-out.js";
import { DEVICES, pageKey, tabIcon, type Item, type Screen, type Widget } from "./model.js";

/** What the painter gets for one box. Coordinates are relative to the box. */
export type UiPaint = {
  part: string;
  style: Screen["style"];
  dark: boolean;
  device: Screen["device"];
  page?: number;
  n?: number;
  lines?: string[];
  sub?: string[];
  value?: string;
  placeholder?: boolean;
  icon?: IconData;
  items?: UiItem[];
  accent?: boolean;
  muted?: boolean;
  on?: boolean;
  back?: boolean;
  tap?: { x: number; y: number };
  loading?: boolean;
  /** The panel inside an overlay that covers the screen (dialog, sheet, toast). */
  panel?: Rect;
  /** Where the screen itself sits inside a device frame. */
  screen?: Rect;
  title?: string;
};

export type UiItem = Rect & {
  text: string;
  sub?: string;
  icon?: IconData;
  badge?: string;
  active?: boolean;
  primary?: boolean;
};

type Rect = { x: number; y: number; w: number; h: number };

/** Font sizes the painter uses too; text widths below are estimates for them. */
export const UI_FONT = { header: 24, title: 17, body: 15, text: 14, small: 12, button: 15 };

const LINE = (size: number) => Math.round(size * 1.4);
const NOTE_W = 150;

/** Rough width of UI sans text, a little generous so nothing clips. */
export function uiWidth(text: string, size: number, weight = 400): number {
  let w = 0;
  for (const ch of text) {
    if (/[ilj.,:;'!|]/.test(ch)) w += 0.27;
    else if (ch === " ") w += 0.28;
    else if (/[mwMW@%]/.test(ch)) w += 0.84;
    else if (/[A-Z]/.test(ch)) w += 0.66;
    else if (/[0-9]/.test(ch)) w += 0.57;
    else w += 0.54;
  }
  return w * size * (weight >= 600 ? 1.06 : 1);
}

export function wrap(text: string, size: number, max: number, weight = 400): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && uiWidth(next, size, weight) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

type Out = (Primitive & { order?: number })[];

/** The step state of a screen: "home", "3", "home+tap:2", "on:4", "loading:5". */
export type ScreenState = {
  page: number;
  reveal?: number;
  taps: Map<number, number | undefined>;
  toggles: Map<number, boolean>;
  loading: Set<number>;
};

export function readState(screen: Screen, value: string | undefined): ScreenState {
  const state: ScreenState = { page: 0, taps: new Map(), toggles: new Map(), loading: new Set() };
  for (const token of (value ?? "")
    .split("+")
    .map((t) => t.trim())
    .filter(Boolean)) {
    let m: RegExpMatchArray | null;
    if (/^\d+$/.test(token)) state.reveal = Number(token);
    else if ((m = token.match(/^tap:(\d+)(?:\.(\d+))?$/)))
      state.taps.set(Number(m[1]), m[2] ? Number(m[2]) : undefined);
    else if ((m = token.match(/^(on|off):(\d+)$/))) state.toggles.set(Number(m[2]), m[1] === "on");
    else if ((m = token.match(/^loading:(\d+)$/))) state.loading.add(Number(m[1]));
    else {
      const key = pageKey(token.replace(/^page:/, ""));
      const at = screen.pages.findIndex((p, i) => pageKey(p.name || `${i + 1}`) === key);
      if (at >= 0) state.page = at;
      else if (/^p?\d+$/.test(key))
        state.page = Math.min(screen.pages.length - 1, Number(key.replace("p", "")) - 1);
    }
  }
  return state;
}

/** Problems with a step state, for "Sketchy noticed". */
export function stateIssues(screen: Screen, value: string): string[] {
  const issues: string[] = [];
  for (const token of value
    .split("+")
    .map((t) => t.trim())
    .filter(Boolean)) {
    if (/^(\d+|tap:\d+(\.\d+)?|(on|off):\d+|loading:\d+)$/.test(token)) continue;
    const key = pageKey(token.replace(/^page:/, ""));
    if (!screen.pages.some((p, i) => pageKey(p.name || `${i + 1}`) === key))
      issues.push(
        `"${token}" is no page${screen.pages.length > 1 ? ` (pages: ${screen.pages.map((p, i) => pageKey(p.name || `${i + 1}`)).join(", ")})` : ""}`,
      );
  }
  return issues;
}

export function layoutScreen(
  id: string,
  screen: Screen,
  title: string | undefined,
  stateValues: Record<string, string>,
) {
  const state = readState(screen, stateValues[id]);
  const page = screen.pages[state.page] ?? { name: "", widgets: [] };
  const { device, style, dark } = screen;
  const size = DEVICES[device];
  const W = size.w;
  const mobile = device === "phone" || device === "tablet";
  const icons = screen.iconData ?? {};
  const icon = (name: string | undefined) => (name ? icons[name] : undefined);
  const base = { style, dark, device };
  const top = mobile ? 28 : device === "browser" ? 40 : 34;
  const pad = mobile ? 16 : 32;
  const cw = Math.min(W - pad * 2, device === "desktop" ? 640 : 600);
  const x0 = (W - cw) / 2;
  const gap = 12;

  const out: Out = [];
  const notes: { y: number; text: string; n: number }[] = [];
  const visible = (w: Widget) => state.reveal === undefined || w.n <= state.reveal;
  /** `box` numbers the boxes of a widget drawn as several (cards), so tap:N.k hits one. */
  const put = (w: Widget, rect: Rect, paint: Partial<UiPaint>, box?: number) => {
    const k = state.taps.get(w.n);
    const tapped = state.taps.has(w.n) && (box === undefined || box === (k ?? 1));
    out.push({
      t: "custom",
      painter: "ui",
      ...rect,
      data: {
        ...base,
        page: state.page,
        n: w.n,
        part: w.kind,
        accent: w.accent,
        muted: w.muted,
        ...paint,
        ...(tapped && !paint.tap
          ? { tap: tapPoint(w, rect, paint, box === undefined ? k : undefined) }
          : {}),
        ...(state.loading.has(w.n) ? { loading: true } : {}),
      } satisfies UiPaint,
      key: `${id}[${w.n}]`,
      move: `${id}-${state.page}-${w.n}`,
      order: w.n,
    });
  };

  let y = top;
  let lastMid = top;
  const flow = page.widgets.filter(
    (w) => !["tabbar", "modal", "sheet", "toast", "note"].includes(w.kind),
  );
  const tabbar = page.widgets.find((w) => w.kind === "tabbar");
  for (const w of page.widgets) {
    if (w.kind === "note") {
      if (visible(w)) notes.push({ y: lastMid, text: w.text, n: w.n });
      continue;
    }
    if (!flow.includes(w)) continue;
    const start = y;
    const h = placeFlow(w);
    if (h <= 0) continue;
    lastMid = start + h / 2;
    y += h + gap;
  }
  const contentBottom = y - gap + pad;
  const barH = tabbar ? (mobile ? 62 : 56) : 0;
  const H = Math.max(size.h, Math.ceil(contentBottom + barH + (mobile && !tabbar ? 18 : 0)));
  const screenRect = { x: 0, y: 0, w: W, h: H };

  // The device frame goes first, under everything.
  out.unshift({
    t: "custom",
    painter: "ui",
    ...screenRect,
    data: {
      ...base,
      part: "device",
      page: state.page,
      title: screen.pages[0]?.widgets.find((w) => w.kind === "nav")?.text || title,
    } satisfies UiPaint,
    move: `${id}-device`,
    order: 0,
  });

  if (tabbar && visible(tabbar)) {
    const rect = { x: 0, y: H - barH, w: W, h: barH };
    const n = Math.max(1, tabbar.items.length);
    const slot = W / n;
    put(tabbar, rect, {
      items: tabbar.items.map((it, i) => ({
        ...itemPaint(it, icon(tabIcon(it))),
        x: i * slot,
        y: 0,
        w: slot,
        h: mobile ? 50 : barH,
      })),
    });
    lastMid = H - barH / 2;
    for (const note of page.widgets.filter((w) => w.kind === "note" && w.n === tabbar.n + 1))
      notes.push({ y: lastMid, text: note.text, n: note.n });
  }

  // Overlays cover the screen below the status bar.
  const area = { x: 0, y: mobile ? 0 : top, w: W, h: H - (mobile ? 0 : top) };
  for (const w of page.widgets) {
    if (!visible(w)) continue;
    if (w.kind === "modal") {
      const dw = Math.min(W - 48, 320);
      const titleLines = wrap(w.text, UI_FONT.title, dw - 40, 600);
      const subLines = w.sub ? wrap(w.sub, UI_FONT.text, dw - 40) : [];
      const actions = w.items.length ? w.items : [{ text: "OK" }];
      const stacked =
        actions.length > 2 ||
        actions.some((a) => uiWidth(a.text, UI_FONT.button, 600) > (dw - 52) / 2 - 16);
      const btnH = 40;
      const btnBlock = stacked ? actions.length * (btnH + 8) - 8 : btnH;
      const dh =
        22 +
        titleLines.length * LINE(UI_FONT.title) +
        (subLines.length ? 6 + subLines.length * LINE(UI_FONT.text) : 0) +
        20 +
        btnBlock +
        20;
      const panel = { x: (area.w - dw) / 2, y: (area.h - dh) / 2, w: dw, h: dh };
      const by = dh - 20 - btnBlock;
      const items = actions.map((a, i) => {
        const bw = stacked ? dw - 40 : (dw - 40 - 10) / actions.length;
        return {
          ...itemPaint(a),
          x: stacked ? 20 : 20 + i * (bw + 10),
          y: stacked ? by + i * (btnH + 8) : by,
          w: bw,
          h: btnH,
          primary: i === actions.length - 1,
        };
      });
      put(w, area, { lines: titleLines, sub: subLines, panel, items });
      lastMid = area.y + panel.y + panel.h / 2;
    } else if (w.kind === "sheet") {
      const titleLines = w.text ? wrap(w.text, UI_FONT.title, W - 40, 600) : [];
      const subLines = w.sub ? wrap(w.sub, UI_FONT.text, W - 40) : [];
      const rowH = 48;
      let sy =
        28 +
        titleLines.length * LINE(UI_FONT.title) +
        (subLines.length ? 4 + subLines.length * LINE(UI_FONT.text) : 0) +
        (titleLines.length ? 10 : 0);
      const items = w.items.map((a) => {
        const r = { ...itemPaint(a, icon(a.icon)), x: 8, y: sy, w: W - 16, h: rowH };
        sy += rowH;
        return r;
      });
      const sh = sy + (mobile ? 26 : 16);
      const panel = { x: 0, y: area.h - sh, w: W, h: sh };
      put(w, area, { lines: titleLines, sub: subLines, panel, items });
      lastMid = area.y + panel.y + panel.h / 2;
    } else if (w.kind === "toast") {
      const tw = Math.min(W - 32, 420);
      const action = w.items[0];
      const lines = wrap(
        w.text,
        UI_FONT.text,
        tw - 32 - (action ? uiWidth(action.text, UI_FONT.text, 600) + 16 : 0),
      );
      const th = Math.max(44, 24 + lines.length * LINE(UI_FONT.text));
      const panel = {
        x: (area.w - tw) / 2,
        y: area.h - barH - 16 - th - (mobile && !tabbar ? 12 : 0),
        w: tw,
        h: th,
      };
      put(w, area, {
        lines,
        panel,
        icon: icon(w.icon),
        items: action
          ? [
              {
                ...itemPaint(action),
                x: tw - 16 - uiWidth(action.text, UI_FONT.text, 600),
                y: 0,
                w: uiWidth(action.text, UI_FONT.text, 600),
                h: th,
              },
            ]
          : [],
      });
      lastMid = area.y + panel.y + th / 2;
    } else continue;
    for (const note of page.widgets.filter((n) => n.kind === "note" && n.n === w.n + 1))
      notes.push({ y: lastMid, text: note.text, n: note.n });
  }

  // Every piece knows where the screen is, so a page that slides stays inside it.
  for (const p of out)
    if (p.t === "custom") (p.data as UiPaint).screen = { x: -p.x, y: -p.y, w: W, h: H };

  // Notes in the right margin, each with a dashed pointer to its widget; these stay hand-drawn.
  let noteY = 0;
  const sorted = [...new Map(notes.map((n) => [n.n, n])).values()].sort((a, b) => a.y - b.y);
  for (const note of sorted) {
    const t = textBox(note.text, FIG_FONT.small, NOTE_W);
    const ny = Math.max(noteY, note.y - t.h / 2);
    const mark = { key: `${id}[${note.n}]`, move: `${id}-${state.page}-${note.n}`, order: note.n };
    const text: Primitive[] = [];
    wrappedText(text, W + 34 + NOTE_W / 2, ny, note.text, FIG_FONT.small, NOTE_W, {
      color: "blue",
    });
    for (const p of text) out.push({ ...p, ...mark });
    out.push({
      t: "poly",
      points: [
        [W + 30, ny + Math.min(t.h, 18) / 2],
        [W - 6, note.y],
      ],
      stroke: "blue",
      width: 1.2,
      dashed: true,
      arrow: "end",
      rough: 0.5,
      ...mark,
    });
    noteY = ny + t.h + 10;
  }
  return finishFigure(id, out, title, {});

  /** Places one widget of the main column at `y`; returns its height. */
  function placeFlow(w: Widget): number {
    const show = visible(w);
    const r = (h: number, x = x0, width = cw) => ({ x, y, w: width, h });
    const emit = (rect: Rect, paint: Partial<UiPaint>) => {
      if (show) put(w, rect, paint);
      return rect.h;
    };
    switch (w.kind) {
      case "nav": {
        const h = mobile ? 48 : 56;
        const items = w.items.map((it) => ({ ...itemPaint(it, icon(it.icon)) }));
        // Phones: actions sit right; the web: links right of the brand.
        let rx = W - (mobile ? 12 : 28);
        const placed = [...items].reverse().map((it) => {
          const iw =
            it.icon && !it.text
              ? 32
              : uiWidth(it.text, UI_FONT.body, it.active ? 600 : 400) + (mobile ? 12 : 20);
          rx -= iw;
          return { ...it, x: rx, y: 0, w: iw, h };
        });
        return emit(
          { x: 0, y, w: W, h },
          {
            lines: [w.text],
            back: w.back,
            icon: icon(w.back ? "chevron-left" : w.icon),
            items: placed.reverse(),
          },
        );
      }
      case "header": {
        const size = mobile ? UI_FONT.header : 30;
        const lines = wrap(w.text, size, cw, 700);
        const sub = w.sub ? wrap(w.sub, UI_FONT.body, cw) : [];
        return emit(
          r(
            lines.length * Math.round(size * 1.25) +
              (sub.length ? 4 + sub.length * LINE(UI_FONT.body) : 0) +
              4,
          ),
          { lines, sub },
        );
      }
      case "text": {
        const lines = wrap(w.text, UI_FONT.text, cw);
        return emit(r(lines.length * LINE(UI_FONT.text)), { lines });
      }
      case "input":
      case "search": {
        const label = w.kind === "input" && w.value !== undefined;
        const h = w.kind === "search" ? 40 : 46;
        return emit(r(h + (label ? 20 : 0)), {
          lines: [w.value ?? w.text],
          placeholder: w.value === undefined,
          sub: label ? [w.text] : undefined,
          icon: icon(w.icon),
        });
      }
      case "button": {
        const bw = mobile ? cw : Math.min(cw, uiWidth(w.text, UI_FONT.button, 600) + 48);
        return emit(r(46, x0, bw), { lines: [w.text], icon: icon(w.icon) });
      }
      case "buttons": {
        const n = Math.max(1, w.items.length);
        const widths = w.items.map((it) =>
          mobile ? (cw - 10 * (n - 1)) / n : uiWidth(it.text, UI_FONT.button, 600) + 40,
        );
        const total = widths.reduce((a, b) => a + b, 0) + 10 * (n - 1);
        let bx = mobile ? 0 : cw - total;
        const items = w.items.map((it, i) => {
          const rect = {
            ...itemPaint(it, icon(it.icon)),
            x: bx,
            y: 0,
            w: widths[i]!,
            h: 46,
            primary: i === n - 1,
          };
          bx += widths[i]! + 10;
          return rect;
        });
        return emit(r(46), { items });
      }
      case "image": {
        const h = Math.round(Math.min(cw * (mobile ? 0.56 : 0.42), 260));
        const caption = w.text ? wrap(w.text, UI_FONT.small, cw) : [];
        return emit(r(h + (caption.length ? 6 + caption.length * LINE(UI_FONT.small) : 0)), {
          lines: caption,
          icon: icon(w.icon ?? "image"),
        });
      }
      case "list": {
        const rowH = w.items.some((it) => it.sub) ? 58 : 48;
        const items = w.items.map((it, i) => ({
          ...itemPaint(it, icon(it.icon)),
          x: 0,
          y: i * rowH,
          w: cw,
          h: rowH,
        }));
        return emit(r(Math.max(1, items.length) * rowH), { items, icon: icon("chevron-right") });
      }
      case "card": {
        const inner = cw - 32 - (w.icon ? 54 : 0);
        const lines = wrap(w.text, UI_FONT.body, inner, 600);
        const sub = w.sub ? wrap(w.sub, UI_FONT.text, inner) : [];
        const h = Math.max(
          w.icon ? 72 : 0,
          32 +
            lines.length * LINE(UI_FONT.body) +
            (sub.length ? 4 + sub.length * LINE(UI_FONT.text) : 0),
        );
        return emit(r(h), { lines, sub, icon: icon(w.icon) });
      }
      case "cards": {
        // Side by side on wide screens, stacked on phones; one box per card.
        const n = Math.max(1, w.items.length);
        const across = mobile ? 1 : Math.min(n, 3);
        const cardW = (cw - 12 * (across - 1)) / across;
        // Wide cards put their icon left of the text, narrow ones above it (as the painter does).
        const sized = w.items.map((it) => {
          const left = !!it.icon && cardW > 200;
          const inner = cardW - 32 - (left ? 54 : 0);
          const lines = wrap(it.text, UI_FONT.body, inner, 600);
          const sub = it.sub ? wrap(it.sub, UI_FONT.text, inner) : [];
          const text =
            lines.length * LINE(UI_FONT.body) +
            (sub.length ? 4 + sub.length * LINE(UI_FONT.text) : 0);
          return {
            it,
            lines,
            sub,
            h: left ? Math.max(72, 32 + text) : 32 + (it.icon ? 36 : 0) + text,
          };
        });
        let total = 0;
        for (let row = 0; row * across < n; row++) {
          const chunk = sized.slice(row * across, row * across + across);
          const h = Math.max(...chunk.map((c) => c.h));
          chunk.forEach((c, i) => {
            if (show)
              put(
                w,
                { x: x0 + i * (cardW + 12), y: y + total, w: cardW, h },
                {
                  part: "card",
                  lines: c.lines,
                  sub: c.sub,
                  icon: icon(c.it.icon),
                  accent: c.it.accent || undefined,
                },
                row * across + i + 1,
              );
          });
          total += h + 12;
        }
        return total - 12;
      }
      case "toggle":
      case "checkbox":
      case "radio": {
        const on = state.toggles.get(w.n) ?? w.on ?? false;
        const lines = wrap(w.text, UI_FONT.body, cw - 64);
        return emit(r(Math.max(44, 20 + lines.length * LINE(UI_FONT.body))), {
          lines,
          on,
          sub: w.sub ? [w.sub] : undefined,
        });
      }
      case "tabs": {
        const n = Math.max(1, w.items.length);
        const items = w.items.map((it, i) => ({
          ...itemPaint(it, icon(it.icon)),
          x: (cw / n) * i,
          y: 0,
          w: cw / n,
          h: 40,
        }));
        if (!items.some((it) => it.active) && items[0]) items[0].active = true;
        return emit(r(40), { items });
      }
      case "badge": {
        let bx = 0;
        let by = 0;
        const items = w.items.map((it) => {
          const bw = uiWidth(it.text, UI_FONT.small, 600) + 22 + (it.icon ? 16 : 0);
          if (bx > 0 && bx + bw > cw) {
            bx = 0;
            by += 34;
          }
          const rect = { ...itemPaint(it, icon(it.icon)), x: bx, y: by, w: bw, h: 26 };
          bx += bw + 8;
          return rect;
        });
        return emit(r(by + 26), { items });
      }
      case "avatar": {
        return emit(r(56), {
          lines: [w.text],
          sub: w.sub ? [w.sub] : undefined,
          icon: icon(w.icon),
        });
      }
      case "divider":
        return emit(r(1), {});
      default:
        return 0;
    }
  }
}

function itemPaint(it: Item, icon?: IconData): Omit<UiItem, keyof Rect> {
  return {
    text: it.text,
    ...(it.sub ? { sub: it.sub } : {}),
    ...(icon ? { icon } : {}),
    ...(it.badge ? { badge: it.badge } : {}),
    ...(it.active ? { active: true } : {}),
  };
}

/** Where a tap lands: the widget's middle, or the middle of item k. */
function tapPoint(w: Widget, rect: Rect, paint: Partial<UiPaint>, k: number | undefined) {
  const items = paint.items;
  const target = k !== undefined && items?.[k - 1] ? items[k - 1]! : undefined;
  if (target) {
    const off = paint.panel ?? { x: 0, y: 0 };
    return { x: off.x + target.x + target.w / 2, y: off.y + target.y + target.h / 2 };
  }
  if (paint.panel)
    return { x: paint.panel.x + paint.panel.w / 2, y: paint.panel.y + paint.panel.h / 2 };
  void w;
  return { x: rect.w / 2, y: rect.h / 2 };
}
