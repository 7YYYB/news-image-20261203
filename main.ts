import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_DIM = 1024;
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

type ImageInfo = { format: "png" | "jpeg"; width: number; height: number };

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) >>> 0 : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}

function crc32(slice: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < slice.length; i++) {
    crc = CRC_TABLE[(crc ^ slice[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function verifyPng(buf: Buffer): ImageInfo {
  let offset = 8;
  let width = 0;
  let height = 0;
  let sawIDAT = false;
  let sawIEND = false;

  while (offset < buf.length) {
    if (offset + 12 > buf.length) throw new Error("Truncated PNG chunk header");
    const len = buf.readUInt32BE(offset);
    if (offset + 12 + len > buf.length) throw new Error("Truncated PNG chunk payload");
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const expectedCrc = buf.readUInt32BE(offset + 8 + len);
    const actualCrc = crc32(buf.subarray(offset + 4, offset + 8 + len));
    if (actualCrc !== expectedCrc) throw new Error(`PNG CRC-32 mismatch in ${type} chunk`);

    if (offset === 8) {
      if (type !== "IHDR" || len < 13) throw new Error("PNG must start with valid IHDR chunk");
      width = buf.readUInt32BE(offset + 8);
      height = buf.readUInt32BE(offset + 12);
    } else if (type === "IDAT") {
      sawIDAT = true;
    } else if (type === "IEND") {
      if (len !== 0) throw new Error("PNG IEND chunk must have zero length");
      sawIEND = true;
      offset += 12 + len;
      break;
    }
    offset += 12 + len;
  }

  if (!sawIDAT || !sawIEND || offset !== buf.length) {
    throw new Error("Incomplete PNG stream or trailing bytes after IEND");
  }
  return { format: "png", width, height };
}

function verifyJpeg(buf: Buffer): ImageInfo {
  let i = 2;
  let width = 0;
  let height = 0;

  while (i < buf.length) {
    if (buf[i] !== 0xff) throw new Error(`Invalid JPEG marker alignment at byte ${i}`);
    while (i + 1 < buf.length && buf[i + 1] === 0xff) i++;
    if (i + 1 >= buf.length) break;
    const marker = buf[i + 1];
    if (marker === 0xd9) {
      if (i + 2 !== buf.length) throw new Error("Trailing bytes after JPEG EOI marker");
      if (width < 1 || height < 1) throw new Error("JPEG missing SOF dimensions");
      return { format: "jpeg", width, height };
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    if (i + 4 > buf.length) throw new Error("Truncated JPEG segment length");
    const segLen = buf.readUInt16BE(i + 2);
    if (segLen < 2 || i + 2 + segLen > buf.length) throw new Error("Invalid JPEG segment length");
    if (SOF_MARKERS.has(marker) && segLen >= 7) {
      height = buf.readUInt16BE(i + 5);
      width = buf.readUInt16BE(i + 7);
    }
    i += 2 + segLen;
    if (marker === 0xda) {
      while (i + 1 < buf.length) {
        if (buf[i] === 0xff) {
          const next = buf[i + 1];
          if (next === 0xd9) {
            if (i + 2 !== buf.length) throw new Error("Trailing bytes after JPEG EOI marker");
            if (width < 1 || height < 1) throw new Error("JPEG missing SOF dimensions");
            return { format: "jpeg", width, height };
          }
          if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) { i += 2; continue; }
          if (next === 0xff) { i += 1; continue; }
          break;
        }
        i++;
      }
    }
  }
  throw new Error("JPEG missing terminating EOI (0xFFD9) marker");
}

function verifyImage(buf: Buffer): ImageInfo {
  if (buf.length >= 24 && buf.subarray(0, 8).equals(PNG_SIG)) return verifyPng(buf);
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) return verifyJpeg(buf);
  throw new Error("Unsupported image signature: expected PNG or JPEG");
}

const here = dirname(fileURLToPath(import.meta.url));
const data = readFileSync(join(here, "entry.png"));
if (data.length === 0 || data.length > MAX_BYTES) {
  throw new Error(`Image size ${data.length} exceeds limit of ${MAX_BYTES} bytes`);
}
const info = verifyImage(data);
if (info.width < 1 || info.height < 1 || info.width > MAX_DIM || info.height > MAX_DIM) {
  throw new Error(`Dimensions ${info.width}x${info.height} exceed ${MAX_DIM}x${MAX_DIM}`);
}
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = join(outDir, "entry.png");
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, data);
const digest = createHash("sha256").update(data).digest("hex");
process.stderr.write(`verified ${info.format} ${info.width}x${info.height} (${data.length} bytes) sha256=${digest} -> ${outPath}\n`);
