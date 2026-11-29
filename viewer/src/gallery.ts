import type { LaidOutScene } from "../../src/scene/laid-out.js";
import { mountScene } from "./scene-view.js";
import "./styles.css";

// Development page: every pack example and showcase scene, laid out by `npm run gallery:data`.
type Item = {
  title: string;
  source: string;
  scene?: LaidOutScene;
  error?: string;
  issues: string[];
};
type Section = {
  name: string;
  title: string;
  summary: string;
  blocks: { name: string; syntax: string; summary: string }[];
  items: Item[];
};

const THEMES = ["scene", "paper", "whiteboard", "blueprint", "chalk"] as const;
// The saved single-file gallery carries its data; the dev page fetches it.
const embedded = (globalThis as { __GALLERY__?: Section[] }).__GALLERY__;
const sections = embedded ?? ((await (await fetch("/gallery.json")).json()) as Section[]);
const bar = document.getElementById("bar")!;
const root = document.getElementById("app")!;
let theme = new URLSearchParams(location.search).get("theme") ?? "scene";

const host = {
  openLink: (url: string) => console.log("open", url),
  download: async (file: { name: string }) => {
    console.log("download", file.name);
    return true;
  },
  ask: async (message: { text: string }) => {
    console.log("ask", message.text);
    return true;
  },
};

/** Builds an element with optional class and text. */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Mounted drawings, so a theme switch can redraw them. */
const mounted = new Map<HTMLElement, Item>();

function mount(target: HTMLElement, item: Item): void {
  if (!item.scene) return;
  const scene = theme === "scene" ? item.scene : { ...item.scene, theme };
  try {
    mountScene(target, scene, host);
    mounted.set(target, item);
  } catch (error) {
    target.replaceChildren(el("div", "problem", `Could not draw: ${String(error)}`));
  }
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const target = entry.target as HTMLElement;
      observer.unobserve(target);
      mount(target, pending.get(target)!);
    }
  },
  { rootMargin: "400px 0px" },
);
const pending = new Map<HTMLElement, Item>();

let count = 0;
let failures = 0;
for (const section of sections) {
  const box = el("section");
  box.id = section.name;
  box.appendChild(el("h2", undefined, section.title));
  box.appendChild(el("p", "summary", section.summary));
  if (section.blocks.length) {
    const list = el("details", "blocks");
    list.appendChild(el("summary", undefined, `${section.blocks.length} blocks`));
    const ul = el("ul");
    for (const block of section.blocks) {
      const li = el("li");
      li.append(el("code", undefined, block.syntax), ` ${block.summary}`);
      ul.appendChild(li);
    }
    list.appendChild(ul);
    box.appendChild(list);
  }
  for (const item of section.items) {
    count++;
    const card = el("div", "card");
    card.appendChild(el("h3", undefined, item.title));
    const drawing = el("div", "drawing");
    card.appendChild(drawing);
    if (item.scene) {
      pending.set(drawing, item);
      observer.observe(drawing);
    }
    const source = el("details");
    source.appendChild(el("summary", undefined, "Scene source"));
    source.appendChild(el("pre", undefined, item.source));
    card.appendChild(source);
    const problems = item.error ? [`Error: ${item.error}`] : item.issues;
    if (item.error) failures++;
    if (problems.length) card.appendChild(el("div", "problem", problems.join("\n")));
    box.appendChild(card);
  }
  root.appendChild(box);
}

// Top bar: section links, theme switcher and the item count.
for (const section of sections) {
  const link = el("a", undefined, section.title);
  link.href = `#${section.name}`;
  bar.appendChild(link);
}
bar.appendChild(el("span", "spacer"));
const label = el("label", undefined, "Theme ");
const select = el("select");
for (const name of THEMES) select.add(new Option(name === "scene" ? "as written" : name, name));
select.value = theme;
select.onchange = () => {
  theme = select.value;
  for (const [target, item] of mounted) mount(target, item);
};
label.appendChild(select);
bar.appendChild(label);
bar.appendChild(
  el("span", undefined, `${count} items${failures ? `, ${failures} with errors` : ""}`),
);
