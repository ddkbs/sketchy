/**
 * `sketchy pack init <name>` writes a starter pack; `sketchy pack validate
 * <file>` checks a pack and draws its examples, so mistakes show before use.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { figureIssues } from "../figures/index.js";
import { packFromJson, packTemplate, registry } from "../core/index.js";
import "../packs/index.js";
import { PartIndex } from "../parts/index.js";
import { SceneBuilder } from "../scene/builder.js";
import { parseCompact } from "../scene/compact.js";
import { fillScene } from "../scene/fill.js";

const USAGE = `Usage:
  sketchy pack init <name>        write <name>.json, a starter pack
  sketchy pack validate <file>    check a pack and draw its examples
  sketchy pack list               list installed packs`;

export async function runPackCommand(
  args: string[],
  log: (line: string) => void = console.log,
): Promise<number> {
  const [command, arg] = args;
  if (command === "init" && arg) {
    const file = `${arg}.json`;
    if (existsSync(file)) {
      log(`${file} already exists.`);
      return 1;
    }
    writeFileSync(file, `${JSON.stringify(packTemplate(arg), null, 2)}\n`);
    log(`Wrote ${file}. Edit the symbols, then run: sketchy pack validate ${file}`);
    log(`Install it by copying it to ~/.sketchy/packs/ or a folder in SKETCHY_PACKS.`);
    return 0;
  }
  if (command === "validate" && arg) {
    try {
      const pack = packFromJson(JSON.parse(readFileSync(arg, "utf8")));
      registry.register(pack);
      for (const example of pack.manifest.examples) {
        const scene = parseCompact(example.scene);
        const builder = new SceneBuilder(await PartIndex.load());
        await fillScene(builder, scene);
        const issues = [
          ...(scene.notes ?? []),
          ...figureIssues(builder.scene.figures, builder.scene.steps),
        ];
        if (issues.length) throw new Error(`example "${example.title}": ${issues.join("; ")}`);
      }
      log(
        `${pack.manifest.name} ${pack.manifest.version} is valid: ${pack.manifest.blocks.length} symbols, ${pack.manifest.examples.length} examples.`,
      );
      return 0;
    } catch (error) {
      log(`Invalid pack ${arg}: ${error instanceof Error ? error.message : String(error)}`);
      return 1;
    }
  }
  if (command === "list") {
    for (const p of registry.packs()) log(`${p.manifest.name.padEnd(10)} ${p.manifest.summary}`);
    return 0;
  }
  log(USAGE);
  return command ? 1 : 0;
}
