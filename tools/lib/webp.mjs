/**
 * webp.mjs — the light maps' picture format: lossless WebP, a third smaller than the same pixels as a PNG. Every number baked comes back exactly
 * (`encodeWebP` reads its own file again and refuses one that differs). Needs `cwebp` and `dwebp` (`brew install webp`).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { encodePNG } from './png.mjs';

const run = (tool, args, input) => {
  try { return execFileSync(tool, args, { input, maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] }); }
  catch (e) { throw new Error(e.code === 'ENOENT' ? `${tool} is not installed (brew install webp)` : `${tool}: ${String(e.stderr || e.message).trim()}`); }
};

/** Decode a WebP file: { w, h, rgb }. */
export function decodeWebP(file) {
  const ppm = run('dwebp', ['-quiet', '-ppm', file, '-o', '-']);
  const head = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(ppm.toString('latin1', 0, 64));
  if (!head) throw new Error(`decodeWebP: ${file} is not a picture`);
  return { w: +head[1], h: +head[2], rgb: new Uint8Array(ppm.subarray(head[0].length)) };
}

/** Encode `rgb` (Uint8Array, w*h*3, row 0 first) as a lossless WebP Buffer. */
export function encodeWebP(rgb, w, h) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avalon-webp-')), png = path.join(dir, 'a.png'), webp = path.join(dir, 'a.webp');
  try {
    fs.writeFileSync(png, encodePNG(rgb, w, h));
    run('cwebp', ['-quiet', '-lossless', '-exact', '-z', '9', png, '-o', webp]);
    const back = decodeWebP(webp);
    if (back.w !== w || back.h !== h || Buffer.compare(Buffer.from(back.rgb), Buffer.from(rgb))) throw new Error('encodeWebP: the picture did not come back as it went in');
    return fs.readFileSync(webp);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
