/**
 * Nodes, groups, arrows and the rest of a scene in the clay manner: quiet
 * cards, calm grey connectors, and clay only where the scene means something
 * (what it marks, what is a thing, who is a person).
 */
import type {
  LaidOutEdge,
  LaidOutGroup,
  LaidOutImage,
  LaidOutLabel,
  LaidOutNode,
  LaidOutScene,
  LaidOutWire,
  Point,
} from "../../../src/scene/laid-out.js";
import { FONT, SPACING } from "../../../src/style/metrics.js";
import { arrowHead, el, roundedPath, setSvgBody, text } from "../draw.js";
import { WATERMARK } from "../excalidraw.js";
import { ANNOTATION, INK, INK_SOFT, MUTED, PAPER, WIRE } from "../palette.js";
import { bead, CLAY, DRUM, drum, FIGURE, figure, slab } from "./objects.js";
import { headingOf, type Heading } from "./arrange.js";
import { ACCENT, HAIR, LINE, LINE_SOFT, SURFACE, SURFACE_QUIET } from "./tokens.js";

let clip = 0;

/** Nothing is painted behind the drawing; exports put the page's color there. */
export function paper(svg: SVGSVGElement, scene: LaidOutScene): void {
  // An attribute, not a class: exports drop the class but keep the rules.
  svg.setAttribute("data-clay", "");
  svg.appendChild(
    el("rect", {
      "data-paper": PAPER,
      x: 0,
      y: 0,
      width: scene.width,
      height: scene.height,
      fill: "none",
    }),
  );
}

export function title(svg: SVGSVGElement, scene: LaidOutScene): void {
  const t = scene.title!;
  const g = el("g", { class: "clay-title" });
  g.appendChild(text({ x: t.x, y: t.y, lines: t.lines, size: FONT.title, weight: 600 }));
  if (scene.subtitle) {
    const s = scene.subtitle;
    g.appendChild(text({ x: s.x, y: s.y, lines: s.lines, size: FONT.subtitle, color: INK_SOFT }));
  }
  svg.appendChild(g);
}

export function watermark(svg: SVGSVGElement, scene: LaidOutScene): void {
  const mark = text({
    x: scene.width - 14,
    y: scene.height - 20,
    lines: [WATERMARK],
    size: 11,
    color: INK,
    anchor: "end",
  });
  mark.setAttribute("class", "watermark");
  mark.setAttribute("opacity", "0.3");
  mark.setAttribute("pointer-events", "none");
  svg.appendChild(mark);
}

/** A card with a hairline and a short soft shadow under it. */
export function card(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  muted = false,
): SVGElement[] {
  const rect = (attrs: Record<string, string | number | undefined>) =>
    el("rect", { x, y, width, height, rx: radius, ...attrs });
  const surface = rect({
    class: "clay-surface clay-outline",
    fill: muted ? SURFACE_QUIET : SURFACE,
    stroke: HAIR,
    "stroke-width": 1,
    "stroke-dasharray": muted ? "3 4" : undefined,
  });
  if (muted) return [surface];
  return [
    rect({ y: y + 6, x: x + 2, width: width - 4, fill: "#000", opacity: 0.22 }),
    rect({ y: y + 2, fill: "#000", opacity: 0.3 }),
    surface,
  ];
}

/** An unseen ring around a clay body, which a step lights up. */
function ring(x: number, y: number, width: number, height: number, radius: number): SVGElement {
  return el("rect", {
    class: "clay-outline",
    x: x - 4,
    y: y - 4,
    width: width + 8,
    height: height + 8,
    rx: radius + 4,
    fill: "none",
    stroke: "transparent",
    "stroke-width": 2,
  });
}

export function node(g: SVGGElement, _pen: unknown, n: LaidOutNode): void {
  const { x, y, width: w, height: h } = n;
  const shape = n.shape ?? "box";
  const accent = n.tone === "accent";
  const muted = n.tone === "muted";
  if (n.link) g.classList.add("clickable");

  // Only a filled body carries white text; a drum or a person is the clay itself.
  const filled = accent && shape !== "text" && shape !== "person" && shape !== "cylinder";
  const radius = shape === "rounded" ? h / 2 : shape === "circle" ? w / 2 : Math.min(16, h / 2);
  let textTop = y + SPACING.nodePaddingY;
  let textHeight = h - SPACING.nodePaddingY * 2;
  if (filled) {
    const soft = shape === "circle" ? w / 2 : Math.min(shape === "rounded" ? h / 2 : 22, h / 2);
    g.append(slab(x, y, w, h, soft, CLAY.blue), ring(x, y, w, h, soft));
  } else if (shape === "person") {
    g.appendChild(figure(x + w / 2 - FIGURE.width / 2, y + 8, accent ? CLAY.bright : CLAY.cream));
    g.appendChild(ring(x, y, w, h, 16));
    textTop = y + SPACING.personHeight;
    textHeight = h - SPACING.personHeight;
  } else if (shape !== "text") {
    g.append(...card(x, y, w, h, radius, muted));
  }
  if (shape === "cylinder") {
    g.appendChild(drum(x + w / 2 - DRUM.width / 2, textTop - 4, accent ? CLAY.bright : CLAY.steel));
    textTop += SPACING.cylinderExtra - 4;
    textHeight -= SPACING.cylinderExtra - 4;
  }
  if (shape === "note") {
    // A small turned-down corner of pale clay says it is a note.
    g.appendChild(
      el("path", {
        d: `M ${x + w - 20} ${y + 6} H ${x + w - 9} Q ${x + w - 6} ${y + 6} ${x + w - 6} ${y + 9} V ${y + 20} Z`,
        fill: CLAY.cream,
        opacity: 0.55,
      }),
    );
  }
  if (shape === "text") {
    textTop = y + 2;
    textHeight = h - 4;
  }

  const color = filled
    ? "#ffffff"
    : muted
      ? INK_SOFT
      : accent && shape === "text"
        ? ANNOTATION
        : INK;
  if (n.iconData) {
    const size = SPACING.iconSize;
    const icon = n.iconData;
    const iconG = el("g", {
      transform: `translate(${x + w / 2 - size / 2} ${textTop}) scale(${size / icon.width} ${size / icon.height})`,
      color: filled ? "#ffffff" : accent ? ANNOTATION : INK_SOFT,
      fill: "currentColor",
      class: "clay-icon",
    });
    // Icon bodies come from the bundled Iconify sets, not from user input.
    setSvgBody(iconG, thin(icon.body));
    g.appendChild(iconG);
    textTop += size + 6;
    textHeight -= size + 6;
  }

  const lh = Math.round(FONT.node * 1.3);
  g.appendChild(
    text({
      x: x + w / 2,
      y: textTop + Math.max(0, (textHeight - n.lines.length * lh) / 2),
      lines: n.lines,
      size: FONT.node,
      color,
      anchor: "middle",
      weight: accent ? 600 : 500,
      fit: shape === "text" ? undefined : w - 16,
    }),
  );
}

/** Line icons stay thin. */
export const thin = (body: string) => body.replace(/stroke-width="2"/g, 'stroke-width="1.6"');

export function group(g: SVGGElement, _pen: unknown, box: LaidOutGroup): void {
  g.appendChild(
    el("rect", {
      class: "clay-outline",
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      rx: 22,
      fill: "#ffffff06",
      stroke: HAIR,
    }),
  );
  const at = headingOf(box);
  if (at.free) g.appendChild(groupName(box, at));
}

function groupName(box: LaidOutGroup, at: Heading) {
  return text({
    x: at.x,
    y: at.y + 1,
    lines: [box.label],
    size: FONT.group,
    weight: 600,
    color: INK_SOFT,
    fit: box.width - SPACING.groupPadding * 2,
  });
}

/** Names with no free place go on top of the arrows, on a patch that breaks the line. */
export function finish(svg: SVGSVGElement, scene: LaidOutScene): void {
  const layer = svg.querySelector(".layer-labels")!;
  for (const box of scene.groups) {
    const at = headingOf(box);
    if (at.free) continue;
    const patch = el("rect", {
      x: at.x - 7,
      y: at.y - 1,
      width: at.width + 14,
      height: at.height + 2,
      rx: (at.height + 2) / 2,
      fill: PAPER,
    });
    layer.appendChild(el("g", { "pointer-events": "none" }, [patch, groupName(box, at)]));
  }
}

/** A small open head with round ends. */
export function chevron(from: Point, tip: Point, color: string, width: number): SVGElement {
  return el("polyline", {
    class: "clay-outline",
    points: arrowHead(from, tip, 8)
      .map((p) => `${p.x},${p.y}`)
      .join(" "),
    fill: "none",
    stroke: color,
    "stroke-width": width,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
}

export function edge(g: SVGGElement, _pen: unknown, e: LaidOutEdge): void {
  if (e.points.length < 2) return;
  const color = e.tone === "accent" ? ACCENT : e.tone === "muted" ? LINE_SOFT : LINE;
  const width = e.tone === "accent" ? 2 : 1.5;
  const d = roundedPath(e.points, 16);
  g.appendChild(
    el("path", {
      class: "clay-outline clay-line",
      d,
      fill: "none",
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      "stroke-dasharray": e.style === "dashed" ? "2 6" : undefined,
    }),
  );
  const pts = e.points;
  g.appendChild(chevron(pts[pts.length - 2]!, pts[pts.length - 1]!, color, width));
  if (e.bidirectional) g.appendChild(chevron(pts[1]!, pts[0]!, color, width));
  // Invisible wide stroke so thin edges are easy to hover.
  g.appendChild(el("path", { d, stroke: "transparent", "stroke-width": 12, fill: "none" }));

  if (e.labelBox) {
    const b = e.labelBox;
    g.appendChild(
      el("rect", {
        x: b.x - 8,
        y: b.y - 2,
        width: b.width + 16,
        height: b.height + 4,
        rx: Math.min(11, (b.height + 4) / 2),
        fill: PAPER,
        stroke: HAIR,
      }),
    );
    g.appendChild(
      text({
        x: b.x + b.width / 2,
        y: b.y,
        lines: b.lines,
        size: FONT.edge,
        color: INK_SOFT,
        anchor: "middle",
        weight: 500,
      }),
    );
  }
}

export function wire(g: SVGGElement, _pen: unknown, w: LaidOutWire): void {
  if (w.points.length < 2) return;
  const color = WIRE[w.color ?? "green"];
  const d = roundedPath(w.points, 12);
  g.appendChild(
    el("path", {
      class: "clay-outline",
      d,
      fill: "none",
      stroke: color,
      "stroke-width": 2.6,
      "stroke-linecap": "round",
    }),
  );
  for (const end of [w.points[0]!, w.points[w.points.length - 1]!])
    g.appendChild(bead(end.x, end.y, 4, color));
  g.appendChild(el("path", { d, stroke: "transparent", "stroke-width": 12, fill: "none" }));
}

export function label(g: SVGGElement, _pen: unknown, l: LaidOutLabel): void {
  const leftSide = l.leaderStart.x > l.x + l.width / 2;
  const line = {
    x1: l.leaderStart.x,
    y1: l.leaderStart.y,
    x2: l.anchorPoint.x,
    y2: l.anchorPoint.y,
  };
  // A dark halo keeps the leader readable where it crosses photos or parts.
  g.appendChild(el("line", { ...line, stroke: PAPER, "stroke-width": 4, opacity: 0.7 }));
  g.appendChild(el("line", { ...line, class: "clay-outline", stroke: MUTED, "stroke-width": 1 }));
  g.appendChild(bead(l.anchorPoint.x, l.anchorPoint.y, 4.5, CLAY.bright));
  g.appendChild(
    text({
      x: leftSide ? l.x + l.width : l.x,
      y: l.y,
      lines: l.lines,
      size: FONT.label,
      color: ANNOTATION,
      anchor: leftSide ? "end" : "start",
      weight: 500,
    }),
  );
}

export function image(g: SVGGElement, _pen: unknown, i: LaidOutImage): void {
  const frame = { x: i.x, y: i.y, width: i.width, height: i.height, rx: 16 };
  const id = `round-${++clip}`;
  g.appendChild(el("clipPath", { id }, [el("rect", frame)]));
  g.appendChild(
    el("image", {
      href: i.src,
      x: i.x,
      y: i.y,
      width: i.width,
      height: i.height,
      preserveAspectRatio: "none",
      "clip-path": `url(#${id})`,
    }),
  );
  g.appendChild(el("rect", { ...frame, class: "clay-outline", fill: "none", stroke: HAIR }));
  if (i.captionBox) {
    const c = i.captionBox;
    g.appendChild(text({ x: c.x, y: c.y, lines: c.lines, size: FONT.caption }));
  }
  const a = i.attributionBox;
  const credit = text({ x: a.x, y: a.y, lines: a.lines, size: FONT.attribution, color: INK_SOFT });
  credit.classList.add("attribution");
  credit.setAttribute("data-href", i.attribution.sourceUrl);
  g.appendChild(credit);
}
