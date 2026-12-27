/**
 * A manner of drawing: everything about how a scene looks beyond its colors.
 * The hand-drawn manner is the built-in one of render.ts, figures.ts and
 * steps.ts; another manner replaces the pieces it draws differently.
 */
import type { Manner } from "../../src/core/theme.js";
import type { UiPaint } from "../../src/packs/ui/layout.js";
import type { Primitive } from "../../src/figures/types.js";
import type {
  LaidOutEdge,
  LaidOutGroup,
  LaidOutImage,
  LaidOutLabel,
  LaidOutNode,
  LaidOutScene,
  LaidOutWire,
  Point,
  Rect,
} from "../../src/scene/laid-out.js";
import type { StepMark } from "../../src/scene/types.js";
import type { Pen, Sketcher } from "./draw.js";
import { MANNER } from "./palette.js";
import type { Tokens } from "./ui-paint.js";

export type Drawing = {
  /** Tidies the laid-out scene before it is drawn, e.g. moves labels onto their lines. */
  arrange?(scene: LaidOutScene): void;
  /** Adds what has to lie on top once everything is drawn. */
  finish?(svg: SVGSVGElement, scene: LaidOutScene): void;
  /** The tool shapes are drawn with; rough.js when a manner brings none. */
  sketcher?(svg: SVGSVGElement): Sketcher;
  /** Rules that go into the drawing itself, so exports keep them. */
  css?: string;
  paper?(svg: SVGSVGElement, scene: LaidOutScene): void;
  title?(svg: SVGSVGElement, scene: LaidOutScene): void;
  watermark?(svg: SVGSVGElement, scene: LaidOutScene): void;
  group?(g: SVGGElement, pen: Pen, group: LaidOutGroup): void;
  node?(g: SVGGElement, pen: Pen, node: LaidOutNode): void;
  edge?(g: SVGGElement, pen: Pen, edge: LaidOutEdge): void;
  wire?(g: SVGGElement, pen: Pen, wire: LaidOutWire): void;
  label?(g: SVGGElement, pen: Pen, label: LaidOutLabel): void;
  image?(g: SVGGElement, pen: Pen, image: LaidOutImage): void;
  /** Looks over a figure's shapes before they are drawn, e.g. to keep text readable. */
  prepare?(prims: Primitive[], whole: Primitive[]): Primitive[];
  /** One shape of a figure. */
  primitive?(pen: Pen, p: Primitive, seed: string): SVGGElement;
  /** The look of an app screen, instead of the one of its style and mode. */
  screen?(d: UiPaint, tokens: (name: string) => Tokens): Tokens;
  /** What marks an element's box on a step. */
  mark?(pen: Pen, seed: string, r: Rect, mark: StepMark | undefined): SVGElement[];
  /** What marks an arrow on a step. */
  edgeMark?(pen: Pen, seed: string, points: Point[], mark: StepMark | undefined): SVGElement;
};

const drawings = new Map<Manner, Drawing>([["rough", {}]]);

export function registerDrawing(manner: Manner, drawing: Drawing): void {
  drawings.set(manner, drawing);
}

/** The pieces of the manner of the theme in use. */
export function drawing(): Drawing {
  return drawings.get(MANNER)!;
}
