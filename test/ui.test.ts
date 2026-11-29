import { describe, expect, it } from "vitest";
import { parseCompact } from "../src/scene/compact.js";
import { layoutScreen, readState, stateIssues, type UiPaint } from "../src/packs/ui/layout.js";
import { createScreen, screenIcons, screenLine, type Screen } from "../src/packs/ui/model.js";
import { figureIssues } from "../src/figures/index.js";
import { UI_TOKENS } from "../viewer/src/ui-paint.js";

const fail = (why: string): never => {
  throw new Error(why);
};

function screen(header: string, body: string): Screen {
  const s = createScreen(header, fail);
  for (const line of body.trim().split("\n")) expect(screenLine(s, line.trim()), line).toBe(true);
  return s;
}

const customs = (s: Screen, state: Record<string, string> = {}) =>
  layoutScreen("s", s, undefined, state).prims.filter((p) => p.t === "custom") as Extract<
    ReturnType<typeof layoutScreen>["prims"][number],
    { t: "custom" }
  >[];
const parts = (s: Screen, state?: Record<string, string>) =>
  customs(s, state).map((p) => (p.data as UiPaint).part);

describe("screen blocks", () => {
  it("reads device, style and dark in any order", () => {
    expect(createScreen("ios dark phone", fail)).toMatchObject({
      device: "phone",
      style: "ios",
      dark: true,
    });
    expect(createScreen("", fail)).toMatchObject({ device: "phone", style: "clean", dark: false });
    expect(() => createScreen("phone neon", fail)).toThrow(
      /styles: clean, ios, material, wireframe/,
    );
  });

  it("parses items with icons, counts, details and the active one", () => {
    const s = screen("phone", "list @mail Inbox ~ New mail (3), Sent\ntabbar *Home | Search (2)");
    const [list, bar] = s.pages[0]!.widgets;
    expect(list!.items[0]).toEqual({ text: "Inbox", sub: "New mail", icon: "mail", badge: "3" });
    expect(bar!.items).toEqual([
      { text: "Home", active: true },
      { text: "Search", badge: "2" },
    ]);
  });

  it("reads nav bars with a back arrow, links and actions", () => {
    const [nav] = screen("phone", "nav < Settings @search @more").pages[0]!.widgets;
    expect(nav).toMatchObject({ text: "Settings", back: true });
    expect(nav!.items.map((i) => i.icon)).toEqual(["search", "more"]);
    const [web] = screen("browser", "nav Acme | *Pricing | Sign in").pages[0]!.widgets;
    expect(web!.items.map((i) => i.text)).toEqual(["Pricing", "Sign in"]);
  });

  it("reads overlays with their actions", () => {
    const [modal] = screen("phone", "modal Delete? ~ It goes to the trash. | Cancel | Delete")
      .pages[0]!.widgets;
    expect(modal).toMatchObject({ text: "Delete?", sub: "It goes to the trash." });
    expect(modal!.items.map((i) => i.text)).toEqual(["Cancel", "Delete"]);
  });

  it("splits pages and numbers widgets over the whole block", () => {
    const s = screen("phone", "header One\npage Detail\nheader Two\nbutton Go");
    expect(s.pages.map((p) => p.name)).toEqual(["", "Detail"]);
    expect(s.pages[1]!.widgets.map((w) => w.n)).toEqual([2, 3]);
  });

  it("keeps old wireframe blocks working, tabs as the tab bar", () => {
    const scene = parseCompact("wireframe w phone\nnav Acme\ntabs *Home | Search");
    const spec = scene.figures[0]!.spec as { kind: "pack"; data: Screen };
    expect(spec.data.style).toBe("clean");
    expect(spec.data.pages[0]!.widgets[1]!.kind).toBe("tabbar");
  });

  it("leaves nodes called screen alone", () => {
    expect(parseCompact("screen Screen").nodes[0]).toMatchObject({ id: "screen", label: "Screen" });
    expect(parseCompact("screen Login screen").figures).toHaveLength(0);
  });

  it("names the icons the layout must resolve", () => {
    const names = screenIcons(screen("phone", "tabbar Home | Profile\ncard Hi @star"));
    expect(names).toEqual(expect.arrayContaining(["house", "user", "star", "chevron-right"]));
  });
});

describe("screen layout", () => {
  const s = screen(
    "phone ios",
    `nav Mail
list Ada, Grace
toggle Wi-Fi
tabbar *Inbox | Settings
page Detail
header Ada
button Delete
modal Delete? | Cancel | Delete`,
  );

  it("draws the device first and puts the tab bar at the bottom", () => {
    const all = customs(s);
    expect((all[0]!.data as UiPaint).part).toBe("device");
    const bar = all.find((p) => (p.data as UiPaint).part === "tabbar")!;
    expect(bar.y + bar.h).toBeCloseTo(all[0]!.y + all[0]!.h, 0);
  });

  it("gives every piece the screen rectangle for clipping", () => {
    for (const p of customs(s).slice(1)) {
      const d = p.data as UiPaint;
      expect(d.screen!.w).toBe(300);
      expect(p.x + d.screen!.x).toBeCloseTo(customs(s)[0]!.x, 5);
    }
  });

  it("follows the step state: pages, reveal, taps, toggles and loading", () => {
    expect(parts(s)).toEqual(["device", "nav", "list", "toggle", "tabbar"]);
    expect(parts(s, { s: "detail" })).toEqual(["device", "header", "button", "modal"]);
    expect(parts(s, { s: "detail+6" })).toEqual(["device", "header", "button"]);
    const tapped = customs(s, { s: "tap:2.2+on:3+loading:2" });
    const list = tapped.find((p) => (p.data as UiPaint).part === "list")!.data as UiPaint;
    expect(list.tap).toEqual({ x: list.items![1]!.x + list.items![1]!.w / 2, y: 48 + 24 });
    expect(list.loading).toBe(true);
    expect((tapped.find((p) => (p.data as UiPaint).part === "toggle")!.data as UiPaint).on).toBe(
      true,
    );
  });

  it("reads and checks states", () => {
    expect(readState(s, "detail+3").page).toBe(1);
    expect(stateIssues(s, "detial")).toEqual([
      expect.stringMatching(/"detial" is no page.*detail/),
    ]);
    expect(stateIssues(s, "2+tap:1.1+off:3")).toEqual([]);
  });

  it("marks one card with !accent", () => {
    const row = screen("browser material", "cards Free ~ 0 € | Pro ~ 19 € !accent | Team ~ 49 €");
    expect(row.pages[0]!.widgets[0]!.items.map((it) => [it.sub, it.accent])).toEqual([
      ["0 €", undefined],
      ["19 €", true],
      ["49 €", undefined],
    ]);
    const cards = (state?: Record<string, string>) =>
      customs(row, state)
        .filter((p) => (p.data as UiPaint).part === "card")
        .map((p) => p.data as UiPaint);
    expect(cards().map((d) => d.accent ?? false)).toEqual([false, true, false]);
    expect(cards().flatMap((d) => d.sub)).not.toContain("19 € !accent");
  });

  it("taps only the card a step names", () => {
    const row = screen("browser material", "cards Free ~ 0 € | Pro ~ 19 € !accent | Team ~ 49 €");
    const cards = (state?: Record<string, string>) =>
      customs(row, state)
        .filter((p) => (p.data as UiPaint).part === "card")
        .map((p) => p.data as UiPaint);
    expect(cards({ s: "tap:1.2" }).map((d) => !!d.tap)).toEqual([false, true, false]);
    expect(cards({ s: "tap:1" }).map((d) => !!d.tap)).toEqual([true, false, false]);
  });

  it("reports a step that names no page", () => {
    const scene = parseCompact(
      "screen a phone\nheader Hi\npage Two\nheader There\nstep One | a=tow",
    );
    expect(figureIssues(scene.figures, scene.steps)).toEqual([
      expect.stringMatching(/a: "tow" is no page.*in step 1/),
    ]);
  });
});

describe("ui looks", () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi! + 0.05) / (lo! + 0.05);
  };

  it.each(Object.keys(UI_TOKENS))("%s reaches WCAG AA for its text", (name) => {
    const t = UI_TOKENS[name]!;
    for (const [fg, bg] of [
      [t.text, t.bg],
      [t.sub, t.bg],
      [t.sub, t.surface],
      [t.sub, t.fill],
      [t.onPrimary, t.primary],
      [t.primary, t.surface],
      [t.onInverse, t.inverse],
    ] as const)
      expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
});
