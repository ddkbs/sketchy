/**
 * Pixels to a PNG data URL. The browser's canvas does it where there is one;
 * the server renderer has none, so the file is put together by hand.
 */
export function pngUrl(width: number, height: number, rgba: Uint8ClampedArray): string {
  return viaCanvas(width, height, rgba) ?? byHand(width, height, rgba);
}

function viaCanvas(width: number, height: number, rgba: Uint8ClampedArray): string | undefined {
  if (typeof ImageData !== "function") return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return undefined;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  return canvas.toDataURL("image/png");
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC[(c ^ b) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A zlib stream of stored blocks: valid everywhere, just not small. */
function stored(data: Uint8Array): Uint8Array {
  const blocks = Math.ceil(data.length / 65535);
  const out = new Uint8Array(data.length + blocks * 5 + 6);
  out[0] = 0x78;
  out[1] = 0x01;
  let at = 2;
  for (let i = 0; i < data.length; i += 65535) {
    const part = data.subarray(i, i + 65535);
    const n = part.length;
    out.set([i + 65535 >= data.length ? 1 : 0, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255], at);
    out.set(part, at + 5);
    at += n + 5;
  }
  let a = 1;
  let b = 0;
  for (const v of data) {
    a = (a + v) % 65521;
    b = (b + a) % 65521;
  }
  new DataView(out.buffer).setUint32(at, ((b << 16) | a) >>> 0);
  return out;
}

type Zlib = { deflateSync(data: Uint8Array): Uint8Array };

function byHand(width: number, height: number, rgba: Uint8ClampedArray): string {
  // Each row starts with its filter byte (0: none).
  const raw = new Uint8Array(height * (width * 4 + 1));
  for (let y = 0; y < height; y++)
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  const node = (globalThis as { process?: { getBuiltinModule?(name: string): unknown } }).process;
  const zlib = node?.getBuiltinModule?.("node:zlib") as Zlib | undefined;
  const chunk = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(data.length + 12);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
    return out;
  };
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 6, 0, 0, 0], 8);
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", zlib ? new Uint8Array(zlib.deflateSync(raw)) : stored(raw)),
    chunk("IEND", new Uint8Array(0)),
  ];
  let binary = "";
  for (const part of parts)
    for (let i = 0; i < part.length; i += 8192)
      binary += String.fromCharCode(...part.subarray(i, i + 8192));
  return `data:image/png;base64,${btoa(binary)}`;
}
