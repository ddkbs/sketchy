import type { Pack } from "../../core/index.js";
import { wireframe } from "./wireframe.js";

/** App and web screens as hand-drawn wireframes. */
export const ui: Pack = {
  manifest: {
    name: "ui",
    title: "UI wireframes",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "phone, browser and desktop wireframes with nav bars, inputs, buttons, lists, cards, toggles, tabs and margin notes",
    layout: { direction: "right" },
    blocks: [
      {
        name: "wireframe",
        syntax: "wireframe <id> [phone|browser|desktop] [in <group>] [: title], then widget lines",
        summary:
          "A screen; widgets stack top to bottom. Put several in a row with arrows for a user flow.",
      },
    ],
    docs: `Widgets, one per line: nav <title>, header <text>, text <paragraph>, input <placeholder>, button <label> [!accent], buttons Cancel | Save [!accent: the last one], image [caption], list a, b, c, card <title> [~ <text>] [!accent], toggle <label> [on], checkbox <label> [on], tabs Home | *Search | Profile (* marks the active tab), note <text> (a margin note pointing at the widget above).
For a flow, draw several wireframes and connect them with scene arrows: login -> home tap Sign in. Steps circle widgets by number (w[3]) and reveal them with w=2.`,
    examples: [
      {
        title: "Login",
        scene: `wireframe login phone : Login
nav Acme
header Welcome back
input E-mail
input Password
note Show errors right under the field
button Sign in !accent
text Forgot your password?
tabs *Home | Search | Profile`,
      },
    ],
  },
  figures: [wireframe],
};
