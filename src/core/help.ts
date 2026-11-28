import type { PackRegistry } from "./registry.js";

/** One line per pack for the tool description. */
export function packIndex(registry: PackRegistry): string {
  return `Packs (blocks are found automatically; write "help <pack>" as the whole scene for details): ${registry
    .packs()
    .map((p) => `${p.manifest.name} (${p.manifest.summary})`)
    .join("; ")}.`;
}

/** The help text for `help` or `help <pack>`; undefined when the scene is no help request. */
export function helpText(registry: PackRegistry, scene: string): string | undefined {
  const m = scene.trim().match(/^help(?:\s+([a-z][a-z0-9-]*))?$/);
  if (!m) return undefined;
  if (!m[1]) return packIndex(registry);
  const pack = registry.pack(m[1]);
  if (!pack) return `There is no pack "${m[1]}". ${packIndex(registry)}`;
  const p = pack.manifest;
  return [
    `${p.title} (pack ${p.name} ${p.version}): ${p.summary}.`,
    p.docs,
    "Blocks:",
    ...p.blocks.map((b) => `  ${b.syntax}   ${b.summary}`),
    ...(p.layout?.direction
      ? [
          `"pack ${p.name}" lays the scene out ${p.layout.direction === "down" ? "top to bottom" : "left to right"}.`,
        ]
      : []),
    "Example:",
    p.examples[0]!.scene,
  ].join("\n");
}
