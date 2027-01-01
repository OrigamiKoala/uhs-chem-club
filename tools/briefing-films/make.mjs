#!/usr/bin/env node
/**
 * make.mjs — make (or remake) briefing films: export the world, render the frames in Blender, encode the video, stamp it.
 *
 *   node tools/briefing-films/make.mjs unit07                    one film (about 10 minutes on an M2)
 *   node tools/briefing-films/make.mjs --stale                   every film whose world, ship or shots changed since it was made
 *   node tools/briefing-films/make.mjs --all
 *   node tools/briefing-films/make.mjs unit07 --stills 1,3       look first: frames at 1 s and 3 s of each shot, no video
 *   node tools/briefing-films/make.mjs unit07 --stills 2 --shots 3 --scale 0.5
 *   node tools/briefing-films/make.mjs unit07 --shots 3          re-render shot 3 only, then re-encode (see --keep)
 *
 * --keep leaves the frames in the work folder after the encode, so a later `--shots 3` re-renders that shot alone.
 * --fresh-world exports the world again even if the last export is still current.
 * Stopping (Ctrl-C) and running the same command again carries on from the last finished frame.
 * Work files go to tools/briefing-films/.work (not committed; WORK=<dir> to move them): about 100 MB a world, 150 MB of
 * frames a film. BLENDER=<path> if Blender is not in /Applications. Full guide: README.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setPriority } from 'node:os';
import { FILMS, FPS, VIDEO_DIR, STAMPS, stampFor, staleReason, readStamps, durationOf, craftShape, dropOldFrames, markFrames } from './stamp.mjs';

try { setPriority(10); } catch (e) { /* not permitted */ }

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const WORK = process.env.WORK || path.join(here, '.work');
const BLENDER = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
const args = process.argv.slice(2);
const flag = n => args.includes(n);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const valued = new Set(['--stills', '--shots', '--scale', '--samples']);
const ids = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
for (const id of ids) if (!FILMS[id]) fail(`no film "${id}" (${Object.keys(FILMS).join(', ')})`);
let todo = ids;
if (flag('--all')) todo = Object.keys(FILMS);
if (flag('--stale')) todo = Object.keys(FILMS).filter(id => !FILMS[id].toMake && staleReason(id, readStamps()));
if (!todo.length) { console.log(flag('--stale') ? 'every film is current' : 'usage: node tools/briefing-films/make.mjs <film id ...> | --stale | --all'); process.exit(0); }

function fail(msg) { console.error(msg); process.exit(1); }
if (!fs.existsSync(BLENDER)) fail(`Blender not found at ${BLENDER}. Install it from blender.org (5.0 or later) or set BLENDER=<path to its executable>.`);
if (spawnSync('ffmpeg', ['-version']).status !== 0) fail('ffmpeg not found (macOS: brew install ffmpeg).');

const run = (cmd, a, onLine) => new Promise((res, rej) => {
  const c = spawn(cmd, a, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let tail = '';
  const eat = d => { tail = (tail + d).slice(-4000); for (const l of String(d).split('\n')) if (l) onLine?.(l); };
  c.stdout.on('data', eat); c.stderr.on('data', eat);
  c.on('close', code => (code ? rej(new Error(`${path.basename(cmd)} stopped with code ${code}\n${tail}`)) : res()));
});

/** Export the worlds a film is shot in, when the last export is missing or the world's shape has changed since. */
async function exportWorlds(id) {
  const dir = path.join(WORK, 'glb');
  fs.mkdirSync(dir, { recursive: true });
  const need = [...new Set([...FILMS[id].worlds, 'craft'])].filter(w => {
    const mark = path.join(dir, `${w}.shape`);
    return flag('--fresh-world') || !fs.existsSync(path.join(dir, `${w}.glb`)) || !fs.existsSync(path.join(dir, `${w}.looks.json`)) || (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8').trim() !== shape(w));
  });
  if (!need.length) return;
  const base = process.env.BASE || 'http://localhost:3013/';
  const up = () => fetch(base).then(r => r.ok, () => false);
  let server = null;
  if (!(await up())) {
    server = spawn('npx', ['vite', '--port', '3013', '--strictPort'], { cwd: root, stdio: 'ignore', detached: true });
    for (let i = 0; i < 60 && !(await up()); i++) await new Promise(r => setTimeout(r, 500));
  }
  try { await run(process.execPath, [path.join(here, 'export-worlds.mjs'), dir, ...need], l => console.log(`  ${l}`)); }
  finally { if (server) try { process.kill(-server.pid); } catch (e) { /* already gone */ } }
  for (const w of need) fs.writeFileSync(path.join(dir, `${w}.shape`), shape(w));
}
const shape = w => w === 'craft' ? craftShape() : stampFor({ worlds: [w], shots: [] }).world;

for (const id of todo) {
  const film = FILMS[id];
  const t0 = Date.now();
  console.log(`${id}: ${film.worlds.join(', ')}, ${durationOf(id)} s`);
  await exportWorlds(id);
  // Taken before filming, so a shot file edited while its film renders still counts as changed.
  const stamp = stampFor(film, id);
  const stills = opt('--stills');
  const out = path.join(WORK, stills ? 'stills' : 'frames', id);
  // Frames a stopped render left are kept, unless the world, the ship or the shot has changed since.
  if (!stills && !opt('--shots')) { const gone = dropOldFrames(out, stamp); if (gone) console.log(`  ${gone} frames from before the last change thrown away`); }
  else if (!stills) markFrames(out, stamp);
  // Named shots are rendered again from scratch; otherwise frames already on disk are kept.
  if (!stills && opt('--shots')) for (const n of opt('--shots').split(',')) for (const f of fs.existsSync(out) ? fs.readdirSync(out) : []) if (f.startsWith(`s${n}_`)) fs.unlinkSync(path.join(out, f));
  // A film re-encoded from a few new shots still needs the frames of the others.
  const shots = stills ? opt('--shots') : null;
  const a = ['-b', '--factory-startup', '-P', path.join(here, 'render.py'), '--', '--id', id, '--glb', path.join(WORK, 'glb'), '--out', out];
  for (const [k, v] of [['--shots', shots], ['--stills', stills], ['--scale', opt('--scale')], ['--samples', opt('--samples')]]) if (v) a.push(k, v);
  const total = film.shots.reduce((n, s) => n + Math.round(s.dur * FPS), 0);
  let n = 0;
  let bad = '';
  await run(BLENDER, a, l => {
    if (/^FRAME/.test(l)) { n++; if (stills || n % 60 === 0) console.log(`  ${l}${stills ? '' : ` (${n} of ${total})`}`); }
    if (/Error|Traceback/.test(l)) bad = bad || l;
  });
  if (bad) fail(`${id}: ${bad}`);
  if (stills) { console.log(`  stills in ${out}`); continue; }

  // Encode: every shot back to back, a key frame at each shot's start so Back and Next land at once, highlights that
  // bleed a little as they do through glass, corners a touch darker, and a light filter over time for the renderer's
  // last grain. Encoded finely, with extra care in the dark parts: mist and night skies break into blocks otherwise.
  const list = path.join(out, 'list.txt');
  const lines = [];
  film.shots.forEach((s, i) => { for (let f = 0; f < Math.round(s.dur * FPS); f++) lines.push(`file 's${i + 1}_${String(f).padStart(4, '0')}.jpg'`, `duration ${1 / FPS}`); });
  fs.writeFileSync(list, lines.join('\n') + '\n');
  const starts = film.shots.map((s, i) => film.shots.slice(0, i).reduce((t, x) => t + Math.round(x.dur * FPS), 0));
  const glow = '[0:v]format=gbrp,split[a][b];[b]curves=all=\'0/0 0.72/0 1/1\',gblur=sigma=16[g];[a][g]blend=all_mode=screen:all_opacity=0.45,vignette=PI/6.5,format=yuv420p,hqdn3d=0.8:0.6:4:3[v]';
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  const mp4 = path.join(VIDEO_DIR, `${id}.mp4`);
  await run('ffmpeg', ['-y', '-r', String(FPS), '-f', 'concat', '-safe', '0', '-i', list, '-filter_complex', glow, '-map', '[v]', '-r', String(FPS), '-frames:v', String(total),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-aq-mode', '3', '-pix_fmt', 'yuv420p', '-force_key_frames', starts.map(f => (f / FPS).toFixed(4)).join(','), '-movflags', '+faststart', mp4]);
  // The poster lies under the video until it has drawn: its very first frame, so that nothing jumps when it does.
  await run('ffmpeg', ['-y', '-i', mp4, '-frames:v', '1', '-q:v', '5', path.join(VIDEO_DIR, `${id}.jpg`)]);
  const stamps = readStamps();
  stamps[id] = stamp;
  fs.writeFileSync(STAMPS, JSON.stringify(Object.fromEntries(Object.keys(FILMS).filter(k => stamps[k]).map(k => [k, stamps[k]])), null, 1) + '\n');
  if (!flag('--keep')) fs.rmSync(out, { recursive: true });
  console.log(`  ${path.relative(root, mp4)}, ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
