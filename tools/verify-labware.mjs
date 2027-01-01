/**
 * verify-labware.mjs — the laboratory things (`src/three/labware.js`) and the places furnished with them.
 *
 *   1. Every piece builds: no broken point, a normal at every one, and no more triangles than a thing that size is worth.
 *   2. Nothing new is made of bare boxes and tubes: the files that furnish the chemistry rooms and dress the benches' instruments build no raw
 *      BoxGeometry or CylinderGeometry of their own. Their parts come from the library, whose edges are turned.
 *   3. Every instrument those kits dress at 3D On builds, in each thing it can show.
 */
import { readFileSync } from 'node:fs';
import { installDomShim } from './lib/dom-shim.mjs';

installDomShim({ tier: 'T4' });
const THREE = await import('three');
const { labware, labMaterials } = await import('../src/three/labware.js');
const { stationFixture, trainFixture } = await import('../src/learn/table/kits/pot-weigh.js');
const { fixtureHandler } = await import('../src/learn/table/kits/pot-registry.js');
const { glassRig } = await import('../src/learn/table/kits/matter-glass.js');
const { PROFILES } = await import('../src/learn/table/kits/glass-shapes.js');

let bad = 0;
const check = (ok, good, wrong) => { console.log(ok ? `  ok   ${good}` : `  FAIL ${wrong}`); if (!ok) bad++; };
/** What is wrong with a geometry, or '' */
const fault = g => {
  const p = g.attributes.position, n = g.attributes.normal; if (!p?.count) return 'no points'; if (!n) return 'no normals';
  for (let i = 0; i < p.count * 3; i++) if (!Number.isFinite(p.array[i]) || !Number.isFinite(n.array[i])) return 'a point that is not a number';
  return '';
};

const M = labMaterials(), wrong = [], heavy = []; let tris = 0, name = '';
const L = labware({ mats: { ...M, case: M.china, caseDark: M.iron, steelBright: M.nickel }, wood: M.cork, emit(g, mat) { const f = fault(g); if (f) wrong.push(`${name}: ${f}`); if (!mat) wrong.push(`${name}: no material`); tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
const PIECES = {
  door: [0.5, 0.6, 0, 0, 0], drawer: [0.5, 0.15, 0, 0, 0], cupboards: [0, 2, 0], shelf: [0, 1, 1, 0], label: [0.05, 0.1, 0.05], bottle: [], cylinder: [0.2, { of: M.blue, level: 0.5 }], burette: [0.7, { of: M.blue }], pipette: [], tube: [], tubeRack: [6], funnel: [0.05, { paper: true, cake: M.blue }],
  washBottle: [], crucible: [0.05, { of: M.rust, lid: true }], basin: [0.05, { of: M.blue }], mortar: [0.05, M.rust], bunsen: [{ hose: [[0, 0, -0.2]] }], stand: [], clamp: [0.3, 0.1, 0.01], ringArm: [0.3, 0.1, 0.03], tripod: [], gasTap: [], swanTap: [], sink: [], gasCylinder: [M.iron, { reg: true }], dial: [0.05], uTube: [],
  tongs: [], notebook: [], papers: [], cloth: [M.sheet, 0.2], balance: [], weights: [], cased: [0, 0, 0], hung: [M.sheet, 0.5, 0.4, 0.3], spill: [M.water, 0.2, 3]
};
for (const [k, args] of Object.entries(PIECES)) { name = k; tris = 0; L[k](...args); if (tris > 9000) heavy.push(`${k} ${Math.round(tris)}`); }
for (const shape of ['beaker', 'conical', 'volumetric', 'round', 'filter']) { name = shape; tris = 0; L.open(shape, 0.2, { of: M.blue, level: 0.5 }); if (tris > 9000) heavy.push(`${shape} ${Math.round(tris)}`); }
check(!wrong.length, `${Object.keys(PIECES).length + 5} pieces of labware build whole`, wrong.join('; '));
check(!heavy.length, 'none costs more than 9,000 triangles', `too heavy: ${heavy.join(', ')}`);

let caught = false; try { const A = labware({ mats: M, wood: M.cork, emit() {} }), B = labware({ mats: M, wood: M.cork, emit() {} }); A.at(1, 1, 1, () => B.crucible(0.05, {})); } catch { caught = true; }
check(caught, 'a second set of labware used inside the frame of a first is refused (it would land at the origin)', 'a second set of labware used inside the frame of a first is let through, and its parts land at the origin');

const FILES = ['src/three/kettle/chemists.js', 'src/three/kettle/ion-rooms.js', 'src/learn/table/kits/lab-rigs.js', 'src/three/mirrowen/water-lab.js', 'src/learn/table/kits/rig3d.js', 'src/learn/table/kits/matter-glass.js', 'src/learn/table/kits/pot-weigh.js'];
const raw = FILES.filter(f => /new THREE\.(Box|Cylinder)Geometry/.test(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')));
check(!raw.length, 'the rooms and the instruments are built from the library, not from bare boxes and tubes', `bare boxes or tubes in: ${raw.join(', ')}`);

const ctx = { scale: 0.012, toPlate: ({ x, y }) => ({ x: x * 0.012, z: y * 0.012 }), own: o => o, ground: 0, mats: {}, box: { x0: 0, y0: 0 } }, broken = [];
const look = (label, make) => { try { const g = make(); g.userData.tick(0.1, false); let n = 0; g.traverse(o => { if (o.isMesh) { n++; const f = fault(o.geometry); if (f) broken.push(`${label}: ${f}`); } }); if (!n) broken.push(`${label}: nothing stands there`); } catch (e) { broken.push(`${label}: ${e.message}`); } };
let shown = 0;
const dress = (f, rows = []) => { shown++; look(f.props.art || f.kind, () => { const st = { fixtures: { [f.id]: f }, recorder: { rows: rows.map(label => ({ label, x: 0, y: 0 })) } }, g = fixtureHandler(f.kind).dress3d(f, st, ctx); g.userData.sync(f, st); return g; }); };
for (const [art, step] of [['crucible', { gas: 'H2O', fill: 0.4 }], ['crucible', { hot: false }], ['filter', { fill: 1 }], ['syringe', { mL: 0 }], ['syringe', { mL: 100 }]]) dress(stationFixture('a', { x: 0, y: 0 }, { art, samples: [{ name: 'S', steps: [{ name: 's', reads: [['Mass', '1 g']], ...step }] }] }));
for (const rows of [[], ['t|burn']]) dress(trainFixture('t', { x: 0, y: 0 }, { formula: 'C4H6O6', grams: 0.3 }), rows);
for (const shape of Object.keys(PROFILES)) for (const level of [0, 0.8]) { shown++; look(shape, () => glassRig(ctx, () => [{ shape, x: 20, y: 20, h: 30, level, tint: '#3f7fae', alpha: 0.5, beam: 0.5, heap: true, spit: true }], {})); }
check(!broken.length, `${shown} dressings of the benches' instruments build whole`, broken.join('; '));

console.log(bad ? `\nLABWARE FAILED — ${bad} problem${bad > 1 ? 's' : ''}` : '\nLABWARE OK');
process.exit(bad ? 1 : 0);
