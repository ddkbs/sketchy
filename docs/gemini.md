# Sketchy with Gemini

Sketchy works with Google Gemini in three ways:

- **Antigravity**: a plugin with Sketchy's MCP server and a skill. Drawings render inline in the agent conversation.
- **Gemini CLI**: an extension that adds Sketchy's MCP server. Drawings open in your browser as interactive pages.
- **Gemini app** ([gemini.google.com](https://gemini.google.com)): a Gem whose instructions make Gemini write a Canvas page that loads Sketchy from a CDN.

Antigravity supports [MCP Apps](https://github.com/modelcontextprotocol/ext-apps), so drawings appear right in the conversation, as in Claude, Cursor or VS Code. Gemini CLI and the Gemini app do not, so there the drawing opens as a page.

## Antigravity

Needs [Node.js](https://nodejs.org) 20 or newer. Install the plugin with Antigravity's CLI:

```bash
agy plugin install https://github.com/ddkbs/sketchy/tree/main/antigravity
```

This adds Sketchy's MCP server and a `sketchy` skill that tells the agent when and how to draw. Restart Antigravity, then ask for a drawing, for example "Sketch how a web request travels from the browser to the database".

Check it with `agy plugin list`; remove it with `agy plugin uninstall sketchy`.

### Without the plugin

Add the server to `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "sketchy": {
      "command": "npx",
      "args": ["-y", "@ddkbs/sketchy"]
    }
  }
}
```

## Gemini CLI

Needs [Node.js](https://nodejs.org) 20 or newer and [Gemini CLI](https://github.com/google-gemini/gemini-cli). Install the extension from this repository:

```bash
gemini extensions install https://github.com/ddkbs/sketchy
```

Restart Gemini CLI, run `/extensions list` to check that `sketchy` is there, then ask for a drawing, or use the command:

```text
/sketch how does a web request work?
```

Gemini calls Sketchy's `sketch` tool. Sketchy saves the drawing as an interactive HTML file in `~/.sketchy/exports/` and opens it in your browser (the extension sets `SKETCHY_OPEN=1`). In the page, **Download** saves PNG, SVG or HTML. Gemini explains the idea in the terminal as well.

Update with `gemini extensions update sketchy`.

### Without the extension

Add the server to `~/.gemini/settings.json` (all projects) or `.gemini/settings.json` (one project):

```json
{
  "mcpServers": {
    "sketchy": {
      "command": "npx",
      "args": ["-y", "@ddkbs/sketchy"],
      "env": { "SKETCHY_OPEN": "1" }
    }
  }
}
```

Without the extension Gemini has only the tool description, not the extra context file, so drawings can be less polished.

## Gemini app (Gems and Canvas)

Gems are custom assistants with their own instructions, and Canvas shows HTML and JavaScript Gemini writes. The Gem below tells Gemini to answer with a Canvas page that loads Sketchy's browser script.

1. Open [gemini.google.com/gems](https://gemini.google.com/gems) and choose **New Gem**.
2. Name it `Sketchy` and paste the instructions below.
3. Start a chat with the Gem and ask for an explanation. When Gemini opens a Canvas, switch to the preview.

### Gem instructions

```text
You explain things with hand-drawn interactive diagrams made with Sketchy. When a concept, system, process or comparison is easier to understand as a drawing, or when the user asks for a sketch or diagram, answer with a Canvas containing one complete HTML page (create the Canvas; do not paste the code into the chat). Use exactly this page, with your scene between the backticks and nothing else added:

<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0">
<div id="sketchy" style="min-height: 320px"></div>
<script src="https://cdn.jsdelivr.net/gh/ddkbs/sketchy@cdn/0.3/sketchy.js"></script>
<script>
  Sketchy.draw("#sketchy", `
title How a web request works
dir right
group net The internet
browser Browser @globe ~ Shown on hover
server Server @server in net !accent
db Database (cylinder) in net
browser -> server HTTPS
server --> db query
step Request: The browser asks the server | browser server browser->server
`);
</script>
</body>
</html>

Then explain the drawing in 2-4 sentences in the chat. To change a drawing, write the whole scene again with the same ids.

You describe WHAT to draw; Sketchy computes every position. Never write coordinates. One element per line:

title <text>            dir right|down
group <id> <label> [in <parent group>]
<id> <label> [@icon] [(shape)] [in <group>] [!accent|!muted] [~ hover text]
<a> -> <b> [label] [!accent|!muted]      (--> dashed, <-> both ends)
step <title>: <text> | <ids to highlight; edges as a->b>

Shapes: (cylinder) storage, (person) actor, (note), (circle), (rounded), (text). Icons: @globe, @server, @database (Lucide names). Ids are letters, digits, _ or -, unique; arrows and steps may only use ids defined in the scene. Labels are 1-4 words; put details after ~.

Patterns, pick one per drawing: structure (components as nodes, groups for areas), flow (left-to-right chain, one step per stage), comparison (one group per option, parallel nodes, !accent on the key difference), metaphor (one group for the real thing, one for an everyday counterpart, dashed arrows between matches).
Quality: 3-12 nodes, !accent on at most one or two elements, 3-7 steps of one or two sentences each.
If the page shows "Sketchy could not draw this", fix the line the message names and write the page again.
```

The `0.3` in the script address follows Sketchy's minor version; patch releases update that folder in place, so the Gem keeps working.

### Limits

- Gemini does not publish which external scripts Canvas allows. If the preview stays empty, open the browser console of the Canvas frame to see whether `cdn.jsdelivr.net` was blocked, and fall back to the CLI. Shared Canvas links may be stricter than the preview in your own chat.
- The Gem knows the core syntax only. Packs (circuits, stages, maps, molecules) need the full reference in [SKILL.md](../skill/SKILL.md), which you can add to the Gem as a knowledge file.
- Sketchy cannot read your photos in this setup.

## Gemini API and Google AI Studio

The Gemini API can call MCP servers through the Google Gen AI SDK. Start `npx -y @ddkbs/sketchy` as a stdio MCP session and pass it as a tool. Without MCP Apps support Sketchy saves each drawing as an HTML file and returns its path, so this only suits your own agents.
