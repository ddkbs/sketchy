/**
 * The screen block: what is on an app or web screen, one widget per line.
 * Claude names the widgets; the layout places them and the viewer's UI
 * painter gives them their look (clean, ios, material, wireframe; light or dark).
 */
import type { IconData } from "../../scene/laid-out.js";

export const DEVICES = {
  phone: { w: 300, h: 600 },
  tablet: { w: 520, h: 680 },
  browser: { w: 720, h: 440 },
  desktop: { w: 820, h: 500 },
} as const;
export type Device = keyof typeof DEVICES;

/** Looks of a screen. The first is the default. */
export const UI_STYLES = ["clean", "ios", "material", "wireframe"] as const;
export type UiStyle = (typeof UI_STYLES)[number];

export const WIDGETS = [
  "nav",
  "header",
  "text",
  "input",
  "search",
  "button",
  "buttons",
  "image",
  "list",
  "card",
  "cards",
  "toggle",
  "checkbox",
  "radio",
  "tabs",
  "tabbar",
  "badge",
  "avatar",
  "divider",
  "modal",
  "sheet",
  "toast",
  "note",
] as const;
export type WidgetKind = (typeof WIDGETS)[number];

/** One entry of a list, tab bar, button row, nav bar or sheet. */
export type Item = {
  text: string;
  sub?: string;
  icon?: string;
  /** A count or short tag at the end: "Inbox (3)". */
  badge?: string;
  /** "*Home": the active tab or link. */
  active?: boolean;
  /** "Pro ~ 19 € !accent": the one card or entry to stand out. */
  accent?: boolean;
};

export type Widget = {
  /** Widget number for steps (w[3], w=3), counted over the whole block. */
  n: number;
  kind: WidgetKind;
  text: string;
  sub?: string;
  value?: string;
  icon?: string;
  items: Item[];
  accent?: boolean;
  muted?: boolean;
  on?: boolean;
  /** A back chevron in a nav bar ("nav < Settings"). */
  back?: boolean;
};

export type Page = { name: string; widgets: Widget[] };

export type Screen = {
  device: Device;
  style: UiStyle;
  dark: boolean;
  pages: Page[];
  /** Old wireframe blocks: their tabs line is the tab bar at the bottom. */
  legacy?: boolean;
  /** Filled in by the scene layout from the icon names below. */
  iconData?: Record<string, IconData>;
  count: number;
};

/** Reads the header arguments: device, style and dark/light in any order. */
export function createScreen(args: string, fail: (why: string) => never, legacy = false): Screen {
  const screen: Screen = { device: "phone", style: "clean", dark: false, pages: [], count: 0 };
  if (legacy) screen.legacy = true;
  for (const word of args.toLowerCase().split(/\s+/).filter(Boolean)) {
    if (word in DEVICES) screen.device = word as Device;
    else if ((UI_STYLES as readonly string[]).includes(word)) screen.style = word as UiStyle;
    else if (word === "dark" || word === "light") screen.dark = word === "dark";
    else
      fail(
        `unknown screen option "${word}"; devices: ${Object.keys(DEVICES).join(", ")}; styles: ${UI_STYLES.join(", ")}; and dark`,
      );
  }
  return screen;
}

const WIDGET = new RegExp(`^(${WIDGETS.join("|")}|page)(?:\\s+(.*))?$`);

/** Reads one widget line; false when the line is no widget. */
export function screenLine(screen: Screen, line: string): boolean {
  const m = line.match(WIDGET);
  if (!m) return false;
  const rest = (m[2] ?? "").trim();
  if (m[1] === "page") {
    if (!rest) return false;
    const last = screen.pages.at(-1);
    if (last && !last.widgets.length && !last.name) last.name = rest;
    else screen.pages.push({ name: rest, widgets: [] });
    return true;
  }
  let kind = m[1] as WidgetKind;
  if (screen.legacy && kind === "tabs") kind = "tabbar";
  const w = parseWidget(kind, rest, ++screen.count);
  if (!screen.pages.length) screen.pages.push({ name: "", widgets: [] });
  screen.pages.at(-1)!.widgets.push(w);
  return true;
}

function parseWidget(kind: WidgetKind, raw: string, n: number): Widget {
  let text = raw;
  const w: Widget = { n, kind, text: "", items: [] };
  const flag = (re: RegExp) => {
    const hit = re.test(text);
    if (hit) text = text.replace(re, "").trim();
    return hit;
  };
  // In card rows, !accent marks the card it follows, not the whole row.
  if (kind !== "cards" && flag(/(?:^|\s)!accent$/)) w.accent = true;
  if (flag(/(?:^|\s)!muted$/)) w.muted = true;
  if (["toggle", "checkbox", "radio"].includes(kind)) {
    if (flag(/(?:^|\s)on$/)) w.on = true;
    else flag(/(?:^|\s)off$/);
  }
  switch (kind) {
    case "list":
      w.items = text
        .split(/\s*,\s*/)
        .filter(Boolean)
        .map((t) => item(t));
      return w;
    case "tabs":
    case "tabbar":
    case "buttons":
    case "badge":
      w.items = text
        .split(/\s*\|\s*/)
        .filter(Boolean)
        .map((t) => item(t));
      return w;
    case "cards":
      w.items = text
        .split(/\s*\|\s*/)
        .filter(Boolean)
        .map((t) => item(t));
      return w;
    case "nav": {
      const [title = "", ...links] = text.split(/\s*\|\s*/);
      let head = title.trim();
      if (/^<\s*/.test(head)) {
        w.back = true;
        head = head.replace(/^<\s*/, "");
      }
      // "@search @more" after the title are actions, like links without words.
      const actions = [...head.matchAll(/@([\w:-]+)/g)];
      w.text = head
        .replace(/@[\w:-]+/g, "")
        .replace(/\s+/g, " ")
        .trim();
      w.items = [
        ...links.filter(Boolean).map((t) => item(t)),
        ...actions.map((a) => ({ text: "", icon: a[1]! })),
      ];
      return w;
    }
    case "modal":
    case "sheet":
    case "toast": {
      const [head = "", ...actions] = text.split(/\s*\|\s*/);
      const [title, sub] = splitSub(head);
      w.text = title;
      if (sub) w.sub = sub;
      w.items = actions.filter(Boolean).map((t) => item(t));
      return w;
    }
    case "input":
    case "search": {
      const icon = text.match(/(?:^|\s)@([\w:-]+)/);
      if (icon) {
        w.icon = icon[1]!;
        text = text.replace(icon[0], " ").trim();
      }
      const eq = text.indexOf(" = ");
      if (eq >= 0) {
        w.value = text.slice(eq + 3).trim();
        text = text.slice(0, eq).trim();
      }
      w.text = text || (kind === "search" ? "Search" : "");
      if (kind === "search") w.icon ??= "search";
      return w;
    }
    default: {
      const one = item(text);
      w.text = one.text;
      if (one.sub) w.sub = one.sub;
      if (one.icon) w.icon = one.icon;
      return w;
    }
  }
}

function splitSub(text: string): [string, string | undefined] {
  const at = text.indexOf("~");
  return at < 0 ? [text.trim(), undefined] : [text.slice(0, at).trim(), text.slice(at + 1).trim()];
}

/** "*@house Home ~ detail (3)" → an item; the icon and count may sit anywhere. */
function item(raw: string): Item {
  const out: Item = { text: "" };
  let rest = raw.trim();
  const accent = /(?:^|\s)!accent(?=\s|$)/;
  if (accent.test(rest)) {
    out.accent = true;
    rest = rest.replace(accent, " ").replace(/\s+/g, " ").trim();
  }
  if (rest.startsWith("*")) {
    out.active = true;
    rest = rest.slice(1).trim();
  }
  const icon = rest.match(/(?:^|\s)@([\w:-]+)/);
  if (icon) {
    out.icon = icon[1]!;
    rest = rest.replace(icon[0], " ").replace(/\s+/g, " ").trim();
  }
  const badge = rest.match(/\s*\(([^()]{1,4})\)$/);
  if (badge) {
    out.badge = badge[1]!;
    rest = rest.slice(0, badge.index).trim();
  }
  const [text, sub] = splitSub(rest);
  out.text = text;
  if (sub) out.sub = sub;
  return out;
}

/** Tab bar icons for common labels, so "tabbar Home | Search" needs no @icons. */
const TAB_ICONS: Record<string, string> = {
  home: "house",
  start: "house",
  search: "search",
  explore: "compass",
  discover: "compass",
  browse: "compass",
  profile: "user",
  account: "user",
  me: "user",
  settings: "settings",
  cart: "shopping-cart",
  basket: "shopping-basket",
  shop: "store",
  store: "store",
  orders: "package",
  messages: "message-circle",
  chat: "message-circle",
  chats: "message-circle",
  inbox: "inbox",
  mail: "mail",
  notifications: "bell",
  alerts: "bell",
  activity: "activity",
  favorites: "heart",
  favourites: "heart",
  likes: "heart",
  saved: "bookmark",
  library: "library",
  music: "music",
  photos: "image",
  calendar: "calendar",
  map: "map",
  maps: "map",
  wallet: "wallet",
  feed: "newspaper",
  news: "newspaper",
  stats: "chart-column",
  dashboard: "layout-dashboard",
  more: "ellipsis",
  menu: "menu",
  add: "plus",
  new: "plus",
  create: "plus",
  camera: "camera",
  friends: "users",
  people: "users",
  contacts: "users",
  files: "folder",
  help: "circle-help",
};

export function tabIcon(item: Item): string {
  return item.icon ?? TAB_ICONS[item.text.toLowerCase()] ?? "circle";
}

/** Every icon the screen draws, for the scene layout to resolve. */
export function screenIcons(screen: Screen): string[] {
  const names = new Set(["chevron-left", "chevron-right", "search", "check", "image", "user"]);
  for (const page of screen.pages)
    for (const w of page.widgets) {
      if (w.icon) names.add(w.icon);
      for (const it of w.items) {
        if (it.icon) names.add(it.icon);
        if (w.kind === "tabbar") names.add(tabIcon(it));
      }
    }
  return [...names];
}

/** Page names as steps write them: "Order details" → "order-details". */
export function pageKey(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, "-");
}
