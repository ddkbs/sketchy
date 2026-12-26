# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `theme clay`: a second manner of drawing for dark pages. Clean geometry with very round corners, Geist instead of handwriting, quiet surfaces on a transparent background, calm connectors, and glossy clay where a scene marks something or shows a thing. Steps, hover, sliders and SVG, PNG and HTML exports work as in the other themes.
- Antigravity: a plugin with Sketchy's MCP server and a skill, installed with `agy plugin install https://github.com/ddkbs/sketchy/tree/main/antigravity`; drawings render inline in the conversation.
- Gemini: a Gemini CLI extension (`gemini extensions install https://github.com/ddkbs/sketchy`) with Sketchy's MCP server, a context file and a `/sketch` command, and ready-made Gem instructions for the Gemini app. Drawings open as interactive pages in the browser. See `docs/gemini.md`.

### Fixed

- Phones: inline drawings in the Claude app no longer shrink to unreadable text. On narrow screens a flow turns downwards when that keeps it larger, wide drawings keep a minimum size and scroll sideways, the drawing tools sit above the drawing on touch screens, and step dots stay round.

## [0.3.0] - 2026-11-30

### Added

- Stages (`stage` pack): real things placed by how they relate (`pan p on s`, `egg e in b`, `bowl b right of s`, `over`, `above`, `next to`), never by coordinates, drawn at about their real size. `@<n>` lines change a stage from step n on: things move and glide there, fill up, heat up, crack, melt, get chopped or leave; `over` tilts a thing above another and pours into it. Step N shows stage N by default. Looping effects keep moving in the viewer: steam, smoke, bubbles, sizzle, sparkle, stirring, spinning and flames that flicker. Anything without a drawing stands in as a Lucide icon (`@cheese c on b`).
- Kitchen pack: pot, pan, bowl, glass, mug, plate, board, knife, spoon, whisk, stove with flames, oven, table, timer and ingredients with states (eggs crack, fry or scramble, butter melts, onions get chopped, pasta cooks …).
- Recipe cards (`recipe <id>`): ingredients with amounts and units, ticked off in the step that uses them, scaled by a servings slider the reader drags.
- Steps light things up: by default a highlighted element's own lines glow in the red pen for a moment and stay tinted, other colors on request, arrows redraw themselves, and new marks `pulse`, `wiggle` and `trace` join `circle`, `underline`, `marker`, `arrow` and `box`. Exported steps keep the glow.
- Camera zoom on request: `id:zoom` lights an element up and glides the view onto it; the next step without zoom shows the whole drawing again. Step exports keep the zoom.
- Workshop pack: 73 things for building and repairing, from workbench, hand and power tools, screws, plugs and brackets to planks, paint and an electronics bench (soldering iron, LEDs, motors, servo, microcontroller); drills spin, irons smoke, planks get cut, drilled and painted. A `kit` card lists tools and parts and ticks them off step by step.
- Trading pack: `candles` charts with support, resistance, zones, moving averages, trend lines, callouts and a trade plan box (entry, stop, target with the R multiple), each appearing from its step; an `orderbook` ladder that trades eat into.
- Lab pack: beakers, flasks, test tubes, burners, tripods, stands, thermometers, droppers, a balance and more, with fill levels, colors and heat; a `reaction` card that writes formulas with subscripts and builds up from reactants to products.
- Inference pack: GPUs, CPUs, memory, racks, nodes, switches and cooling whose fans spin under load; an `llm` block that walks through tokens, embeddings, layers with attention, next-token odds and the KV cache.
- Body pack: a `body` with organs, labels and animated flows (food, blood) between them, and a `cell` block for animal and plant cells with their organelles.
- A gallery for contributors: `npm run gallery` shows every pack example and showcase drawing on one local page, with steps and a theme switch.
- Packs: Sketchy's blocks now come in packs with a manifest (name, blocks, layout rules, docs, examples): `general` as the fallback, `circuit`, `data`, `science`, `geo`, and the new `process` and `ui`. It stays one `sketch` tool; a block keyword finds its pack, `<pack>.<block>` works too, and `pack <name>` applies the pack's layout rules.
- `help` and `help <pack>` as the whole scene return the pack docs, and the tool description lists the installed packs in one line.
- Flowcharts (`process` pack): start, task, decision, input/output, event, timer and end items ranked along their arrows, with optional swimlanes (`lane <name>`).
- App and web screens (`ui` pack): `screen <id> phone|tablet|browser|desktop clean|ios|material|wireframe [dark]` with nav and tab bars, headers, inputs, search, buttons, images, lists, cards, toggles, checkboxes, radios, tabs, badges, avatars, modals, sheets, toasts and hand-written margin notes. Pages, taps, toggles, loading lists and modals animate from step to step, hover and press respond in the viewer, and several screens with arrows make a user flow. Older `wireframe` blocks still render, in the new default look.
- Themes: `theme whiteboard`, `theme blueprint` and `theme chalk` next to the default `paper`, for every pack. The viewer's toolbar, steps, sliders, download panel and tooltips follow the theme with readable contrast.
- Interactive maps: hovering names a country, a click flies to it, the wheel or a pinch zooms, dragging pans, a double click resets, and steps fly the map to the countries they mark. Keyboard: Tab, Enter, + and −, arrows and 0.
- Interactive timelines: entries open their small print on hover, click or Enter, steps open the entry they mark, and `timeline <id> scroll` keeps a long timeline readable and scrolls to each step's entry.
- Your own packs: JSON files in `~/.sketchy/packs` or `SKETCHY_PACKS` with symbols written in the draw language; they cannot run code. `sketchy pack init`, `pack validate` and `pack list` help writing them.
- "Sketchy noticed" now catches a misspelled block keyword that fell back to a box and names the block that was probably meant.
- Download single steps: in drawings with steps, **Download** lets you pick steps and PNG, SVG or HTML, and saves one file per step.
- Free circling in drawings: `ring` draws a pen loop around a spot and `lasso` a loose loop around any area, both in red unless another color is given.
- Stage ranges: `stage=2..3` shows a shape only in those stages and `stage=..1` hides it after stage 1, so steps can swap marks instead of piling them up.
- Animated steps: shapes that a step brings in are drawn on like a pen, one after another, shapes it hides fade out, and step marks draw themselves on.
- Draw on your own pictures: a `photo` line puts a picture under a `draw` block, from a file path, an https URL or a `find_image` id, and circles, arrows, text and step marks go on top. The canvas takes the picture's shape. In the chat skill, uploaded files work the same way.
- Step marks: a step can mark each target its own way, with a circle, a short underline, a highlighter stroke or a pointing arrow, in red, blue, green, orange, purple or yellow (`step Title: text | dns:circle:blue db:underline a->b:marker`).

- Export picks slides for every drawing: the whole drawing and any steps, as PNG, SVG or HTML, either one file per slide or all in one file (an HTML page with every slide and its caption, or one tall picture). Drawings without steps get HTML too.

### Changed

- The blueprint theme draws on faint squared paper, like a cutting mat.
- Steps no longer draw a red box around what they are about; the element lights up instead (`id:box` still draws the box). Photos, which cannot glow, keep the red box.
- Flowcharts stay on paper unless a theme is asked for, and read more cleanly: steps keep to their row, yes/no labels sit at the decision, loops run back below their lane, and lanes have tinted heads.
- Exports draw the whole drawing afresh, so a zoomed map or folded timeline still exports complete and readable without scripts.

### Fixed

- Dependencies: zod 4.6.6 or later, and updated hono, ip-address, qs and other transitive packages with known security advisories.
- Flowchart items read `!accent` anywhere and `~ small print`, which shows under the label instead of as literal text.
- Dark themes no longer show light corners around the drawing in the chat: the page takes the paper color and the frame is square.
- Flowchart swimlanes: the lane head widens to the longest word, so names like "Geschäftsführung" no longer break mid-word.
- A drawing wider than its card fades out at the hidden edge, so it is clear that it scrolls sideways (overlay scrollbars stay invisible on macOS).
- The did-you-mean hint now also covers misspelled block headers with arguments, survives an error further down, and points chart types to `chart <id> <type>`. A line that ends a plot or chart block early gets a note, and `help data` shows chart rows (`Q1 | 10`).
- Terminal images drew only part of some icons (a circle after a path went missing).
- Steps that set or circle an unknown id now name the scene's drawings and sliders and suggest the right one ("did you mean k?"). The docs use `<draw-id>` instead of the example name `pic`, which models copied literally.
- Exporting a step keeps its marks and dimmed elements; before, every export showed the whole drawing.
- Long photo credits no longer stretch a drawing without end: they are shortened and wrapped to two lines under the photo.
- The Download button in the export panel did nothing where the viewer runs in a sandboxed frame without form permission; it now starts the download directly.

## [0.2.0] - 2026-11-12

### Added

- Free drawing: a `draw` block with circles, ellipses, rectangles, lines, arrows, smooth curves, closed shapes, arcs and text on its own canvas, for pictures that boxes and arrows cannot show. It sits in a scene like a node. Sketchy places its labels, and steps can highlight single shapes or build the picture up in stages. Drawings also offer ready-made objects (person, car, tree, gear and more), icons, `repeat`, and sliders that move shapes, shifted as one piece with `move=` or along a path, by hand or step by step.
- Geometry helpers in drawings: `angle` (with the right-angle square), `measure` (dimension lines), `brace`, `axes` and `grid`, plus `let` to name a sub-expression.
- Molecules: `molecule <id> <SMILES>` draws the structural formula, rings, double bonds and hydrogens included.
- Maps: `map <id> <region>` with countries to colour, places by latitude and longitude, and routes between them (Natural Earth outlines).
- After drawing, Sketchy tells the AI about overlapping text and shapes that leave their canvas, at the start and in every step, so it can fix them before the user looks.
- Ready-made explanation shapes where the AI only names the contents: `timeline`, `cycle`, `pyramid`, `funnel`, `venn`, `matrix` and `mindmap`.
- `edit_sketch`: follow-up changes send only what changes instead of the whole scene.
- Setup instructions for Codex (`codex mcp add` and `config.toml`).

### Fixed

- In clients without MCP Apps (OpenCode, for example), `sketch` no longer claims the user sees the drawing. It saves an interactive, offline HTML file to `~/.sketchy/exports/`, returns its path and asks the AI to explain the diagram fully in text. `SKETCHY_OPEN=1` opens the file in the browser. Clients with MCP Apps behave as before.

## [0.1.8] - 2026-11-04

### Added

- Drawing mode: mark up a sketch with a red pen, a highlighter, notes and an eraser, then send a question to the AI together with the marked-up drawing and the names of the elements you marked. Marks are kept in SVG, PNG and Excalidraw exports.
- Export a drawing as an Excalidraw file (`.excalidraw`) to keep editing it on excalidraw.com: shapes, labels, groups and bound arrows stay editable; parts, icons and photos come along as images, photo credits included.
- A faint "sketchy" signature in the bottom-right corner of every drawing and export.

### Changed

- The website, README and package description name Cursor and VS Code next to Claude.
- The error for an expired drawing no longer assumes the client is Claude.
- The compact `sketch` syntax documents `file=<absolute path>` for nodes that link to source files.

## [0.1.7] - 2026-11-03

### Added

- Sketchy is on npm as `@ddkbs/sketchy`: `npx -y @ddkbs/sketchy` starts the server in Claude Code, Cursor, VS Code and other MCP clients, on every platform Node.js runs on.
- One-click install links for Cursor and VS Code on the website and in the README.
- Cursor plugin manifest (`.cursor-plugin/plugin.json` and `mcp.json`) for the Cursor Marketplace.
- Releases publish the npm package once the GitHub release is published.

### Changed

- The npm package leaves out the photo-labeling runtime (transformers.js, about 470 MB) and installs it into the data folder the first time a model is picked. The desktop extension still ships it.
- Claude Code in the terminal no longer needs a clone of the repository.

## [0.1.6] - 2026-11-02

**Efficiency update.** Claude now describes scenes in a compact line syntax and sees one short tool instead of fifteen. Measured with Claude Sonnet on five topics:

- Claude writes **41% fewer tokens per drawing** than with JSON scenes (686 instead of 1,168), and 29% fewer than for a plain-text answer.
- The tool definitions shrink by **88%**, from about 4,100 to about 500 tokens.
- A first drawing costs ~$0.043 instead of ~$0.059. Over a session of six questions Sketchy is now **cheaper than plain text** ($0.58 against $0.61) and 23% cheaper than before ($0.75).

### Added

- `sketchy-skill-0.1.6-pinned.zip` (added to the release after publication): a chat skill that loads the browser bundle from a fixed commit and verifies it with a Subresource Integrity hash. Every later release ships one too ([#1](https://github.com/ddkbs/sketchy/issues/1)).
- `sketchy-0.1.6-cursor-<platform>.zip` (added to the release after publication): the server as a plain folder for Cursor and other clients configured through `mcp.json`, with setup steps in the README. Every later release ships them too.
- Compact scene syntax for the `sketch` tool, the chat skill and the browser bundle (`browser -> server HTTPS`, `step Request: … | browser browser->server`), with tolerant parsing and errors that name the line.
- Follow-up drawings keep the order and places of the elements the previous drawing already showed, also when a back-edge closes a cycle.
- `SKETCHY_FORMAT=json` restores the JSON `sketch` tool and the incremental tools.

### Changed

- The extension offers `sketch`, `search_parts` and the photo tools; photos join a scene with an `image` line and region labels (`label <image>.<region>: <text>`).
- The chat skill uses the compact syntax.

## [0.1.5] - 2026-11-02

### Fixed

- Photo labeling no longer crashes the Claude desktop app: its built-in Node exits during inference with the medium and large models, so the app offers only the small model and falls back to it when a larger one was chosen elsewhere. Claude Code in the terminal keeps all three.

### Changed

- The project description, README, manifest and website describe Sketchy as a chat skill plus an extension for coding; the website showcases labeled photos.

## [0.1.4] - 2026-11-02

### Changed

- The chat skill loads the browser bundle of the current minor version, which every patch release refreshes, so installed skills pick up fixes without a new upload.
- The install guide starts with one question, where you use Claude: the skill for the chat, the extension for coding.

## [0.1.3] - 2026-11-02

### Added

- Skill for the Claude chat (`sketchy-skill-<version>.zip` on each release): Claude draws inline with its visualization tool, which loads Sketchy's browser bundle from jsDelivr. A bundled render script writes a standalone HTML page where no inline visualization is available.
- Browser bundle (`npm run build:web`) that lays out and draws a scene on any page; releases publish it to the `cdn` branch.

### Changed

- Hosts that cannot save files no longer show the SVG and PNG buttons.

## [0.1.2] - 2026-11-01

### Fixed

- SVG and PNG export now saves real files in hosts without file downloads, such as Claude: the local server opens the system's save dialog (macOS, Windows, Linux with zenity) and falls back to the Downloads folder. This replaces the save sheet from 0.1.1. After updating the extension, quit and reopen Claude so it loads the new viewer.

## [0.1.1] - 2026-11-01

### Added

- Install steps for Claude Code in the terminal.

### Fixed

- The SVG and PNG buttons now work in hosts without file downloads: the export opens as an image to save, drag out or copy.

## [0.1.0] - 2026-10-31

### Added

- Scene model with validated tools (`sketch`, `add_box`, `add_node`, `add_group`, `add_edge`, `label`, `add_step`, …); Claude describes structure, never coordinates.
- Automatic layout with elkjs: nested groups, orthogonal edge routing, edge labels and collision-free callout labels; picks the more readable flow direction.
- MCP App viewer with a consistent hand-drawn style (rough.js, Kalam handwriting font, fixed palette), hover details and click-to-open files in VS Code, Cursor, Windsurf or Zed.
- Step-by-step walkthroughs that circle the relevant elements and fade the rest.
- SVG and PNG export with embedded fonts.
- Part library of 50 wokwi-elements parts in a SQLite index with pin aliases (`D13`, `GND`, `anode`), plus `place_part`, `connect` and routed wires.
- Photo labeling: licensed photo search (Wikimedia Commons, Openverse), local Florence-2 grounding with OCR, annotated previews for verification, and a model picker with download progress.
- Explanation patterns (structure, flow, comparison, metaphor, repository, circuit) as server instructions and prompts.
- Streamable HTTP mode for remote deployments.
- MCP Bundle packaging for Claude Desktop, robust against unset extension settings.
- Viewer fallback that fetches the drawing by view id when a host does not forward result metadata.

### Known limitations

- Drawings appear in Claude Code sessions of the Claude desktop app. The regular Claude chat does not display views from local extensions yet; support is planned.
- Photo labeling is not available on Intel Macs (no ONNX Runtime build for macOS x64).

[Unreleased]: https://github.com/ddkbs/sketchy/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/ddkbs/sketchy/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ddkbs/sketchy/compare/v0.1.8...v0.2.0
[0.1.8]: https://github.com/ddkbs/sketchy/compare/v0.1.7...v0.1.8
[0.1.7]: https://github.com/ddkbs/sketchy/compare/v0.1.6...v0.1.7
[0.1.6]: https://github.com/ddkbs/sketchy/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/ddkbs/sketchy/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/ddkbs/sketchy/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/ddkbs/sketchy/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/ddkbs/sketchy/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/ddkbs/sketchy/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/ddkbs/sketchy/releases/tag/v0.1.0
