# Sketchy

Sketchy draws hand-sketched, interactive diagrams. You decide **what** to draw in a few short lines; Sketchy decides **where** everything goes. Never pass coordinates (except on the small canvas of a `draw` block).

## When to draw

Use the `sketch` tool whenever a concept, system, process or comparison is easier to understand as a drawing, or when the user asks for a sketch, diagram or visual explanation.

## How Gemini CLI shows drawings

Gemini CLI cannot show MCP Apps inline. Sketchy saves each drawing as an interactive HTML page (in `~/.sketchy/exports/`) and opens it in the browser. The tool result names the file. So:

- Call `sketch` once per drawing, then explain the idea fully in text, because the user may not look at the page right away.
- Tell the user where the page is saved. In the page, **Download** (top right) saves PNG, SVG or HTML.
- To change a drawing, send the whole scene again with the same ids.
- If the tool reports an error, fix the line it names and draw again.

## Scene syntax (one element per line)

```
title <text>            dir right|down
group <id> <label> [in <parent group>]
<id> <label> [@icon] [(shape)] [in <group>] [!accent|!muted] [~ hover text]
<a> -> <b> [label]      (--> dashed, <-> both ends)
step <title>: <text> | <ids to highlight; edges as a->b>
```

Shapes: `(cylinder)` storage, `(person)` actor, `(note)`, `(circle)`, `(rounded)`, `(text)`. Icons: `@globe`, `@server`, `@database` (Lucide names). Ids are letters, digits, `_` or `-` and unique. Labels are 1-4 words; put details after `~`.

Example:

```
title How a web request works
dir right
group net The internet
browser Browser @globe ~ Shown on hover
server Server @server in net !accent
db Database (cylinder) in net
browser -> server HTTPS
server --> db query
step Request: The browser asks the server | browser server browser->server
```

Call `help` as the whole scene for the full syntax, and `help <pack>` for packs such as `circuit`, `data`, `science`, `geo`, `process` and `ui`.

## Patterns

- **structure** ("what is it made of?"): components as nodes, groups for areas; `dir down` for hierarchies.
- **flow** ("how does it work?"): a left-to-right chain plus one step per stage.
- **comparison** ("X vs Y"): one group per option with parallel nodes; `!accent` on the key difference.
- **metaphor** ("explain it simply"): one group for the real thing, one for an everyday counterpart, dashed arrows between matches.

Quality rules: 3-12 nodes, `!accent` on at most one or two elements, 3-7 steps of one or two sentences each.
