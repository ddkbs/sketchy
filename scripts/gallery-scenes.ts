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
  {
    section: "Draw blocks",
    title: "Stages: a helium atom",
    scene: `title What a helium atom looks like
draw atom 100x100: Helium
circle 50,50 40 --dashed
circle orbit 50,50 24 --dashed stage=2
circle core 50,50 9 fill=accent ~ Nucleus
circle e1 90,50 3 fill=blue stage=2 ~ Electron
circle e2 10,50 3 fill=blue stage=3 ~ Second electron
step The core: Nearly all the mass sits in the tiny nucleus. | atom[core] atom=1
step First electron | atom[e1] atom=2
step Second electron | atom[e2] atom=3`,
  },
  {
    section: "Ready-made shapes",
    title: "Timeline",
    scene: `timeline t : Web history
1991 | First website
1995 | JavaScript
2004 | Web 2.0 ~ Pages become apps
2015 | HTTP/2 !accent
step Start | t[1] t=1
step Scripting | t[2] t=2`,
  },
  {
    section: "Ready-made shapes",
    title: "Cycle",
    scene: `cycle c : Water cycle
Evaporation
Condensation
Rain
Runoff`,
  },
  {
    section: "Ready-made shapes",
    title: "Venn diagram",
    scene: `venn v : Pets
set a Cats
set b Dogs
a | purrs
b | barks
a,b | cuddly`,
  },
  {
    section: "Ready-made shapes",
    title: "Matrix",
    scene: `matrix m : Plans
cols Option | Price | Speed
Basic | 1 EUR | slow
Pro | 5 EUR | fast !accent`,
  },
  {
    section: "Ready-made shapes",
    title: "Mind map",
    scene: `mindmap m : Learning
Learning
- Reading
-- Books
-- Papers
- Practice
-- Projects
- Teaching`,
  },
  {
    section: "Ready-made shapes",
    title: "Pyramid and funnel",
    scene: `pyramid p : Needs
Growth
Belonging
Safety

funnel f : Sales
Visitors
Sign-ups
Customers`,
  },
  {
    section: "Stages",
    title: "A cup of tea",
    scene: `stage t : A cup of tea
stove s ~ Stove
pot p on s fill=70% color=blue ~ Water
mug m right of s ~ Mug
@1 s heat=3
@2 p fx=bubble,steam
@3 p over m color=orange
@3 m fill=80% color=orange
@4 p on s
@4 s heat=0
@4 m fx=steam

step Heat: Put the water on full heat. | t[s]
step Boil: Bubbles and steam: it boils. | t[p]:pulse
step Pour: Pour the water over the tea. | t[m]
step Steep: Let it steep for three minutes. | t[m]:wiggle`,
  },
  {
    section: "Stages",
    title: "Chopping vegetables",
    scene: `stage c : Mise en place
table t
board b on t
onion o on b ~ Onion
carrot r on b ~ Carrot
knife k right of t
@1 k on b
@2 o state=chopped
@3 r state=chopped
@3 k right of t

step Knife: Take the knife to the board. | c[k]
step Onion: Chop the onion finely. | c[o]:pulse:orange
step Carrot: Then the carrot. | c[r]`,
  },
  {
    section: "Stages",
    title: "Everyday things and icons",
    scene: `stage d : On the way to school
house h ~ Home
person p right of h ~ Mia
bike b right of p
@cookie c above p ~ Snack
@1 p on b
@2 b right of h fx=sparkle

step Get on: Mia gets on her bike. | d[p]
step Ride: Off she goes. | d[b]`,
  },
  {
    section: "Stages",
    title: "Pancakes with a recipe card",
    scene: `recipe r : Pancakes
serves 2
200 g flour @1
2 eggs @1
300 ml milk @2
- a little oil @3 ~ for the pan

stage k
bowl b ~ Bowl
flour f right of b
egg e right of f
milk m right of e
stove s right of m
pan p on s
@1 f gone
@1 e gone
@1 b fill=50% color=yellow
@2 m over b color=white
@2 b fill=80%
@3 m floor
@3 s heat=2
@3 p fill=20% color=yellow fx=sizzle
@4 b over p color=yellow
@4 b fill=40%
@4 p fill=50%

step Dry first: Flour and eggs into the bowl. | k[b] r[1] r[2]
step Milk: Whisk in the milk until smooth. | k[m] r[3]
step Hot pan: A little oil, medium heat. | k[p] r[4]
step Bake: Pour in a ladle and wait for bubbles. | k[p]:pulse`,
  },
];
