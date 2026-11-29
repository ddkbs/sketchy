import type { Primitive } from "../../src/figures/types.js";
import type { Pen } from "./draw.js";

export type CustomPrimitive = Extract<Primitive, { t: "custom" }>;

/**
 * Painters fill the boxes packs lay out as `custom` primitives (UI screens).
 * The look of such a pack lives here, in the viewer, never in its layout.
 */
export type Painter = {
  paint(g: SVGGElement, p: CustomPrimitive, pen: Pen, seed: string): void;
  /**
   * Animates a repaint: groups that appeared and groups that are going. The
   * painter removes the leaving ones itself. Without it, new groups fade in.
   */
  transition?(entering: SVGGElement[], leaving: SVGGElement[], root: SVGGElement): void;
  /** CSS for hover, press and transitions; goes into every drawing that uses the painter. */
  css?: string;
};

const painters = new Map<string, Painter>();

export function registerPainter(name: string, painter: Painter): void {
  painters.set(name, painter);
}

export function painter(name: string): Painter | undefined {
  return painters.get(name);
}

/** CSS of all painters the scene's figures use. */
export function painterCss(names: Iterable<string>): string {
  return [...new Set(names)]
    .map((n) => painters.get(n)?.css ?? "")
    .filter(Boolean)
    .join("\n");
}
