#!/usr/bin/env node
/**
 * crystal-stills.mjs — Frames of the loading screen's crystal as PNG files, with no browser.
 *
 *   node tools/crystal-stills.mjs <outdir> [--size=1280x800] [--at=0,3,10,30,70] [--pixel] [--rub=seconds]
 *
 * --rub heats the middle of the last frame's crystal for that long, then takes one more picture.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Crystal, Painter } from '../public/loading/crystal.js';
import { SoftCanvas } from './lib/soft-canvas.mjs';

const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const out = process.argv[2];
if (!out || out.startsWith('--')) { console.error('usage: node tools/crystal-stills.mjs <outdir> [--size=1280x800] [--at=0,3,10] [--pixel] [--rub=2]'); process.exit(1); }
mkdirSync(out, { recursive: true });
const [w, h] = arg('size', '1280x800').split('x').map(Number);
const pixel = process.argv.includes('--pixel');

let seed = 7;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const model = new Crystal(rand), canvas = new SoftCanvas(1, 1);
const painter = new Painter(canvas, (a, b) => new SoftCanvas(a, b));
painter.size(w, h, 1, pixel);
painter.frame(model, 9);
model.fill();
let t = 0, spent = 0, frames = 0;
const go = (to, rub) => {
  for (; t < to; t += 1 / 60) {
    painter.frame(model, 1 / 60);
    if (rub) { painter.list.length || painter.draw(model); painter.rub(model, w / 2 + Math.sin(t * 9) * w * 0.05, h * 0.42 + Math.cos(t * 7) * h * 0.05, 1 / 60 * 4); }
    const a = performance.now();
    model.step(1 / 120); model.step(1 / 120);
    spent += performance.now() - a; frames++;
  }
};
const shot = name => {
  painter.draw(model);
  const file = join(out, `${pixel ? 'pixel-' : ''}${w}x${h}-${name}.png`);
  writeFileSync(file, canvas.png());
  console.log(`${file}: ${model.count} of 729 ions in the crystal, ${model.free.length} loose, hottest ${Math.max(...model.heat).toFixed(2)}`);
};
for (const s of arg('at', '0,3,10,30,70').split(',').map(Number)) { go(s); shot(`${s}s`); }
const rub = Number(arg('rub', 0));
if (rub) { painter.draw(model); go(t + rub, true); shot('rubbed'); go(t + 6); shot('regrown'); }
console.log(`model: ${(spent / frames).toFixed(2)} ms a frame`);
