import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8")) as {
    version?: string;
    mcpServers?: Record<string, { command: string; args: string[] }>;
  };

const { version, name } = read("package.json") as { version: string; name: string };

describe("client manifests", () => {
  it.each(["antigravity/plugin.json", "gemini-extension.json"])(
    "%s carries the package version",
    (path) => {
      expect(read(path).version).toBe(version);
    },
  );

  it.each(["antigravity/mcp_config.json", "gemini-extension.json"])(
    "%s starts the published package",
    (path) => {
      expect(read(path).mcpServers?.sketchy?.args).toContain(name);
    },
  );
});
