import type { FigureBlock, Pack } from "../../core/index.js";
import { layoutScreen, stateIssues } from "./layout.js";
import { createScreen, screenIcons, screenLine, type Screen } from "./model.js";

const screenBlock = (keyword: string, legacy: boolean): FigureBlock<Screen> => ({
  keyword,
  create: (args, { fail }) => createScreen(args, fail, legacy),
  line: (data, line) => screenLine(data, line),
  icons: screenIcons,
  validate(data) {
    return data.pages.some((p) => p.widgets.some((w) => w.kind !== "note"))
      ? []
      : ["the screen has no widgets"];
  },
  checkState: stateIssues,
  layout: (id, data, title, state) => layoutScreen(id, data, title, state),
});

/** App and web screens: clean, iOS, Material or wireframe, light or dark, with transitions. */
export const ui: Pack = {
  manifest: {
    name: "ui",
    title: "UI screens",
    version: "2.0.0",
    minCore: "0.3.0",
    summary:
      "app and web screens (phone, tablet, browser, desktop) in clean, ios, material or wireframe style, light or dark, with pages, modals, sheets and toasts for user flows",
    layout: { direction: "right" },
    blocks: [
      {
        name: "screen",
        syntax:
          "screen <id> [phone|tablet|browser|desktop] [clean|ios|material|wireframe] [dark] [in <group>] [: title], then widget lines",
        summary:
          "A screen; widgets stack top to bottom. Several screens with arrows between them make a user flow.",
      },
      {
        name: "wireframe",
        syntax: "wireframe <id> [phone|browser|desktop] [: title]",
        summary: "Older name for screen; its tabs line is the tab bar.",
      },
    ],
    docs: `Write only what is on the screen, one widget per line, top to bottom:
nav [<] <title> [| link | *active link] [@icon …]   ("<" adds a back arrow; @search @more add actions)
header <text> [~ subtitle]   text <paragraph>   divider
input <placeholder> [= value] [@icon]   search [placeholder]
button <label> [!accent]   buttons Cancel | Save   (the last one is the primary button)
image [caption]   avatar <name> [~ subtitle]   badge New | Sale
list Inbox (3), Sent, Drafts   (items may have @icon, "~ detail" and a "(n)" count)
card <title> [~ text] [@icon] [!accent]   cards Basic ~ 0 € | Pro ~ 9 € !accent | Team ~ 29 €   (!accent after a card makes it stand out)
toggle <label> [on]   checkbox <label> [on]   radio <label> [on]
tabs Day | *Week | Month   (tabs under the header)   tabbar *Home | Search | Profile   (the bar at the bottom; common labels get icons)
modal <title> [~ text] | Cancel | Delete   sheet <title> | Share | Copy | Delete   toast <text> [| Undo]
note <text>   (a hand-written margin note pointing at the widget above)
page <name> starts another page of the same screen.
Style: clean (default, modern), ios, material or wireframe (a neat sketch), each light or dark ("screen s phone ios dark"). Keep one style per flow.
Steps: s[3] circles widget 3 (widgets count from 1 over the whole block, notes included). s=<page> slides to that page, s=4 shows widgets 1 to 4 (a modal, sheet or toast animates in when revealed), s=tap:5 shows a tap on widget 5 (tap:5.2 on its second item), s=on:6 / off:6 flips a toggle, s=loading:3 shows a list or card loading. Join them with +: s=checkout+tap:2.`,
    examples: [
      {
        title: "Login",
        scene: `screen login phone ios : Login
nav Acme
header Welcome back ~ Sign in to continue
input E-mail
input Password
note Show errors right under the field
button Sign in !accent
text Forgot your password?
tabbar *Home | Search | Profile`,
      },
      {
        title: "Flow",
        scene: `screen a phone : Inbox
nav Mail @search
list Ada ~ Lunch on Friday?, Grace ~ Compiler notes, Linus ~ Patch v2
tabbar *Inbox | Saved | Settings
page Delete
nav < Message
text Ada wrote: Lunch on Friday?
button Delete
modal Delete message? ~ It goes to the trash. | Cancel | Delete
step Inbox: A tap on the first mail | a=tap:2.1
step Open: The message slides in | a=delete+6+tap:6
step Confirm: Deleting asks first | a=delete+tap:7.2`,
      },
      {
        title: "Pricing",
        scene: `screen p browser material : Pricing
nav Acme | Product | *Pricing | Sign in
header Simple pricing ~ Pick the plan that fits
cards Free ~ For trying things | Pro ~ For daily work | Team ~ For companies
toggle Billed yearly on
button Start free trial !accent`,
      },
    ],
  },
  figures: [screenBlock("screen", false), screenBlock("wireframe", true)],
};
