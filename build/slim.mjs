/**
 * slim.mjs — makes the built site smaller without changing what anyone sees or hears. Used by vite.config.js; it runs on Vercel, so it needs
 * nothing from `tools/` and nothing but Node.
 *
 *   leaveOut      files under `public/` that the game never asks for (the tools do): not copied into the build
 *   packShapes    every `.bin` and `.glb`, packed without loss; the game unpacks them (`src/shared/packed-file.js`)
 *   woff2Only     KaTeX names each maths font three times over (woff2, woff, ttf); every browser that can run the game takes the first
 *
 * `npm run verify:deploy` holds all three.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { MAGIC, BLOCK, LAYOUTS } from '../src/shared/packed-file.js';

const deflate = promisify(zlib.deflate);
/** Bytes of each 64 KB block that every layout is tried on. */
const SAMPLE = 48384;

/**
 * Under `public/`, and not part of the site. A folder's `small/` copy of a picture goes with it. If the game starts to use one of these, take it
 * off the list.
 */
export const NOT_SERVED = [
  // What the films and loops were made from, for `verify:films`.
  'briefings/films.lock.json', 'loops/loops.lock.json'
];

const withSmall = f => [f, `${path.posix.dirname(f)}/small/${path.posix.basename(f)}`];

export function leaveOut() {
  let out;
  return {
    name: 'leave-out-unserved', apply: 'build',
    configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
    closeBundle: { sequential: true, handler() { for (const f of NOT_SERVED.flatMap(withSmall)) fs.rmSync(path.join(out, f), { force: true }); } }
  };
}

/** A block's bytes by column, each as its difference from the row above if `difference`: what `packed-file.js` undoes. */
function lay(block, [row, difference]) {
  if (row === 1 && !difference) return block;
  const out = Buffer.allocUnsafe(block.length), rows = Math.floor(block.length / row);
  let i = 0;
  for (let c = 0; c < row; c++) {
    let was = 0;
    for (let r = 0, o = c; r < rows; r++, o += row) { const v = block[o]; out[i++] = difference ? (v - was) & 255 : v; was = v; }
  }
  block.copy(out, i, rows * row);
  return out;
}

/** `plain` packed, or null when that would save less than a twentieth of it. */
export async function packBytes(plain) {
  const blocks = [];
  for (let at = 0; at < plain.length; at += BLOCK) blocks.push(plain.subarray(at, at + BLOCK));
  const chosen = await Promise.all(blocks.map(async block => {
    // A part of the block tells which way of laying it out suits it.
    const part = block.subarray(0, SAMPLE), sizes = await Promise.all(LAYOUTS.map(async l => (await deflate(lay(part, l), { level: 3 })).length));
    const k = sizes.indexOf(Math.min(...sizes));
    return { k, laid: lay(block, LAYOUTS[k]) };
  }));
  const body = await deflate(Buffer.concat(chosen.map(c => c.laid)), { level: 9, memLevel: 9 });
  const head = Buffer.alloc(8);
  head.writeUInt32LE(MAGIC, 0); head.writeUInt32LE(plain.length, 4);
  const packed = Buffer.concat([head, Buffer.from(chosen.map(c => c.k)), body]);
  return packed.length < plain.length * 0.95 ? packed : null;
}

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

export function packShapes() {
  let out, cache;
  return {
    name: 'pack-shapes', apply: 'build',
    configResolved(c) { out = path.resolve(c.root, c.build.outDir); cache = path.join(c.root, 'node_modules/.cache/avalon-packed'); },
    closeBundle: {
      sequential: true, order: 'post',
      async handler() {
        const files = ['textures', 'foes', 'models'].map(d => path.join(out, d)).filter(d => fs.existsSync(d)).flatMap(walk).filter(f => /\.(bin|glb)$/.test(f));
        fs.mkdirSync(cache, { recursive: true });
        const rule = createHash('sha1').update(JSON.stringify([MAGIC, BLOCK, LAYOUTS, SAMPLE])).digest('hex').slice(0, 8), kept = new Set();
        let before = 0, after = 0;
        const pack = async f => {
          const plain = fs.readFileSync(f), key = `${rule}-${createHash('sha1').update(plain).digest('hex')}`, at = path.join(cache, key);
          kept.add(key);
          if (!fs.existsSync(at)) {
            const packed = await packBytes(plain);
            fs.writeFileSync(`${at}.${process.pid}`, packed || Buffer.alloc(0)); fs.renameSync(`${at}.${process.pid}`, at);   // empty: better left as it is
          }
          const packed = fs.readFileSync(at);
          if (packed.length) fs.writeFileSync(f, packed);
          before += plain.length; after += packed.length || plain.length;
        };
        const queue = [...files];
        await Promise.all([1, 2, 3].map(async () => { while (queue.length) await pack(queue.pop()); }));
        for (const f of fs.readdirSync(cache)) if (/^[0-9a-f]{8}-[0-9a-f]{40}$/.test(f) && !kept.has(f)) fs.rmSync(path.join(cache, f));
        console.log(`packed ${files.length} shape files: ${(before / 1e6).toFixed(1)} MB to ${(after / 1e6).toFixed(1)} MB`);
      }
    }
  };
}

export function woff2Only() {
  return {
    name: 'katex-woff2-only', apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        for (const css of Object.values(bundle)) {
          if (!css.fileName.endsWith('.css') || typeof css.source !== 'string') continue;
          css.source = css.source.replace(/,\s*url\([^)]*?([^/)]*\.(?:woff|ttf))\)\s*format\(["']?(?:woff|truetype)["']?\)/g, (all, file) => { delete bundle[`assets/${file}`]; return ''; });
        }
      }
    }
  };
}
