import { figureSliders } from "../../src/figures/index.js";
import type { LaidOutScene } from "../../src/scene/laid-out.js";
import { createAnnotator, describeMarks, type Annotator, type Tool } from "./annotate.js";
import { fontCssFor } from "./fonts.js";
import { toExcalidraw } from "./excalidraw.js";
import { downloadPanel, type DownloadChoice, type DownloadFormat } from "./download-panel.js";
import { slug, toPngBase64, toSvgString } from "./export.js";
import { fitText, renderScene, type RenderedScene } from "./render.js";
import { pictureHtml, slidesHtml, stackSvgs, stepSvg } from "./step-export.js";
import { applyStep, drawHighlights } from "./steps.js";
import { enableInteraction } from "./interact.js";
import { el, mathLine } from "./draw.js";
import { layoutLabel, splitMath } from "../../src/math/inline.js";
import { fmtValue } from "../../src/packs/data/plot.js";
import { INK } from "./palette.js";
import { mannerOf, themeVars } from "../../src/core/theme.js";

/** What the view needs from its surroundings (the MCP host or a dev page). */
export interface Host {
  openLink(url: string): void;
  /**
   * Opens a source file shown in the drawing. Without it, the editor deep link
   * goes to openLink.
   */
  openFile?(file: { path: string; line?: number; link?: string }): void;
  /**
   * Omitted where files cannot be saved; the export buttons are hidden then.
   * Resolves to false when the user cancelled.
   */
  download?(file: {
    name: string;
    mimeType: string;
    text?: string;
    base64?: string;
  }): Promise<boolean>;
  toggleFullscreen?(): void;
  /**
   * Sends the user's question about their marks to the AI, with the marked-up
   * drawing as a PNG where the host accepts images. Omitted where the view
   * cannot post messages; the send box is hidden then.
   */
  ask?(message: { text: string; image?: string }): Promise<boolean>;
}

export function mountScene(root: HTMLElement, scene: LaidOutScene, host: Host): void {
  root.replaceChildren();
  const frame = div("frame");
  // The controls follow the paper; each frame carries its own theme.
  for (const [name, value] of Object.entries(themeVars(scene.theme)))
    frame.style.setProperty(name, value);
  frame.dataset.theme = scene.theme ?? "paper";
  frame.dataset.manner = mannerOf(scene.theme);
  const canvas = div("canvas");
  const tooltip = div("tooltip");
  tooltip.hidden = true;
  const rendered = renderScene(scene, fontCssFor(scene.theme));
  enableInteraction(rendered);
  rendered.svg.style.maxWidth = `${scene.width}px`;
  // A timeline marked "scroll" stays near full size and scrolls sideways, on phones too.
  const scrolls = (scene.figures ?? []).some((f) => f.spec.kind === "template" && f.spec.scroll);
  if (scrolls) {
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Drawing; scroll sideways with the arrow keys");
  }
  // Wide screens: large scenes scroll sideways rather than shrinking text into illegibility.
  // Phones: fit the whole drawing to the width; a tap opens it fullscreen, where it can be panned.
  // Hosts without fullscreen (inline chat widgets) keep it readable and scroll sideways instead.
  const fit = () => {
    const fullscreen = document.documentElement.classList.contains("fullscreen");
    const narrow = window.innerWidth < 600;
    const phone = fullscreen ? 0.75 : host.toggleFullscreen ? 0 : 0.65;
    const factor = scrolls ? 0.9 : narrow ? phone : 0.62;
    rendered.svg.style.minWidth = factor ? `${Math.round(scene.width * factor)}px` : "0";
    frame.classList.toggle(
      "tap-zoom",
      narrow && !fullscreen && !scrolls && Boolean(host.toggleFullscreen),
    );
  };
  canvas.appendChild(rendered.svg);
  const annotator = createAnnotator(rendered.svg, frame);
  frame.append(toolbar(scene, rendered, host, annotator, frame), canvas);
  frame.appendChild(drawbar(scene, rendered, host, annotator, frame));
  const sliders = sliderPanel(scene, rendered);
  if (sliders) frame.appendChild(sliders.panel);
  if (scene.steps.length)
    frame.appendChild(
      stepper(scene, rendered, () => {
        sliders?.sync();
        scrollToMarks(rendered, canvas);
      }),
    );
  frame.appendChild(tooltip);
  root.appendChild(frame);

  // A wide scene that scrolls sideways fades out at the edge that hides more, so the
  // reader sees there is more to it (overlay scrollbars stay invisible on macOS).
  const edges = () => {
    const rest = canvas.scrollWidth - canvas.clientWidth;
    canvas.classList.toggle("more-left", rest > 1 && canvas.scrollLeft > 1);
    canvas.classList.toggle("more-right", rest > 1 && canvas.scrollLeft < rest - 1);
  };
  canvas.addEventListener("scroll", edges, { passive: true });
  new ResizeObserver(edges).observe(canvas);

  fit();
  window.addEventListener("resize", fit);
  window.addEventListener("sketchy-context", fit);
  void document.fonts.ready.then(() => fitText(rendered.svg));
  wireInteractions(scene, rendered, host, tooltip, frame);
}

function toolbar(
  scene: LaidOutScene,
  rendered: RenderedScene,
  host: Host,
  annotator: Annotator,
  frame: HTMLElement,
): HTMLElement {
  const bar = div("toolbar");
  bar.append(button("✎ Draw", "Draw on the sketch", () => setDrawing(frame, true)));
  const name = slug(scene.title?.lines.join(" "));
  const download = host.download?.bind(host);
  if (download) {
    const save = (choice: DownloadChoice, format: DownloadFormat) =>
      pictureFile(scene, rendered, choice, format).then(download);
    const saveAll = (choices: DownloadChoice[], format: DownloadFormat) =>
      slidesFile(scene, rendered, choices, format).then(download);
    // Every drawing gets the same panel: with steps it also picks slides and one file or many.
    const panel = downloadPanel(
      scene.steps.map((s) => s.title),
      save,
      saveAll,
    );
    frame.appendChild(panel);
    bar.append(
      button(
        "Download",
        scene.steps.length ? "Download the drawing or its steps" : "Download as PNG, SVG or HTML",
        () => {
          panel.hidden = !panel.hidden;
        },
      ),
    );
    bar.append(
      button("Excalidraw", "Download for Excalidraw", async () => {
        await download({
          name: `${name}.excalidraw`,
          mimeType: "application/json",
          text: toExcalidraw(scene, Date.now(), annotator.marks),
        });
      }),
    );
  }
  if (host.toggleFullscreen) {
    bar.append(button("⤢", "Toggle fullscreen", () => host.toggleFullscreen!()));
  }
  return bar;
}

/** A step's title and text as caption HTML; empty for the whole drawing. */
function captionOf(scene: LaidOutScene, choice: DownloadChoice): string {
  const step = choice === undefined ? undefined : scene.steps[choice];
  if (!step) return "";
  const caption = div("caption");
  const head = document.createElement("h1");
  richText(head, step.title, 26);
  caption.appendChild(head);
  if (step.text) {
    const p = document.createElement("p");
    richText(p, step.text, 20);
    caption.appendChild(p);
  }
  return caption.innerHTML;
}

/** The whole drawing, or one step of it, as a file. */
async function pictureFile(
  scene: LaidOutScene,
  rendered: RenderedScene,
  choice: DownloadChoice,
  format: DownloadFormat,
) {
  const step = choice === undefined ? undefined : scene.steps[choice];
  // Drawn afresh, so a zoomed map or folded timeline exports whole.
  const svg = await stepSvg(scene, choice, rendered.svg.querySelector(".layer-annotations"));
  const title = scene.title?.lines.join(" ");
  const stem = step
    ? `${slug(title)}-${String(choice! + 1).padStart(2, "0")}-${slug(step.title)}`
    : slug(title);
  if (format === "png")
    return { name: `${stem}.png`, mimeType: "image/png", base64: await toPngBase64(svg) };
  if (format === "svg")
    return { name: `${stem}.svg`, mimeType: "image/svg+xml", text: toSvgString(svg) };
  return {
    name: `${stem}.html`,
    mimeType: "text/html",
    text: pictureHtml(step?.title ?? title ?? "Sketchy", svg, captionOf(scene, choice)),
  };
}

/** Several slides in one file: a page of slides as HTML, or one tall picture as PNG or SVG. */
async function slidesFile(
  scene: LaidOutScene,
  rendered: RenderedScene,
  choices: DownloadChoice[],
  format: DownloadFormat,
) {
  const marks = rendered.svg.querySelector(".layer-annotations");
  const svgs: SVGSVGElement[] = [];
  for (const choice of choices) svgs.push(await stepSvg(scene, choice, marks));
  const title = scene.title?.lines.join(" ");
  const stem = `${slug(title)}-slides`;
  if (format === "html")
    return {
      name: `${stem}.html`,
      mimeType: "text/html",
      text: slidesHtml(
        title ?? "Sketchy",
        svgs.map((svg, i) => ({ svg, captionHtml: captionOf(scene, choices[i]) })),
      ),
    };
  const stacked = stackSvgs(svgs);
  if (format === "png")
    return { name: `${stem}.png`, mimeType: "image/png", base64: await toPngBase64(stacked) };
  return { name: `${stem}.svg`, mimeType: "image/svg+xml", text: toSvgString(stacked) };
}

function setDrawing(frame: HTMLElement, on: boolean): void {
  frame.classList.toggle("drawing", on);
  frame.querySelector(".tooltip")?.setAttribute("hidden", "");
  if (!on) frame.querySelector<HTMLInputElement>(".note-input")?.blur();
}

const TOOLS: { tool: Tool; label: string; title: string }[] = [
  { tool: "pen", label: "Pen", title: "Red pen" },
  { tool: "marker", label: "Marker", title: "Highlighter" },
  { tool: "text", label: "Text", title: "Write a note: click where it goes" },
  { tool: "eraser", label: "Eraser", title: "Erase marks: click or drag over them" },
];

/** The drawing tools, shown while drawing mode is on. */
function drawbar(
  scene: LaidOutScene,
  rendered: RenderedScene,
  host: Host,
  annotator: Annotator,
  frame: HTMLElement,
): HTMLElement {
  const bar = div("drawbar");
  const tools = div("drawbar-tools");
  const toolButtons = TOOLS.map(({ tool, label, title }) => {
    const b = button(label, title, () => {
      annotator.tool = tool;
      sync();
    });
    b.dataset.tool = tool;
    return b;
  });
  const undo = button("Undo", "Undo (Ctrl+Z)", () => annotator.undo());
  const clear = button("Clear", "Remove all marks", () => annotator.clear());
  const done = button("Done", "Leave drawing mode", () => setDrawing(frame, false));
  tools.append(...toolButtons, undo, clear, done);
  bar.appendChild(tools);

  let input: HTMLInputElement | undefined;
  let send: HTMLButtonElement | undefined;
  if (host.ask) {
    const form = document.createElement("form");
    form.className = "drawbar-ask";
    input = document.createElement("input");
    input.placeholder = "Ask about your marks…";
    input.addEventListener("keydown", (e) => e.stopPropagation());
    send = document.createElement("button");
    send.type = "submit";
    send.textContent = "Send to AI";
    form.append(input, send);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void ask();
    });
    bar.appendChild(form);
  }

  async function ask(): Promise<void> {
    if (!host.ask || !input || !send) return;
    const title = scene.title?.lines.join(" ");
    const summary = describeMarks(scene, annotator.marks);
    const question = input.value.trim() || "Look at what I marked and explain it.";
    const text = [
      `I marked up the Sketchy drawing${title ? ` "${title}"` : ""}.`,
      summary,
      question,
    ]
      .filter(Boolean)
      .join("\n");
    send.disabled = true;
    const image = await toPngBase64(rendered.svg, 1).catch(() => undefined);
    const sent = await host.ask({ text, image });
    send.disabled = false;
    if (sent) {
      input.value = "";
      setDrawing(frame, false);
    }
  }

  function sync(): void {
    for (const b of toolButtons)
      b.setAttribute("aria-pressed", String(b.dataset.tool === annotator.tool));
    frame.dataset.tool = annotator.tool;
    const empty = annotator.marks.length === 0;
    undo.disabled = empty;
    clear.disabled = empty;
    if (send) send.disabled = empty && !input?.value.trim();
  }
  annotator.onChange = sync;
  input?.addEventListener("input", sync);
  document.addEventListener("keydown", (e) => {
    if (!frame.classList.contains("drawing")) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      annotator.undo();
    }
    if (e.key === "Escape") setDrawing(frame, false);
  });
  sync();
  return bar;
}

/**
 * Range inputs for every plot slider. Dragging redraws the plot live; a step
 * that sets a slider moves the input with it.
 */
function sliderPanel(
  scene: LaidOutScene,
  rendered: RenderedScene,
): { panel: HTMLElement; sync: () => void } | undefined {
  const rows: { sync: () => void; el: HTMLElement }[] = [];
  for (const view of rendered.figures.values()) {
    for (const s of figureSliders(view.fig)) {
      if (s.hidden) continue;
      const row = div("slider");
      const name = document.createElement("span");
      name.className = "slider-name";
      name.textContent = s.name;
      const input = document.createElement("input");
      input.type = "range";
      input.min = String(s.min);
      input.max = String(s.max);
      input.step = String(s.step ?? (s.max - s.min) / 200);
      const value = document.createElement("span");
      value.className = "slider-value";
      const sync = () => {
        const v = view.env()[s.name] ?? s.value;
        input.value = String(v);
        value.textContent = fmtValue(v);
      };
      input.oninput = () => {
        view.setLive(s.name, Number(input.value));
        // The red circles follow what the slider moves.
        if (rendered.step !== undefined) drawHighlights(scene, rendered, rendered.step);
        value.textContent = fmtValue(Number(input.value));
      };
      sync();
      row.append(name, input, value);
      rows.push({ sync, el: row });
    }
  }
  if (!rows.length) return undefined;
  const panel = div("sliders");
  panel.append(...rows.map((r) => r.el));
  return { panel, sync: () => rows.forEach((r) => r.sync()) };
}

/** Text with $math$ as HTML: formulas become small inline SVGs. */
function richText(parent: HTMLElement, content: string, size: number): void {
  for (const part of splitMath(content)) {
    if (!part.math) {
      parent.append(part.text);
      continue;
    }
    const tex = `$${part.text}$`;
    const { width, asc, desc } = layoutLabel(tex, size);
    const w = Math.ceil(width + 2);
    const h = Math.ceil(asc + desc + 2);
    const svg = el("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}`, class: "inline-math" });
    svg.style.verticalAlign = `${-Math.round(desc)}px`;
    svg.appendChild(
      mathLine({ x: 1, baseline: asc + 1, text: tex, size, color: INK, anchor: "start" }),
    );
    parent.appendChild(svg);
  }
}

function stepper(
  scene: LaidOutScene,
  rendered: RenderedScene,
  onChange: () => void = () => {},
): HTMLElement {
  const panel = div("stepper");
  const prev = button("‹", "Previous step", () => go(-1));
  const next = button("›", "Next step", () => go(1));
  const body = div("step-body");
  const dots = div("step-dots");
  panel.append(prev, body, next);
  panel.appendChild(dots);
  let index: number | undefined;

  let first = true;
  const show = () => {
    applyStep(scene, rendered, index, !first);
    first = false;
    onChange();
    prev.disabled = index === undefined;
    next.disabled = index === scene.steps.length - 1;
    body.replaceChildren();
    if (index === undefined) {
      const start = document.createElement("button");
      start.className = "start";
      start.textContent = `Walk through ${scene.steps.length} steps  ›`;
      start.onclick = () => go(1);
      body.appendChild(start);
    } else {
      const step = scene.steps[index]!;
      const head = document.createElement("div");
      head.className = "step-title";
      head.innerHTML = `<span class="step-count">${index + 1}/${scene.steps.length}</span>`;
      richText(head, step.title, 16);
      body.appendChild(head);
      if (step.text) {
        const p = document.createElement("p");
        richText(p, step.text, 15);
        body.appendChild(p);
      }
    }
    dots.replaceChildren(
      ...scene.steps.map((_, i) => {
        const dot = document.createElement("button");
        dot.className = `dot${i === index ? " on" : ""}`;
        dot.title = scene.steps[i]!.title;
        dot.onclick = () => {
          index = i;
          show();
        };
        return dot;
      }),
    );
  };
  const go = (delta: number) => {
    const target = (index ?? -1) + delta;
    index = target < 0 ? undefined : Math.min(target, scene.steps.length - 1);
    show();
  };
  document.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement) return;
    // A focused scrolling canvas uses the arrows to scroll.
    if (e.target instanceof HTMLElement && e.target.classList.contains("canvas")) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "Escape") {
      index = undefined;
      show();
    }
  });
  show();
  return panel;
}

function wireInteractions(
  scene: LaidOutScene,
  rendered: RenderedScene,
  host: Host,
  tooltip: HTMLElement,
  frame: HTMLElement,
): void {
  const nodes = new Map(scene.nodes.map((n) => [n.id, n]));
  const groups = new Map(scene.groups.map((g) => [g.id, g]));
  const wires = new Map(scene.wires.map((w) => [w.id, w]));
  const svg = rendered.svg;

  const show = (html: string, event: MouseEvent) => {
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    const box = frame.getBoundingClientRect();
    const x = Math.min(event.clientX - box.left + 14, box.width - tooltip.offsetWidth - 8);
    tooltip.style.left = `${Math.max(8, x)}px`;
    tooltip.style.top = `${event.clientY - box.top + 16}px`;
  };
  const hide = () => (tooltip.hidden = true);

  svg.addEventListener("mousemove", (event) => {
    if (frame.classList.contains("drawing")) return;
    const target = event.target as Element;
    const pin = target.closest(".pin");
    if (pin) {
      const signals = pin.getAttribute("data-signals");
      return show(
        `<b>${esc(pin.getAttribute("data-pin") ?? "")}</b>${signals ? `<br>${esc(signals)}` : ""}`,
        event,
      );
    }
    const tip = target.closest("[data-tip]")?.getAttribute("data-tip");
    if (tip) return show(esc(tip), event);
    const g = target.closest<SVGGElement>(".element");
    const id = g?.getAttribute("data-id") ?? "";
    const node = nodes.get(id);
    if (node && (node.description || node.file)) {
      return show(
        `<b>${esc(node.label)}</b>` +
          (node.description ? `<br>${esc(node.description)}` : "") +
          (node.file
            ? `<div class="file">${esc(shortPath(node.file))}${node.line ? `:${node.line}` : ""}<br><i>click to open</i></div>`
            : ""),
        event,
      );
    }
    const group = groups.get(id);
    if (group?.description)
      return show(`<b>${esc(group.label)}</b><br>${esc(group.description)}`, event);
    const wire = wires.get(id);
    if (wire) {
      return show(
        `${esc(wire.from.part)}.${esc(wire.from.pin)} → ${esc(wire.to.part)}.${esc(wire.to.pin)}${wire.label ? `<br>${esc(wire.label)}` : ""}`,
        event,
      );
    }
    hide();
  });
  svg.addEventListener("mouseleave", hide);
  svg.addEventListener("click", (event) => {
    if (frame.classList.contains("drawing")) return;
    const target = event.target as Element;
    const credit = target.closest(".attribution");
    if (credit) return host.openLink(credit.getAttribute("data-href") ?? "");
    const id = target.closest(".element")?.getAttribute("data-id");
    const node = id ? nodes.get(id) : undefined;
    // Maps and timeline entries answer taps themselves.
    const live = target.closest(".map-figure, .tl-item");
    if (frame.classList.contains("tap-zoom") && !live && !node?.link && !node?.file)
      return host.toggleFullscreen?.();
    if (node?.file && host.openFile)
      return host.openFile({ path: node.file, line: node.line, link: node.link });
    if (node?.link) host.openLink(node.link);
  });
}

/** When the drawing is wider than its frame, a step brings its marks into view. */
function scrollToMarks(rendered: RenderedScene, canvas: HTMLElement): void {
  if (canvas.scrollWidth <= canvas.clientWidth + 2) return;
  const marks = [...rendered.overlay.children];
  if (!marks.length) return;
  const box = canvas.getBoundingClientRect();
  let [left, right] = [Infinity, -Infinity];
  for (const m of marks) {
    const r = m.getBoundingClientRect();
    left = Math.min(left, r.left);
    right = Math.max(right, r.right);
  }
  const centre = (left + right) / 2 - box.left + canvas.scrollLeft;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  canvas.scrollTo({ left: centre - canvas.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
}

function shortPath(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts.length > 3 ? `…/${parts.slice(-3).join("/")}` : path;
}

function div(className: string): HTMLDivElement {
  const d = document.createElement("div");
  d.className = className;
  return d;
}

function button(label: string, title: string, onClick: () => unknown): HTMLButtonElement {
  const b = document.createElement("button");
  b.textContent = label;
  b.title = title;
  b.setAttribute("aria-label", title);
  b.onclick = () => void onClick();
  return b;
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
