// THE WORLD — Thursday, 3 December 2026.
// A make.fun news-image entry (Node 22, standard library only).
// The front page is the entry.png beside this file, drawn for this day's
// news; this program copies it, byte for byte, to /output/entry.png.
// It takes no network and no input, so every run writes the same bytes.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Verify the copy is byte-identical: hash both files and compare.
const sha = (p: string): string => createHash('sha256').update(readFileSync(p)).digest('hex');
const fromHash = sha(source);
const toHash = sha(target);
if (fromHash !== toHash) throw new Error(`main.ts: copy mismatch: ${source} != ${target}`);
const targetBytes = readFileSync(target);
const dims = pngDims(targetBytes.subarray(0, 24));
console.log(
  `main.ts: wrote ${target} (${targetBytes.length} bytes, ` +
    `${dims ? `${dims.width}x${dims.height}` : 'unknown size'}, sha256 ${toHash})`,
);

// The gate's limits (reference/gate.json): at most 1 MiB and 1024 by 1024.
// The gate, not this program, refuses a picture past them; this check only
// reports on stderr so a local run shows a problem before you submit.
for (const line of gateWarnings(source)) console.error(line);

/** Each gate limit the picture at `path` is past, one line each. */
function gateWarnings(path: string): string[] {
  const fd = openSync(path, 'r');
  let bytes: number;
  let head: Buffer;
  try {
    bytes = fstatSync(fd).size;
    head = Buffer.alloc(Math.min(bytes, 4 * 1024 * 1024));
    head = head.subarray(0, readSync(fd, head, 0, head.length, 0));
  } finally {
    closeSync(fd);
  }
  const problems: string[] = [];
  if (bytes > 1048576) problems.push(`entry.png is ${bytes} bytes (max 1048576)`);
  const dims = pngDims(head);
  if (dims === null) problems.push('entry.png is not a PNG whose size can be read');
  else if (dims.width > 1024 || dims.height > 1024) {
    problems.push(`entry.png is ${dims.width}x${dims.height} pixels (max 1024x1024)`);
  }
  return problems.map((p) => `main.ts: warning: ${p}`);
}

/** A PNG's width and height from its IHDR chunk, or null when not a PNG. */
function pngDims(b: Uint8Array): { width: number; height: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || !sig.every((v, i) => b[i] === v)) return null;
  if (String.fromCharCode(...b.subarray(12, 16)) !== 'IHDR') return null;
  const u32 = (at: number): number =>
    ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  return { width: u32(16), height: u32(20) };
}
