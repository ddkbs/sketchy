import { SceneError } from "./builder.js";
import { isTheme, registry, THEME_NAMES } from "../core/index.js";
import "../packs/index.js";
import { parseTree, parseValues } from "../packs/general/structures.js";
import { emptyDraw, parseDrawLine } from "../packs/general/draw.js";
import { emptyTemplate, parseTemplateLine, TEMPLATE_KINDS } from "../packs/general/templates.js";
import { splitTop } from "../figures/expr.js";
import type { DataKind, PlotSpec, SceneFigure, SeqSpec, TemplateKind } from "../figures/types.js";
import {
  MARK_COLORS,
  MARK_STYLES,
  type MarkColor,
  type MarkStyle,
  type StepMark,
} from "./types.js";

/**
 * A compact line syntax for whole scenes, about half the tokens of the JSON
 * form. It parses into the same input the `sketch` tool takes.
 *
 *   title How DNS works
 *   dir right
 *   group net The internet
 *   browser Browser @globe
 *   dns DNS @book-open in net !accent ~ The phone book of the internet
 *   db Database (cylinder) in net
 *   browser -> dns lookup
 *   dns --> db            (dashed; <-> for both ends)
 *   label db Postgres
 *   step Find the address: DNS turns the name into an IP | browser dns browser->dns
 */
export type CompactScene = {
  title?: string;
  subtitle?: string;
  direction?: "right" | "down";
  theme?: string;
  groups: { id: string; label: string; parent?: string }[];
  nodes: {
    id: string;
    label: string;
    icon?: string;
    group?: string;
    shape?: "box" | "rounded" | "circle" | "cylinder" | "note" | "person" | "text";
    tone?: "accent" | "muted";
    description?: string;
    file?: string;
  }[];
  edges: {
    from: string;
    to: string;
    label?: string;
    style?: "dashed";
    bidirectional?: boolean;
    tone?: "accent" | "muted";
  }[];
  labels: { target: string; anchor?: string; text: string }[];
  steps: {
    title: string;
    text?: string;
    highlight: string[];
    marks?: Record<string, StepMark>;
    set?: Record<string, string>;
  }[];
  figures: SceneFigure[];
  parts: { id: string; type: string; label?: string; props?: Record<string, string> }[];
  wires: { from: string; to: string; color?: WireColor; label?: string }[];
  /** Photo ids from find_image. */
  images: string[];
  /** Packs named with `pack <name>`; their layout rules apply. */
  packs?: string[];
  /** Hints for "Sketchy noticed", e.g. a misspelled block keyword. */
  notes?: string[];
};

type WireColor =
  "red" | "black" | "blue" | "green" | "yellow" | "orange" | "purple" | "gray" | "white";

const SHAPES = new Set(["box", "rounded", "circle", "cylinder", "note", "person", "text"]);
const COLORS = new Set([
  "red",
  "black",
  "blue",
  "green",
  "yellow",
  "orange",
  "purple",
  "gray",
  "white",
]);
const ID = "[A-Za-z0-9_-]+";
const EDGE = new RegExp(`^(${ID})\\s*(<->|-->|->)\\s*(${ID})(?:\\s+(.*))?$`);
const WIRE = new RegExp(
  `^wire\\s+(${ID}\\.\\S+)\\s*->\\s*(${ID}\\.\\S+)(?:\\s+(\\w+))?(?:\\s+(.*))?$`,
);

export function parseCompact(source: string): CompactScene {
  const scene: CompactScene = {
    groups: [],
    nodes: [],
    edges: [],
    labels: [],
    steps: [],
    parts: [],
    wires: [],
    images: [],
    figures: [],
  };
  // The figure whose lines follow (plot, chart, seq, array…), until a blank
  // line, "end" or a line that does not belong to it.
  let block: SceneFigure | undefined;
  const hints: { id: string; text: string }[] = [];
  /** Lines that ended a plot or chart block and fell back to a box. */
  const strays: string[] = [];
  const lines = source.split("\n");
  try {
    lines.forEach((raw, index) => parseLine(raw, index));
  } catch (error) {
    // A later slip often follows from the misspelled block; say both at once.
    throw withNotes(error, pendingHints());
  }
  function pendingHints(): string[] {
    const used = new Set(scene.edges.flatMap((e) => [e.from, e.to]));
    return hints.filter((h) => !used.has(h.id)).map((h) => h.text);
  }
  function parseLine(raw: string, index: number): void {
    const line = raw.trim();
    if (!line) {
      // Models space out their drawings; only a line that is no shape ends those.
      if (block?.spec.kind !== "draw") block = undefined;
      return;
    }
    const fail = (why: string): never => {
      throw new SceneError(`Line ${index + 1} ("${line}"): ${why}`);
    };
    let closed: SceneFigure | undefined;
    if (block) {
      if (line === "end") {
        block = undefined;
        return;
      }
      if (figureLine(block, line, scene, fail)) return;
      closed = block;
      block = undefined;
    }
    // Block closers some models add out of habit carry no meaning here.
    if (line.startsWith("#") || /^(end|\}|\{)$/.test(line)) return;
    const figure = figureHeader(line, fail);
    if (figure) {
      scene.figures.push(figure);
      block = figure;
      return;
    }
    const [head, ...rest] = line.split(/\s+/);
    const tail = rest.join(" ");
    switch (head) {
      case "title":
        scene.title = tail;
        return;
      case "subtitle":
        scene.subtitle = tail;
        return;
      case "theme":
        if (!isTheme(tail)) fail(`unknown theme; themes: ${THEME_NAMES.join(", ")}`);
        scene.theme = tail;
        return;
      case "font":
        // Older scenes chose a font; they still draw, in the one handwriting.
        strays.push("font is gone, Sketchy always uses its handwriting");
        return;
      case "pack": {
        for (const name of tail.split(/[\s,]+/).filter(Boolean)) {
          if (!registry.pack(name))
            fail(
              `unknown pack "${name}"; installed: ${registry
                .packs()
                .map((p) => p.manifest.name)
                .join(", ")}`,
            );
          (scene.packs ??= []).push(name);
        }
        return;
      }
      case "dir":
        if (tail !== "right" && tail !== "down") fail('dir must be "right" or "down"');
        scene.direction = tail as "right" | "down";
        return;
      case "group": {
        const m = tail.match(new RegExp(`^(${ID})\\s+(.+?)(?:\\s+in\\s+(${ID}))?$`));
        if (!m) fail("expected: group <id> <label> [in <parent>]");
        scene.groups.push(strip({ id: m![1]!, label: m![2]!, parent: m![3] }));
        return;
      }
      case "image": {
        const m = tail.match(new RegExp(`^(${ID})$`));
        if (!m) fail("expected: image <id from find_image>");
        scene.images.push(m![1]!);
        return;
      }
      case "label": {
        // Photo regions may contain spaces: label <image>.<region>: <text>
        const region = tail.match(new RegExp(`^(${ID})\\.([^:]+):\\s+(.+)$`));
        if (region) {
          scene.labels.push({ target: region[1]!, anchor: region[2]!.trim(), text: region[3]! });
          return;
        }
        const m = tail.match(new RegExp(`^(${ID})(?:\\.(\\S+))?\\s+(.+)$`));
        if (!m) fail("expected: label <target>[.anchor] <text>");
        scene.labels.push(strip({ target: m![1]!, anchor: m![2], text: m![3]! }));
        return;
      }
      case "step": {
        const m = tail.match(/^([^:|]+?)(?::\s*([^|]*))?\|\s*(.+)$/);
        if (!m) fail("expected: step <title>: <text> | <ids>");
        const { highlight, marks, set } = stepTargets(m![3]!, fail);
        scene.steps.push(
          strip({
            title: m![1]!.trim(),
            text: m![2]?.trim() || undefined,
            highlight,
            marks: Object.keys(marks).length ? marks : undefined,
            set: Object.keys(set).length ? set : undefined,
          }),
        );
        return;
      }
      case "part": {
        const m = tail.match(new RegExp(`^(${ID})\\s+(${ID})(.*)$`));
        if (!m) fail("expected: part <id> <type> [key=value …] [label]");
        const props: Record<string, string> = {};
        const words: string[] = [];
        for (const w of m![3]!.trim().split(/\s+/).filter(Boolean)) {
          const kv = w.match(/^(\w+)=(\S+)$/);
          if (kv) props[kv[1]!] = kv[2]!;
          else words.push(w);
        }
        scene.parts.push(
          strip({
            id: m![1]!,
            type: m![2]!,
            label: words.join(" ") || undefined,
            props: Object.keys(props).length ? props : undefined,
          }),
        );
        return;
      }
    }
    const wire = line.match(WIRE);
    if (wire) {
      const color = wire[3] && COLORS.has(wire[3]) ? (wire[3] as WireColor) : undefined;
      const label = [color ? undefined : wire[3], wire[4]].filter(Boolean).join(" ") || undefined;
      scene.wires.push(strip({ from: wire[1]!, to: wire[2]!, color, label }));
      return;
    }
    const edge = line.match(EDGE);
    if (edge) {
      // Edges have no hover text; drop a "~ …" note rather than print it on the arrow.
      let label = splitOnce(edge[4] ?? "", " ~ ")[0].trim();
      let tone: "accent" | "muted" | undefined;
      const toneMatch = label?.match(/(?:^|\s)!(accent|muted)$/);
      if (toneMatch) {
        tone = toneMatch[1] as "accent" | "muted";
        label = label!.slice(0, toneMatch.index).trim();
      }
      scene.edges.push(
        strip({
          from: edge[1]!,
          to: edge[3]!,
          label: label || undefined,
          style: edge[2] === "-->" ? ("dashed" as const) : undefined,
          bidirectional: edge[2] === "<->" || undefined,
          tone,
        }),
      );
      return;
    }
    const node = parseNode(line, fail);
    const hint = blockHint(line);
    if (hint)
      hints.push({ id: node.id, text: `"${head}" is no block, so it became a box; ${hint}` });
    else if (closed && (closed.spec.kind === "plot" || closed.spec.kind === "chart"))
      strays.push(
        `"${line}" is no ${closed.spec.kind} line, so it ended ${closed.id} and became a box (${closed.spec.kind === "plot" ? PLOT_LINES : CHART_LINES})`,
      );
    scene.nodes.push(node);
  }
  // A word that is used as a node elsewhere was meant as a node.
  const notes = [...pendingHints(), ...strays];
  if (notes.length) scene.notes = notes;
  for (const name of scene.packs ?? []) {
    const rules = registry.pack(name)?.manifest.layout;
    if (rules?.direction && !scene.direction) scene.direction = rules.direction;
  }
  return scene;
}

const PLOT_LINES =
  "plot lines: x <min>..<max>, y <min>..<max>, fn <f(x)>, y = <f(x)>, curve, point, slider, area, vline, hline, arrow";
const CHART_LINES = "chart rows: <label> | <number>, or series, x, y, unit";

/**
 * "did you mean" for a line that looks like a misspelled block header:
 * a lower-case word, a lower-case id, maybe arguments and a title
 * ("wirefram w phone", "molecul m CCO : Ethanol"). Node lines carry a label
 * ("Cart Shopping cart"), and arguments must suit the suggested block.
 */
function blockHint(line: string): string | undefined {
  const m = line.match(new RegExp(`^([a-z][a-z0-9_.-]*)\\s+(${ID})(?:\\s+([^:]*?))?\\s*(?::.*)?$`));
  if (!m || !/^[a-z0-9_-]+$/.test(m[2]!)) return undefined;
  const head = m[1]!;
  const id = m[2]!;
  const args = m[3]?.trim() ?? "";
  const accepts = (keyword: string, value: string): boolean => {
    const found = registry.figure(keyword);
    // Blocks the core parses itself: a size for drawings, values for data structures.
    if (!found) return !value || /^\d+(\.\d+)?x\d+(\.\d+)?$/.test(value) || value.startsWith("=");
    try {
      found.block.create(value, {
        fail: (why) => {
          throw new SceneError(why);
        },
      });
      return true;
    } catch {
      return false;
    }
  };
  const near = registry.suggest(head);
  if (near && (!args || accepts(near.keyword, args)))
    return `did you mean "${near.keyword}" (pack ${near.pack})?`;
  // "bar b : Sales" names the chart type instead of the block.
  if (!args && registry.figure("chart") && accepts("chart", head))
    return `did you mean "chart ${id} ${head}" (pack ${registry.ownerOf("chart")})?`;
  return undefined;
}

/** Adds "did you mean" notes to a scene error, which they may well explain. */
export function withNotes(error: unknown, notes: string[] | undefined): unknown {
  if (!(error instanceof SceneError) || !notes?.length) return error;
  const extra = new SceneError(`${error.message} Note: ${notes.join(" ")}`);
  extra.stack = error.stack;
  return extra;
}

// ------------------------------------------------------------------ figures

const RANGE = /^(\S+?)\.\.(\S+)$/;
const TONE = /(?:^|\s)!(accent|muted)(?=\s|$)/;

/** Figure headers: "plot p: Title", "chart c bar: Sales", "array a = 5 2 8". */
function figureHeader(line: string, fail: (why: string) => never): SceneFigure | undefined {
  const tail = `(?:\\s+in\\s+(${ID}))?\\s*(?::\\s*(.*))?`;
  let m = line.match(new RegExp(`^(plot|seq)\\s+(${ID})${tail}$`));
  if (m) {
    const base = strip({ id: m[2]!, group: m[3], title: m[4]?.trim() || undefined });
    if (m[1] === "plot") {
      const spec: PlotSpec = {
        kind: "plot",
        fns: [],
        curves: [],
        points: [],
        sliders: [],
        areas: [],
        vlines: [],
        hlines: [],
        arrows: [],
      };
      return { ...base, spec };
    }
    const spec: SeqSpec = { kind: "seq", actors: [], items: [] };
    return { ...base, spec };
  }
  m = line.match(new RegExp(`^(${TEMPLATE_KINDS.join("|")})\\s+(${ID})(\\s+scroll)?${tail}$`));
  if (m) {
    const spec = emptyTemplate(m[1] as TemplateKind);
    if (m[3]) {
      if (spec.layout !== "timeline") return fail(`only timelines scroll; drop "scroll"`);
      spec.scroll = true;
    }
    return {
      ...strip({ id: m[2]!, group: m[4], title: m[5]?.trim() || undefined }),
      spec,
    };
  }
  m = line.match(
    new RegExp(`^draw\\s+(${ID})(?:\\s+(\\d+(?:\\.\\d+)?)x(\\d+(?:\\.\\d+)?))?${tail}$`),
  );
  if (m) {
    const [width, height] = [Number(m[2] ?? 100), Number(m[3] ?? 100)];
    if (!(width > 0 && height > 0)) return fail("a drawing needs a size above 0, like 100x60");
    return {
      ...strip({ id: m[1]!, group: m[4], title: m[5]?.trim() || undefined }),
      spec: emptyDraw(width, height),
    };
  }
  m = line.match(
    new RegExp(
      `^(array|list|stack|queue|tree)\\s+(${ID})(?:\\s+in\\s+(${ID}))?\\s*(?::\\s*([^=]*?))?\\s*=\\s*(.*)$`,
    ),
  );
  if (m) {
    const base = strip({ id: m[2]!, group: m[3], title: m[4]?.trim() || undefined });
    if (m[1] === "tree") {
      try {
        return { ...base, spec: { kind: "tree", root: parseTree(m[5]!) } };
      } catch (e) {
        return fail((e as Error).message);
      }
    }
    return { ...base, spec: { kind: m[1] as DataKind, values: parseValues(m[5]!), pointers: [] } };
  }
  return packHeader(line, fail);
}

/** `<keyword> <id> [args] [in <group>] [: title]` for a block from a pack. */
function packHeader(line: string, fail: (why: string) => never): SceneFigure | undefined {
  const m = line.match(
    new RegExp(`^(${ID}(?:\\.${ID})?)\\s+(${ID})(.*?)(?:\\s+in\\s+(${ID}))?\\s*(?::\\s*(.*))?$`),
  );
  const found = m && registry.figure(m[1]!);
  if (!m || !found) return undefined;
  // "screen Screen" or "screen Login screen" is a node with a label; block ids start lower-case.
  if (/^[A-Z]/.test(m[2]!)) return undefined;
  const data = found.block.create(m[3]!.trim(), { fail });
  return {
    ...strip({ id: m[2]!, group: m[4], title: m[5]?.trim() || undefined }),
    spec: found.block.core
      ? (data as SceneFigure["spec"])
      : { kind: "pack", pack: found.pack, block: found.block.keyword, data },
  };
}

const SCENE_LINE =
  /^(title|subtitle|dir|group|image|part|plot|seq|chart|array|list|stack|queue|tree|draw|molecule|map|timeline|cycle|pyramid|funnel|venn|matrix|mindmap)\s/;

/** Template entries are free text, so only unmistakable scene lines end the block. */
function endsTemplate(line: string): boolean {
  return (
    SCENE_LINE.test(line) ||
    isPackHeader(line) ||
    /^label\s+\S+\s/.test(line) ||
    (/^step\s/.test(line) && line.includes("|")) ||
    /^wire\s/.test(line) ||
    EDGE.test(line)
  );
}

function isPackHeader(line: string): boolean {
  const m = line.match(new RegExp(`^(${ID}(?:\\.${ID})?)\\s+${ID}`));
  return !!m && !!registry.figure(m[1]!);
}

/** One line inside a figure block; false when the line does not belong to it. */
function figureLine(
  fig: SceneFigure,
  line: string,
  scene: CompactScene,
  fail: (why: string) => never,
): boolean {
  const s = fig.spec;
  if (s.kind === "draw") return parseDrawLine(s, line, fail);
  if (s.kind === "template") return !endsTemplate(line) && parseTemplateLine(s, line, fail);
  // Core figures that a pack parses (maps, molecules).
  const owner = registry.coreBlock(s.kind);
  if (owner) return !endsTemplate(line) && owner.line(s, line, { fail });
  if (s.kind === "pack") {
    // The block sees every line first (its widgets may share core words like
    // "image"); only the next block header ends it for sure.
    if (isPackHeader(line)) return false;
    const found = registry.figure(`${s.pack}.${s.block}`);
    return !!found && found.block.line(s.data, line, { fail });
  }
  const [head, ...rest] = line.split(/\s+/);
  const tail = rest.join(" ");
  const toneOf = (text: string) => {
    const t = text.match(TONE);
    return {
      tone: t?.[1] as "accent" | "muted" | undefined,
      text: t ? text.replace(TONE, " ").trim() : text,
    };
  };
  if (s.kind === "plot") {
    const [main, label] = splitOnce(line, " ~ ");
    const words = main.split(/\s+/);
    const body = words.slice(1).join(" ");
    switch (head) {
      case "x":
      case "y": {
        if (/^=/.test(tail)) break;
        const r = words[1]?.match(RANGE);
        if (!r) return fail(`expected: ${head} <min>..<max> [axis label]`);
        s[head] = { min: r[1]!, max: r[2]! };
        const axis = words.slice(2).join(" ") || undefined;
        if (axis) s[head === "x" ? "xLabel" : "yLabel"] = axis;
        return true;
      }
      case "equal":
        s.equal = true;
        return true;
      case "fn": {
        const { tone, text } = toneOf(body);
        const dashed = /(?:^|\s)--dashed$/.test(text) || undefined;
        s.fns.push(
          strip({ expr: text.replace(/\s--dashed$/, ""), label: label?.trim(), tone, dashed }),
        );
        return true;
      }
      case "curve": {
        const { tone, text } = toneOf(body);
        const tm = text.match(/\s+t\s+(\S+?)\.\.(\S+)$/);
        const exprs = splitTop(tm ? text.slice(0, tm.index) : text);
        if (exprs.length !== 2) return fail("expected: curve <x(t)>, <y(t)> [t <from>..<to>]");
        s.curves.push(
          strip({
            x: exprs[0]!,
            y: exprs[1]!,
            from: tm?.[1] ?? "0",
            to: tm?.[2] ?? "2pi",
            label: label?.trim(),
            tone,
          }),
        );
        return true;
      }
      case "point": {
        const { tone, text } = toneOf(body);
        const p = coords(text);
        if (!p) return fail("expected: point <x>, <y> [label]");
        s.points.push(strip({ x: p.x, y: p.y, label: p.rest || label?.trim() || undefined, tone }));
        return true;
      }
      case "slider": {
        const m = body.match(/^([A-Za-z]\w*)\s+(\S+?)\.\.(\S+?)(?:\s*=\s*(\S+))?$/);
        if (!m) return fail("expected: slider <name> <min>..<max> [= <value>]");
        const num = (v: string) => {
          const n =
            Number(v.replace(/pi$/, "").replace(/^$/, "1")) * (v.endsWith("pi") ? Math.PI : 1);
          if (!Number.isFinite(n)) fail(`"${v}" is not a number`);
          return n;
        };
        const min = num(m[2]!);
        const max = num(m[3]!);
        s.sliders.push({ name: m[1]!, min, max, value: m[4] !== undefined ? num(m[4]) : min });
        return true;
      }
      case "area": {
        const m = body.match(/^(.+?)\s+(\S+?)\.\.(\S+)$/);
        if (!m) return fail("expected: area <f(x)> <from>..<to>");
        s.areas.push(strip({ expr: m[1]!, from: m[2]!, to: m[3]!, label: label?.trim() }));
        return true;
      }
      case "vline":
      case "hline": {
        const target = head === "vline" ? s.vlines : s.hlines;
        target.push(
          strip({
            at: words[1] ?? "0",
            label: words.slice(2).join(" ") || label?.trim() || undefined,
          }),
        );
        return true;
      }
      case "arrow":
      case "vector": {
        const { tone, text } = toneOf(body);
        const [a, b] = text.split("->").map((x) => x.trim());
        const p = a ? coords(a) : undefined;
        const q = b ? coords(b) : undefined;
        if (!p || !q) return fail("expected: arrow <x1>,<y1> -> <x2>,<y2> [label]");
        s.arrows.push(
          strip({
            x1: p.x,
            y1: p.y,
            x2: q.x,
            y2: q.y,
            label: q.rest || label?.trim() || undefined,
            tone: tone === "accent" ? ("accent" as const) : undefined,
          }),
        );
        return true;
      }
    }
    // "y = x^2" and "f(x) = …" are function lines too.
    const fnLine = main.match(/^(?:y|[a-z]\s*\(\s*x\s*\))\s*=\s*(.+)$/);
    if (fnLine) {
      const { tone, text } = toneOf(fnLine[1]!);
      s.fns.push(strip({ expr: text, label: label?.trim(), tone }));
      return true;
    }
    return false;
  }
  if (s.kind === "seq") {
    const actor = (id: string) => {
      if (!s.actors.some((a) => a.id === id)) s.actors.push({ id, label: id });
    };
    if (head === "actor" || head === "participant") {
      const m = tail.match(new RegExp(`^(${ID})(?:\\s+(.+))?$`));
      if (!m) return fail("expected: actor <id> [label] [(person)]");
      const person = /\(person\)/.test(m[2] ?? "");
      const label =
        (m[2] ?? m[1]!)
          .replace(/\(person\)/, "")
          .replace(/@\S+/, "")
          .trim() || m[1]!;
      const existing = s.actors.find((a) => a.id === m[1]);
      if (existing) Object.assign(existing, strip({ label, person: person || undefined }));
      else s.actors.push(strip({ id: m[1]!, label, person: person || undefined }));
      return true;
    }
    if (head === "note") {
      const m = tail.match(new RegExp(`^(?:over\\s+)?(${ID}(?:\\s*,\\s*${ID})*)\\s*:?\\s+(.+)$`));
      if (!m) return fail("expected: note <id>[,<id>] <text>");
      const over = m[1]!.split(",").map((x) => x.trim());
      over.forEach(actor);
      s.items.push({ t: "note", over, text: m[2]! });
      return true;
    }
    const msg = line.match(new RegExp(`^(${ID})\\s*(-->|->)\\s*(${ID})(?:\\s*:?\\s+(.*))?$`));
    if (!msg) return false;
    // An edge between nodes of the scene closes the block instead.
    const isNode = (id: string) =>
      scene.nodes.some((n) => n.id === id) || scene.groups.some((g) => g.id === id);
    const isActor = (id: string) => s.actors.some((a) => a.id === id);
    if ((isNode(msg[1]!) && !isActor(msg[1]!)) || (isNode(msg[3]!) && !isActor(msg[3]!)))
      return false;
    actor(msg[1]!);
    actor(msg[3]!);
    const { tone, text } = toneOf(msg[4] ?? "");
    s.items.push(
      strip({
        t: "msg" as const,
        from: msg[1]!,
        to: msg[3]!,
        text,
        dashed: msg[2] === "-->" || undefined,
        tone: tone === "accent" ? ("accent" as const) : undefined,
      }),
    );
    return true;
  }
  if ("pointers" in s && (head === "ptr" || head === "pointer")) {
    const m = tail.match(/^([A-Za-z]\w*)\s+(-?\d+)$/);
    if (!m) return fail("expected: ptr <name> <index>");
    s.pointers.push({ name: m[1]!, at: Number(m[2]) });
    return true;
  }
  return false;
}

/** "(1, 2) label", "1, 2 label" or "a, sin(a)" → x, y and what follows. */
function coords(text: string): { x: string; y: string; rest: string } | undefined {
  let inner = text.trim();
  let rest = "";
  if (inner.startsWith("(")) {
    let depth = 0;
    for (let i = 0; i < inner.length; i++) {
      if (inner[i] === "(") depth++;
      if (inner[i] === ")" && --depth === 0) {
        rest = inner.slice(i + 1).trim();
        inner = inner.slice(1, i);
        break;
      }
    }
  }
  const parts = splitTop(inner);
  if (parts.length < 2) return undefined;
  let y = parts.slice(1).join(",");
  if (!rest) {
    // "1, 2 label": y ends at the first space outside parentheses.
    let depth = 0;
    for (let i = 0; i < y.length; i++) {
      if (y[i] === "(") depth++;
      if (y[i] === ")") depth--;
      if (y[i] === " " && depth === 0) {
        rest = y.slice(i + 1).trim();
        y = y.slice(0, i);
        break;
      }
    }
  }
  return parts[0] && y ? { x: parts[0], y: y.trim(), rest } : undefined;
}

/**
 * Step targets: ids to highlight, figure parts ("a[2]", "a[1..3]"),
 * marks after a colon ("dns:circle:blue", "a->b:green") and
 * assignments ("a=2", "arr=1,5,3", "t=8(3,10)").
 */
function stepTargets(
  text: string,
  fail: (why: string) => never,
): { highlight: string[]; marks: Record<string, StepMark>; set: Record<string, string> } {
  const highlight: string[] = [];
  const marks: Record<string, StepMark> = {};
  const set: Record<string, string> = {};
  let i = 0;
  const readValue = () => {
    let depth = 0;
    let out = "";
    while (i < text.length) {
      const c = text[i]!;
      if (c === "(" || c === "[") depth++;
      if (c === ")" || c === "]") depth--;
      if (/\s/.test(c) && depth <= 0) break;
      out += c;
      i++;
    }
    return out;
  };
  while (i < text.length) {
    if (/[\s,]/.test(text[i]!)) {
      i++;
      continue;
    }
    const assign = /^([A-Za-z][\w-]*)=/.exec(text.slice(i));
    if (assign) {
      i += assign[0].length;
      set[assign[1]!] = readValue().replace(/^\[|\]$/g, "");
      continue;
    }
    let token = "";
    let depth = 0;
    while (i < text.length) {
      const c = text[i]!;
      if (c === "[") depth++;
      if (c === "]") depth--;
      if ((/\s/.test(c) || c === ",") && depth <= 0) break;
      token += c;
      i++;
    }
    const [id = "", ...words] = token.split(":");
    const mark = parseMark(words, fail);
    const ids: string[] = [];
    const range = /^([A-Za-z][\w-]*)\[(-?\d+)\.\.(-?\d+)\]$/.exec(id);
    if (range) {
      const [a, b] = [Number(range[2]), Number(range[3])];
      for (let k = Math.min(a, b); k <= Math.max(a, b); k++) ids.push(`${range[1]}[${k}]`);
    } else if (id) ids.push(id);
    for (const one of ids) {
      highlight.push(one);
      if (mark) marks[one] = mark;
    }
  }
  return { highlight, marks, set };
}

/** "circle", "blue", "underline:green" → a mark; unknown words are an error. */
function parseMark(words: string[], fail: (why: string) => never): StepMark | undefined {
  if (!words.length) return undefined;
  const mark: StepMark = {};
  for (const word of words) {
    if ((MARK_STYLES as readonly string[]).includes(word)) mark.style = word as MarkStyle;
    else if ((MARK_COLORS as readonly string[]).includes(word)) mark.color = word as MarkColor;
    else
      fail(
        `unknown mark "${word}"; styles: ${MARK_STYLES.join(", ")}; colors: ${MARK_COLORS.join(", ")}`,
      );
  }
  return mark;
}

function parseNode(line: string, fail: (why: string) => never): CompactScene["nodes"][number] {
  const [main, description] = splitOnce(line, " ~ ");
  const m = main.match(new RegExp(`^(${ID})\\s+(.+)$`));
  if (!m)
    fail(
      "expected a node: <id> <label> [@icon] [(shape)] [in <group>] [!accent|!muted] [~ description]",
    );
  const node: CompactScene["nodes"][number] = { id: m![1]!, label: "" };
  const words: string[] = [];
  const tokens = m![2]!.split(/\s+/);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t.startsWith("@") && t.length > 1)
      node.icon = t.includes(":") ? t.slice(1) : `lucide:${t.slice(1)}`;
    else if (/^\(\w+\)$/.test(t) && SHAPES.has(t.slice(1, -1)))
      node.shape = t.slice(1, -1) as typeof node.shape;
    else if (t === "!accent" || t === "!muted") node.tone = t.slice(1) as "accent" | "muted";
    else if (t === "in" && tokens[i + 1] && new RegExp(`^${ID}$`).test(tokens[i + 1]!))
      node.group = tokens[++i];
    else if (t.startsWith("file=")) node.file = t.slice(5);
    else words.push(t);
  }
  node.label = words.join(" ");
  if (!node.label) fail("a node needs a label");
  if (description) node.description = description.trim();
  return node;
}

function splitOnce(text: string, separator: string): [string, string | undefined] {
  const at = text.indexOf(separator);
  return at < 0 ? [text, undefined] : [text.slice(0, at), text.slice(at + separator.length)];
}

function strip<T extends Record<string, unknown>>(value: T): T {
  for (const key of Object.keys(value)) if (value[key] === undefined) delete value[key];
  return value;
}
