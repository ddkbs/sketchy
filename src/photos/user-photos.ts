import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, resolve } from "node:path";
import type { PhotoData } from "../figures/types.js";
import { SceneError } from "../scene/builder.js";
import { USER_AGENT } from "./search.js";
import type { PhotoService } from "./service.js";

const MAX_BYTES = 30 * 1024 * 1024;
const MAX_WIDTH = 1280;

/**
 * Loads a photo for a draw block: a find_image id, an http(s) URL or a local
 * file (a picture the user shared). It is shrunk and embedded as a JPEG.
 */
export async function loadPhoto(source: string, service?: PhotoService): Promise<PhotoData> {
  if (/^img-[0-9a-f]{10}$/.test(source)) {
    if (!service) throw new SceneError("find_image ids need the photo features.");
    const c = service.candidate(source);
    const file = await service.localFile(source);
    return {
      ...(await embed(readFileSync(file.path))),
      credit: creditOf(c.title, c.author, c.license),
    };
  }
  if (/^https?:\/\//i.test(source)) {
    const response = await fetch(source, { headers: { "User-Agent": USER_AGENT } });
    if (!response.ok) throw new SceneError(`could not download it (${response.status})`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_BYTES) throw new SceneError("the image is larger than 30 MB");
    return embed(bytes);
  }
  const path = source.startsWith("~/") ? resolve(homedir(), source.slice(2)) : source;
  if (!isAbsolute(path)) throw new SceneError("give the absolute path of the image file");
  if (!existsSync(path)) throw new SceneError("no such file");
  if (statSync(path).size > MAX_BYTES) throw new SceneError("the image is larger than 30 MB");
  return embed(readFileSync(path));
}

/** "File:Mona_Lisa,_by_Leonardo.jpg" by a long author list → a short credit line. */
export function creditOf(title: string, author: string, license: string): string {
  const clip = (text: string, max: number) =>
    text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
  const name = title
    .replace(/^File:/i, "")
    .replace(/\.(jpe?g|png|gif|webp|tiff?|svg)$/i, "")
    .replace(/_/g, " ")
    .trim();
  const by = author
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return [clip(name, 60), by && clip(by, 40), license].filter(Boolean).join(" · ");
}

async function embed(input: Buffer): Promise<PhotoData> {
  const sharp = (await import("sharp")).default;
  let output: Buffer;
  try {
    output = await sharp(input)
      .rotate()
      .resize({ width: MAX_WIDTH, height: MAX_WIDTH, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw new SceneError("this is not an image Sketchy can read (PNG, JPEG, WebP, GIF, HEIC)");
  }
  const meta = await sharp(output).metadata();
  return {
    url: `data:image/jpeg;base64,${output.toString("base64")}`,
    width: meta.width ?? 1,
    height: meta.height ?? 1,
  };
}
