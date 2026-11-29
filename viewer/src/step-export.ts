import type { LaidOutScene } from "../../src/scene/laid-out.js";
import { FONT_CSS } from "./fonts.js";
import { toSvgString } from "./export.js";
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
  const rendered = renderScene(scene, FONT_CSS);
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

/** A page with the drawing and its caption; needs no scripts and no network. */
export function pictureHtml(title: string, svg: SVGSVGElement, captionHtml = ""): string {
  const picture = toSvgString(svg).replace(/^<\?xml[^>]*\?>\s*/, "");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</title>
<style>
body { margin: 0; padding: 24px; background: #fffdf7; color: #1d1d1f; font: 20px/1.4 Kalam, "Comic Sans MS", cursive; }
main { max-width: ${svg.getAttribute("width")}px; margin: 0 auto; }
main > svg { display: block; width: 100%; height: auto; }
h1 { margin: 16px 0 4px; font-size: 26px; }
p { margin: 0; }
</style>
</head>
<body>
<main>
${picture}
${captionHtml}
</main>
</body>
</html>
`;
}
