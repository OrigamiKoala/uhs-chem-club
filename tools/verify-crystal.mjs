#!/usr/bin/env node
/**
 * verify-crystal.mjs — The loading screen's crystal (public/loading/crystal.js) is true to rock salt, fits every
 * screen, answers rubbing, and is wired to the plate. Runs its real model and drawing code on a stand-in canvas.
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Crystal, Painter, RADIUS, SITES, kindOf, neighbours } from '../public/loading/crystal.js';
import { SoftCanvas } from './lib/soft-canvas.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, f), 'utf8');
const fails = [];
const need = (ok, msg) => { if (!ok) fails.push(msg); };
const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const run = (model, seconds, each) => { for (let t = 0; t < seconds; t += 1 / 60) { each?.(); model.step(1 / 60); } };

/* 1. Rock salt: ions touch, and every neighbour is the other kind. */
need(Math.abs(RADIUS[0] + RADIUS[1] - 1) < 1e-9, 'the two radii must add up to the spacing, so neighbours touch');
for (let s = 0; s < SITES; s++) for (const n of neighbours(s)) if (kindOf(n) === kindOf(s)) { fails.push('two ions of one kind are neighbours'); s = SITES; break; }

/* 2. Growth: steady, flat-faced, and no loose ion sits inside the crystal. */
for (const seed of [3, 11, 29]) {
  const m = new Crystal(seeded(seed));
  m.box = { x: 15, y: 9.5, z: 6.4 };
  m.fill();
  const first = m.count;
  run(m, 3);
  need(m.count >= first + 8, `seed ${seed}: only ${m.count - first} ions joined in 3 s; a short load would look still`);
  run(m, 22);
  let edge = 0, lone = 0;
  for (let s = 0; s < SITES; s++) if (m.occ[s]) { const c = m.contacts(s); if (c < 6) edge++; if (c <= 1) lone++; }
  need(lone / edge < 0.05, `seed ${seed}: ${lone} of ${edge} surface ions hang by one neighbour; faces should fill layer by layer`);
  let inside = 0;
  for (const f of m.free) {
    if (f.to >= 0 || f.rest > 0) continue;
    for (let s = 0; s < SITES; s++) {
      if (!m.occ[s]) continue;
      const p = m.place(s), d = Math.hypot(p[0] - f.x, p[1] - f.y, p[2] - f.z);
      if (d < (RADIUS[f.kind] + RADIUS[kindOf(s)]) * 0.75) { inside++; break; }
    }
  }
  need(inside === 0, `seed ${seed}: ${inside} loose ion(s) overlap the crystal`);
  run(m, 85);
  need(m.full, `seed ${seed}: not full after 110 s (${m.count} of ${SITES})`);
  m.reset();
  need(m.count === 27, 'a full crystal must start again from its seed');
}

/* 3. It carries on from the last load. */
{
  const a = new Crystal(seeded(5)), b = new Crystal(seeded(6));
  run(a, 8);
  b.load(a.save());
  need(b.count === a.count, 'a saved crystal must come back the same');
  for (const bad of [null, '', 'x'.repeat(SITES), '0'.repeat(SITES)]) b.load(bad);
  need(b.count === a.count, 'a damaged save must be ignored');
}

/* 4. On every screen (width, height, height the words take at the foot): drawn, clear of the edges and of the words under it, and rubbing takes ions off. */
for (const [w, h, words] of [[1280, 800, 95], [1920, 1080, 106], [844, 390, 80], [390, 844, 212], [375, 667, 205], [768, 1024, 104]]) for (const pixel of [false, true]) {
  const at = `${w}x${h}${pixel ? ' pixel' : ''}`;
  const m = new Crystal(seeded(17)), c = new SoftCanvas(1, 1), p = new Painter(c, (a, b) => new SoftCanvas(a, b));
  if (Painter.shared) p.sprites = Painter.shared;
  p.size(w, h, 1, pixel);
  if (!pixel) Painter.shared = p.sprites;
  p.frame(m, 9);
  m.fill();
  m.occ.fill(1);
  m.measure();
  run(m, 6, () => p.frame(m, 1 / 60));
  // The full block, all the way round one turn.
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 24; i++) {
    m.t += 37 / 24;
    m.turn();
    for (let s = 0; s < SITES; s++) if (m.contacts(s) < 6) {
      const q = p.project(m.place(s)), r = RADIUS[kindOf(s)] * q[2];
      box[0] = Math.min(box[0], q[0] - r); box[1] = Math.min(box[1], q[1] - r); box[2] = Math.max(box[2], q[0] + r); box[3] = Math.max(box[3], q[1] + r);
    }
  }
  const css = box.map(v => Math.round(v / p.scale));
  need(css[0] >= 0 && css[1] >= 0 && css[2] <= w, `${at}: the full crystal runs off the screen (${css})`);
  need(css[3] <= h - words, `${at}: the full crystal reaches y ${css[3]}, over the words that start at ${h - words}`);
  p.draw(m);
  let lit = 0;
  for (let i = 0; i < c.data.length; i += 4) if (c.data[i + 1] > 70) lit++;
  need(lit / (c.width * c.height) > 0.03, `${at}: next to nothing is drawn`);

  p.ctx.drawImage = () => {};
  const before = m.count;
  let low = before;
  for (let i = 0; i < 90; i++) {
    if (i % 6 === 0) p.draw(m);
    p.rub(m, w / 2 + Math.sin(i / 4) * w * 0.06, h * 0.42, 0.1);
    m.step(1 / 60);
    low = Math.min(low, m.count);
  }
  need(before - low >= 12, `${at}: 1.5 s of rubbing took off only ${before - low} ions`);
}

/* 4b. Center can be broken all the way apart and re-nucleates; loose ions move away from the mouse. */
{
  const m = new Crystal(seeded(41)), c = new SoftCanvas(1, 1), p = new Painter(c, (a, b) => new SoftCanvas(a, b));
  if (Painter.shared) p.sprites = Painter.shared;
  p.size(1280, 800, 1, false);
  p.frame(m, 9);
  m.fill();
  p.ctx.drawImage = () => {};
  // Rub the center until the whole crystal breaks apart.
  for (let i = 0; i < 360 && m.count > 0; i++) {
    if (i % 3 === 0) p.draw(m);
    p.rub(m, 640, 800 * 0.42, 0.35, 8, 0);
    m.step(1 / 60);
  }
  need(m.count === 0, `rubbing the center should be able to break the crystal completely apart (left ${m.count} ions)`);
  // Let it cool and regrow back from the loose ions.
  run(m, 6);
  need(m.count >= 8, `broken center must fly back together and regrow (only ${m.count} ions after 6 s)`);

  // Floating ion near the mouse moves away from the mouse.
  const f = { kind: 0, x: 1.5, y: 0, z: 0, vx: 0, vy: 0, vz: 0, to: -1, rest: 0 };
  m.free = [f];
  const mouseX = (p.cx + 0.5 * p.unit) / p.scale;
  const mouseY = p.cy / p.scale;
  p.repelFree(m, mouseX, mouseY, 6);
  need(f.vx > 0.5, `floating ion to the right of the mouse must be pushed right (vx=${f.vx.toFixed(2)})`);
}

/* 5. Wiring. */
const html = read('index.html'), session = read('src/session.js'), css = read('src/styles/main.css');
need(/new Worker\('\/loading\/crystal\.js', \{ type: 'module' \}\)/.test(html), 'index.html must start the crystal in a worker');
need(html.indexOf('/loading/crystal.js') < html.indexOf('/src/main.js'), 'the crystal must start before the game\'s code');
need(/worker\.onerror[^\n]*remove\('has-crystal'\)/.test(html), 'the bar must come back if the worker fails');
for (const [name, key] of [['GFX_KEY', 'avalon_gfx_tier'], ['MOTION_KEY', 'avalon_motion_pref']]) {
  need(session.includes(`const ${name} = '${key}'`) && html.includes(`'${key}'`), `index.html must read ${name} under the name src/session.js gives it`);
}
need(/has-crystal:not\(\.is-still\)\s+\.loading-track\s*\{\s*display:\s*none;\s*\}/.test(css), 'the bar must show only without the crystal, or beside a still one');
need(!/^\s*import /m.test(read('public/loading/crystal.js')), 'crystal.js is served unbundled: it must import nothing');

if (fails.length) {
  console.error(`verify-crystal: ${fails.length} problem(s)`);
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log('verify-crystal: OK (rock salt, growth, carrying on, six screens in both forms, rubbing, wiring)');
