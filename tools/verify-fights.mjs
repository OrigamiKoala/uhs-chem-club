#!/usr/bin/env node
/**
 * verify-fights.mjs — The assaults after each solved phase of a boss fight (`src/learn/fight/`): fair, winnable, and whole at 3D On and Off.
 *
 *   1. RULES    every blow is shown long enough to answer, and there is always somewhere to stand
 *   2. PLAY     played by a bot (`lab/bot.js`): a fair player wins every phase of every boss, in a sound time; one who does nothing loses; one who
 *               fumbles gets through after a try or two, since each try is gentler
 *   3. BODIES   the world bosses' files are there, agree with one another, and are small enough to fetch; their parts hang in one tree
 *   4. MOTION   every blow a boss has, and its fall, move its body by finite amounts, and the arm that strikes is the arm that was shown
 *   5. SPRITES  the pixel body of 3D Off is cut from the body that is there now
 *   6. WIRING   every boss has a set of moves and a body, and a phase is recorded before its assault begins
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), bad = []; let count = 0, where = ''; const ok = (yes, msg) => { count++; if (!yes) bad.push(`${where}${msg}`); return Boolean(yes); };
const { installMiniDom } = await import('./lib/mini-dom.mjs'); installMiniDom();
const src = f => import(`../src/learn/${f}`), { BOSSES } = await src('fight/bosses.js'), { newAssault, step, drain, again, COUNTER } = await src('fight/sim.js'), { bot } = await src('fight/lab/bot.js'), { BODIES } = await src('fight/names.js'), { Motion } = await src('fight/motion.js'), { Pose, measure, handOf } = await src('fight/pose.js'), { FOES } = await src('chamber/foe.js'), { shapeOf } = await src('chamber/foe3d.js');
const read = f => readFileSync(`${root}${f}`, 'utf8'), DIR = `${root}public/foes`, EVERY = { ...Object.fromEntries(Object.entries(BODIES).map(([k, b]) => [k, b.id])), ...Object.fromEntries(Object.values(FOES).map(f => [f.id, f.id])) };

/* 1 and 2: the rules, and a player at them */
const LEAST = { zone: 0.55, wall: 0.8, beam: 0.6, wave: 0.7, sweep: 0.55, bolt: 0.55, charge: 0.8, seeker: 1.5 }, DT = 1 / 60;
const play = (s, p, seen) => { for (let t = 0; !s.over && t < 150; t += DT) { step(s, DT, p(s, DT)); for (const e of drain(s)) if (e.type === 'tell') seen?.(e.h, s); } return s; };
for (const [key, boss] of Object.entries(BOSSES)) {
  where = `${boss.name}: `; ok(boss.attacks.length >= 5, 'has fewer than five moves'); const told = new Set(), times = []; let won = 0, runs = 0;
  for (let i = 0; i < 5; i++) {
    let mine = 0; for (let q = 1; q <= 5; q++) {
      const s = play(newAssault(boss, { index: i, total: 5, half: 4.6, seed: q * 31 + i }), bot({ see: 0.25, slip: 0.06, aim: 0.85, seed: q }), (h, st) => { told.add(h.kind); if (h.at < LEAST[h.kind] - 1e-6) ok(false, `phase ${i + 1}: a ${h.kind} (${h.act}) gives ${h.at.toFixed(2)} s, less than ${LEAST[h.kind]}`); if (h.kind === 'wall') ok(h.r >= 0.8 && Math.abs(h.x) - h.r < st.half, `a wall (${h.act}) leaves no way through`); if (h.kind === 'zone') ok(h.r < st.half, `a ${h.act} covers the whole line`); });
      runs++; if (s.over === 'won') { mine++; won++; times.push(s.tally.time); }
    }
    ok(mine >= 3, `phase ${i + 1}: a fair player won ${mine} of 5`); const lazy = play(newAssault(boss, { index: i, total: 5, half: 4.6, seed: 7 + i }), bot({ idle: true })); ok(lazy.over && lazy.over !== 'won', `phase ${i + 1}: a player who does nothing is not beaten`);
    let s = newAssault(boss, { index: i, total: 5, half: 4.6, seed: 90 + i }), tries = 0; const poor = () => bot({ see: 0.42, slip: 0.3, aim: 0.55, seed: 3 + tries }); for (; tries < 6; tries++) { s = play(s, poor()); if (s.over === 'won') break; s = again(s); } ok(tries < 5, `phase ${i + 1}: a fumbling player is still stuck after ${tries} tries`);
  }
  const mean = times.reduce((a, b) => a + b, 0) / Math.max(1, times.length); ok(mean > 12 && mean < 45, `an assault lasts ${mean.toFixed(0)} s`); ok(won / runs > 0.85, `a fair player wins ${won} of ${runs}`); ok(new Set([...told].map(k => COUNTER[k])).size >= 2 && told.size >= 4, `only ${[...told].join(', ')} are ever thrown`); void key;
}

/* 3: the bodies' files */
const webp = p => { const b = readFileSync(p); if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null; const k = b.toString('latin1', 12, 16); if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; };
const BAKE = 'bake it: python tools/foe-forge/forge.py bake'; const shapes = {}; const load = id => { if (shapes[id]) return shapes[id]; const body = JSON.parse(readFileSync(`${DIR}/${id}/body.json`, 'utf8')), raw = readFileSync(`${DIR}/${id}/body.bin`); return (shapes[id] = { body, raw, shape: shapeOf(body, raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)) }); };
for (const id of [...Object.values(BODIES).map(b => b.id), 'orb']) {
  where = `${id}: `; if (!ok(existsSync(`${DIR}/${id}/body.json`) && existsSync(`${DIR}/${id}/body.bin`), `no body; ${BAKE} ${id}`)) continue; const { body, raw, shape } = load(id), orb = id === 'orb'; let full = raw.length, small = raw.length;
  ok(raw.length === body.verts * 16 + body.tris * 12 || raw.length > body.verts * 16, 'body.bin is not the size body.json gives'); ok(body.tris > (orb ? 4000 : 30000) && body.tris < 110000, `${body.tris} triangles`);
  for (const [f, both] of [['color', 1], ['normal', 1], ['orm', 0], ['lamp', 0]]) for (const s of both ? ['', '.s'] : ['']) { const p = `${DIR}/${id}/${f}${s}.webp`; if (!ok(existsSync(p), `no ${f}${s}.webp; ${BAKE} ${id}`)) continue; const [w, h] = webp(p); ok(w === h && w >= 512 && w <= 4096, `${f}${s}.webp is ${w} by ${h}`); const n = statSync(p).size; if (!s) full += n; if (s || !both) small += n; }
  ok(full < 9e6 && small < 6e6, `${(full / 1e6).toFixed(1)} MB on a laptop, ${(small / 1e6).toFixed(1)} MB on a phone`); const by = new Map(shape.parts.map(p => [p.name, p]));
  for (const p of shape.parts) { const seen = new Set(); let q = p; while (q?.parent && !seen.has(q.name)) { seen.add(q.name); q = by.get(q.parent); } ok(q && !q.parent, `part "${p.name}" hangs on nothing`); }
  for (const k of orb ? ['muzzle'] : ['weak1', 'weak2', 'muzzle']) { const m = body.marks?.[k]; ok(m && by.has(m.part) && m.at.every(Number.isFinite), `no mark "${k}" on a part it has`); } let far = 0; for (const v of shape.pos) if (!Number.isFinite(v) || Math.abs(v) > 8) far++; ok(!far, `${far} vertices nowhere near it`);
}

/* 4: what the moves do to a body */
for (const [key, id] of Object.entries(EVERY)) {
  if (!existsSync(`${DIR}/${id}/body.json`)) continue; where = `${id}: `; const { shape } = load(id), pose = new Pose(shape.parts), M = new Motion({ flies: Boolean(BODIES[key]?.hovers), dist: 8.2, reach: 3 }); measure(pose, shape); const g = shape;
  for (const s of ['L', 'R']) ok(handOf(pose.by, s), `has nothing to strike with on side ${s}`); const at = p => { const m = p.world.elements, q = p.pivot.map((v, i) => v + p.mid[i]); return [0, 1, 2].map(i => m[i] * q[0] + m[4 + i] * q[1] + m[8 + i] * q[2] + m[12 + i]); }; const run = (sec, f) => { for (let t = 0; t < sec; t += DT) { M.step(DT); pose.set(M, DT); f?.(t); } }; const sane = what => ok(pose.parts.every(p => at(p).every(v => Number.isFinite(v) && Math.abs(v) < 40)), `${what}: a part went nowhere`);
  M.setMode('fight'); run(0.6); for (const kind of Object.keys(COUNTER)) for (const limb of ['armL', 'armR']) { const p = handOf(pose.by, limb.slice(-1)), a = p && at(p); let most = 0; M.strike(kind, limb, 0.8, 0.1); run(1.3, () => { if (!p) return; const b = at(p); most = Math.max(most, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }); sane(kind); if (kind === 'zone') ok(most > 0.12, `striking with ${limb} hardly moves it (${most.toFixed(2)} m)`); run(0.8); }
  M.roar(1); run(1); sane('roar'); M.hit(1.2); run(0.8); M.setMode('down'); run(1); sane('down'); M.setMode('broken'); run(1.2); pose.burst(1.2); run(5); sane('burst'); ok(pose.parts.every(p => at(p)[1] > -0.4 && at(p)[1] < 1.8), 'a piece is still in the air five seconds after it came apart'); void g;
}

/* 5: the pixel bodies */
for (const id of new Set(Object.values(EVERY))) {
  where = `${id}: `; const again = `run node tools/foe-forge/sprites.mjs ${id}`; if (!ok(existsSync(`${DIR}/${id}/sprite.json`) && existsSync(`${DIR}/${id}/sprite.png`), `no pixel body; ${again}`) || !existsSync(`${DIR}/${id}/body.json`)) continue; const m = JSON.parse(readFileSync(`${DIR}/${id}/sprite.json`, 'utf8')), png = readFileSync(`${DIR}/${id}/sprite.png`), W = png.readUInt32BE(16), H = png.readUInt32BE(20), by = new Map(load(id).shape.parts.map(p => [p.name, p]));
  ok([...by.values()].every(p => p.name === 'ground' || !p.count || p.count < 90 || m.parts.some(q => q.name === p.name)), `the pixel body lacks a part; ${again}`); for (const p of m.parts) { const b = by.get(p.name); ok(b && b.pivot.every((v, i) => Math.abs(v - p.pivot[i]) < 0.02), `"${p.name}" is not where the body has it now; ${again}`); ok(p.at[0] + p.at[2] <= W && p.at[1] + p.at[3] <= H, `"${p.name}" lies outside its picture`); } ok(png.length < 80000, `the pixel body is ${(png.length / 1024).toFixed(0)} KB`);
}

/* 6: the wiring */
where = ''; for (const k of Object.keys(EVERY)) ok(BOSSES[k], `"${k}" has no moves (bosses.js)`); const spots = read('src/learn/engine/boss-arena.js'); for (const [, k] of spots.matchAll(/species: '([^']+)'/g)) ok(BODIES[k] || k === 'the carapace', `"${k}" stands in an arena with no body (names.js)`);
const ch = read('src/learn/chamber/chamber.js'), win = ch.slice(ch.indexOf('  function win()')); ok(win.indexOf('comeAt(') > win.indexOf('clear('), 'chamber.js starts the assault before the phase is recorded'); ok(/visibility: hidden/.test(read('src/styles/fight.css')) && read('index.html').includes('fight.css'), 'fight.css is not on the page'); ok(/setAssaultsOff/.test(read('src/screens/settings.js')), 'there is no setting for boss assaults');
ok(!/addXp|gradeStage|completeQuest/.test(['assault', 'arena3d', 'flat', 'bog3d', 'sim'].map(f => read(`src/learn/fight/${f}.js`)).join('')), 'an assault pays XP'); ok(!/requestPointerLock/.test(read('src/learn/fight/input.js')), 'a fight locks the pointer');

if (bad.length) { console.log(`FIGHTS FAILED: ${bad.length} of ${count} checks`); for (const b of [...new Set(bad)].slice(0, 60)) console.log(`  FAIL ${b}`); process.exit(1); }
console.log(`FIGHTS OK: ${count} checks, ${Object.keys(BOSSES).length} bosses`);
