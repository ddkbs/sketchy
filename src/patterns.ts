import { OBJECT_NAMES } from "./packs/general/draw.js";

/**
 * Explanation patterns shipped to Claude as server instructions and prompts.
 * They encode *how* to explain; the tools encode *what* can be drawn.
 */

export const INSTRUCTIONS = `Sketchy draws hand-sketched, interactive diagrams inside the chat.
You describe structure; Sketchy computes every position. Never pass coordinates, except inside a free drawing on its own canvas.

Fast path: call \`sketch\` once with the whole scene (nodes, edges, groups, parts, wires, labels, steps). Use the small tools (add_box, add_node, add_edge, place_part, connect, label, add_step, …) followed by \`render\` when building incrementally.

Pick one explanation pattern per drawing:
- structure ("what is it made of?"): components as nodes or parts, groups for areas, labels for the important bits. Direction "down" for hierarchies.
- flow ("how does it work / what happens when …?"): a left-to-right chain of nodes and arrows plus one step per stage (add_step) so the user can walk through it.
- comparison ("X vs Y"): one group per option with parallel nodes inside, same order in each group; muted tone for what is equal, accent tone for the key difference.
- metaphor ("explain it simply"): map the unfamiliar thing to an everyday one; one group per side, dashed edges from each real element to its everyday counterpart.
- picture ("what does it look like / what is physically going on?"): a free drawing of the thing itself when boxes and arrows would hide the idea: atoms, forces, cells, orbits, geometry, a machine.

Quality rules:
- 3–12 nodes. Short labels (1–4 words); put details into description (shown on hover).
- Use icons sparingly ("lucide:database", "simple-icons:react") to aid recognition.
- tone "accent" for at most one or two key elements; "muted" for context.
- Steps: 3–7 steps, each highlights the elements that matter in it; text is one or two sentences. Elements light up on their own (their lines glow in the red pen); vary it: pulse for what happens right now, wiggle for a problem or warning, trace to follow a path, circle or arrow at something small, underline a detail, marker for a whole area. Ask for a color only when it carries meaning: green added or good, orange hot, blue cold or a second role.

Code → diagram: read the repository yourself, then draw modules as nodes (file = absolute path, so clicking opens it), folders/packages as groups, imports or data flow as edges. Edges point in the direction data or control flows.

Circuits: read the sketch (pinMode, digitalWrite, analogRead, libraries), use search_parts to find part types and pins, place_part each component, then connect pins ("uno.D13" → "led1.A"). Use wire colors: red for power, black for GND, other colors for signals. A resistor in series with every LED.

Photo labeling: find_image → pick a candidate → locate(image, ["USB port", "power jack", …]) → add_image → label(image, region, text) → render. Keep the attribution; it is always shown.`;

export type Pattern = {
  name: string;
  title: string;
  description: string;
  argument: { name: string; description: string };
  template: (value: string) => string;
};

export const PATTERNS: Pattern[] = [
  {
    name: "explain-structure",
    title: "Explain the structure of something",
    description: "Labeled drawing of what a thing is made of.",
    argument: { name: "subject", description: "What to explain, e.g. 'the Arduino Uno'" },
    template: (subject) =>
      `Explain the structure of ${subject} with Sketchy. Use the structure pattern: the main components as nodes or parts, groups for areas, labels for the important details, and 2–4 sentences of explanation alongside the drawing.`,
  },
  {
    name: "explain-flow",
    title: "Explain how something works, step by step",
    description: "Flow diagram with a guided step-by-step walkthrough.",
    argument: { name: "process", description: "The process, e.g. 'an HTTP request'" },
    template: (process) =>
      `Explain how ${process} works with Sketchy. Use the flow pattern: a left-to-right chain of nodes and arrows, then add one step per stage that highlights the involved elements. Keep each step to one or two sentences.`,
  },
  {
    name: "compare",
    title: "Compare two or more things",
    description: "Side-by-side comparison that highlights the key differences.",
    argument: { name: "options", description: "What to compare, e.g. 'SQL vs NoSQL'" },
    template: (options) =>
      `Compare ${options} with Sketchy. Use the comparison pattern: one group per option containing parallel nodes in the same order, muted tone for what they share and accent tone for the decisive differences.`,
  },
  {
    name: "metaphor",
    title: "Explain with an everyday metaphor",
    description: "Maps an unfamiliar concept onto something familiar.",
    argument: { name: "concept", description: "The concept, e.g. 'a CPU cache'" },
    template: (concept) =>
      `Explain ${concept} with an everyday metaphor in Sketchy. Use the metaphor pattern: one group for the real concept and one for the everyday counterpart, with dashed edges connecting matching elements.`,
  },
  {
    name: "explain-repo",
    title: "Explain a code repository",
    description: "Architecture diagram of a codebase; clicking a box opens the file.",
    argument: { name: "path", description: "Absolute path of the repository" },
    template: (path) =>
      `Read the repository at ${path} and explain its architecture with Sketchy. Draw modules as nodes with absolute file paths, folders or packages as groups and imports or data flow as edges. Then add steps that follow one typical request or command through the system.`,
  },
  {
    name: "explain-circuit",
    title: "Draw the wiring of an Arduino sketch",
    description: "Wiring diagram generated from Arduino code.",
    argument: { name: "sketch", description: "Path of the .ino file or the code itself" },
    template: (sketch) =>
      `Read this Arduino sketch and draw its wiring with Sketchy: ${sketch}\nUse search_parts to find parts and pins, place_part for every component, connect for every wire (red = power, black = GND) and label the pins that matter. Explain the circuit briefly.`,
  },
];

/** Compact mode: short instructions; the syntax lives in the sketch tool's description. */
export const COMPACT_INSTRUCTIONS = `Sketchy draws hand-sketched, interactive diagrams in the chat. Call sketch once with the whole scene; Sketchy computes all positions. Then explain in 2-4 sentences instead of describing the drawing.

Patterns: flow (left-to-right chain + one step per stage), structure (groups for areas, dir down for hierarchies), comparison (one group per option, parallel nodes, !accent on the key difference), metaphor (real vs everyday group, dashed links), picture (a draw block of the thing itself, for atoms, forces, cells, orbits, geometry, machines; prefer it whenever boxes and arrows would hide the idea). 3-12 nodes, labels 1-4 words, details after ~. Icons sparingly; !accent on 1-2 elements. 3-7 steps.

Timelines, cycles, pyramids, funnels, Venn diagrams, tables and mind maps have ready-made blocks; prefer them to building those shapes from boxes. Chemistry gets molecule blocks, geography and history get map blocks, geometry and physics get draw blocks with angle, measure, brace and axes. Processes and algorithms get flowchart blocks (with swimlanes), app and web screens get screen blocks (clean, ios, material or wireframe look) whose pages, taps and modals animate through steps. Real things and what happens to them (cooking, a lab experiment, a day in a life, using a machine) get stage blocks: say what stands on, in, over or next to what, and let @<n> lines move, fill, heat, crack and steam them step by step; recipes add a recipe card that ticks off ingredients. Experiments go on a stage with lab things and a reaction card; builds, repairs and electronics tinkering with workshop things and a kit card; how AI models run gets the inference pack (hardware things, an llm block for next-token generation); chart reading and trade plans get candles and orderbook blocks (trading); anatomy gets body and cell blocks. Write "help <pack>" for the details. Pick the block that shows the idea, any subject; a scene that is just "help <pack>" explains a pack.
If the reply says "Sketchy noticed", fix those spots with edit_sketch before you explain.

Follow-ups: use edit_sketch to change the last drawing; send only what changes. For a new drawing, or after an error about a missing drawing, call sketch with the whole scene and the same ids; elements that stay keep their places.
Circuits: search_parts for types and pins, then part and wire lines (red power, black GND, a resistor with every LED).
Photos: find_image, locate the regions, then sketch with an image line and label lines for the regions. Keep the attribution.
A picture the user shared (or a find_image id): put it under a draw block with "photo <absolute file path or URL>" and draw on it: ring or lasso what matters (circle freely, any size and shape), arrows, text, step marks; give shapes stages so each step shows its own marks and hides the last ones. You see the picture, so place shapes by eye in canvas units; the reply gives each photo canvas size.`;

export const EDIT_SYNTAX = `Change the drawing from the last sketch call without resending it. Same line syntax as sketch; prefer this tool for follow-up changes.
A line for an id that exists replaces that element; a new id adds one. Arrows are matched by their two ends. Give the whole element line.
remove <id> | remove <a> -> <b> | remove <drawing>[<shape name or number, counted from 1>] | remove steps
Inside "draw <id>" lines, named shapes are replaced, an unnamed text with the same words is moved, others are added. Any step line replaces all steps. Other figures are replaced whole.`;

export const COMPACT_SYNTAX = `Draw a whole scene and show it. One element per line:
title <text> | subtitle <text> | dir right|down | theme paper|whiteboard|blueprint|chalk|clay (only when the user asks for that look; the default paper suits every subject, processes too. clay is clean and modern on almost black) | pack <name> (its layout rules)
group <id> <label> [in <parent>]
<id> <label> [@icon] [(cylinder|person|note|circle|rounded|text)] [in <group>] [!accent|!muted] [file=<absolute path>] [~ hover text]
<a> -> <b> [label] [!accent|!muted]   (--> dashed, <-> both ends)
label <id>[.<pin>] <text>      (photo region with spaces: label <image>.<region>: <text>)
image <id from find_image>
step <title>: <text> | <ids to highlight; edges as a->b> (by default the element's own lines glow red and arrows redraw; id:pulse|wiggle|trace|circle|underline|marker|arrow|box[:green|red|blue|orange|purple|yellow] lights or marks it another way; id:zoom also moves the camera onto it, only when the user asks for zooming in)
part <id> <type> [key=value] [caption]   (types and pins: search_parts)
wire <part.pin> -> <part.pin> [red|black|blue|green|yellow|orange|purple|gray|white]
draw <id> [WxH] [in <group>] [: title]   (free drawing on its own canvas, default 100x100, y down; the shape lines follow, later lines paint on top)
  circle [name] x,y r | ellipse [name] x,y rx ry | rect [name] x,y w h (x,y = top left)
  line|arrow|curve [name] x,y x,y … | shape|blob [name] x,y x,y x,y … (closed; curve and blob are smooth)
  arc [name] x,y r from to (degrees, 0 = right, counter-clockwise) | text [name] x,y words [size=14]
  photo [name] [x,y w h] <file path, https URL or find_image id>   (first line; without a box it fills the canvas, which takes the photo's shape: width as given, height to match, e.g. 100x75 for 4:3)
  ring [name] x,y rx [ry] [rotate=20] (pen loop around a spot) | lasso [name] x,y x,y x,y … (loose loop around any area; both red unless color=)
  object <type> [name] x,y [size] [rotate=45] [flip]   (types: ${OBJECT_NAMES.join(", ")}) | icon [name] x,y <lucide name> [size]
  repeat i=0..7: <shape line>   (i in coordinates, {i+1} in names and labels)
  let w = 84-12*a   (names a sub-expression for the lines below; keeps long coordinates short)
  angle [name] x,y cx,cy x,y [r] (arc at the middle point; 90° gets the square) | measure [name] x,y x,y [offset] (dimension line)
  brace [name] x,y x,y [depth] (curly brace, bulging to the right of the way) | axes [name] x,y w h [ticks=10] [~ x name | y name] (x,y = origin) | grid [name] x,y w h [step]
  slider a 0..1 [= 0] [hidden]   (before the shapes using it; coordinates may use a, the reader gets a control unless hidden)
  Options: fill=<color> hatch=<color> color=<color> width=2 --dashed arrow both !accent !muted stage=2 (from 2 on; stage=2..3 only then, stage=..1 gone after 1) along=<shape name>@<0..1> move=<dx>,<dy> ~ label
  Colors: black gray white accent yellow blue red green purple orange. Coordinates may be math: 50+30*cos(1),50. Use ~ label instead of text wherever you can: Sketchy places labels clear of the drawing. $x^2$ works in labels.
  In steps: "| <draw-id>[<shape>]" circles a named shape; "<draw-id>=2" shows only shapes up to stage 2, so a picture can build up (start with stage 1). <draw-id> is the id after draw, never a fixed word: after "draw k" the steps say k=1 and k[ball]; "a=0.5" glides a slider there, which is how things move. Draw a moving shape at its start and shift it with move=40*a,0; a shape with along=wire@a rides on the shape named wire, its own x,y being an offset (usually 0,0). Every step should end in a clear picture: move things all the way, one idea per step, never stop a motion halfway.
timeline|cycle|pyramid|funnel|venn|matrix|mindmap <id> [in <group>] [: title]   (ready-made explanation shapes; entries follow, one per line, a blank line ends them; end an entry with !accent, !muted or ~ small print)
  timeline: <when> | <what>   cycle, pyramid (top first), funnel (top first): <entry>
  mindmap: <centre>, then - <branch>, -- <sub-branch>
  venn: set a Cats, set b Dogs, then a | purrs, a,b | pets   (2 or 3 sets)
  matrix: cols Option | Price | Speed, then Cheap | 1 € | slow
  In steps: "| t[2]" circles the 2nd entry, "t=2" shows only the first 2. Readers open small print by hovering or clicking an entry; a step opens the entry it circles. "timeline t scroll" keeps a long timeline (8+ entries) readable and scrolls to each step's entry.
stage <id> [plain] [: title]   (real things placed by relation, never coordinates; lines follow, a blank line ends them)
  <thing> <id> [on|in|over|above|left of|right of|next to <id>] [key=value …] [!accent] [~ label]   (things: person, tree, car, house, pot, pan, bowl, stove, oven, egg, butter, onion … "help kitchen" lists all; anything else: @<lucide icon>)
  @<n> <id> [new place | floor] [key=value …] [gone]   (from stage n on; step N shows stage N, so @2 is what step 2 changes; a new thing: @2 egg e in b)
  Props: fill=60% color=yellow (containers), heat=0..3 (stove), state=cracked|melted|chopped|fried|cooked (ingredients), lid=on, size=1.5, turn=30, fx=steam|smoke|bubble|sizzle|sparkle|stir|spin (loops). "over <id>" holds a thing tilted above another and pours into it.
  In steps: "| k[pot]" lights the pot up. Moves glide, new things are drawn in, effects keep moving.
recipe <id> [: title]   (serves 2, then one ingredient per line: 200 g flour @1, - a pinch of salt @2 ~ to taste; @n ticks it off in step n, r[2] lights the 2nd; readers get a servings slider)
molecule <id> <SMILES> [full] [in <group>] [: title]   (structural formula, e.g. CCO, c1ccccc1, CC(=O)O; full writes out every C and H; steps circle atoms as m[3], counted in SMILES order)
map <id> [world|europe|africa|asia|middle-east|north-america|south-america|americas|oceania|<country>|west,south,east,north] [: title]   (lines follow, a blank line ends them)
  <English country name> [fill=<color>|hatch=<color>|!accent] [~ label] | place [name] lat,lon [label] [!accent] | route [name:] <place|lat,lon> -> <place|lat,lon> [--dashed] [~ label]
  In steps: "| m[Germany]" or "m[United-Kingdom]" circles a country, "m[berlin]" a place or route; the map zooms to what a step circles. Readers can hover, click, zoom and pan the map themselves.
Icons: @globe, @database, @server (Lucide) or @simple-icons:react. Ids: letters, digits, _ or -.`;
