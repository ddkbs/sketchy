import type { Pack } from "../../core/index.js";
import { kitBlock } from "./kit.js";
// Loading the pack puts its things on every stage.
import "./things.js";

/** DIY, woodwork, repairs and electronics tinkering on a stage. */
export const workshop: Pack = {
  manifest: {
    name: "workshop",
    title: "Workshop",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "DIY, woodwork, repairs and electronics on a stage: benches, hand and power tools, screws and planks, paint, an electronics bench, safety gear; things glide into place, drills spin, solder smokes",
    blocks: [
      {
        name: "kit",
        syntax: "kit <id> [: title]",
        summary:
          "A parts-and-tools card: a tools row, then [- ]<qty> [x] <name> [@<step>] [~ note]; ticks off what a step uses.",
      },
    ],
    docs: `Any build or repair is a stage: put the work on the bench or the floor, the tools beside it, and let one @<n> line per step move things into place. Step N shows stage N. Small parts (screws, LEDs) are drawn a bit larger than life; size=2 makes any thing bigger.
Furniture: workbench (put things on it), toolbox and bucket (in it), shelf and sawhorse and vise (on / in), wall (a backdrop: things put in it hang on it at working height; state=brick), ladder.
Hand tools: hammer, mallet, screwdriver (state=flat|phillips), wrench, pliers, saw, hacksaw, chisel, file, pencil, tape-measure (out=1 pulls the tape), ruler, spirit-level (tilt=-5..5 moves the bubble; green when level), square, clamp, vise, utility-knife, scissors, allen-key, staple-gun.
Power tools: drill (on=yes spins the bit; state=drill|driver), jigsaw and sander (on=yes), glue-gun (on=yes lets glue run).
Hardware: screw and nail (state=driven shows only the head), bolt, nut, washer, dowel, wall-plug, hinge, bracket, cable-tie.
Materials: plank (state=whole|cut|drilled; color=blue paints it), panel (color=), brick, pipe (state=straight|elbow), tile (color=), rope, tape (color=), glue, sandpaper.
Paint: paint-can (open=yes, fill=60%, color=red), brush (color= wet tip), roller (color=), paint-tray (fill=, color=). Put a brush in a can ("brush b in c"), a roller in the tray.
Electronics: breadboard (parts put in it are plugged in), pcb (state=blank|populated; parts in it are soldered on), soldering-iron (heat=0..1 glows and smokes), solder, multimeter (state=off|on), battery-pack, led (on=yes glows; color=), resistor, capacitor, switch (state=on|off), wire (color=), motor (on=yes spins), servo (angle=0..180), microcontroller (on=yes), usb-cable.
Safety: gloves (color=), goggles, ear-muffs, mask.
Hold a tool on the work with "on" or "in" (a drill in the wall, a level on the shelf); "@3 d floor" puts it back. Highlight what a step is about (k[d]); its lines glow.
Put a kit card next to the stage: "kit p : Hang a shelf", "tools drill, spirit level", then one part per line ("4 x screw 4x40 @3", "- glue @2 ~ wood glue"; lines without an amount start with "- "). "tools drill@2" ticks that tool off from step 2; @<step> ticks a part off from that step on; p[2] lights the 2nd part, p[tools] the tools row.`,
    examples: [
      {
        title: "Hang a shelf",
        scene: `kit p : Hang a shelf
tools pencil@1, spirit level@1, drill@2, screwdriver@4
1 x shelf with brackets @4
4 x wall plug 6 mm @3
4 x screw 4x40 @4 ~ stainless

stage k
wall w state=brick
shelf s right of w ~ Shelf
spirit-level l right of s ~ Level
drill d right of l ~ Drill
wall-plug u right of d size=3 ~ Plug
screw c right of u size=3 ~ Screw
@1 l in w
@2 l floor
@2 d in w on=yes
@3 d floor on=no
@3 u in w
@4 u gone
@4 s in w
@4 c on s state=driven
@5 l on s tilt=0

step Mark the line: Hold the level on the wall and mark where the shelf goes. | k[l] p[tools]
step Drill: Drill a hole at each mark. | k[d] p[2]
step Plug: Tap a wall plug into every hole. | k[u] p[2]
step Screw on: Screw the shelf to the wall. | k[s] k[c] p[3]
step Check: A green bubble means it hangs level. | k[l]:pulse`,
      },
      {
        title: "Solder an LED",
        scene: `kit p : Solder an LED
tools soldering iron@2, solder@3
1 x blank board @1
1 x LED @1
1 x resistor 330 ohm @1

stage k
pcb b state=blank ~ Board
resistor r right of b ~ Resistor
led l right of r ~ LED
soldering-iron s right of l ~ Iron
solder w right of s ~ Solder
battery-pack e right of w ~ Battery
@1 r in b
@1 l in b
@2 s heat=1
@4 s heat=0
@4 l on=yes

step Place the parts: Push the resistor and the LED through the board. | k[r] k[l] p[1]
step Heat the iron: Let the tip get hot; it should smoke a little. | k[s] p[tools]
step Solder: Touch the tip and the solder to each joint for a second. | k[w]:pulse k[s]
step Test: Connect the battery; the LED lights up. | k[l] k[e]`,
      },
      {
        title: "Paint a plank",
        scene: `kit p : Paint a plank
tools brush@2, sandpaper@1
1 x plank @1
1 x can of paint @2 ~ blue

stage k
sawhorse h ~ Sawhorse
plank b on h ~ Plank
paint-can c right of h ~ Paint
brush u right of c ~ Brush
@1 c open=yes color=blue
@2 u in c color=blue
@3 u on b color=blue
@3 b color=blue
@4 u floor color=blue
@4 c open=no

step Open the can: Lever off the lid and stir. | k[c] p[2]
step Dip the brush: Wipe off the extra on the rim. | k[u] p[tools]
step Paint: Brush with the grain in long strokes. | k[b]:pulse k[u]
step Let it dry: Put the lid back and leave the plank to dry. | k[b]`,
      },
      {
        title: "Cut a board to length",
        scene: `kit p : Cut a board
tools tape measure@1, square@2, pencil@2, saw@3, clamp@3
1 x plank @1

stage k
sawhorse h ~ Sawhorse
plank b on h ~ Plank
tape-measure t right of h ~ Tape measure
square q right of t ~ Square
saw w right of q ~ Saw
clamp c right of w ~ Clamp
goggles g right of c ~ Goggles
@1 t out=1
@2 t out=0
@2 q on b
@3 q floor
@3 c on b
@3 w on b
@4 w floor
@4 c floor
@4 b state=cut

step Measure: Pull out the tape and measure the length you need. | k[t] p[1]
step Mark: Draw a line along the square. | k[q] p[tools]
step Saw: Clamp the board, put on the goggles and saw along the line. | k[w] k[g]
step Done: Two pieces, and a clean edge. | k[b]`,
      },
    ],
  },
  figures: [kitBlock],
};
