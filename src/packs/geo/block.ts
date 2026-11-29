import type { FigureBlock } from "../../core/index.js";
import type { MapSpec } from "../../figures/types.js";
import { emptyMap, MAP_REGIONS, parseMapLine, regionBox } from "./map.js";

/** `map <id> [region] [in <group>] [: title]`, then country, place and route lines. */
export const mapBlock: FigureBlock<MapSpec> = {
  keyword: "map",
  core: true,
  kind: "map",
  create(args, { fail }) {
    const region = args || "world";
    if (/\s/.test(region) || !regionBox(region))
      return fail(
        `unknown map region "${region}"; use ${Object.keys(MAP_REGIONS).join(", ")}, a country, or west,south,east,north`,
      );
    return emptyMap(region);
  },
  line: (spec, line, { fail }) => parseMapLine(spec, line, fail),
  layout: () => ({ width: 0, height: 0, prims: [] }),
};
