/**
 * verify-media.mjs — Integrity check for pixel-art loops and cinematics, for which form (video or pixels) each page shows, and that
 * the only videos are the briefing films and the page loops.
 *
 * Verifies that:
 * 1. Every entry in MEDIA_MANIFEST has required fields (id, kind, scene, poster) and maps to a scene in PIXEL_SCENES.
 * 2. Every cinematic has a positive duration and a non-empty, well-formed caption track.
 * 3. Every pixel scene renders cleanly (no throws, no NaN coordinates, draws pixels) across sample timestamps.
 * 4. No .mp4/.webm files are under public/ or assets-src/, and no <video or /video/ markup is in src/, but for the briefing films (named in
 *    src/ui/cutscene/films.json, played by src/ui/cutscene-player.js) and the page loops (named in src/ui/loops.json, played by
 *    src/ui/loop-video.js), and the README's film (`tools/landing-media/make-reel.mjs`, written by src/ui/markdown.js). `verify:films` checks the films and loops.
 * 5. A page top and Vess's portrait are a rendered video at 3D On and a pixel scene at 3D Off, never a still or pixels at 3D On, and a
 *    page that shows its 3D Off form is redrawn when 3D is switched on.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MEDIA_MANIFEST } from '../src/media/manifest.js';
import { PIXEL_SCENES } from '../src/pixel/scenes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const LOOPS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ui/loops.json'), 'utf8')).loops;
const VIDEOS = new Set([
  ...Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ui/cutscene/films.json'), 'utf8')).films).map(id => path.join('public', 'briefings', `${id}.mp4`)),
  ...Object.keys(LOOPS).map(id => path.join('public', 'loops', `${id}.mp4`)),
  path.join('public', 'art', 'landing-reel.mp4')
]);
const ALLOWED_VIDEO_FILES = new Set(['src/ui/cutscene-player.js', 'src/ui/loop-video.js', 'src/ui/markdown.js']);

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
    if (/\.(mp4|webm|mov)$/i.test(file) && !VIDEOS.has(path.relative(ROOT, file))) {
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

// 5. Which form each page shows
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const redrawn = new RegExp(src('main.js').match(/if \(!\/(\^#.*?)\/\.test\(hash\)\) return;/)?.[1] || '$^');
let tops = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'src/screens')).filter(f => f.endsWith('.js'))) {
  const text = src(`screens/${f}`);
  if (/data-pixel-scene|createPixelPlayer/.test(text)) fail(`src/screens/${f} places a pixel scene itself; use pageHeader({ scene, loop }) so 3D On gets the video`);
  for (const m of text.matchAll(/(.{0,8})pageHeader\(\{([\s\S]*?)\n\s*\}\)/g)) {
    const [, before, args] = m;
    if (/\b(art|artAlt|video|poster)\s*:/.test(args)) fail(`src/screens/${f}: pageHeader takes no still picture; name a \`scene\` (3D Off) and a \`loop\` (3D On)`);
    const scene = args.match(/\bscene:\s*['"]([^'"]+)['"]/)?.[1], loop = args.match(/\bloop:\s*['"]([^'"]+)['"]/)?.[1];
    if (!scene && !loop) continue;
    if (scene && !PIXEL_SCENES[scene]) fail(`src/screens/${f}: no pixel scene "${scene}"`);
    if (loop && !LOOPS[loop]) fail(`src/screens/${f}: no video "${loop}" in src/ui/loops.json`);
    if (loop) { tops++; continue; }
    // No video: only for a page that is a terminal in the 3D ship, whose page form is seen at 3D Off alone.
    if (!/: $/.test(before)) fail(`src/screens/${f}: its page top has no \`loop\`, so nothing moves there at 3D On`);
    else if (!redrawn.test(`#/${f.replace('.js', '')}`)) fail(`src/screens/${f} is left in its 3D Off form when 3D is switched on: add its route to the redraw list in src/main.js`);
  }
}
if (tops < 3) fail(`only ${tops} page tops name a video; Learn, its star map and Practice each should`);
const layout = src('ui/layout.js'), vess = src('ui/transmission.js');
if (!/is3D\(\)\) return loopHtml\(/.test(layout)) fail('src/ui/layout.js: at 3D On a page top must be loopHtml()');
if (!/tierManager\.subscribe/.test(layout)) fail('src/ui/layout.js: a page top must change form when 3D is switched');
for (const id of ['vess-talk', 'vess-idle']) if (!vess.includes(`loopHtml('${id}'`)) fail(`src/ui/transmission.js: Vess is not the video "${id}" at 3D On`);

// 6. No video is seen before it has a picture (src/ui/first-frame.js): each lies clear over a still of its own first frame, and none
// leans on `poster`, which the browser takes down before there is a frame to show.
// The README's film waits for a click, on a page that may run no script: its still is its poster and its background.
for (const f of ALLOWED_VIDEO_FILES) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (f === 'src/ui/markdown.js') {
    if (!/<video\b[^>]*poster="\$\{esc\(still\)\}" style="background-image: url\('\$\{esc\(still\)\}'\)"/.test(text)) fail(`${f}: its video needs its still as its poster and behind it, or it is black when it starts`);
    continue;
  }
  for (const [tag] of text.matchAll(/<video\b[^>]*>/g)) {
    if (!/class="[^"]*\bwaits-for-frame\b/.test(tag)) fail(`${f}: its video is not \`waits-for-frame\`, so it is black until its first frame is decoded`);
    if (/\bposter=/.test(tag)) fail(`${f}: \`poster\` is taken down before the first frame is drawn; lay the video over stillHtml()`);
  }
  if (!/stillHtml\(/.test(text) || !/showWhenDrawn\(/.test(text)) fail(`${f}: its video needs stillHtml() under it and showWhenDrawn() on it (src/ui/first-frame.js)`);
}
if (!/video\.waits-for-frame\s*\{[^}]*opacity:\s*0/.test(src('styles/main.css'))) fail('src/styles/main.css: a video that has not drawn yet must be clear');
{
  const { showWhenDrawn } = await import('../src/ui/first-frame.js');
  const set = new Set(['waits-for-frame']), on = {}; let framed = null;
  const v = { dataset: {}, readyState: 0, currentTime: 0, seeking: false, paused: false, classList: { remove: c => set.delete(c) }, requestVideoFrameCallback: fn => { framed = fn; }, addEventListener: (k, fn) => { on[k] = fn; }, removeEventListener: k => { delete on[k]; } };
  showWhenDrawn(v);
  on.timeupdate();
  if (!set.has('waits-for-frame')) fail('first-frame.js shows a video that has no frame yet');
  framed();
  if (set.has('waits-for-frame')) fail('first-frame.js leaves a video clear after it has drawn');
}

if (failures === 0) {
  ok(`all ${entries.length} manifest items valid; ${Object.keys(PIXEL_SCENES).length} pixel scenes (${framesChecked} frames) paint clean; no video but the ${VIDEOS.size} briefing films and page loops; ${tops} page tops are video at 3D On`);
}

console.log(`\n${failures === 0 ? 'MEDIA OK' : failures + ' PROBLEM(S) FOUND'}`);
process.exit(failures === 0 ? 0 : 1);
