#!/usr/bin/env node
/**
 * make-reel.mjs — Builds the landing page showcase video (public/art/landing-reel.mp4)
 * and its poster frame (public/art/landing-reel.jpg) from the game's code-rendered 3D world films.
 *
 * Every source clip in public/briefings/*.mp4 was rendered by Blender from Avalon's own 3D worlds
 * (tools/briefing-films/). This script selects diverse, scenic moments across 8 worlds and joins
 * them with smooth crossfades into a compact, fast-starting looping H.264 showcase reel.
 *
 * Run:
 *   node tools/landing-media/make-reel.mjs
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRIEFINGS = path.join(ROOT, 'public', 'briefings');
const OUT_MP4 = path.join(ROOT, 'public', 'art', 'landing-reel.mp4');
const OUT_POSTER = path.join(ROOT, 'public', 'art', 'landing-reel.jpg');

const WIDTH = 960;
const HEIGHT = 540;
const FPS = 24;
const FADE = 0.45;

// Curated scenic clips across Avalon's worlds (all rendered from the game's 3D scenes).
const CLIPS = [
  { file: 'intro.mp4',  start: 0.4,  dur: 2.6, label: 'Avalon in orbit' },
  { file: 'unit02.mp4', start: 0.6,  dur: 2.4, label: 'Lanternfall aurora & lighthouses' },
  { file: 'unit04.mp4', start: 0.5,  dur: 2.4, label: 'Bellows cloud-deck rig' },
  { file: 'unit05.mp4', start: 0.6,  dur: 2.4, label: 'Ember Reach magma lake' },
  { file: 'unit01.mp4', start: 16.4, dur: 2.4, label: 'Tallow bismuth crystal' },
  { file: 'unit08.mp4', start: 11.2, dur: 2.4, label: 'Teeter salt ponds' },
  { file: 'unit11.mp4', start: 0.5,  dur: 2.4, label: 'Quicklight twilight towers' },
  { file: 'unit06.mp4', start: 11.2, dur: 2.4, label: 'Mirrowen frozen canal' },
];

for (const c of CLIPS) {
  const p = path.join(BRIEFINGS, c.file);
  if (!fs.existsSync(p)) {
    console.error(`Missing source briefing film: ${p}`);
    process.exit(1);
  }
}

// Build ffmpeg inputs and xfade filtergraph.
const inputs = [];
for (const c of CLIPS) {
  inputs.push('-ss', String(c.start), '-t', String(c.dur), '-i', path.join(BRIEFINGS, c.file));
}

const filters = [];
for (let i = 0; i < CLIPS.length; i++) {
  filters.push(
    `[${i}:v]scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},fps=${FPS},format=yuv420p,setpts=PTS-STARTPTS[v${i}]`
  );
}

let prev = 'v0';
let offset = CLIPS[0].dur - FADE;
for (let i = 1; i < CLIPS.length; i++) {
  const out = i === CLIPS.length - 1 ? 'vout' : `x${i}`;
  filters.push(`[${prev}][v${i}]xfade=transition=fade:duration=${FADE}:offset=${offset.toFixed(3)}[${out}]`);
  prev = out;
  offset += CLIPS[i].dur - FADE;
}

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
