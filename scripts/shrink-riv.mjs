// Re-encodes the PNG and JPEG pictures inside public/animations/*.riv as WebP, at the same
// pixel size, so the files download faster. Run it again after exporting a .riv from Rive:
//   node scripts/shrink-riv.mjs
// Then update the sizes in `RIVE_FILES` (src/lib/rive/riveCache.ts).
//
// A picture is stored in a .riv as a length (a LEB128 varuint) followed by the image file, and
// nothing else in the format points at byte positions, so one can be swapped for a smaller one.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const DIR = new URL("../public/animations/", import.meta.url);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_END = Buffer.from([0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff]);

const varuint = (value) => {
  const bytes = [];
  do {
    const low = value % 128;
    value = Math.floor(value / 128);
    bytes.push(value ? low | 0x80 : low);
  } while (value);
  return Buffer.from(bytes);
};

/** The image starting at `start`, if the bytes before it are its exact length. */
const imageAt = (file, start) => {
  // Walk back over the length: its last byte has the high bit clear, the ones before have it set.
  let from = start - 1;
  if (from < 0 || file[from] & 0x80) return null;
  while (from > 0 && file[from - 1] & 0x80 && start - from < 5) from--;
  // The byte before the length can also have its high bit set, so try each possible start.
  for (; from < start; from++) {
    let length = 0;
    for (let i = from, scale = 1; i < start; i++, scale *= 128) length += (file[i] & 0x7f) * scale;
    const end = start + length;
    if (length < 64 || end > file.length) continue;
    const image = file.subarray(start, end);
    const whole = image.subarray(0, 8).equals(PNG)
      ? image.subarray(-8).equals(PNG_END)
      : image.at(-2) === 0xff && image.at(-1) === 0xd9;
    if (whole) return { from, end, image };
  }
  return null;
};

for (const name of readdirSync(DIR).filter((entry) => entry.endsWith(".riv"))) {
  const file = readFileSync(new URL(name, DIR));
  const parts = [];
  let copied = 0;
  let swapped = 0;
  for (let at = 0; at < file.length; at++) {
    if (!file.subarray(at, at + 8).equals(PNG) && !file.subarray(at, at + 3).equals(JPEG)) continue;
    const found = imageAt(file, at);
    if (!found) continue;
    const webp = await sharp(found.image).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toBuffer();
    if (webp.length < found.image.length * 0.9) {
      parts.push(file.subarray(copied, found.from), varuint(webp.length), webp);
      copied = found.end;
      swapped++;
    }
    at = found.end - 1;
  }
  if (!swapped) continue;
  parts.push(file.subarray(copied));
  const out = Buffer.concat(parts);
  writeFileSync(new URL(name, DIR), out);
  console.log(`${name}: ${swapped} pictures, ${file.length} -> ${out.length} bytes`);
}
