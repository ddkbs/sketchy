/** The clay manner of drawing, registered under the themes that ask for it. */
import { registerDrawing } from "../manner.js";
import { CLAY_CSS } from "./css.js";
import { prepare, primitive } from "./figures.js";
import { edgeMark, mark } from "./marks.js";
import { screen } from "./screens.js";
import { edge, group, image, label, node, paper, title, watermark, wire } from "./scene.js";
import { cleanSketcher } from "./sketcher.js";

registerDrawing("clay", {
  sketcher: cleanSketcher,
  css: CLAY_CSS,
  paper,
  title,
  watermark,
  group,
  node,
  edge,
  wire,
  label,
  image,
  prepare,
  primitive,
  screen,
  mark,
  edgeMark,
});
