#!/usr/bin/env node
/**
 * verify-foes.mjs — Every boss of Thornmere's chamber has a body, and the body is whole.
 *
 *   1. FILES    each body's shape, pictures and stills are there, agree with one another, and are small enough to fetch
 *   2. RIG      its parts hang on one another in one tree, and what it sheds are parts it has
 *   3. MOTION   a miss, a hit and a fall (`chamber/foe.js`) move it by sound amounts, stop, and leave nothing in the air; the same with less motion asked for
 *   4. LIGHT    the shine is worked out from the lights the forge baked with (`foe3d.js` LIGHTS, `forge.py`)
 *   5. PLACE    a whole body fits the free part of a laptop's glass, and each boss of the chart has one
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)); const bad = []; let count = 0; let where = ''; const ok = (yes, msg) => { count++; if (!yes) bad.push(`${where}${msg}`); return yes; };
const { installMiniDom } = await import('./lib/mini-dom.mjs'); installMiniDom(); // some modules on the way look for a window
const { FOES, Foe, foeOf } = await import('../src/learn/chamber/foe.js'); const { SPAN, LOOK } = await import('../src/learn/chamber/foe3d-files.js'); const { shapeOf, LIGHTS } = await import('../src/learn/chamber/foe3d.js'); const { getWorld } = await import('../src/learn/curriculum.js');

/** Width and height from a WebP's own header. */
function sizeOf(path) {
  const b = readFileSync(path); if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null; const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
}
const DIR = `${root}public/foes`; const licence = readFileSync(`${DIR}/LICENSE.md`, 'utf8'); const kit = JSON.parse(readFileSync(`${root}tools/foe-forge/kit.json`, 'utf8'));
for (const id of Object.values(kit).flatMap(d => Object.keys(d))) ok(licence.includes(`/a/${id})`), `public/foes/LICENSE.md does not list ${id}`); for (const f of ['sky.webp', 'bog.webp']) ok(existsSync(`${DIR}/${f}`), `no ${f}`);

const BAKE = 'bake it: python tools/foe-forge/forge.py bake'; const STILLS = 'run node tools/foe-forge/stills.mjs';
for (const [title, { id, shed }] of Object.entries(FOES)) {
  where = `${title}: `; const at = f => `${DIR}/${id}/${f}`; if (!ok(existsSync(at('body.json')) && existsSync(at('body.bin')), `no body; ${BAKE} ${id}`)) continue;
  // 1. files
  const body = JSON.parse(readFileSync(at('body.json'), 'utf8')); const raw = readFileSync(at('body.bin')); const bin = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  ok(bin.byteLength === body.verts * 16 + body.tris * 12, 'body.bin is not the size body.json gives'); ok(body.tris > 20000 && body.tris < 170000, `${body.tris} triangles`); let full = 0; let small = 0;
  for (const f of ['color', 'normal', 'light', 'mask']) { for (const s of ['', '.s']) { if (!ok(existsSync(at(`${f}${s}.webp`)), `no ${f}${s}.webp; ${BAKE} ${id}`)) continue; const [w, h] = sizeOf(at(`${f}${s}.webp`)); ok(w === (s ? 1024 : 2048) && h === w, `${f}${s}.webp is ${w} by ${h}; ${BAKE} ${id}`); const n = statSync(at(`${f}${s}.webp`)).size; if (s) small += n; else full += n; } }
  ok(full + bin.byteLength < 9e6 && small + bin.byteLength < 6e6, `${((full + bin.byteLength) / 1e6).toFixed(1)} MB on a laptop, ${((small + bin.byteLength) / 1e6).toFixed(1)} MB on a phone`);
  for (let k = 0; k <= shed.length; k++) if (ok(existsSync(at(`still-${k}.webp`)), `no still-${k}.webp; ${STILLS} ${id}`)) { const n = statSync(at(`still-${k}.webp`)).size; ok(n > 15000 && n < 260000, `still-${k}.webp is ${Math.round(n / 1000)} KB`); }
  // 2. rig
  const shape = shapeOf(body, bin); const by = new Map(shape.parts.map(p => [p.name, p])); ok(by.has('ground'), 'has no ground to stand on');
  for (const p of shape.parts) { const seen = new Set(); let q = p; while (q?.parent && !seen.has(q.name)) { seen.add(q.name); q = by.get(q.parent); } ok(q && !q.parent, `part "${p.name}" hangs on nothing, or on itself`); }
  ok(shape.parts.reduce((n, p) => n + p.count, 0) === body.tris * 3, 'some triangles belong to no part'); let top = 0; for (let k = 0; k < shape.idx.length; k++) if (shape.idx[k] >= body.verts) top++; ok(!top, `${top} corners are not in the buffer`);
  ok(shed.length === 4 && new Set(shed).size === 4, 'sheds a part a phase, which is four'); for (const s of shed) { ok(by.has(s), `sheds "${s}", which it does not have`); ok((by.get(s)?.count || 0) + shape.parts.filter(p => p.parent === s).reduce((n, p) => n + p.count, 0) > 300, `"${s}" is too slight to be missed`); }
  // 3. motion
  for (const calm of [false, true]) {
    where = `${title}${calm ? ', less motion' : ''}: `; const F = new Foe({ parts: shape.parts }, { shed, calm }); const run = s => { let far = 0; for (let t = 0; t < s; t += 1 / 60) { F.step(1 / 60); far = Math.max(far, ...F.root.map(Math.abs), ...F.parts.flatMap(p => p.r.map(Math.abs))); ok(F.parts.every(p => [...p.r, ...(p.loose?.at || [])].every(Number.isFinite)), 'a part is nowhere'); } return far; };
    const still = run(4); ok(calm ? still < 0.02 : still > 0.005, calm ? 'moves for a player who asked it not to' : 'stands like a picture'); F.strike(); const lunge = run(1.3); ok(calm ? lunge < 0.02 : lunge > 0.3 && lunge < 1.4, `a miss moves it by ${lunge.toFixed(2)}`); ok(!F.lunge, 'a lunge never ends');
    for (let k = 0; k < 4; k++) { F.hit(); run(calm ? 0.1 : 6); ok(F.by.get(shed[k]).loose?.hidden, `"${shed[k]}" is still in sight long after it fell`); ok(F.gone === k + 1, 'counts its hits wrong'); }
    F.stand(0); ok(F.parts.every(p => !p.loose), 'a boss begun again is not whole'); F.stand(4); F.end(); run(4); ok(F.over, 'never goes down'); ok(F.root[1] < -2 || calm, 'goes down only part of the way'); ok(F.lamp < 0.01, 'its lamps still burn when it is down');
  }
  where = `${title}: `;
  // 5. place: what hangs together at the start, measured
  let lo = [9, 9]; let hi = [-9, -9]; for (const p of shape.parts) if (p.name !== 'ground') for (let k = p.start; k < p.start + p.count; k++) for (const d of [0, 1]) { const v = shape.pos[shape.idx[k] * 3 + d]; if (v < lo[d]) lo[d] = v; if (v > hi[d]) hi[d] = v; }
  ok(hi[1] - LOOK < SPAN.h * 0.56 && LOOK - lo[1] < SPAN.h * 0.56 && Math.max(hi[0], -lo[0]) < SPAN.w * 0.60, `does not fit the glass: ${(hi[0] - lo[0]).toFixed(2)} m wide, from ${lo[1].toFixed(2)} to ${hi[1].toFixed(2)} m`);
}
where = '';
// 4. light
const forge = readFileSync(`${root}tools/foe-forge/forge.py`, 'utf8');
for (const [k, name] of ['KEY', 'RIM', 'FILL'].entries()) {
  const m = new RegExp(`^${name}\\s*=\\s*(.*)$`, 'm').exec(forge); if (!ok(m, `forge.py has no ${name}`)) continue; const nums = (m[1].match(/-?\d*\.?\d+/g) || []).map(Number); const L = LIGHTS[k]; const [x, y, z] = L.at;
  ok([x, -z, y].every((v, i) => Math.abs(v - nums[i]) < 1e-6) && nums.includes(L.power), `${name}: foe3d.js and forge.py disagree (${m[1].slice(0, 80)})`);
}
for (const q of getWorld('unit13').quests) for (const s of q.sections || []) if (s.boss) ok(foeOf(s), `${q.id}: "${s.title}" has no body`);

if (bad.length) { console.error(`verify:foes: ${bad.length} of ${count} checks failed\n`); for (const b of bad.slice(0, 40)) console.error(`  ${b}`); process.exit(1); }
console.log(`verify:foes: ${count} checks passed; ${Object.keys(FOES).length} bodies.`);
