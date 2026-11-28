import type { Pack } from "../../core/index.js";

/** Breadboard circuits from real part outlines with pins. */
export const circuit: Pack = {
  manifest: {
    name: "circuit",
    title: "Circuits",
    version: "1.0.0",
    minCore: "0.3.0",
    summary: "Arduino and breadboard circuits with real parts, pins and colored wires",
    layout: { direction: "right" },
    blocks: [
      {
        name: "part",
        syntax: "part <id> <type> [key=value] [caption]",
        summary: "A component; find types and pins with search_parts.",
      },
      {
        name: "wire",
        syntax: "wire <part.pin> -> <part.pin> [color]",
        summary: "A wire between two pins.",
      },
    ],
    docs: `Read the code first (pinMode, digitalWrite, analogRead, libraries), then search_parts for part types and pin names. Place every component with a part line and connect pins with wire lines.
Wire colors: red for power, black for GND, other colors for signals. Put a resistor in series with every LED. Label the pins that matter with "label <part>.<pin> <text>".`,
    examples: [
      {
        title: "Blink",
        scene:
          "pack circuit\npart uno arduino-uno\npart led1 led color=red Status LED\nwire uno.13 -> led1.A green",
      },
    ],
  },
};
