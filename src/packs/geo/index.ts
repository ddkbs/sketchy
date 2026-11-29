import type { Pack } from "../../core/index.js";
import { mapBlock } from "./block.js";
import type { MapSpec } from "../../figures/types.js";
import { layoutMap } from "./map.js";

/** Maps for geography and history. */
export const geo: Pack = {
  manifest: {
    name: "geo",
    title: "Maps",
    version: "1.0.0",
    minCore: "0.3.0",
    summary: "world, continent and country maps with highlighted countries, places and routes",
    blocks: [
      {
        name: "map",
        syntax: "map <id> [world|europe|…|<country>|west,south,east,north] [: title]",
        summary: "A map; country, place and route lines follow.",
      },
    ],
    docs: `Lines inside a map: "<English country name> [fill=<color>|!accent] [~ label]", "place [name] lat,lon [label]", "route [name:] <place> -> <place> [--dashed]". Steps circle countries as m[Germany] and places as m[berlin], and the map zooms there. Readers can hover, click, zoom and pan.`,
    examples: [{ title: "Germany", scene: "map m europe : Europe\nGermany !accent ~ Germany" }],
  },
  figures: [mapBlock],
  layouts: {
    map: (fig) => layoutMap(fig.id, fig.spec as MapSpec, fig.title),
  },
};
