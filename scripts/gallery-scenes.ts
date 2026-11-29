// Showcase scenes for the gallery: core features that belong to no pack.
export const SHOWCASE: { section: string; title: string; scene: string }[] = [
  ...(["paper", "whiteboard", "blueprint", "chalk"] as const).map((theme) => ({
    section: "Themes",
    title: `Theme: ${theme}`,
    scene: `title How a request travels
theme ${theme}
dir right
browser Browser @globe
api API @server !accent
db Database (cylinder)
browser -> api request
api -> db query
db --> api rows
step Request: The browser asks the API. | browser api browser->api
step Query: The API reads the data. | api db api->db`,
  })),
  {
    section: "Step marks",
    title: "Default glow, pulse, wiggle and trace",
    scene: `title Four ways to light a step
dir right
a Client @globe
b Server @server
c Database (cylinder)
a -> b request
b -> c query
step Glow: The default is a green glow. | a
step Pulse: The element breathes. | b:pulse
step Wiggle: The element shakes a little. | c:wiggle
step Trace: The arrow is drawn again as a moving line. | a->b:trace b->c:trace`,
  },
  {
    section: "Step marks",
    title: "Circle, marker and arrow marks",
    scene: `title Pen marks on steps
dir right
a Idea !accent
b Draft
c Review
d Ship
a -> b
b -> c
c -> d
step Circle: A red ring around the idea. | a:circle:red
step Marker: A highlighter over the draft. | b:marker
step Arrow: A hand-drawn arrow points to the review. | c:arrow
step Underline and box: Two more pens. | d:underline:blue d:box:orange`,
  },
  {
    section: "Draw blocks",
    title: "Sliders and stages: a wave",
    scene: `title Sine wave
draw wave 120x80: A wave you can bend
slider a 0.5..2.5 = 1
slider k 1..4 = 2
axes 10,40 100 30 ~ x
curve 10,40 20,40-10*a 40,40 60,40+10*a 80,40 100,40-10*a 110,40 color=blue width=2
text 12,8 amplitude a size=10
step Taller: a stretches the wave | wave a=2
step Back to normal | wave a=1`,
  },
];
