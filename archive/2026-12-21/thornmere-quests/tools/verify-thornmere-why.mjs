#!/usr/bin/env node
/**
 * verify-thornmere-why.mjs — Thornmere's particle-scale causes, held to the stages and to the chemistry they show
 * (docs/teaching-pass/thornmere-why-audit.md).
 *
 *   - E: every board where the student adds hydrogens draws each outer electron: one dot on an unused bond, a pair on every bond.
 *   - H: the heat window puts a bare hydrogen and a lone pair where ethanol's oxygens meet, only lone pairs where methoxymethane's do,
 *        and nothing on an alkane.
 *   - P: the pH window draws the pair that holds ethanol's oxygen to carbon, and no pair between sodium hydroxide's ions.
 *   - T, M: the twist and mirror rigs stand real models up at 3D On, and the twist's far end turns; the test windows' atoms stand up.
 *
 *   node tools/verify-thornmere-why.mjs
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };
globalThis.document = globalThis.document || { addEventListener: noop, removeEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add: noop, remove: noop }, appendChild: noop, addEventListener: noop, setAttribute: noop }), body: { appendChild: noop, classList: { add: noop, remove: noop } }, documentElement: { style: {}, classList: { add: noop, remove: noop } } };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(root, p)));
const THREE = await import('three');
const MODEL = await imp('src/learn/table/model.js');
const REG = await imp('src/learn/table/kits/registry.js');
const T2D = await imp('src/learn/engine/table2d.js');
const TEST = await imp('src/learn/table/kits/thorn-test.js');
const { C } = await imp('src/learn/table/kits/thorn-draw.js');
const { solidsFor } = await imp('src/learn/table/solids.js');

let failures = 0;
const check = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };
const quest = q => imp(`src/learn/quests/unit13/${q}.js`);
const play = (t, steps) => { for (const step of steps) for (const a of MODEL.expandStep(t, step, 'direct')) t = MODEL.apply(t, a); return t; };
const table = async (q, i, steps = []) => { const m = await quest(q); const st = m.STAGES[i - 1]; return play(MODEL.createTable(st.table, st.title), steps); };

/** Paint one fixture flat and count the filled shapes in each colour. */
function fills(t, id, { bodies = false, clock = 30 } = {}) {
  const f = t.fixtures[id]; const kit = REG.getKit(t.kit); const lay = T2D.fixtureLayout(f);
  const by = new Map(); let style = '';
  const ctx = new Proxy({}, {
    get: (o, k) => (k === 'measureText' ? () => ({ width: 1 }) : k === 'fill' ? () => by.set(style, (by.get(style) || 0) + 1) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : k in o ? o[k] : noop),
    set: (o, k, v) => { if (k === 'fillStyle') style = v; o[k] = v; return true; }
  });
  kit.paintFixture(ctx, f, t, { x0: lay.box.x0 * 6, y0: lay.box.y0 * 6, x1: lay.box.x1 * 6, y1: lay.box.y1 * 6, sc: 6, X: x => x * 6, Y: y => y * 6, lay, bodies, clock, scope: 'why' });
  return c => by.get(c) || 0;
}

console.log('Thornmere why pass\n');

/* ------------------------------------------------ E: the hand-built boards draw every outer electron */
{
  // q1 1 opens with two carbons and one bond: three unused bonds on each (six single dots) and the C–C pair (two dots).
  const t = await table('q1-chains', 1);
  check(fills(t, 'board')(C.e) === 8, 'q1 1: six single electrons on unused bonds and the shared C–C pair are drawn');
  const full = await table('q1-chains', 1, [{ setDial: { fixture: 'board', dial: 'h0', value: 3 } }, { setDial: { fixture: 'board', dial: 'h1', value: 3 } }]);
  check(fills(full, 'board')(C.e) === 14, 'q1 1 filled: seven shared pairs and no single electron left');
  const dbl = await table('q2-unsat', 1);
  const n = fills(dbl, 'board');
  check(n(C.pi) === 2 && n(C.e) === 6, 'q2 1: a double bond is two pairs, leaving two single electrons on each carbon');
  const auto = await table('q1-chains', 4, [{ setDial: { fixture: 'board', dial: 'c0', value: 1 } }]);
  check(fills(auto, 'board')(C.e) === 0, 'a board that fills hydrogens for the student draws no electrons');
}

/* ------------------------------------------------ H: the hydrogen bond's cause */
{
  const kinds = sub => TEST.heatPolar(TEST.heatContacts(sub)).map(e => e.kind);
  const eth = kinds('ethanol');
  check(eth.filter(k => k === 'H').length === 2 && eth.includes('lone'), 'ethanol: the hydrogens are drawn, one reaching toward a lone pair on the other oxygen');
  const mom = kinds('methoxymethane');
  check(mom.length === 2 && mom.every(k => k === 'lone'), 'methoxymethane: only lone pairs face each other, with no hydrogen between');
  check(kinds('pentane').length === 0, 'pentane: no oxygen, no pairs drawn');
  const reach = TEST.heatPolar(TEST.heatContacts('ethanol')).find(e => e.kind === 'H' && e.mol === 'a');
  check(reach && TEST.POLAR_AT.H < 0.5 && TEST.POLAR_AT.bond < TEST.POLAR_AT.H, 'the hydrogen stands nearer its own oxygen, and the O–H pair nearer the oxygen than the hydrogen');
}

/* ------------------------------------------------ P: the pH window's shared pair */
{
  const eth = await table('q4-groups', 3, [{ place: { piece: 'c-eth', to: 'slot:rig.holder' } }]);
  check(fills(eth, 'rig')(C.e) >= 2, 'q4 3: the pair holding ethanol\'s oxygen to carbon is drawn');
  const naoh = await table('q4-groups', 3, [{ place: { piece: 'c-naoh', to: 'slot:rig.holder' } }]);
  check(fills(naoh, 'rig')(C.e) === 0, 'q4 3: no pair is drawn between Na⁺ and OH⁻');
}

/* ------------------------------------------------ T, M: models in space; the windows' atoms stand up */
{
  const anyMats = () => new Proxy({}, { get: (o, k) => (typeof k === 'string' ? (o[k] ||= new THREE.MeshStandardMaterial()) : undefined) });
  const dress = (t, id) => {
    const f = t.fixtures[id]; const lay = T2D.fixtureLayout(f);
    return REG.getKit(t.kit).dress3d(f, t, { THREE, scale: 0.008, mats: anyMats(), toPlate: p => ({ x: p.x * 0.008, z: p.y * 0.008 }), own: m => m, box: lay.box, ground: 0 });
  };
  const balls = g => { let n = 0; g.traverse(o => { if (o.isInstancedMesh && o.geometry.type === 'SphereGeometry' && o.count > n) n = o.count; }); return n; };
  const where = g => { const out = []; g.traverse(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) out.push(o.instanceMatrix.array[i * 16 + 13]); }); return out.join(','); };

  // The twist: loaded but not run, then run on a single bond; the far end's groups move in height as it turns.
  const t0 = await table('q3-isomers', 4, [{ place: { piece: 'c-ane', to: 'slot:rig.holder' } }]);
  const g = dress(t0, 'rig');
  check(balls(g) === 8, 'q3 4: the twist rig stands a two-carbon model of 8 atoms up in space');
  // A control dress on the same clock (the atoms tremble with the clock) that is never run: only the turn can tell the two apart.
  const control = dress(t0, 'rig');
  const t1 = play(t0, [{ run: 'rig' }]);
  g.userData.sync(t1.fixtures.rig, t1);
  control.userData.sync(t0.fixtures.rig, t0);
  for (let k = 0; k < 140; k++) { g.userData.tick(1 / 30, false); control.userData.tick(1 / 30, false); }
  check(where(g) !== where(control), 'q3 4: pressing Twist turns the far end in space');

  const m = dress(await table('q3-isomers', 6), 'mirror');
  check(balls(m) === 10, 'q3 6: the mirror rig stands the molecule and its image up as two tetrahedra');

  for (const test of ['bromine', 'ph', 'reach', 'react']) check(Boolean(solidsFor('thorn', 'fixture', 'ttest', 'unit13', { props: { test } })), `the ${test} window's atoms stand up at 3D On`);
  for (const test of ['heat', 'twist']) check(!solidsFor('thorn', 'fixture', 'ttest', 'unit13', { props: { test } }), `the ${test} rig stands its own model up, not the table's`);
  check(!solidsFor('thorn', 'fixture', 'tmirror', 'unit13', {}), 'the mirror rig is not laid flat as the table\'s solids');
}

console.log(failures ? `\n${failures} FAILURE(S)` : '\nall Thornmere causes are drawn');
process.exit(failures ? 1 : 0);
