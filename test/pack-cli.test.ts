import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runPackCommand } from "../src/cli/pack.js";
import { packTemplate, PackRegistry } from "../src/core/index.js";
import { loadUserPacks } from "../src/packs/user.js";

describe("pack command and loader", () => {
  it("writes a starter pack that validates", async () => {
    const dir = mkdtempSync(join(tmpdir(), "sketchy-pack-"));
    const cwd = process.cwd();
    process.chdir(dir);
    try {
      const lines: string[] = [];
      expect(await runPackCommand(["init", "road-signs"], (l) => lines.push(l))).toBe(0);
      expect(JSON.parse(readFileSync("road-signs.json", "utf8")).name).toBe("road-signs");
      expect(await runPackCommand(["validate", "road-signs.json"], (l) => lines.push(l))).toBe(0);
      expect(lines.at(-1)).toMatch(/is valid/);
      expect(await runPackCommand(["init", "road-signs"], () => {})).toBe(1);
    } finally {
      process.chdir(cwd);
    }
  });

  it("loads pack files and reports broken ones", () => {
    const dir = mkdtempSync(join(tmpdir(), "sketchy-packs-"));
    writeFileSync(
      join(dir, "good.json"),
      JSON.stringify({
        ...packTemplate("good"),
        symbols: { goodsign: packTemplate("x").symbols.sign },
      }),
    );
    writeFileSync(join(dir, "bad.json"), "{ nope");
    const result = loadUserPacks([dir, join(dir, "missing")], new PackRegistry());
    expect(result.loaded).toEqual(["good"]);
    expect(result.errors[0]).toMatch(/bad\.json/);
  });
});
