import { settle } from "./clay/volume.js";
/**
 * A drawing made for a dark page has no background on screen. A file has no
 * page behind it, so it gets one.
 */
export function paintPage(svg: Element): void {
  svg.querySelectorAll("[data-paper]").forEach((n) => {
    n.setAttribute("fill", n.getAttribute("data-paper")!);
    n.removeAttribute("data-paper");
  });
}

/** The page color a drawing was made for, if it brings none itself. */
export function pageColor(svg: Element): string | undefined {
  return svg.querySelector("[data-paper]")?.getAttribute("data-paper") ?? undefined;
}

/** Serializes the drawing as a standalone SVG document (fonts included). */
export function toSvgString(svg: SVGSVGElement): string {
  // Pictures still being painted have to be there in the file.
  settle();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll(".dim").forEach((n) => n.classList.remove("dim"));
  clone.querySelectorAll(".layer-overlay > *").forEach((n) => n.remove());
  // The whole drawing, even while a step has the camera zoomed in.
  if (clone.dataset.full) {
    clone.setAttribute("viewBox", clone.dataset.full);
    delete clone.dataset.full;
  }
  // The drawing as such: lines a step lit up get their own ink back.
  clone.querySelectorAll<SVGElement>("[data-ink]").forEach((n) => {
    n.setAttribute("stroke", n.getAttribute("data-ink")!);
    n.removeAttribute("data-ink");
  });
  clone.querySelectorAll<SVGElement>(".lit").forEach((n) => {
    n.classList.remove("lit");
    n.style.filter = "";
  });
  clone
    .querySelectorAll("[data-fit], [data-id], [data-kind], [data-pin], [data-signals], [data-href]")
    .forEach((n) => {
      for (const attr of [
        "data-fit",
        "data-id",
        "data-kind",
        "data-pin",
        "data-signals",
        "data-href",
      ])
        n.removeAttribute(attr);
    });
  clone.removeAttribute("class");
  paintPage(clone);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
}

/** Rasterizes the SVG at `scale`× its natural size; returns base64 PNG data. */
export async function toPngBase64(svg: SVGSVGElement, scale = 2): Promise<string> {
  const source = toSvgString(svg);
  const width = Number(svg.getAttribute("width"));
  const height = Number(svg.getAttribute("height"));
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  const image = new Image();
  image.decoding = "sync";
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Could not rasterize the drawing."));
    image.src = url;
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");
  ctx.scale(scale, scale);
  ctx.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/png").split(",")[1]!;
}

export function slug(text: string | undefined): string {
  const s = (text ?? "sketch")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .slice(0, 60);
  return s || "sketch";
}
