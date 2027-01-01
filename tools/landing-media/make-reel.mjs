#!/usr/bin/env node
/**
 * make-reel.mjs — Builds the showcase film under the README's title, on /about and on the Info page (public/art/landing-reel.mp4),
 * its poster frame (public/art/landing-reel.jpg) and the small moving picture GitHub shows in its place (docs/media/landing-reel.webp),
 * from the game's code-rendered 3D world films.
 *
 * Every source clip in public/briefings/*.mp4 was rendered by Blender from Avalon's own 3D worlds
 * (tools/briefing-films/). This script takes one long, scenic moment from every world's film, plus the
 * Avalon seen from outside, and joins them with slow crossfades into a looping H.264 video.
 * Keep it small: a visitor waits for it.
 *
 * Run (needs ffmpeg, img2webp (`brew install webp`), and Python with numpy for the flash check):
 *   node tools/landing-media/make-reel.mjs
 * SCORES=1 prints how alike each scene's least alike neighbouring frames are.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRIEFINGS = path.join(ROOT, 'public', 'briefings');
const OUT_MP4 = path.join(ROOT, 'public', 'art', 'landing-reel.mp4');
const OUT_README = path.join(ROOT, 'docs', 'media', 'landing-reel.webp');
const OUT_POSTER = path.join(ROOT, 'public', 'art', 'landing-reel.jpg');

const WIDTH = 1280;
const HEIGHT = 720;
const FADE = 0.8;
// Seconds from one scene's arrival to the next one's: long enough to take a place in.
const HOLD = 3.95;
// How alike two neighbouring frames' patterns must be (1 is the same) for them to be one shot. Every cut in the films scores 0.67 or less.
// Brightness is left out of it, so a bolt of lightning over the same view is not taken for a cut.
const ALIKE = 0.8;
const LOOK_W = 64, LOOK_H = 36;

const { fps: FPS, films: FILMS } = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ui/cutscene/films.json'), 'utf8'));

// The scenes, in order: a film, one of its shots, and how many seconds into that shot to join it. One for every world.
// Cold and warm places take turns, and the shots with the lander in them are kept apart. Never the inside of the ship.
const CLIPS = [
  { film: 'intro',  shot: 4, from: 0,   label: 'Avalon setting out past the planets' },
  { film: 'unit02', shot: 1, from: 0.4, label: 'Lanternfall aurora & lighthouses' },
  { film: 'unit07', shot: 3, from: 0.4, label: 'Kettle iron pour' },
  { film: 'unit04', shot: 1, from: 0.4, label: 'Bellows cloud-deck rig' },
  { film: 'unit09', shot: 2, from: 0.2, label: 'Verdigris fort, landing in the storm' },
  { film: 'unit08', shot: 3, from: 0.4, label: 'Teeter salt ponds' },
  { film: 'unit05', shot: 1, from: 0.4, label: 'Ember Reach magma lake' },
  { film: 'unit06', shot: 3, from: 0.4, label: 'Mirrowen frozen canal' },
  { film: 'unit01', shot: 2, from: 0.4, label: 'Tallow refinery, flying in' },
  { film: 'unit13', shot: 2, from: 0.4, label: 'Thornmere boat in the mist' },
  { film: 'unit11', shot: 1, from: 0.4, label: 'Quicklight twilight towers' },
  { film: 'unit03', shot: 2, from: 0.4, label: 'Ligar quarry crane' },
  { film: 'unit10', shot: 4, from: 0.2, label: 'Brinewire arcing pylons' },
  { film: 'unit12', shot: 1, from: 0.4, label: 'Lodestone magnet lifting barrels' },
  { film: 'unit14', shot: 2, from: 0.6, label: 'Cinderhalo reactor arch, flying over' },
  { film: 'unit15', shot: 2, from: 0.3, label: 'Touchstone, down the laboratory hall' },
];
const left = Object.keys(FILMS).filter(f => f.startsWith('unit') && !CLIPS.some(c => c.film === f));
if (left.length) { console.error(`No scene from ${left.join(', ')}: every world needs one in CLIPS`); process.exit(1); }

// Counted in whole frames, so a clip never runs over the cut into its film's next shot.
const frames = s => Math.round(s * FPS);
const LEN = frames(HOLD + FADE);
const cut = c => {
  const file = path.join(BRIEFINGS, `${c.film}.mp4`);
  if (!fs.existsSync(file)) { console.error(`Missing source briefing film: ${file}`); process.exit(1); }
  const shots = FILMS[c.film].shots.map(s => frames(s.dur));
  const first = shots.slice(0, c.shot - 1).reduce((a, b) => a + b, 0);
  const start = first + frames(c.from);
  if (start + LEN > first + shots[c.shot - 1]) { console.error(`${c.label}: ${HOLD + FADE} s from ${c.from} s runs past the end of ${c.film} shot ${c.shot}`); process.exit(1); }
  // A shot can hold a cut of its own (the intro's first goes from the ship to a window), which would make one scene into two hurried ones.
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(start / FPS), '-i', file, '-frames:v', String(LEN), '-vf', `scale=${LOOK_W}:${LOOK_H}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
  const size = LOOK_W * LOOK_H;
  if (raw.length !== LEN * size) { console.error(`${c.label}: ${c.film}.mp4 is shorter than films.json says`); process.exit(1); }
  const pattern = n => {
    const f = Float64Array.from(raw.subarray(n * size, (n + 1) * size)), mean = f.reduce((a, b) => a + b) / size;
    const norm = Math.hypot(...f.map(v => v - mean)) || 1;
    return f.map(v => (v - mean) / norm);
  };
  let least = 1, at = 0;
  for (let n = 1, was = pattern(0); n < LEN; n++) {
    const now = pattern(n), alike = now.reduce((a, v, k) => a + v * was[k], 0);
    if (alike < least) { least = alike; at = n; }
    was = now;
  }
  if (process.env.SCORES) console.log(`${c.label}: ${least.toFixed(3)} at ${(at / FPS).toFixed(2)} s`);
  if (least < ALIKE) { console.error(`${c.label}: ${c.film} shot ${c.shot} has a cut ${(at / FPS).toFixed(2)} s in; pick a shot that runs unbroken`); process.exit(1); }
  return { file, start };
};

// The first scene comes round again at the end and the video is cut inside it, so the loop has no visible join.
const run = [...CLIPS, CLIPS[0]].map(cut);
const inputs = run.flatMap(c => ['-i', c.file]);
const filters = run.map((c, i) =>
  `[${i}:v]trim=start_frame=${c.start}:end_frame=${c.start + LEN},setpts=PTS-STARTPTS,scale=${WIDTH}:${HEIGHT},fps=${FPS},settb=1/${FPS},format=yuv420p[v${i}]`
);
let prev = 'v0';
for (let i = 1; i < run.length; i++) {
  filters.push(`[${prev}][v${i}]xfade=transition=fade:duration=${FADE}:offset=${(i * frames(HOLD) / FPS).toFixed(4)}[x${i}]`);
  prev = `x${i}`;
}
const from = frames(FADE);
filters.push(`[${prev}]trim=start_frame=${from}:end_frame=${from + CLIPS.length * frames(HOLD)},setpts=PTS-STARTPTS[vout]`);

fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

execFileSync('ffmpeg', [
  '-y',
  ...inputs,
  '-filter_complex', filters.join(';'),
  '-map', '[vout]',
  '-an',
  '-c:v', 'libx264',
  '-preset', 'veryslow',
  '-crf', '27',
  '-profile:v', 'high',
  '-level', '4.0',
  '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart',
  OUT_MP4,
], { stdio: 'inherit' });

// Extract first frame as poster image so the banner never flashes black before playback starts.
execFileSync('ffmpeg', [
  '-y',
  '-i', OUT_MP4,
  '-vframes', '1',
  '-q:v', '3',
  OUT_POSTER,
], { stdio: 'inherit' });

// GitHub plays no video from a repository. This is the same film as a small moving picture, about two seconds of each scene.
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  execFileSync('ffmpeg', ['-v', 'error', '-i', OUT_MP4, '-vf', `select='between(mod(t,${frames(HOLD) / FPS}),0.3,2.5)*not(mod(n,2))',scale=720:-2:flags=lanczos`, '-fps_mode', 'passthrough', path.join(dir, '%04d.png')], { stdio: 'inherit' });
  fs.mkdirSync(path.dirname(OUT_README), { recursive: true });
  execFileSync('img2webp', ['-loop', '0', '-lossy', '-q', '50', '-m', '4', '-d', String(Math.round(2000 / FPS)), ...fs.readdirSync(dir).sort().map(n => path.join(dir, n)), '-o', OUT_README], { stdio: ['ignore', 'ignore', 'inherit'] });
  fs.rmSync(dir, { recursive: true });
}

// Lightning and arcing pylons are in it, and everybody who opens the site sees it: it must not flash too often to be safe.
const look = spawnSync('python3', [path.join(ROOT, 'tools', 'briefing-films', 'check-film.py'), OUT_MP4], { stdio: 'inherit' });
if (look.status !== 0) { console.error('The reel failed the flash check, or it could not run (python3 with numpy).'); process.exit(1); }

const stat = fs.statSync(OUT_MP4);
console.log(`Built ${path.relative(ROOT, OUT_MP4)} (${(stat.size / 1024 / 1024).toFixed(2)} MB) ${path.relative(ROOT, OUT_POSTER)} and ${path.relative(ROOT, OUT_README)} (${(fs.statSync(OUT_README).size / 1024 / 1024).toFixed(2)} MB)`);
