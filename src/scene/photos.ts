import type { DrawSpec, PhotoData } from "../figures/types.js";
import { SceneError } from "./builder.js";
import type { SketchInput } from "./fill.js";

/** Turns a photo source (file path, URL, find_image id) into embeddable data. */
export type PhotoLoader = (source: string) => Promise<PhotoData>;

/**
 * Loads the photos of draw blocks before layout. The loader is passed in, so
 * the drawing core never touches files or the network itself. A photo without
 * a box fills its canvas, and the canvas takes the photo's shape.
 */
export async function resolvePhotos(input: SketchInput, load?: PhotoLoader): Promise<void> {
  const cache = new Map<string, Promise<PhotoData>>();
  for (const figure of input.figures ?? []) {
    if (figure.spec.kind !== "draw") continue;
    const spec: DrawSpec = figure.spec;
    for (const shape of spec.shapes) {
      const geo = shape.geo;
      if (geo.g !== "photo") continue;
      if (!geo.data) {
        if (!load) throw new SceneError("Photos in drawings are not available here.");
        let pending = cache.get(geo.source);
        if (!pending) cache.set(geo.source, (pending = load(geo.source)));
        try {
          geo.data = await pending;
        } catch (error) {
          const why = error instanceof Error ? error.message : String(error);
          throw new SceneError(`Drawing "${figure.id}": photo ${geo.source}: ${why}`);
        }
      }
      if (!geo.box) {
        spec.height = Math.round((spec.width * geo.data.height * 10) / geo.data.width) / 10;
        geo.box = { x: "0", y: "0", w: String(spec.width), h: String(spec.height) };
      }
    }
  }
}

/** The canvas sizes photos gave their drawings, for the reply to Claude. */
export function photoCanvases(input: SketchInput): string[] {
  return (input.figures ?? []).flatMap((f) =>
    f.spec.kind === "draw" && f.spec.shapes.some((s) => s.geo.g === "photo")
      ? [`${f.id} ${f.spec.width}x${f.spec.height}`]
      : [],
  );
}
