// Writes sketchy-gallery.html: the whole gallery in one file that opens without a server.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const run = (cmd: string, args: string[]) =>
  execFileSync(cmd, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });

run("npx", ["tsx", "scripts/gallery-data.ts"]);
run("npx", ["vite", "build", "-c", "vite.gallery.config.ts", "--logLevel", "warn"]);
const page = readFileSync(new URL("build/gallery/gallery.html", root), "utf8");
const data = readFileSync(new URL("build/preview/gallery.json", root), "utf8");
// "</" would end the script early inside the page.
const script = `<script>window.__GALLERY__ = ${data.replace(/<\//g, "<\\/")};</script>`;
const out = page.replace("<head>", `<head>\n${script}`);
writeFileSync(new URL("sketchy-gallery.html", root), out);
console.error(`gallery-html: wrote sketchy-gallery.html (${Math.round(out.length / 1024)} KB)`);
