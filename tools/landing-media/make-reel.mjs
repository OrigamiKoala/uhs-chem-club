#!/usr/bin/env node
/**
 * make-reel.mjs — Builds the landing page showcase video (public/art/landing-reel.mp4)
 * and its poster frame (public/art/landing-reel.jpg) from the game's code-rendered 3D world films.
 *
 * Every source clip in public/briefings/*.mp4 was rendered by Blender from Avalon's own 3D worlds
 * (tools/briefing-films/). This script takes one long, scenic moment from each of 8 films and joins
 * them with slow crossfades into a looping H.264 video that starts before it has all arrived.
 *
 * Run:
 *   node tools/landing-media/make-reel.mjs
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRIEFINGS = path.join(ROOT, 'public', 'briefings');
const OUT_MP4 = path.join(ROOT, 'public', 'art', 'landing-reel.mp4');
const OUT_POSTER = path.join(ROOT, 'public', 'art', 'landing-reel.jpg');

const WIDTH = 1280;
const HEIGHT = 720;
const FADE = 0.8;
// Seconds from one scene's arrival to the next one's: long enough to take a place in behind the sign-in card.
const HOLD = 3.95;
// How different two neighbouring frames may be (ffmpeg's scdet score, 0-100) before it counts as a cut.
const CUT = 4;

const { fps: FPS, films: FILMS } = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ui/cutscene/films.json'), 'utf8'));

// The scenes, in order: a film, one of its shots, and how many seconds into that shot to join it.
const CLIPS = [
  { film: 'intro',  shot: 4, from: 0,   label: 'Avalon setting out past the planets' },
  { film: 'unit02', shot: 1, from: 0.4, label: 'Lanternfall aurora & lighthouses' },
  { film: 'unit04', shot: 1, from: 0.4, label: 'Bellows cloud-deck rig' },
  { film: 'unit05', shot: 1, from: 0.4, label: 'Ember Reach magma lake' },
  { film: 'unit01', shot: 4, from: 0,   label: 'Tallow bismuth crystal' },
  { film: 'unit08', shot: 3, from: 0.4, label: 'Teeter salt ponds' },
  { film: 'unit11', shot: 1, from: 0.4, label: 'Quicklight twilight towers' },
  { film: 'unit06', shot: 3, from: 0.4, label: 'Mirrowen frozen canal' },
];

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
  const seen = spawnSync('ffmpeg', ['-hide_banner', '-ss', String(start / FPS), '-i', file, '-frames:v', String(LEN), '-vf', 'scale=320:-2,scdet=threshold=0', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const at = [...seen.matchAll(/lavfi\.scd\.score: *([\d.]+), lavfi\.scd\.time: *([\d.]+)/g)].map(m => [+m[1], +m[2]]).filter(m => m[1] > 0.5 / FPS).sort((a, b) => b[0] - a[0])[0];
  if (!at) { console.error(`${c.label}: could not look for cuts in ${c.film}`); process.exit(1); }
  if (process.env.SCORES) console.log(c.label, at);
  if (at[0] > CUT) { console.error(`${c.label}: ${c.film} shot ${c.shot} has a cut ${at[1].toFixed(2)} s in; pick a shot that runs unbroken`); process.exit(1); }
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
  '-preset', 'slow',
  '-crf', '22',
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

const stat = fs.statSync(OUT_MP4);
console.log(`Built ${path.relative(ROOT, OUT_MP4)} (${(stat.size / 1024 / 1024).toFixed(2)} MB) and ${path.relative(ROOT, OUT_POSTER)}`);
