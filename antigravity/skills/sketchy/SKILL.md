---
name: sketchy
description: >-
  Draws hand-sketched, interactive diagrams in the conversation with the Sketchy
  MCP tools: architecture, flows with step-by-step walkthroughs, comparisons,
  metaphors, pictures, circuits, molecules and maps. Use whenever a concept,
  system, process or comparison is easier to understand as a drawing, or when
  the user asks for a sketch, diagram or visual explanation.
---

# Sketchy

Call the `sketch` tool with the whole scene in Sketchy's line syntax (the tool
description lists it). The drawing renders inline in the conversation with
hover details and step navigation. You decide **what** to draw; Sketchy
computes every position, so never pass coordinates (except on the small canvas
of a `draw` block).

## Workflow

1. Pick one pattern:
   - **structure** ("what is it made of?"): components as nodes, groups for
     areas; `dir down` for hierarchies.
   - **flow** ("how does it work?"): a left-to-right chain of nodes and arrows
     plus one `step` per stage.
   - **comparison** ("X vs Y"): one group per option with parallel nodes in the
     same order; `!accent` on the key difference.
   - **metaphor** ("explain it simply"): one group for the real thing, one for
     an everyday counterpart, dashed arrows between matching elements.
   - **picture** ("what does it look like?"): a `draw` block of the thing itself.
2. Call `sketch` once with the scene. For circuits, molecules, maps, stages and
   other packs, call `sketch` with the scene `help <pack>` first to get the
   full syntax.
3. Explain the drawing in 2-4 sentences instead of describing it again.
4. To change the drawing, use `edit_sketch`, or call `sketch` again with the
   whole scene and the same ids.
5. If the tool reports an error, fix the line it names and draw again.

## Example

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
step Data: The server reads from the database | server db server->db
```

## Quality rules

- 3-12 nodes; labels of 1-4 words, details after `~`.
- `!accent` on at most one or two elements; icons sparingly.
- 3-7 steps of one or two sentences each.
- Themes (`theme whiteboard|blueprint|chalk`) only when the user asks for that look.
