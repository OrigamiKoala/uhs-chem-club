#!/usr/bin/env node
/**
 * make-loops.mjs — make (or remake) the page loops: the short silent videos at the top of a page and in Vess's dialogue at 3D On.
 *
 *   node tools/briefing-films/make-loops.mjs learn practice       these loops
 *   node tools/briefing-films/make-loops.mjs --stale | --all
 *   node tools/briefing-films/make-loops.mjs learn --stills 1,5 [--scale 0.5]     look first: stills in .work/stills/loop-learn
 *
 * The list is `src/ui/loops.json`; each names its shot in `loops/<file>.py`. Written to `public/loops/`. --keep leaves the frames.
 * Stopping and running it again carries on from the last finished frame. BLENDER and WORK as for make.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setPriority } from 'node:os';
import { LOOPS, LOOP_FPS as FPS, LOOP_DIR, LOOP_STAMPS, loopStamp, loopStale, readLoopStamps, craftShape, dropOldFrames } from './stamp.mjs';

try { setPriority(10); } catch (e) { /* not permitted */ }
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const WORK = process.env.WORK || path.join(here, '.work');
const BLENDER = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const valued = new Set(['--stills', '--scale', '--samples']);
const fail = m => { console.error(m); process.exit(1); };
let todo = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
for (const id of todo) if (!LOOPS[id]) fail(`no loop "${id}" (${Object.keys(LOOPS).join(', ')})`);
if (args.includes('--all')) todo = Object.keys(LOOPS);
if (args.includes('--stale')) todo = Object.keys(LOOPS).filter(id => loopStale(id, readLoopStamps()));
if (!todo.length) { console.log(args.includes('--stale') ? 'every loop is current' : `usage: make-loops.mjs <${Object.keys(LOOPS).join(' | ')}> | --stale | --all`); process.exit(0); }
if (!fs.existsSync(BLENDER)) fail(`Blender not found at ${BLENDER}. Set BLENDER=<path>.`);

const run = (cmd, a, onLine) => new Promise((res, rej) => {
  const c = spawn(cmd, a, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let tail = '';
  const eat = d => { tail = (tail + d).slice(-4000); for (const l of String(d).split('\n')) if (l) onLine?.(l); };
  c.stdout.on('data', eat); c.stderr.on('data', eat);
  // Killed (short of memory, say) gives no code, only a signal.
  c.on('close', (code, signal) => (code !== 0 ? rej(new Error(`${path.basename(cmd)} stopped with ${signal || `code ${code}`}\n${tail}`)) : res()));
});

// The Avalon is the game's own model, exported again whenever its code has changed.
const craft = path.join(WORK, 'glb', 'craft.glb'), mark = path.join(WORK, 'glb', 'craft.shape');
if (todo.includes('learn') && !(fs.existsSync(craft) && fs.existsSync(mark) && fs.readFileSync(mark, 'utf8').trim() === craftShape())) {
  fs.mkdirSync(path.dirname(craft), { recursive: true });
  const up = () => fetch(process.env.BASE || 'http://localhost:3013/').then(r => r.ok, () => false);
  let server = null;
  if (!(await up())) {
    server = spawn('npx', ['vite', '--port', '3013', '--strictPort'], { cwd: root, stdio: 'ignore', detached: true });
    for (let i = 0; i < 60 && !(await up()); i++) await new Promise(r => setTimeout(r, 500));
  }
  try { await run(process.execPath, [path.join(here, 'export-worlds.mjs'), path.dirname(craft), 'craft'], l => console.log(`  ${l}`)); }
  finally { if (server) try { process.kill(-server.pid); } catch (e) { /* already gone */ } }
  fs.writeFileSync(mark, craftShape());
}

if (opt('--scale') && !(+opt('--scale') > 0 && +opt('--scale') <= 1)) fail('--scale is a fraction of full size, such as 0.5');

for (const id of todo) {
  const loop = LOOPS[id];
  const t0 = Date.now();
  const stamp = loopStamp(id);
  const stills = opt('--stills');
  const out = path.join(WORK, stills ? 'stills' : 'frames', `loop-${id}`);
  const a = ['-b', '--factory-startup', '-P', path.join(here, 'render-loop.py'), '--', '--id', id, '--glb', path.join(WORK, 'glb'), '--out', out];
  for (const f of valued) if (opt(f)) a.push(f, opt(f));
  if (!stills) { const gone = dropOldFrames(out, stamp); if (gone) console.log(`  ${gone} frames from before the last change thrown away`); }
  const total = Math.round(loop.dur * FPS);
  const join = Math.round(loop.join * FPS);
  let n = 0;
  let bad = '';
  await run(BLENDER, a, l => {
    if (bad) bad += `\n${l}`;
    if (/^FRAME/.test(l)) { n++; if (stills || n % 48 === 0) console.log(`  ${l}${stills ? '' : ` (${n} of ${total + join})`}`); }
    if (!bad && /Error|Traceback/.test(l)) bad = l;
  });
  if (bad) fail(`${id}: ${bad.slice(0, 1500)}`);
  if (stills) { console.log(`  stills in ${out}`); continue; }

  const missing = Array.from({ length: total + join }, (_, i) => `${String(i).padStart(4, '0')}.jpg`).filter(f => !fs.existsSync(path.join(out, f)));
  if (missing.length) fail(`${id}: ${missing.length} frames are missing, from ${missing[0]}. Run the same command again to carry on.`);

  // Highlights bleed a little, as through glass. With a join, the frames past the end fade out over the first ones.
  const src = ['-framerate', String(FPS), '-i', path.join(out, '%04d.jpg')];
  const glow = 'format=gbrp,split[a][b];[b]curves=all=\'0/0 0.72/0 1/1\',gblur=sigma=10[g];[a][g]blend=all_mode=screen:all_opacity=0.4';
  const graph = join
    ? `[0:v]${glow},split[p][q];[p]trim=end_frame=${total},setpts=PTS-STARTPTS[body];[q]trim=start_frame=${total}:end_frame=${total + join},setpts=PTS-STARTPTS,format=yuva420p,fade=t=out:st=0:d=${loop.join}:alpha=1[tail];[body]format=yuv420p[b2];[b2][tail]overlay=eof_action=pass,format=yuv420p[v]`
    : `[0:v]${glow},format=yuv420p[v]`;
  fs.mkdirSync(LOOP_DIR, { recursive: true });
  const mp4 = path.join(LOOP_DIR, `${id}.mp4`);
  await run('ffmpeg', ['-y', ...src, '-filter_complex', graph, '-map', '[v]', '-r', String(FPS), '-frames:v', String(total),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
  await run('ffmpeg', ['-y', '-ss', String(loop.still), '-i', mp4, '-frames:v', '1', '-q:v', '4', path.join(LOOP_DIR, `${id}.jpg`)]);
  const stamps = readLoopStamps();
  stamps[id] = stamp;
  fs.writeFileSync(LOOP_STAMPS, JSON.stringify(Object.fromEntries(Object.keys(LOOPS).filter(k => stamps[k]).map(k => [k, stamps[k]])), null, 1) + '\n');
  if (!args.includes('--keep')) fs.rmSync(out, { recursive: true });
  console.log(`  ${path.relative(root, mp4)}, ${(fs.statSync(mp4).size / 1e6).toFixed(2)} MB, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
