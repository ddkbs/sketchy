/**
 * Pixel size and type of a PNG, JPEG, GIF or WebP file from its header, as a
 * browser shows it (JPEG camera rotation applied). Pure, so it runs anywhere.
 */
export type ImageInfo = { mime: string; width: number; height: number };

export function imageInfo(bytes: Uint8Array): ImageInfo | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii = (at: number, length: number) =>
    String.fromCharCode(...bytes.subarray(at, at + length));
  if (bytes.length < 24) return undefined;
  if (ascii(1, 3) === "PNG")
    return { mime: "image/png", width: view.getUint32(16), height: view.getUint32(20) };
  if (ascii(0, 3) === "GIF")
    return {
      mime: "image/gif",
      width: view.getUint16(6, true),
      height: view.getUint16(8, true),
    };
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return webp(bytes, view, ascii);
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return jpeg(bytes, view);
  return undefined;
}

function webp(
  bytes: Uint8Array,
  view: DataView,
  ascii: (at: number, length: number) => string,
): ImageInfo | undefined {
  const chunk = ascii(12, 4);
  const mime = "image/webp";
  if (chunk === "VP8X") {
    const u24 = (at: number) => bytes[at]! | (bytes[at + 1]! << 8) | (bytes[at + 2]! << 16);
    return { mime, width: u24(24) + 1, height: u24(27) + 1 };
  }
  if (chunk === "VP8L") {
    const bits = view.getUint32(21, true);
    return { mime, width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8 ")
    return {
      mime,
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  return undefined;
}

function jpeg(bytes: Uint8Array, view: DataView): ImageInfo | undefined {
  let at = 2;
  let turned = false;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return undefined;
    const marker = bytes[at + 1]!;
    const length = view.getUint16(at + 2);
    if (marker === 0xe1) turned = exifTurned(view, at + 4, length - 2) || turned;
    // Start-of-frame markers carry the size; C4, C8 and CC are other tables.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      const height = view.getUint16(at + 5);
      const width = view.getUint16(at + 7);
      return turned
        ? { mime: "image/jpeg", width: height, height: width }
        : { mime: "image/jpeg", width, height };
    }
    at += 2 + length;
  }
  return undefined;
}

/** True when the EXIF orientation turns the picture a quarter (values 5 to 8). */
function exifTurned(view: DataView, start: number, length: number): boolean {
  const end = start + length;
  if (end > view.byteLength || length < 14) return false;
  // "Exif\0\0", then a TIFF header saying the byte order.
  if (view.getUint32(start) !== 0x45786966) return false;
  const tiff = start + 6;
  const little = view.getUint16(tiff) === 0x4949;
  const ifd = tiff + view.getUint32(tiff + 4, little);
  if (ifd + 2 > end) return false;
  const count = view.getUint16(ifd, little);
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) return false;
    if (view.getUint16(entry, little) === 0x0112) {
      const orientation = view.getUint16(entry + 8, little);
      return orientation >= 5 && orientation <= 8;
    }
  }
  return false;
}
