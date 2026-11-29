/**
 * The built-in packs. Importing this module installs them into the core
 * registry; `general` comes first because it is the fallback.
 */
import { registry, type Pack } from "../core/index.js";
import { circuit } from "./circuit/index.js";
import { data } from "./data/index.js";
import { general } from "./general/index.js";
import { body } from "./body/index.js";
import { geo } from "./geo/index.js";
import { inference } from "./inference/index.js";
import { kitchen } from "./kitchen/index.js";
import { lab } from "./lab/index.js";
import { processPack } from "./process/index.js";
import { science } from "./science/index.js";
import { stagePack } from "./stage/index.js";
import { trading } from "./trading/index.js";
import { ui } from "./ui/index.js";
import { workshop } from "./workshop/index.js";

export const BUILTIN_PACKS: Pack[] = [
  general,
  circuit,
  data,
  science,
  geo,
  processPack,
  ui,
  stagePack,
  kitchen,
  trading,
  lab,
  inference,
  body,
  workshop,
];

for (const pack of BUILTIN_PACKS) if (!registry.pack(pack.manifest.name)) registry.register(pack);

export { registry };
