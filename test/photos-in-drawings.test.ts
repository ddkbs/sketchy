import { describe, expect, it } from "vitest";
import { bounds, measure } from "../src/figures/common.js";
import { fitLines } from "../src/packs/general/draw.js";
import { layoutFigure } from "../src/figures/index.js";
import type { DrawSpec } from "../src/figures/types.js";
import { parseCompact } from "../src/scene/compact.js";
import { imageInfo } from "../src/scene/image-size.js";
import { creditOf } from "../src/photos/user-photos.js";
import { photoCanvases, resolvePhotos } from "../src/scene/photos.js";

const PHOTO = { url: "data:image/jpeg;base64,AAAA", width: 800, height: 600 };

describe("photos in drawings", () => {
  it("reads a photo line, with paths that contain spaces", () => {
    const scene = parseCompact(
      "draw pic\nphoto /Users/me/Desktop/Bildschirmfoto 1.png\ncircle 50,40 10 color=red",
    );
    const spec = scene.figures[0]!.spec as DrawSpec;
    expect(spec.shapes[0]!.geo).toEqual({
      g: "photo",
      source: "/Users/me/Desktop/Bildschirmfoto 1.png",
    });
  });

  it("reads a name and a box", () => {
    const spec = parseCompact("draw pic 200x100\nphoto left 0,0 100 100 img-0123456789").figures[0]!
      .spec as DrawSpec;
    expect(spec.shapes[0]).toMatchObject({
      name: "left",
      geo: { g: "photo", source: "img-0123456789", box: { x: "0", y: "0", w: "100", h: "100" } },
    });
    expect(() => parseCompact("draw pic\nphoto 0,0 100")).toThrow(/photo \[name\]/);
  });

  it("shapes the canvas like the photo and draws it under the rest", async () => {
    const input = parseCompact("draw pic\nphoto ~/a.jpg\ncircle 50,40 10");
    const sources: string[] = [];
    await resolvePhotos(input, async (source) => {
      sources.push(source);
      return PHOTO;
    });
    const fig = input.figures[0]!;
    expect(sources).toEqual(["~/a.jpg"]);
    expect((fig.spec as DrawSpec).height).toBe(75);
    expect(photoCanvases(input)).toEqual(["pic 100x75"]);
    const prims = layoutFigure(fig).prims;
    expect(prims[0]).toMatchObject({ t: "photo", url: PHOTO.url });
    expect(prims.some((p) => p.t === "ellipse")).toBe(true);
  });

  it("keeps a long credit within the photo's width", async () => {
    const input = parseCompact("draw pic\nphoto img-0123456789");
    const credit = `${"File:Very_long_title_".repeat(30)} · ${"Some Author, ".repeat(40)} · CC BY-SA 4.0`;
    await resolvePhotos(input, async () => ({ ...PHOTO, credit }));
    const layout = layoutFigure(input.figures[0]!);
    const photo = layout.prims.find((p) => p.t === "photo")!;
    const lines = layout.prims.filter((p) => p.t === "text");
    expect(lines.length).toBeLessThanOrEqual(2);
    expect(lines.at(-1)!.t === "text" && lines.at(-1)!.text.endsWith("…")).toBe(true);
    expect(layout.width).toBeLessThanOrEqual(bounds([photo]).w + 2);
  });

  it("wraps and cuts text to fit", () => {
    expect(fitLines("short", 10, 200, 2)).toEqual(["short"]);
    const long = fitLines("x".repeat(500), 10, 100, 2);
    expect(long).toHaveLength(2);
    for (const line of long) expect(measure(line, 10)).toBeLessThanOrEqual(100);
  });

  it("names the photo in errors and refuses without a loader", async () => {
    const input = parseCompact("draw pic\nphoto /nope.png");
    await expect(
      resolvePhotos(input, async () => {
        throw new Error("no such file");
      }),
    ).rejects.toThrow('Drawing "pic": photo /nope.png: no such file');
    await expect(resolvePhotos(parseCompact("draw pic\nphoto /x.png"))).rejects.toThrow(
      /not available/,
    );
  });
});

describe("photo credits", () => {
  it("turns file titles and long author lists into a short line", () => {
    expect(
      creditOf(
        "File:Mona_Lisa,_by_Leonardo_da_Vinci.jpg",
        "<a href='x'>Leonardo</a>",
        "Public domain",
      ),
    ).toBe("Mona Lisa, by Leonardo da Vinci · Leonardo · Public domain");
    const long = creditOf("x", "A".repeat(200), "CC BY 4.0");
    expect(long.length).toBeLessThan(60);
  });
});

describe("image headers", () => {
  it("reads PNG and GIF sizes", () => {
    const png = new Uint8Array(32);
    png.set([0x89, 0x50, 0x4e, 0x47], 0);
    new DataView(png.buffer).setUint32(16, 640);
    new DataView(png.buffer).setUint32(20, 480);
    expect(imageInfo(png)).toEqual({ mime: "image/png", width: 640, height: 480 });

    const gif = new Uint8Array(32);
    gif.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x20, 0x01, 0xc8, 0x00], 0);
    expect(imageInfo(gif)).toEqual({ mime: "image/gif", width: 288, height: 200 });
  });

  it("reads a JPEG frame and turns it for a portrait EXIF orientation", () => {
    const exif = [
      ...[0x45, 0x78, 0x69, 0x66, 0, 0], // "Exif\0\0"
      ...[0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8], // big-endian TIFF, IFD at 8
      ...[0, 1], // one entry
      ...[0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0], // orientation 6
    ];
    const app1 = [0xff, 0xe1, 0, exif.length + 2, ...exif];
    const sof = [0xff, 0xc0, 0, 17, 8, 0x0b, 0xb8, 0x0f, 0xa0, 3, ...new Array(9).fill(0)];
    const jpeg = new Uint8Array([0xff, 0xd8, ...app1, ...sof]);
    // 4000 wide, 3000 high, stored sideways: shown 3000 x 4000.
    expect(imageInfo(jpeg)).toEqual({ mime: "image/jpeg", width: 3000, height: 4000 });
  });
});
