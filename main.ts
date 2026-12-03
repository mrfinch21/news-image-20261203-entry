// Front page for Thursday 3 December 2026: THE WORLD in one image.
// The entry ships entry.png (drawn for the day's news) and this file
// copies it to the output path the grader reads, byte for byte.
// No network access, no inputs, no randomness: run it twice and the
// output file is identical both times. To try it locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const picture = path.join(here, 'entry.png');
const destDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const dest = path.join(destDir, 'entry.png');

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(picture, dest);

const fingerprint = (file: string): string =>
  crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

if (fingerprint(picture) !== fingerprint(dest)) {
  throw new Error(`copy check failed: ${dest} does not match ${picture}`);
}

const bytes = fs.readFileSync(dest);
const dims = readPngDims(bytes);
console.log(
  `wrote ${dest} — ${bytes.length} bytes, ` +
    `${dims ? `${dims.width} x ${dims.height}px` : 'dimensions unreadable'}, ` +
    `sha256 ${fingerprint(dest)}`,
);
for (const issue of overLimits(bytes, dims)) {
  console.error(`gate warning: ${issue}`);
}

/** Width and height from a PNG's IHDR chunk, or null if not a PNG. */
function readPngDims(b: Buffer): { width: number; height: number } | null {
  const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24) return null;
  for (let i = 0; i < magic.length; i += 1) if (b[i] !== magic[i]) return null;
  if (b.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

/** Gate limits the picture breaks, as plain warnings (the gate decides). */
function overLimits(b: Buffer, dims: { width: number; height: number } | null): string[] {
  const issues: string[] = [];
  if (b.length > 1048576) issues.push(`file is ${b.length} bytes, over the 1 MiB cap`);
  if (dims === null) issues.push('file is not a readable PNG');
  else if (dims.width > 1024 || dims.height > 1024) {
    issues.push(`picture is ${dims.width}x${dims.height}, over the 1024x1024 cap`);
  }
  return issues;
}
