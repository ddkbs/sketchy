/**
 * Loads the user's own packs: JSON files in ~/.sketchy/packs and in the
 * folders listed in SKETCHY_PACKS. Local only; the core never reads files.
 */
import { readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { packFromJson, registry as coreRegistry, type PackRegistry } from "../core/index.js";

export function userPackDirs(env: string | undefined = process.env.SKETCHY_PACKS): string[] {
  return [
    join(homedir(), ".sketchy", "packs"),
    ...(env ? env.split(delimiter).filter(Boolean) : []),
  ];
}

/** Installs every pack it can; a broken file is reported, never fatal. */
export function loadUserPacks(
  dirs: string[] = userPackDirs(),
  registry: PackRegistry = coreRegistry,
): { loaded: string[]; errors: string[] } {
  const loaded: string[] = [];
  const errors: string[] = [];
  for (const dir of dirs) {
    let files: string[];
    try {
      files = readdirSync(dir).filter((f) => f.endsWith(".json"));
    } catch {
      continue;
    }
    for (const file of files) {
      const path = join(dir, file);
      try {
        const pack = packFromJson(JSON.parse(readFileSync(path, "utf8")));
        registry.register(pack);
        loaded.push(pack.manifest.name);
      } catch (error) {
        errors.push(`${path}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  return { loaded, errors };
}
