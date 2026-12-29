#!/usr/bin/env node
/**
 * verify-lanternfall-why.mjs — Lanternfall's particle close-ups, held to the stages and to the chemistry they show
 * (docs/teaching-pass/lanternfall-why-audit.md).
 *
 *   - Every stage the audit names carries its close-up (L1, L2, L4–L9), so a rebuilt stage cannot drop one unnoticed.
 *   - L2: a gas tube only ever sends out photons in its own gas's line colours.
 *   - L5: 2s spends far more of its time inside the inner electrons' band than 2p, and 4s far more than 3d.
 *   - L9: the copper ions take the most photons at the absorbance peak (630 nm), fewer either side, none from an empty cuvette;
 *     from white light they take orange and red photons and let blue and violet through.
 *
 *   node tools/verify-lanternfall-why.mjs
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(root, p)));
const MODEL = await imp('src/learn/table/model.js');
const REACH = await imp('src/learn/table/kits/lantern-reach.js');
const INSIDE = await imp('src/learn/table/kits/optics-inside.js');
const BEAM = await imp('src/learn/table/kits/cuvette-beam.js');
const { wavelengthRgb } = await imp('src/learn/engine/lightdata.js');

let failures = 0;
const check = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };
const quest = q => imp(`src/learn/quests/unit02/${q}.js`);
const opening = (mod, i) => MODEL.createTable(mod.STAGES[i - 1].table, mod.STAGES[i - 1].title);
const hex = nm => { const c = wavelengthRgb(nm); return c ? `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}` : null; };

console.log('Lanternfall why pass\n');

/* ------------------------------------------------ every named stage carries its close-up */
const WANT = {
  'q2-photon': { surface: [1, 3, 4, 5, 6, 7] },
  'q3-lines': { inside: [2, 3, 6] },
  'q6-filling': { well: [1, 2, 5, 6], reach: [5] },
  'q7-pes': { ionize: [2, 4] },
  'q8-trends': { reach: [6], spring: [3, 4, 10], swell: [7, 8], arrive: [9] },
  'q9-absorb': { beam: [2, 3, 4, 5] }
};
for (const [q, kinds] of Object.entries(WANT)) {
  const mod = await quest(q);
  for (const [kind, stages] of Object.entries(kinds)) {
    for (const i of stages) {
      const t = opening(mod, i);
      check(Object.values(t.fixtures).some(f => f.kind === kind), `${q} stage ${i} carries its ${kind} close-up`);
    }
  }
}

/* ------------------------------------------------ L2: a tube sends out only its gas's colours */
{
  const mod = await quest('q3-lines');
  const t = opening(mod, 2);
  t.pieces.h.zone = 'slot:sp.src';
  const f = Object.values(t.fixtures).find(x => x.kind === 'inside');
  const r = INSIDE.insideRead(t, f);
  if (r.kind === 'tube') {
    const allowed = new Set(r.lines.map(hex));
    const seen = new Set();
    for (let k = 0; k < 400; k++) for (const s of INSIDE.insideScene(f, t, k * 0.05)) if (s.t === 'wave') seen.add(s.c);
    const stray = [...seen].filter(c => !allowed.has(c));
    check(seen.size > 0 && stray.length === 0, `q3 stage 2: the ${r.gas} tube sends out photons only in its line colours (${seen.size} seen${stray.length ? `, stray ${stray.join(' ')}` : ''})`);
  } else check(false, `q3 stage 2: the hydrogen tube in the holder reads as a gas tube in the source (found ${r.kind})`);
}

/* ------------------------------------------------ L5: time near the nucleus */
{
  const share = (id, rMax, core) => REACH.radialCurve(id, rMax, core).inside;
  const s2 = share('2s', 14, 1); const p2 = share('2p', 14, 1);
  const s4 = share('4s', 36, 2); const d3 = share('3d', 36, 2);
  check(s2 > 5 * p2, `2s spends ${(s2 * 100).toFixed(2)} % of its time inside the inner band, 2p ${(p2 * 100).toFixed(2)} %`);
  check(s4 > 5 * d3, `4s spends ${(s4 * 100).toFixed(2)} % of its time inside the inner band, 3d ${(d3 * 100).toFixed(2)} %`);
}

/* ------------------------------------------------ L9: inside the cuvette */
{
  const mod = await quest('q9-absorb');
  // How many photons the ions take over a minute of the picture: each taken photon rings its ion in amber while it is lifted.
  const taken = (t, f) => { let n = 0; for (let k = 0; k < 1200; k++) n += BEAM.beamScene(f, t, k * 0.05).filter(s => s.t === 'ring' && s.c === '#d99423').length; return n; };
  const t3 = opening(mod, 3); const f3 = t3.fixtures.inside;
  const at = v => { t3.fixtures.sp.dials.nm.value = v; return taken(t3, f3); };
  const blue = at(1); const peak = at(5); const red = at(7);
  check(peak > blue && peak > red, `stage 3: the ions take the most photons at 630 nm (${peak}) and fewer at 450 nm (${blue}) and 730 nm (${red})`);

  const t4 = opening(mod, 4); const f4 = t4.fixtures.inside;
  t4.pieces.b.zone = 'slot:sp.cuv'; t4.pieces.b.props.drops = 0;
  check(BEAM.beamRead(t4, f4).ions === 0 && taken(t4, f4) === 0, 'stage 4: an empty cuvette has no ions and takes no photons');
  t4.pieces.b.props.drops = 2; const two = taken(t4, f4);
  t4.pieces.b.props.drops = 6; const six = taken(t4, f4);
  check(six > two && two > 0, `stage 4: more drops, more ions, more photons taken (2 drops ${two}, 6 drops ${six})`);

  const t2 = opening(mod, 2); const f2 = t2.fixtures.inside;
  const s = BEAM.beamRead(t2, f2);
  check(s.white && s.through(620) < 0.5 && s.through(450) > 0.95, `stage 2: white light loses orange (${(s.through(620) * 100).toFixed(0)} % of 620 nm through) and keeps blue (${(s.through(450) * 100).toFixed(0)} % of 450 nm)`);
}

console.log('');
if (failures) { console.log(`LANTERNFALL WHY FAILED — ${failures} problem${failures === 1 ? '' : 's'}`); process.exit(1); }
console.log('LANTERNFALL WHY OK');
