#!/usr/bin/env node
/**
 * verify:visuals — the pictures added by the visual audit (`docs/visual-audit.md`): every bench stage the audit named now draws the
 * microscopic picture itself, flat and solid. For each entry below, at the stage's solved state:
 *   - the 2D picture paints at 3D Off and at 3D On (where the plate keeps only names and numbers) without throwing;
 *   - the kit builds a 3D dress for the fixture (`kit.dress3d`), with something in it;
 *   - the dress moves over 90 frames and stands still under reduced motion;
 *   - where the entry names a `turn` (a dial, a pan), changing it and syncing changes the dress.
 * Add an entry here with each new picture; a stage that loses its picture fails the build.
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };
globalThis.document = globalThis.document || { addEventListener: noop, removeEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, appendChild: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => null, setAttribute: noop }) };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(root, p)));
let failures = 0;
const ok = m => console.log(`  ok   ${m}`);
const fail = m => { failures++; console.log(`  FAIL ${m}`); };

/**
 * The audit's pictures. `stage` counts from 1. `script` is the student's moves that set the picture up (else the stage's scripted
 * solution); `turn` is one more move (a dial, a pan) the dress is asked to follow. Moves are the model's steps (`setDial`, `place`).
 */
const ENTRIES = [
  { unit: 'unit01', quest: 'q3-catalogue', stage: 7, fixture: 'sizes', script: [{ setDial: { fixture: 'stamp', dial: 'radius', value: 230 } }], turn: [{ setDial: { fixture: 'stamp', dial: 'radius', value: 140 } }] },
  { unit: 'unit01', quest: 'q6-weigh', stage: 5, fixture: 'scale', script: [{ place: { piece: 'd3', to: 'slot:weigh' } }], turn: [{ place: { piece: 'd3', to: 'rail:0' } }, { place: { piece: 'd1', to: 'slot:weigh' } }] },
  { unit: 'unit02', quest: 'q8-trends', stage: 5, fixture: 'sp', script: [{ place: { piece: 'f', to: 'slot:sp.atom' } }], turn: [{ place: { piece: 'f', to: 'rail:0' } }, { place: { piece: 'na', to: 'slot:sp.atom' } }] },
  { unit: 'unit02', quest: 'q6-filling', stage: 8, fixture: 'pairs', turn: [{ place: { piece: 'down', to: 'piece:rack.3d.0' } }] },
  { unit: 'unit02', quest: 'q6-filling', stage: 9, fixture: 'pairs' }
];

const THREE = await import('three');
const RUNNER = await imp('src/learn/engine/stagerunner.js');
const MODEL = await imp('src/learn/table/model.js');
const play = (t, steps) => { for (const step of steps) for (const a of MODEL.expandStep(t, step, 'direct')) t = MODEL.apply(t, a); return t; };
const REG = await imp('src/learn/table/kits/registry.js');
const T2D = await imp('src/learn/engine/table2d.js');

const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 1 }) : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : (k in t ? t[k] : () => undefined)), set: (t, k, v) => { t[k] = v; return true; } });
/** Where every mesh in a dress stands, how big and how turned: two equal signatures are the same picture. */
const sig = g => {
  let h = 0; let i = 0;
  g.traverse(o => {
    i++;
    const e = o.matrix.elements;
    o.updateMatrix();
    for (let k = 0; k < 16; k++) h += e[k] * ((i * 31 + k) % 13 + 1);
    if (o.isMesh) h += o.visible ? i : 0;
  });
  return h.toFixed(7);
};
const meshes = g => { let n = 0; g.traverse(o => { if (o.isMesh) n++; }); return n; };

console.log('Visual audit pictures\n');
for (const e of ENTRIES) {
  const name = `${e.unit}/${e.quest}:${e.stage} ${e.fixture}`;
  const mod = await imp(`src/learn/quests/${e.unit}/${e.quest}.js`);
  const st = mod.STAGES[e.stage - 1];
  if (!st?.table) { fail(`${name}: no such table stage`); continue; }
  let table;
  if (e.script) table = play(MODEL.createTable(st.table, st.title), e.script);
  else { try { table = RUNNER.stateFromScript(st, mod.SOLUTIONS?.[e.stage - 1] ?? []).table; } catch { table = RUNNER.stateFromScript(st, []).table; } }
  const f = table.fixtures[e.fixture];
  if (!f) { fail(`${name}: no such fixture on the table`); continue; }
  const kit = REG.getKit(table.kit);
  const lay = T2D.fixtureLayout(f);
  // The flat picture, at 3D Off and with the bodies standing up at 3D On.
  for (const bodies of [false, true]) {
    try {
      kit.paintFixture?.(ctx, f, table, { x0: lay.box.x0 * 6, y0: lay.box.y0 * 6, x1: lay.box.x1 * 6, y1: lay.box.y1 * 6, sc: 6, X: x => x * 6, Y: y => y * 6, lay, bodies, clock: 1.3, scope: '' });
      ok(`${name}: paints at 3D ${bodies ? 'On' : 'Off'}`);
    } catch (err) { fail(`${name}: painting at 3D ${bodies ? 'On' : 'Off'} throws ${err.message}`); }
  }
  const c = { THREE, scale: 0.008, mats: {}, toPlate: p => ({ x: p.x * 0.008, z: p.y * 0.008 }), own: m => m, box: lay.box, ground: 0 };
  const g = kit.dress3d?.(f, table, c);
  if (!g) { fail(`${name}: no 3D dress at 3D On`); continue; }
  const n = meshes(g);
  n > 0 ? ok(`${name}: 3D dress of ${n} meshes`) : fail(`${name}: the 3D dress is empty`);
  n <= 260 ? ok(`${name}: under the 260-mesh cap`) : fail(`${name}: ${n} meshes (cap 260)`);
  const a = sig(g);
  for (let k = 0; k < 90; k++) g.userData.tick?.(1 / 30, false);
  a !== sig(g) ? ok(`${name}: moves over 90 frames`) : fail(`${name}: the 3D dress stands still`);
  const g2 = kit.dress3d(f, table, c);
  const s0 = sig(g2);
  for (let k = 0; k < 30; k++) g2.userData.tick?.(1 / 30, true);
  s0 === sig(g2) ? ok(`${name}: holds still under reduced motion`) : fail(`${name}: moves under reduced motion`);
  if (e.turn) {
    const g3 = kit.dress3d(f, table, c);
    const before = sig(g3);
    const t2 = play(table, e.turn);
    g3.userData.sync?.(t2.fixtures[e.fixture], t2);
    before !== sig(g3) ? ok(`${name}: follows the student's change`) : fail(`${name}: does not follow the student's change`);
  }
}

console.log(failures ? `\n${failures} failure(s)` : '\nall pictures stand');
process.exit(failures ? 1 : 0);
