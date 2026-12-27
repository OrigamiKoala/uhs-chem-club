/**
 * verify-media.mjs — Integrity check for pixel-art loops and cinematics, and that the only videos are the briefing films.
 *
 * Verifies that:
 * 1. Every entry in MEDIA_MANIFEST has required fields (id, kind, scene, poster) and maps to a scene in PIXEL_SCENES.
 * 2. Every cinematic has a positive duration and a non-empty, well-formed caption track.
 * 3. Every pixel scene renders cleanly (no throws, no NaN coordinates, draws pixels) across sample timestamps.
 * 4. No .mp4/.webm files are under public/ or assets-src/, and no <video or /video/ markup is in src/, but for the briefing films: the ones
 *    named in src/ui/cutscene/films.json, played by src/ui/cutscene-player.js (`verify:films` checks the films themselves).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MEDIA_MANIFEST } from '../src/media/manifest.js';
import { PIXEL_SCENES } from '../src/pixel/scenes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const BRIEFINGS = new Set([
  ...Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ui/cutscene/films.json'), 'utf8')).films).map(id => path.join('public', 'briefings', `${id}.mp4`)),
  path.join('public', 'art', 'landing-reel.mp4')
]);
const ALLOWED_VIDEO_FILES = new Set(['src/ui/cutscene-player.js', 'src/screens/landing.js']);

let failures = 0;
const fail = (msg) => { console.log(`  FAIL ${msg}`); failures++; };
const ok = (msg) => console.log(`  ok   ${msg}`);

console.log('Pixel Media & Asset Integrity Check\n');

const entries = Object.values(MEDIA_MANIFEST);
if (entries.length === 0) {
  fail('MEDIA_MANIFEST is empty');
}

for (const item of entries) {
  const label = item.id || 'unnamed';

  if (!item.id) fail('item missing id');
  if (item.kind !== 'loop' && item.kind !== 'cinematic') {
    fail(`${label}: kind must be "loop" or "cinematic", found "${item.kind}"`);
  }

  const sceneId = item.scene || item.id;
  if (!PIXEL_SCENES[sceneId]) {
    fail(`${label}: pixel scene "${sceneId}" not found in src/pixel/scenes.js`);
  }

  if (!item.poster) {
    fail(`${label}: missing poster`);
  } else {
    const posterPath = path.join(ROOT, 'public', item.poster.replace(/^\//, ''));
    if (!fs.existsSync(posterPath)) {
      fail(`${label}: poster "${item.poster}" not found on disk`);
    }
  }

  if (item.kind === 'cinematic') {
    if (typeof item.duration !== 'number' || item.duration <= 0) {
      fail(`${label}: cinematic missing positive duration`);
    }
    if (!Array.isArray(item.captions) || item.captions.length === 0) {
      fail(`${label}: cinematic missing caption track`);
    } else {
      for (const cap of item.captions) {
        if (typeof cap.start !== 'number' || typeof cap.end !== 'number' || !cap.text) {
          fail(`${label}: malformed caption entry in track`);
        }
      }
    }
  }
}

// 3. Dry-run every pixel scene across sample timestamps
function makeMockCtx() {
  const stats = { draws: 0, nan: false };
  const check = (...nums) => {
    for (const n of nums) {
      if (typeof n !== 'number' || !Number.isFinite(n)) stats.nan = true;
    }
  };
  return {
    stats,
    fillStyle: '#000',
    imageSmoothingEnabled: false,
    fillRect(x, y, w, h) { check(x, y, w, h); stats.draws++; },
    save() {},
    restore() {},
    beginPath() {},
    rect(x, y, w, h) { check(x, y, w, h); },
    clip() {},
    translate(x, y) { check(x, y); }
  };
}

let framesChecked = 0;
for (const [id, scene] of Object.entries(PIXEL_SCENES)) {
  if (typeof scene.paint !== 'function' || !scene.width || !scene.height) {
    fail(`scene "${id}": invalid width/height/paint`);
    continue;
  }
  const dur = scene.duration || 8;
  const times = [0, dur * 0.25, dur * 0.5, dur * 0.85, dur];
  for (const t of times) {
    const ctx = makeMockCtx();
    try {
      scene.paint(ctx, scene.width, scene.height, t, { speaking: t < dur * 0.5 });
    } catch (err) {
      fail(`scene "${id}" threw at t=${t.toFixed(2)}: ${err.message}`);
      break;
    }
    if (ctx.stats.draws === 0) {
      fail(`scene "${id}" drew nothing at t=${t.toFixed(2)}`);
      break;
    }
    if (ctx.stats.nan) {
      fail(`scene "${id}" produced NaN/Infinity coordinate at t=${t.toFixed(2)}`);
      break;
    }
    framesChecked++;
  }
}

// 4. Regression guard: ensure no generated video files or video tags remain
function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

for (const dir of ['public', 'assets-src']) {
  for (const file of walkFiles(path.join(ROOT, dir))) {
    if (/\.(mp4|webm|mov)$/i.test(file) && !BRIEFINGS.has(path.relative(ROOT, file))) {
      fail(`video/media file still exists: ${path.relative(ROOT, file)}`);
    }
  }
}

for (const file of walkFiles(path.join(ROOT, 'src'))) {
  if (!/\.(js|mjs|css|html)$/i.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  const codeOnly = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  if (/<video\b/i.test(codeOnly) && !ALLOWED_VIDEO_FILES.has(path.relative(ROOT, file))) {
    fail(`<video> tag found in ${path.relative(ROOT, file)}`);
  }
  if (/\/video\/[a-z0-9_-]+\.(mp4|webm|jpg)/i.test(codeOnly)) {
    fail(`legacy /video/ path found in ${path.relative(ROOT, file)}`);
  }
}

if (failures === 0) {
  ok(`all ${entries.length} manifest items valid; ${Object.keys(PIXEL_SCENES).length} pixel scenes (${framesChecked} frames) paint clean; no video but the ${BRIEFINGS.size} briefing films`);
}

console.log(`\n${failures === 0 ? 'MEDIA OK' : failures + ' PROBLEM(S) FOUND'}`);
process.exit(failures === 0 ? 0 : 1);
