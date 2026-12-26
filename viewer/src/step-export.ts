import type { LaidOutScene } from "../../src/scene/laid-out.js";
import { fontCssFor } from "./fonts.js";
import { pageColor, toSvgString } from "./export.js";
import { fitText, renderScene, type RenderedScene } from "./render.js";
import { applyStep } from "./steps.js";

/** How faint the viewer's stylesheet shows what a step is not about. */
const DIM_OPACITY = "0.14";

/**
 * Shows one step and writes its look into the SVG itself. The viewer dims
 * through its stylesheet, which an exported file does not have.
 */
export function freezeStep(scene: LaidOutScene, rendered: RenderedScene, index: number): void {
  applyStep(scene, rendered, index);
  for (const g of rendered.elements.values()) {
    if (!g.classList.contains("dim")) continue;
    g.classList.remove("dim");
    g.setAttribute("opacity", DIM_OPACITY);
  }
  // A zoomed step exports as zoomed: the camera's view is part of the picture.
  delete rendered.svg.dataset.full;
  // A step's glow is part of its picture too, so the export keeps the lit ink.
  rendered.svg.querySelectorAll("[data-ink]").forEach((n) => n.removeAttribute("data-ink"));
  rendered.svg.querySelectorAll(".lit").forEach((n) => n.classList.remove("lit"));
  // Exports drop the live overlay; here the marks are part of the picture.
  rendered.overlay.setAttribute("class", "layer-marks");
}

/**
 * Draws one step (or, without an index, the whole drawing) off screen, so
 * the visible drawing stays where it is.
 * `annotations` are the reader's own marks, copied on top.
 */
export async function stepSvg(
  scene: LaidOutScene,
  index: number | undefined,
  annotations?: Element | null,
): Promise<SVGSVGElement> {
  const rendered = renderScene(scene, fontCssFor(scene.theme));
  const stage = document.createElement("div");
  stage.style.cssText = "position:absolute;left:-99999px;top:0;visibility:hidden";
  stage.appendChild(rendered.svg);
  document.body.appendChild(stage);
  try {
    await document.fonts.ready;
    if (index !== undefined) freezeStep(scene, rendered, index);
    fitText(rendered.svg);
    if (annotations) rendered.svg.appendChild(annotations.cloneNode(true));
  } finally {
    stage.remove();
  }
  return rendered.svg;
}

/** The page around exported drawings; the picture is full width and each slide can print alone. */
function page(title: string, width: number, body: string, dark?: string): string {
  // Pictures made for a dark page sit on one.
  const night = dark
    ? `\nbody { background: ${dark}; color: #f2f2f5; font: 16px/1.5 Geist, system-ui, sans-serif; }\nsection + section { border-top: 1px solid #ffffff17; }`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</title>
<style>
body { margin: 0; padding: 24px; background: #fffdf7; color: #1d1d1f; font: 20px/1.4 Kalam, "Comic Sans MS", cursive; }
main { max-width: ${width}px; margin: 0 auto; }
main svg { display: block; width: 100%; height: auto; }
section + section { margin-top: 56px; padding-top: 40px; border-top: 1.5px dashed #c9c4b8; }
h1 { margin: 16px 0 4px; font-size: 26px; }
p { margin: 0; }
@media print { section { break-after: page; } section + section { margin: 0; padding: 0; border: 0; } }${night}
</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}

const inline = (svg: SVGSVGElement) => toSvgString(svg).replace(/^<\?xml[^>]*\?>\s*/, "");

/** A page with the drawing and its caption; needs no scripts and no network. */
export function pictureHtml(title: string, svg: SVGSVGElement, captionHtml = ""): string {
  const width = Number(svg.getAttribute("width"));
  return page(title, width, `${inline(svg)}\n${captionHtml}`, pageColor(svg));
}

/** One page with several slides, each a drawing and its caption, one below the other. */
export function slidesHtml(
  title: string,
  slides: { svg: SVGSVGElement; captionHtml?: string }[],
): string {
  const width = Math.max(...slides.map((s) => Number(s.svg.getAttribute("width"))));
  const body = slides
    .map((s) => `<section>\n${inline(s.svg)}\n${s.captionHtml ?? ""}\n</section>`)
    .join("\n");
  return page(title, width, body, pageColor(slides[0]!.svg));
}

/** Space between stacked slides, in drawing units. */
const STACK_GAP = 48;

/**
 * Puts several drawings into one SVG, one below the other and centred, for a
 * single PNG or SVG file with every picked slide.
 */
export function stackSvgs(svgs: SVGSVGElement[]): SVGSVGElement {
  const NS = "http://www.w3.org/2000/svg";
  const parts = svgs.map((svg) => {
    const doc = new DOMParser().parseFromString(inline(svg), "image/svg+xml");
    return document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
  });
  const sizes = parts.map((p) => [
    Number(p.getAttribute("width")),
    Number(p.getAttribute("height")),
  ]);
  const width = Math.max(...sizes.map(([w]) => w!));
  const height = sizes.reduce((sum, [, h]) => sum + h!, 0) + STACK_GAP * (parts.length - 1);
  const out = document.createElementNS(NS, "svg");
  out.setAttribute("xmlns", NS);
  out.setAttribute("width", String(width));
  out.setAttribute("height", String(height));
  out.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const paper = document.createElementNS(NS, "rect");
  paper.setAttribute("width", "100%");
  paper.setAttribute("height", "100%");
  paper.setAttribute("fill", pageColor(svgs[0]!) ?? "#fffdf7");
  out.appendChild(paper);
  let y = 0;
  parts.forEach((part, i) => {
    const [w, h] = sizes[i]!;
    part.setAttribute("x", String((width - w!) / 2));
    part.setAttribute("y", String(y));
    out.appendChild(part);
    y += h! + STACK_GAP;
  });
  return out;
}
