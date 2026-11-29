// Re-takes the README and website screenshots from the real viewer with headless
// Chrome: `npm run screenshots`. Scenes come from the website demo, the test
// fixtures and scripts/screenshot-scenes.ts. Names after `--` retake only those
// shots; animated shots need ffmpeg.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { layoutScene } from "../src/layout/index.js";
import { PartIndex } from "../src/parts/index.js";
import { SceneBuilder } from "../src/scene/builder.js";
import { parseCompact } from "../src/scene/compact.js";
import { fillScene } from "../src/scene/fill.js";
import { BUILTIN_PACKS } from "../src/packs/index.js";
import { SAMPLES } from "../test/fixtures.js";
import {
  BLUEPRINT,
  CAFFEINE,
  DROPLET,
  METAPHOR,
  NIGHT_TRAIN,
  ORDER_FLOW,
  PYTHAGORAS,
  REPO,
  REQUEST,
  SIGNUP_FLOW,
  TRANSFORMER,
  WATER_CYCLE,
  WEB_TIMELINE,
  themed,
} from "./screenshot-scenes.js";

const root = new URL("..", import.meta.url);
const at = (path: string) => new URL(path, root).pathname;
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 5191;
const DARK = "#1f1f1f";

type Fill = (b: SceneBuilder) => Promise<void>;
/** Website demo scenes, in the compact syntax. */
const demo = JSON.parse(readFileSync(at("website/scripts/scenes.input.json"), "utf8")) as Record<
  string,
  string
>;
const fromCompact =
  (source: string): Fill =>
  (b) =>
    fillScene(b, parseCompact(source));
const fromSample =
  (name: string): Fill =>
  async (b) =>
    SAMPLES[name]!(b);
const fromDemo = (name: string): Fill => fromCompact(demo[name]!);
/** A pack's own example, so the README shows what the pack docs promise. */
const fromExample = (pack: string, title: string): Fill => {
  const found = BUILTIN_PACKS.find((p) => p.manifest.name === pack)?.manifest.examples.find(
    (e) => e.title === title,
  );
  if (!found) throw new Error(`no example "${title}" in pack ${pack}`);
  return fromCompact(found.scene);
};

type Shot = {
  scene: Fill;
  mode: "plain" | "toolbar" | "draw" | "chat";
  prompt?: string;
  before?: string;
  after?: string;
  /** Plain drawings: the walkthrough step to show, counted from 0. */
  step?: number;
  circle?: string[];
  note?: string;
  question?: string;
  /** Plain drawings: turn this hidden slider from 0 to 1 and save a looping GIF. */
  animate?: { slider: string; frames: number; fps: number; width: number };
  files: string[];
};

/** Each screenshot: a scene, how it is shown, and where the image goes. */
const SHOTS: Record<string, Shot> = {
  chat: {
    scene: fromDemo("llm"),
    mode: "chat",
    prompt: "How does a language model pick the next word?",
    before:
      "It never sees whole words, only tokens, and then it bets on what comes next. Here is one pass:",
    after:
      "Every token runs through the same layers. The model scores all words it knows, takes one and starts over with the longer text. Click through the five steps.",
    files: ["docs/images/chat.png", "website/public/gallery/chat.png"],
  },
  draw: {
    scene: fromCompact(REQUEST),
    mode: "draw",
    circle: ["cdn"],
    note: "why not the server?",
    question: "Why does the CDN answer most requests?",
    files: ["docs/images/draw.png", "website/public/gallery/draw.png"],
  },
  request: { scene: fromCompact(REQUEST), mode: "plain", files: ["docs/images/request.png"] },
  "request-step": {
    scene: fromCompact(REQUEST),
    mode: "plain",
    step: 4,
    files: ["docs/images/request-step.png", "website/public/gallery/request-step.png"],
  },
  transformer: {
    scene: fromCompact(TRANSFORMER),
    mode: "plain",
    files: ["docs/images/transformer.png"],
  },
  repo: {
    scene: fromCompact(REPO),
    mode: "plain",
    files: ["docs/images/repo.png", "website/public/gallery/repo.png"],
  },
  esp32: {
    scene: fromDemo("circuit"),
    mode: "plain",
    files: ["docs/images/esp32.png", "website/public/gallery/esp32.png"],
  },
  circuit: { scene: fromSample("circuit"), mode: "plain", files: ["docs/images/circuit.png"] },
  comparison: {
    scene: fromSample("comparison"),
    mode: "plain",
    files: ["docs/images/comparison.png"],
  },
  metaphor: { scene: fromCompact(METAPHOR), mode: "plain", files: ["docs/images/metaphor.png"] },
  droplet: {
    scene: fromCompact(DROPLET),
    mode: "plain",
    animate: { slider: "k", frames: 72, fps: 18, width: 800 },
    files: ["docs/images/droplet.gif"],
  },
  geometry: { scene: fromCompact(PYTHAGORAS), mode: "plain", files: ["docs/images/geometry.png"] },
  molecule: { scene: fromCompact(CAFFEINE), mode: "plain", files: ["docs/images/molecule.png"] },
  map: { scene: fromCompact(NIGHT_TRAIN), mode: "plain", files: ["docs/images/map.png"] },
  cycle: { scene: fromCompact(WATER_CYCLE), mode: "plain", files: ["docs/images/cycle.png"] },
  process: { scene: fromCompact(ORDER_FLOW), mode: "plain", files: ["docs/images/process.png"] },
  ui: { scene: fromCompact(SIGNUP_FLOW), mode: "plain", files: ["docs/images/ui.png"] },
  blueprint: { scene: fromCompact(BLUEPRINT), mode: "plain", files: ["docs/images/blueprint.png"] },
  timeline: {
    scene: fromCompact(WEB_TIMELINE),
    mode: "plain",
    files: ["docs/images/timeline.png"],
  },
  stage: {
    scene: fromExample("lab", "Boiling water"),
    mode: "plain",
    step: 1,
    files: ["docs/images/stage.png", "website/public/gallery/stage.png"],
  },
  recipe: {
    scene: fromExample("kitchen", "Scrambled eggs"),
    mode: "plain",
    step: 1,
    files: ["docs/images/recipe.png", "website/public/gallery/recipe.png"],
  },
  workshop: {
    scene: fromDemo("shelf"),
    mode: "plain",
    step: 1,
    files: ["docs/images/workshop.png", "website/public/gallery/workshop.png"],
  },
  inference: {
    scene: fromDemo("llm"),
    mode: "plain",
    step: 2,
    files: ["docs/images/inference.png", "website/public/gallery/inference.png"],
  },
  trading: {
    scene: fromExample("trading", "Risk and reward"),
    mode: "plain",
    files: ["docs/images/trading.png", "website/public/gallery/trading.png"],
  },
  body: {
    scene: fromExample("body", "The way of food"),
    mode: "plain",
    step: 1,
    files: ["website/public/gallery/body.png"],
  },
  ...Object.fromEntries(
    ["paper", "whiteboard", "blueprint", "chalk"].map((theme) => [
      `theme-${theme}`,
      {
        scene: fromCompact(themed(theme)),
        mode: "plain",
        files: [`website/public/gallery/theme-${theme}.png`],
      } satisfies Shot,
    ]),
  ),
};

const only = process.argv.slice(2);
const shots = Object.entries(SHOTS).filter(([name]) => !only.length || only.includes(name));

const parts = await PartIndex.load();
const capture: Record<string, unknown> = {};
for (const [name, { scene, files: _files, ...shot }] of shots) {
  const builder = new SceneBuilder(parts);
  await scene(builder);
  capture[name] = { ...shot, scene: await layoutScene(builder.scene, parts) };
}
mkdirSync(at("build/preview"), { recursive: true });
writeFileSync(at("build/preview/capture.json"), JSON.stringify(capture));

const vite = spawn("npx", ["vite", "--port", String(PORT), "--strictPort"], {
  cwd: root.pathname,
  stdio: "ignore",
});
try {
  await waitFor(`http://localhost:${PORT}/capture.html`);
  const out = at("build/screenshots");
  mkdirSync(out, { recursive: true });
  for (const [name, shot] of shots) {
    const scene = (capture[name] as { scene: { width: number; height: number } }).scene;
    const plain = shot.mode === "plain";
    if (shot.animate) {
      const gif = await animate(name, shot.animate, scene, out);
      for (const file of shot.files) writeFileSync(at(file), gif);
      console.error(`screenshots: ${name} → ${shot.files.join(", ")}`);
      continue;
    }
    const raw = `${out}/${name}.raw.png`;
    execFileSync(
      CHROME,
      [
        "--headless=new",
        "--hide-scrollbars",
        "--force-device-scale-factor=2",
        "--virtual-time-budget=8000",
        `--window-size=${plain ? `${Math.ceil(scene.width)},${Math.ceil(scene.height)}` : shot.mode === "chat" ? "1296,1600" : "1056,1400"}`,
        `--screenshot=${raw}`,
        `http://localhost:${PORT}/capture.html?shot=${name}`,
      ],
      { stdio: "ignore" },
    );
    // Framed shots sit on a dark page; trim it and keep an even margin.
    const image = plain
      ? sharp(raw)
      : sharp(await sharp(raw).trim({ background: DARK, threshold: 4 }).toBuffer()).extend({
          top: 40,
          bottom: 40,
          left: 40,
          right: 40,
          background: DARK,
        });
    const png = await image.png({ compressionLevel: 9 }).toBuffer();
    for (const file of shot.files) {
      writeFileSync(at(file), png);
    }
    console.error(`screenshots: ${name} → ${shot.files.join(", ")}`);
  }
} finally {
  vite.kill();
}

/** Renders every frame of a slider animation and turns them into a looping GIF. */
async function animate(
  name: string,
  { slider, frames, fps, width }: NonNullable<Shot["animate"]>,
  scene: { width: number; height: number },
  out: string,
): Promise<Buffer> {
  const dir = `${out}/${name}-frames`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const shoot = (i: number) =>
    new Promise<void>((resolve, reject) => {
      const state = encodeURIComponent(JSON.stringify({ [slider]: String(i / frames) }));
      const chrome = spawn(
        CHROME,
        [
          "--headless=new",
          "--hide-scrollbars",
          "--force-device-scale-factor=2",
          "--virtual-time-budget=5000",
          `--user-data-dir=${dir}/profile-${i % 8}`,
          `--window-size=${Math.ceil(scene.width)},${Math.ceil(scene.height)}`,
          `--screenshot=${dir}/${String(i).padStart(3, "0")}.png`,
          `http://localhost:${PORT}/capture.html?shot=${name}&state=${state}`,
        ],
        { stdio: "ignore" },
      );
      chrome.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`Chrome: ${code}`))));
    });
  // Eight browsers at a time.
  for (let i = 0; i < frames; i += 8)
    await Promise.all(Array.from({ length: Math.min(8, frames - i) }, (_, j) => shoot(i + j)));
  const gif = `${dir}/${name}.gif`;
  execFileSync(
    "ffmpeg",
    [
      ...["-y", "-loglevel", "error", "-framerate", String(fps), "-i", `${dir}/%03d.png`],
      "-vf",
      `scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];` +
        "[b][p]paletteuse=dither=none:diff_mode=rectangle",
      ...["-loop", "0", gif],
    ],
    { stdio: "inherit" },
  );
  return readFileSync(gif);
}

async function waitFor(url: string): Promise<void> {
  for (let i = 0; i < 100; i++) {
    if (
      await fetch(url)
        .then((r) => r.ok)
        .catch(() => false)
    )
      return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Vite did not start on ${url}`);
}
