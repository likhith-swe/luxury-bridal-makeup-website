export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export type AllowedImageType = "image/jpeg" | "image/png" | "image/webp";

/**
 * Checks the real file signature (magic bytes), not the extension or MIME header.
 */
export function detectImageType(buffer: Buffer): AllowedImageType | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * Strips EXIF/APPn/COM metadata segments from a JPEG buffer.
 * Preserves SOI, DQT, DHT, SOF, SOS and image scan data.
 */
export function stripJpegExif(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer;
  }

  const chunks: Buffer[] = [buffer.subarray(0, 2)]; // SOI
  let offset = 2;

  while (offset < buffer.length - 1) {
    if (buffer[offset] !== 0xff) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    const marker = buffer[offset + 1]!;
    // SOS (Start of Scan) - copy rest of file as-is
    if (marker === 0xda) {
      chunks.push(buffer.subarray(offset));
      break;
    }
    // Standalone markers (RST0-RST7, SOI, EOI, TEM)
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd9)) {
      chunks.push(buffer.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }

    if (offset + 4 > buffer.length) break;
    const segLen = buffer.readUInt16BE(offset + 2);
    const segEnd = offset + 2 + segLen;
    if (segEnd > buffer.length) break;

    // Strip APP1..APP15 (0xE1..0xEF, includes EXIF/GPS/XMP) and COM (0xFE)
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadata) {
      chunks.push(buffer.subarray(offset, segEnd));
    }
    offset = segEnd;
  }

  return Buffer.concat(chunks);
}
