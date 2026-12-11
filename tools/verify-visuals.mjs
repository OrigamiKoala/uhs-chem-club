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
 * solution); `press` is a key whose picture plays when it is pressed (a beam fired): the picture is set up, the key pressed, and the
 * flat picture is looked at 1.3 s later and the dress must move; `later` looks at the picture that many seconds after the key has played; `keeps` is how many arcs an instrument's own face (a gauge) leaves on the plate at 3D On; `turn` is one more move (a dial, a pan) the dress is asked to follow. Moves are the model's steps (`setDial`, `place`).
 */
const ENTRIES = [
  // Ligar why-audit (docs/teaching-pass/ligar-why-audit.md): the close-up of the last two atoms pressed together, and ions shaking with heat.
  { unit: 'unit03', quest: 'q1-joins', stage: 3, fixture: 'jv', script: [{ join: ['c1', 'c2'] }], turn: [{ join: ['b1', 'b2'] }], skin: 'unit03' },
  { unit: 'unit03', quest: 'q1-joins', stage: 4, fixture: 'jv', script: [{ join: ['m1', 'm2'] }], turn: [{ join: ['h1', 'h2'] }], skin: 'unit03' },
  { unit: 'unit03', quest: 'q2-lattice', stage: 3, piece: 's2', script: [{ place: { piece: 's2', to: 'free:39,59' } }, { setDial: { fixture: 'hp', dial: 'heat', value: 600 } }], skin: 'unit03' },
  { unit: 'unit03', quest: 'q3-distance', stage: 4, piece: 'a', script: [{ place: { piece: 'a', to: 'free:20,26' } }, { setDial: { fixture: 'hp', dial: 'heat', value: 600 } }], skin: 'unit03' },
  { unit: 'unit01', quest: 'q3-catalogue', stage: 7, fixture: 'sizes', script: [{ setDial: { fixture: 'stamp', dial: 'radius', value: 230 } }], turn: [{ setDial: { fixture: 'stamp', dial: 'radius', value: 140 } }] },
  { unit: 'unit01', quest: 'q6-weigh', stage: 5, fixture: 'scale', script: [{ place: { piece: 'd3', to: 'slot:weigh' } }], turn: [{ place: { piece: 'd3', to: 'rail:0' } }, { place: { piece: 'd1', to: 'slot:weigh' } }] },
  { unit: 'unit02', quest: 'q8-trends', stage: 5, fixture: 'sp', script: [{ place: { piece: 'f', to: 'slot:sp.atom' } }], turn: [{ place: { piece: 'f', to: 'rail:0' } }, { place: { piece: 'na', to: 'slot:sp.atom' } }] },
  { unit: 'unit02', quest: 'q7-pes', stage: 6, fixture: 'na', script: [{ setDial: { fixture: 'na', dial: 'removed', value: 1 } }], turn: [{ setDial: { fixture: 'na', dial: 'removed', value: 2 } }] },
  { unit: 'unit05', quest: 'q3-enthalpy', stage: 6, piece: 'hydrogen' },
  { unit: 'unit06', quest: 'q4-solids', stage: 4, fixture: 'warm', turn: [{ setDial: { fixture: 'warm', dial: 'heat', value: 4 } }] },
  { unit: 'unit07', quest: 'q6-stoich', stage: 10, fixture: 'pot', script: [{ place: { piece: 'ore', to: 'slot:pot.in1' } }, { run: 'pot' }] },
  { unit: 'unit09', quest: 'q9-titrate', stage: 2, fixture: 'lens', script: [{ place: { piece: 'ph', to: 'slot:tit.mouth' } }, { run: 'tit' }], turn: Array.from({ length: 20 }, () => ({ run: 'tit' })) },
  { unit: 'unit07', quest: 'q6-stoich', stage: 12, fixture: 'grains' },
  { unit: 'unit08', quest: 'q8-free', stage: 5, fixture: 'cup', script: [{ run: 'cup' }], later: 5 },
  { unit: 'unit09', quest: 'q1-handover', stage: 6, fixture: 'pairs' },
  { unit: 'unit11', quest: 'q5-steps', stage: 2, fixture: 'viewer' },
  { unit: 'unit13', quest: 'q3-isomers', stage: 3, fixture: 'rig', script: [{ place: { piece: 'c-dmp', to: 'slot:rig.holder' } }], turn: [{ place: { piece: 'c-dmp', to: 'rail:0' } }, { place: { piece: 'c-pent', to: 'slot:rig.holder' } }, { run: 'rig' }] },
  { unit: 'unit12', quest: 'q2-charges', stage: 4, fixture: 'fe', script: [], notation: true, turn: [{ run: 'fe' }] },
  { unit: 'unit12', quest: 'q2-charges', stage: 4, fixture: 'mn', script: [], notation: true, turn: [{ run: 'mn' }] },
  { unit: 'unit11', quest: 'q6-shortcut', stage: 4, fixture: 'viewer' },
  { unit: 'unit09', quest: 'q5-salts', stage: 3, fixture: 'lens', script: [{ run: 'mix' }] },
  { unit: 'unit09', quest: 'q5-salts', stage: 4, fixture: 'lens', script: [{ run: 'mix' }] },
  { unit: 'unit09', quest: 'q5-salts', stage: 5, fixture: 'lens' },
  { unit: 'unit09', quest: 'q4-structure', stage: 2, piece: 'hbr' },
  { unit: 'unit09', quest: 'q4-structure', stage: 4, piece: 'hclo4' },
  { unit: 'unit09', quest: 'q4-structure', stage: 5, piece: 'acetic' },
  { unit: 'unit09', quest: 'q4-structure', stage: 6, piece: 'h2o' },
  { unit: 'unit09', quest: 'q2-scale', stage: 6, fixture: 'ions', script: [], turn: [{ run: 'f1' }, { run: 'f1' }] },
  { unit: 'unit09', quest: 'q2-scale', stage: 8, fixture: 'ions', script: [], turn: [{ setDial: { fixture: 'f1', dial: 'T', value: 2 } }] },
  // Tallow why-audit (docs/teaching-pass/tallow-why-audit.md): the beam's shots, the flight between the plates, the test close up.
  // These play when their key is pressed (`press`), so they are looked at after the press.
  { unit: 'unit01', quest: 'q2-core', stage: 2, fixture: 'beam', script: [], press: [{ run: 'beam' }] },
  { unit: 'unit01', quest: 'q2-core', stage: 3, fixture: 'field', script: ['sp1', 'sp2', 'sp3', 'sp4', 'sp5', 'sp6'].map(id => ({ place: { piece: id, to: 'tray:bed' } })), press: [{ run: 'field' }] },
  { unit: 'unit01', quest: 'q2-core', stage: 6, fixture: 'tester', script: [{ place: { piece: 's1', to: 'slot:tester' } }], press: [{ run: 'tester' }] },
  { unit: 'unit01', quest: 'q3-catalogue', stage: 4, fixture: 'tester', script: [{ place: { piece: 'c03', to: 'slot:tester' } }], press: [{ run: 'tester' }] },
  // Verdigris "why" pass (2026-12-09): the mechanism behind each phenomenon, played as it happens.
  { unit: 'unit09', quest: 'q3-weak', stage: 6, fixture: 'meet', script: [], turn: [{ run: 'f1' }] },
  { unit: 'unit09', quest: 'q5-salts', stage: 1, fixture: 'react', script: [{ run: 'mix' }], turn: [{ run: 'mix' }] },
  { unit: 'unit09', quest: 'q5-salts', stage: 3, fixture: 'react', script: [{ run: 'mix' }], turn: [{ run: 'mix' }] },
  { unit: 'unit09', quest: 'q5-salts', stage: 4, fixture: 'react', script: [{ run: 'mix' }], turn: [{ run: 'mix' }] },
  { unit: 'unit09', quest: 'q6-titrate', stage: 1, fixture: 'inside', script: [{ run: 'bur' }], turn: [{ run: 'bur' }, { run: 'bur' }] },
  { unit: 'unit09', quest: 'q6-titrate', stage: 3, fixture: 'inside', script: [{ run: 'bur' }], turn: [{ run: 'bur' }, { run: 'bur' }] },
  { unit: 'unit09', quest: 'q6-titrate', stage: 4, fixture: 'inside', script: [{ run: 'bur' }], turn: [{ run: 'bur' }, { run: 'bur' }] },
  { unit: 'unit09', quest: 'q6-titrate', stage: 5, fixture: 'dyes', script: [{ setDial: { fixture: 'bur', dial: 'v', value: 300 } }], turn: [{ setDial: { fixture: 'dyes', dial: 'dye', value: 4 } }] },
  { unit: 'unit09', quest: 'q7-buffer', stage: 2, fixture: 'fm', script: [{ run: 'fm' }], turn: [{ run: 'fm' }] },
  { unit: 'unit09', quest: 'q8-capacity', stage: 8, fixture: 'mg', script: [{ run: 'mg' }], turn: [{ run: 'mg' }] },
  { unit: 'unit09', quest: 'q8-capacity', stage: 8, fixture: 'ag', script: [{ run: 'ag' }], turn: [{ run: 'ag' }] },
  // Teeter "why" pass (2026-12-09): molecules meeting, one reaction close up, the energy hill, the crystal face.
  { unit: 'unit08', quest: 'q2-k', stage: 3, fixture: 'meet', script: [], turn: [{ run: 'meet' }] },
  { unit: 'unit08', quest: 'q5-ice', stage: 1, fixture: 'swap', script: [] },
  { unit: 'unit08', quest: 'q6-lean', stage: 5, fixture: 'h1' },
  { unit: 'unit08', quest: 'q6-lean', stage: 6, fixture: 'h2' },
  { unit: 'unit08', quest: 'q7-dissolve', stage: 1, fixture: 'face' },
  { unit: 'unit08', quest: 'q7-dissolve', stage: 6, fixture: 'face' },
  { unit: 'unit08', quest: 'q8-free', stage: 2, fixture: 'hill', script: [] },
  { unit: 'unit06', quest: 'q4-solids', stage: 6, piece: 'metal' },
  { unit: 'unit06', quest: 'q4-solids', stage: 7, piece: 'ionic' },
  { unit: 'unit06', quest: 'q3-boil', stage: 6, fixture: 'inside', turn: [{ setDial: { fixture: 'inside', dial: 'air', value: 2 } }] },
  { unit: 'unit05', quest: 'q6-entropy', stage: 3, fixture: 'spread', turn: [{ setDial: { fixture: 'spread', dial: 'n', value: 4 } }] },
  { unit: 'unit05', quest: 'q6-entropy', stage: 7, fixture: 'crystal', turn: [{ setDial: { fixture: 'crystal', dial: 'temp', value: 5 } }] },
  { unit: 'unit02', quest: 'q6-filling', stage: 8, fixture: 'pairs', turn: [{ place: { piece: 'down', to: 'piece:rack.3d.0' } }] },
  { unit: 'unit02', quest: 'q6-filling', stage: 9, fixture: 'pairs' },
  { unit: 'unit04', quest: 'q4-mixtures', stage: 5, fixture: 'hits' },
  // Bellows "why" pass (2026-12-10): every vessel's gas moves and marks each hit on a wall; the free piston is driven out; the pinhole
  // lets particles out; the tube's molecules; the pull at the wall (`docs/teaching-pass/bellows-why-audit.md`).
  { unit: 'unit04', quest: 'q1-knocks', stage: 2, fixture: 'box', script: [], turn: [{ setDial: { fixture: 'box', dial: 'temp', value: 5 } }] },
  { unit: 'unit04', quest: 'q1-knocks', stage: 4, fixture: 'rig', script: [], keeps: 3, turn: [{ setDial: { fixture: 'rig', dial: 'volume', value: 3 } }] },
  { unit: 'unit04', quest: 'q2-laws', stage: 2, fixture: 'rb', script: [], keeps: 3, turn: [{ setDial: { fixture: 'rb', dial: 'temp', value: 3 } }] },
  { unit: 'unit04', quest: 'q2-laws', stage: 5, fixture: 'rig', script: [], keeps: 3, turn: [{ setDial: { fixture: 'rig', dial: 'temp', value: 1 } }] },
  { unit: 'unit04', quest: 'q3-ideal', stage: 2, fixture: 'rb', script: [], keeps: 3, turn: [{ setDial: { fixture: 'rb', dial: 'amount', value: 2 } }] },
  // The common tank's key names each gas by its molecule (one arc for neon); the tube's key the four kinds it shows (eight arcs).
  { unit: 'unit04', quest: 'q4-mixtures', stage: 2, fixture: 'ct', keeps: 1, script: [{ place: { piece: 'b', to: 'tray:ct.valves' } }], turn: [{ place: { piece: 'a', to: 'tray:ct.valves' } }] },
  { unit: 'unit04', quest: 'q5-speed', stage: 2, fixture: 'pin', script: [], turn: [{ setDial: { fixture: 'pin', dial: 'time', value: 3 } }] },
  { unit: 'unit04', quest: 'q5-speed', stage: 5, fixture: 'tube', keeps: 8, script: [], turn: [{ setDial: { fixture: 'tube', dial: 'time', value: 5 } }] },
  { unit: 'unit04', quest: 'q6-real', stage: 3, fixture: 'rig', script: [], keeps: 3, turn: [{ setDial: { fixture: 'rig', dial: 'temp', value: 4 } }] },
  { unit: 'unit04', quest: 'q6-real', stage: 2, fixture: 'rig', script: [], keeps: 3, turn: [{ setDial: { fixture: 'rig', dial: 'volume', value: 6 } }] },
  // The jar's gauge face (three arcs) is an instrument the plate keeps at 3D On; its gas stands up as bodies.
  { unit: 'unit04', quest: 'q4-mixtures', stage: 6, fixture: 'jar', keeps: 3 },
  // Quicklight "why" pass (2026-12-09): the vessel's collision simulation, the collision view's bonds, the energy-spread particles and
  // the hill close-up.
  { unit: 'unit11', quest: 'q1-watch', stage: 5, fixture: 'v1' },
  { unit: 'unit11', quest: 'q1-watch', stage: 6, fixture: 'v1', turn: [{ setDial: { fixture: 'v1', dial: 'change', value: 4 } }] },
  { unit: 'unit11', quest: 'q1-watch', stage: 7, fixture: 'v1' },
  { unit: 'unit11', quest: 'q2-law', stage: 1, fixture: 'v1', script: [], turn: [{ setDial: { fixture: 'v1', dial: 'A', value: 3 } }] },
  { unit: 'unit11', quest: 'q2-law', stage: 2, fixture: 'v1', script: [], turn: [{ setDial: { fixture: 'v1', dial: 'B', value: 2 } }] },
  { unit: 'unit11', quest: 'q3-time', stage: 1, fixture: 'v1' },
  { unit: 'unit11', quest: 'q3-time', stage: 7, fixture: 'v1' },
  { unit: 'unit11', quest: 'q5-steps', stage: 3, fixture: 'v1' },
  { unit: 'unit11', quest: 'q5-steps', stage: 6, fixture: 'v1', script: [{ run: 'v1' }] },
  { unit: 'unit11', quest: 'q6-shortcut', stage: 2, fixture: 'v2' },
  { unit: 'unit11', quest: 'q4-collide', stage: 2, fixture: 'view', script: [{ run: 'view' }], later: 1, turn: [{ setDial: { fixture: 'view', dial: 'pair', value: 2 } }, { run: 'view' }] },
  { unit: 'unit11', quest: 'q4-collide', stage: 3, fixture: 'view', script: [{ run: 'view' }], later: 1, turn: [{ setDial: { fixture: 'view', dial: 'pair', value: 2 } }, { run: 'view' }] },
  { unit: 'unit11', quest: 'q5-steps', stage: 4, fixture: 'view', script: [{ run: 'view' }], later: 1 },
  { unit: 'unit11', quest: 'q4-collide', stage: 4, fixture: 'mb', script: [], turn: [{ setDial: { fixture: 'mb', dial: 'T', value: 3 } }] },
  { unit: 'unit11', quest: 'q4-collide', stage: 5, fixture: 'prof', script: [], keeps: 1, turn: [{ setDial: { fixture: 'prof', dial: 'progress', value: 45 } }] },
  { unit: 'unit11', quest: 'q5-steps', stage: 7, fixture: 'prof', script: [], keeps: 1 },
  { unit: 'unit11', quest: 'q6-shortcut', stage: 3, fixture: 'prof', script: [], keeps: 1 },
  { unit: 'unit03', quest: 'q7-polarity', stage: 1, piece: 'c', skin: 'unit03' },
  { unit: 'unit03', quest: 'q2-lattice', stage: 4, piece: 'w4', skin: 'unit03', script: [{ place: { piece: 'w4', to: 'free:49,26' } }, { setDial: { fixture: 'hp', dial: 'heat', value: 2000 } }] },
  // Brinewire "why" pass (2026-12-09): the strip's surface, charge in the beakers, both surfaces with forward and reverse, the electron
  // ladder, electrons counted against atoms, the four reactions, permanganate taken apart (`docs/teaching-pass/brinewire-why-audit.md`).
  { unit: 'unit10', quest: 'q1-halves', stage: 1, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q1-halves', stage: 3, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q1-halves', stage: 5, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q1-halves', stage: 6, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q1-halves', stage: 8, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q2-activity', stage: 1, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q2-activity', stage: 2, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q2-activity', stage: 4, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q2-activity', stage: 5, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q2-activity', stage: 6, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q2-activity', stage: 7, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q2-activity', stage: 8, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q3-galvanic', stage: 2, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q3-galvanic', stage: 3, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q3-galvanic', stage: 4, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q3-galvanic', stage: 5, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q3-galvanic', stage: 6, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q4-potential', stage: 1, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q4-potential', stage: 2, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q4-potential', stage: 3, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q4-potential', stage: 5, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q4-potential', stage: 6, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q5-load', stage: 2, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q5-load', stage: 3, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q5-load', stage: 4, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q5-load', stage: 5, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q5-load', stage: 7, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q6-electrolysis', stage: 1, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q6-electrolysis', stage: 2, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q6-electrolysis', stage: 3, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q6-electrolysis', stage: 4, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q6-electrolysis', stage: 5, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q6-electrolysis', stage: 6, fixture: 'close', later: 3 },
  { unit: 'unit10', quest: 'q6-electrolysis', stage: 7, fixture: 'close', later: 3 },
  // Lanternfall "why" pass (2026-12-10): inside the plate, inside the source, inside the atom, the beam through the cuvette
  // (`docs/teaching-pass/lanternfall-why-audit.md`).
  { unit: 'unit02', quest: 'q2-photon', stage: 1, fixture: 'inside', keeps: 0 },
  { unit: 'unit02', quest: 'q2-photon', stage: 3, fixture: 'inside', script: [{ place: { piece: 'na', to: 'slot:cell.holder' } }], turn: [{ setDial: { fixture: 'cell', dial: 'colour', value: 6 } }] },
  { unit: 'unit02', quest: 'q2-photon', stage: 4, fixture: 'inside', turn: [{ setDial: { fixture: 'cell', dial: 'brightness', value: 5 } }] },
  { unit: 'unit02', quest: 'q2-photon', stage: 5, fixture: 'inside', script: [{ place: { piece: 'zn', to: 'slot:cell.holder' } }], turn: [{ setDial: { fixture: 'cell', dial: 'colour', value: 9 } }] },
  { unit: 'unit02', quest: 'q2-photon', stage: 6, fixture: 'inside' },
  { unit: 'unit02', quest: 'q3-lines', stage: 2, fixture: 'atoms', script: [{ place: { piece: 'h', to: 'slot:sp.src' } }], turn: [{ place: { piece: 'h', to: 'tray:lines' } }, { place: { piece: 'fil', to: 'slot:sp.src' } }] },
  { unit: 'unit02', quest: 'q3-lines', stage: 3, fixture: 'atoms', script: [{ place: { piece: 'x', to: 'slot:sp.src' } }] },
  { unit: 'unit02', quest: 'q3-lines', stage: 5, fixture: 'atoms', script: [{ place: { piece: 'fil', to: 'slot:sp.src' } }, { place: { piece: 'cell', to: 'slot:sp.cell' } }] },
  // The energy test's three cases: an electron above an open orbital falls (1, 5), a pair crowded into one 2p orbital (2), lowest (6).
  { unit: 'unit02', quest: 'q6-filling', stage: 1, fixture: 'well', script: [{ place: { piece: 'up', to: 'piece:rack.2s.0' } }, { place: { piece: 'down', to: 'piece:rack.2s.0' } }, { place: { piece: 'up', to: 'piece:rack.2p.0' } }, { run: 'well' }], turn: [{ place: { piece: 'up', to: 'piece:rack.1s.0' } }] },
  { unit: 'unit02', quest: 'q6-filling', stage: 2, fixture: 'well', script: [{ place: { piece: 'down', to: 'piece:rack.2p.0' } }, { run: 'well' }] },
  { unit: 'unit02', quest: 'q6-filling', stage: 5, fixture: 'well', script: [{ place: { piece: 'up', to: 'piece:rack.3d.0' } }, { run: 'well' }] },
  { unit: 'unit02', quest: 'q6-filling', stage: 6, fixture: 'well' },
  // Lodestone "why" pass (2026-12-10): where the electrons are beside the ladder and strip, the photons in the sample, the spins
  // between the poles, the ligands pushing apart, the d orbitals standing up, filling one electron at a time
  // (`docs/teaching-pass/lodestone-why-audit.md`). The complex (q4 1) stands up as the table's own solids and the fill (q6 4, 5, 7) is
  // notation on a live screen; neither builds a dress of its own to check here.
  { unit: 'unit12', quest: 'q1-dblock', stage: 4, fixture: 'ladder', script: [], notation: true, turn: [{ setDial: { fixture: 'ladder', dial: 'b0', value: 1 } }] },
  { unit: 'unit12', quest: 'q1-dblock', stage: 5, fixture: 'ladder', script: [], notation: true, turn: [{ setDial: { fixture: 'ladder', dial: 'b0', value: 1 } }] },
  { unit: 'unit12', quest: 'q2-charges', stage: 1, fixture: 'strip', script: [], notation: true, turn: [{ run: 'strip' }] },
  { unit: 'unit12', quest: 'q2-charges', stage: 2, fixture: 'strip', script: [], notation: true, turn: [{ run: 'strip' }] },
  { unit: 'unit12', quest: 'q5-colour', stage: 1, fixture: 'spec', script: [{ place: { piece: 'v-cu', to: 'slot:spec.holder' } }] },
  { unit: 'unit12', quest: 'q5-colour', stage: 2, fixture: 'cf', script: [], turn: [{ setDial: { fixture: 'cf', dial: 'near', value: 4 } }] },
  { unit: 'unit12', quest: 'q5-colour', stage: 5, fixture: 'spec', script: [{ place: { piece: 'v-cu', to: 'slot:spec.holder' } }], turn: [{ run: 'spec' }] },
  { unit: 'unit12', quest: 'q6-spin', stage: 1, fixture: 'mag', script: [{ place: { piece: 'v-fe2-aq', to: 'slot:mag.holder' } }, { run: 'mag' }], later: 2 },
  { unit: 'unit12', quest: 'q6-spin', stage: 5, fixture: 'mag', script: [{ place: { piece: 'v-mn-aq', to: 'slot:mag.holder' } }, { run: 'mag' }], later: 2 },
  { unit: 'unit12', quest: 'q6-spin', stage: 6, fixture: 'spec', script: [{ place: { piece: 'v-co-nh3', to: 'slot:spec.holder' } }] },
  { unit: 'unit12', quest: 'q6-spin', stage: 6, fixture: 'mag', script: [{ place: { piece: 'v-co-f', to: 'slot:mag.holder' } }, { run: 'mag' }], later: 2 },
  { unit: 'unit12', quest: 'q6-spin', stage: 7, fixture: 'mag', script: [{ place: { piece: 'v-sealed', to: 'slot:mag.holder' } }, { run: 'mag' }], later: 2 },
  { unit: 'unit02', quest: 'q7-pes', stage: 2, fixture: 'atom', turn: [{ setDial: { fixture: 'ch', dial: 'energy', value: 15 } }, { run: 'ch' }] },
  { unit: 'unit02', quest: 'q7-pes', stage: 4, fixture: 'atom', script: [{ place: { piece: 'o', to: 'slot:ch.spec' } }, { run: 'ch' }], turn: [{ place: { piece: 'o', to: 'rail:0' } }, { place: { piece: 'n', to: 'slot:ch.spec' } }, { run: 'ch' }] },
  { unit: 'unit02', quest: 'q8-trends', stage: 3, fixture: 'sp', script: [{ place: { piece: 'li', to: 'slot:sp.atom' } }], turn: [{ place: { piece: 'li', to: 'rail:0' } }, { place: { piece: 'c', to: 'slot:sp.atom' } }] },
  // Down a group the outermost electron feels the same charge in each atom, so the picture changes with the Electron dial, not the atom.
  { unit: 'unit02', quest: 'q8-trends', stage: 4, fixture: 'sp', script: [{ place: { piece: 'li', to: 'slot:sp.atom' } }], turn: [{ setDial: { fixture: 'sp', dial: 'which', value: 2 } }] },
  { unit: 'unit02', quest: 'q8-trends', stage: 9, fixture: 'sp', script: [{ place: { piece: 'o', to: 'slot:sp.atom' } }], turn: [{ place: { piece: 'o', to: 'rail:0' } }, { place: { piece: 'na', to: 'slot:sp.atom' } }] },
  { unit: 'unit02', quest: 'q8-trends', stage: 7, fixture: 'ion', script: [{ place: { piece: 'cl', to: 'slot:sz.atom' } }], turn: [{ place: { piece: 'cl', to: 'free:24,11' } }, { join: ['addE', 'cl'] }, { place: { piece: 'cl', to: 'slot:sz.atom' } }] },
  { unit: 'unit02', quest: 'q8-trends', stage: 8, fixture: 'ion', script: [{ run: 'ga' }] },
  { unit: 'unit02', quest: 'q9-absorb', stage: 2, fixture: 'inside', turn: [{ place: { piece: 'cu', to: 'free:100,58' } }] },
  { unit: 'unit02', quest: 'q9-absorb', stage: 3, fixture: 'inside', script: [], turn: [{ setDial: { fixture: 'sp', dial: 'nm', value: 5 } }] },
  { unit: 'unit02', quest: 'q9-absorb', stage: 4, fixture: 'inside', script: [{ place: { piece: 'a', to: 'slot:sp.cuv' } }], turn: [{ place: { piece: 'a', to: 'free:18,12' } }, { place: { piece: 'b', to: 'slot:sp.cuv' } }] },
  // Thornmere "why" pass (2026-12-10): the twist and mirror models standing up in space, the hydrogen bond's bare hydrogen and lone pair
  // (`docs/teaching-pass/thornmere-why-audit.md`). The board's electrons and the pH window's shared pair are notation on live screens.
  { unit: 'unit13', quest: 'q3-isomers', stage: 4, fixture: 'rig', script: [{ place: { piece: 'c-12', to: 'slot:rig.holder' } }, { run: 'rig' }], turn: [{ place: { piece: 'c-12', to: 'rail:0' } }, { place: { piece: 'c-ane', to: 'slot:rig.holder' } }, { run: 'rig' }] },
  { unit: 'unit13', quest: 'q3-isomers', stage: 6, fixture: 'mirror', script: [], turn: [{ run: 'mirror' }] },
  { unit: 'unit13', quest: 'q3-isomers', stage: 7, fixture: 'mirror', script: [{ place: { piece: 'c-cle', to: 'slot:mirror.holder' } }], turn: [{ run: 'mirror' }] },
  { unit: 'unit13', quest: 'q4-groups', stage: 1, fixture: 'rig', script: [{ place: { piece: 'c-eth', to: 'slot:rig.holder' } }], turn: [{ place: { piece: 'c-eth', to: 'rail:0' } }, { place: { piece: 'c-mom', to: 'slot:rig.holder' } }] },
  // Cinder Halo "why" pass (2026-12-10): atoms bumping while nuclei decay, inside the shield, pushes and holds in a nucleus, joining and
  // pulling apart, neighbours in a nucleus, the split as it happens (`docs/teaching-pass/cinderhalo-why-audit.md`).
  { unit: 'unit14', quest: 'q1-still-warm', stage: 5, fixture: 'heat', script: [{ place: { piece: 'ore', to: 'slot:rig.sample' } }], turn: [{ place: { piece: 'ore', to: 'free:12,12' } }] },
  { unit: 'unit14', quest: 'q2-what-comes-off', stage: 4, fixture: 'stop', script: [{ place: { piece: 'src-a', to: 'slot:rig.sample' } }, { place: { piece: 'sh-paper', to: 'slot:rig.shield' } }], turn: [{ place: { piece: 'sh-paper', to: 'free:66,56' } }, { place: { piece: 'sh-pb', to: 'slot:rig.shield' } }] },
  { unit: 'unit14', quest: 'q2-what-comes-off', stage: 6, fixture: 'stop', script: [{ place: { piece: 'src-m', to: 'slot:rig.sample' } }, { place: { piece: 'sh-al', to: 'slot:rig.shield' } }], turn: [{ place: { piece: 'sh-al', to: 'free:12,40' } }, { place: { piece: 'sh-paper', to: 'slot:rig.shield' } }] },
  { unit: 'unit14', quest: 'q4-stability', stage: 3, fixture: 'nuc', script: [{ setDial: { fixture: 'chart', dial: 'pick', value: 82 } }], turn: [{ setDial: { fixture: 'chart', dial: 'pick', value: 8 } }] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 2, fixture: 'join', script: [{ setDial: { fixture: 'scale', dial: 'np', value: 2 } }, { setDial: { fixture: 'scale', dial: 'nn', value: 2 } }], turn: [{ setDial: { fixture: 'scale', dial: 'nn', value: 1 } }] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 3, fixture: 'join', script: [] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 4, fixture: 'inside', script: [{ setDial: { fixture: 'curve', dial: 'pick', value: 4 } }], turn: [{ setDial: { fixture: 'curve', dial: 'pick', value: 17 } }] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 5, fixture: 'chamber', script: [{ run: 'chamber' }], turn: [{ run: 'chamber' }] },
  // Cinder Halo's older instruments stood up (2026-12-10): the counter's atoms and tracks, the decay grid's nuclei, the balance's pans and
  // loads, the decaying nucleus and the chain's fissions are scenes now, flat at 3D Off and solid at 3D On; graphs stay flat.
  { unit: 'unit14', quest: 'q2-what-comes-off', stage: 1, fixture: 'rig', script: [{ place: { piece: 'src-p', to: 'slot:rig.sample' } }, { run: 'rig' }], turn: [{ place: { piece: 'src-p', to: 'free:12,12' } }, { place: { piece: 'src-q', to: 'slot:rig.sample' } }, { run: 'rig' }] },
  { unit: 'unit14', quest: 'q1-still-warm', stage: 5, fixture: 'rig', script: [{ place: { piece: 'ore', to: 'slot:rig.sample' } }, { run: 'rig' }], turn: [{ setDial: { fixture: 'rig', dial: 'temp', value: 2 } }] },
  { unit: 'unit14', quest: 'q2-what-comes-off', stage: 4, fixture: 'rig', script: [{ place: { piece: 'src-a', to: 'slot:rig.sample' } }, { place: { piece: 'sh-paper', to: 'slot:rig.shield' } }, { run: 'rig' }], turn: [{ place: { piece: 'sh-paper', to: 'free:66,56' } }, { place: { piece: 'sh-pb', to: 'slot:rig.shield' } }, { run: 'rig' }] },
  { unit: 'unit14', quest: 'q5-half-gone', stage: 1, fixture: 'grid', script: [], turn: [{ setDial: { fixture: 'grid', dial: 't', value: 1 } }] },
  { unit: 'unit14', quest: 'q5-half-gone', stage: 4, fixture: 'grid', script: [], turn: [{ setDial: { fixture: 'grid', dial: 't', value: 8 } }] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 2, fixture: 'scale', script: [], turn: [{ setDial: { fixture: 'scale', dial: 'np', value: 1 } }] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 3, fixture: 'scale', script: [] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 5, fixture: 'scale', script: [], turn: [{ run: 'chamber' }] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 7, fixture: 'scale', script: [] },
  { unit: 'unit14', quest: 'q6-shortfall', stage: 6, fixture: 'chamber', script: [{ run: 'chamber' }], turn: [{ setDial: { fixture: 'chamber', dial: 'rods', value: 1 } }, { run: 'chamber' }] },
  { unit: 'unit14', quest: 'q1-still-warm', stage: 3, fixture: 'nuc', script: [], turn: [{ run: 'nuc' }] },
  { unit: 'unit14', quest: 'q3-equations', stage: 3, fixture: 'nuc', script: [], turn: [{ run: 'nuc' }] },
  { unit: 'unit14', quest: 'q3-equations', stage: 4, fixture: 'nuc', script: [], turn: [{ run: 'nuc' }] },
  { unit: 'unit14', quest: 'q3-equations', stage: 5, fixture: 'nuc', script: [], turn: [{ run: 'nuc' }] },
  { unit: 'unit14', quest: 'q3-equations', stage: 6, fixture: 'nuc', script: [], turn: [{ run: 'nuc' }] },
];

const THREE = await import('three');
const RUNNER = await imp('src/learn/engine/stagerunner.js');
const MODEL = await imp('src/learn/table/model.js');
const play = (t, steps) => { for (const step of steps) for (const a of MODEL.expandStep(t, step, 'direct')) t = MODEL.apply(t, a); return t; };
const REG = await imp('src/learn/table/kits/registry.js');
const T2D = await imp('src/learn/engine/table2d.js');

/** The table's materials as a kit asks for them by name (`mats.ligIron`): any name gives a plain lit material. */
const anyMats = () => new Proxy({}, { get: (t, k) => (typeof k === 'string' ? (t[k] ||= new THREE.MeshStandardMaterial()) : undefined) });
/** Particle shapes drawn on the plate since the last reset: at 3D On a picture must stand up as solids, never as a flat drawing. */
let shapes = 0;
const SHAPES = new Set(['arc', 'ellipse', 'quadraticCurveTo', 'bezierCurveTo']);
const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 1 }) : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : SHAPES.has(k) ? () => { shapes++; } : (k in t ? t[k] : typeof k === 'string' && k.startsWith('__') ? undefined : () => undefined)), set: (t, k, v) => { t[k] = v; return true; } });
/** Where every mesh in a dress stands, how big and how turned: two equal signatures are the same picture. */
const sig = g => {
  let h = 0; let i = 0;
  g.traverse(o => {
    i++;
    const e = o.matrix.elements;
    o.updateMatrix();
    for (let k = 0; k < 16; k++) h += e[k] * ((i * 31 + k) % 13 + 1);
    if (o.isMesh) h += o.visible ? i : 0;
    // A crowd drawn as one instanced mesh moves in its instance matrices.
    if (o.isInstancedMesh) for (let k = 0; k < o.count * 16; k++) h += o.instanceMatrix.array[k] * ((k % 7) + 1);
  });
  return h.toFixed(7);
};
const meshes = g => { let n = 0; g.traverse(o => { if (o.isMesh) n++; }); return n; };

/**
 * A picture a piece carries (a card whose solid is built by `kit.piece3d`): it paints flat at both settings, builds a solid at 3D On
 * with the stage's skin, and that solid moves and holds still under reduced motion.
 */
async function checkPiece(e, name, table, kit) {
  const p = table.pieces[e.piece];
  if (!p) { fail(`${name}: no such piece on the table`); return; }
  let flatShapes = 0;
  for (const flat of [false, true]) {
    try { shapes = 0; kit.paintPiece?.(ctx, p, table, { x: 300, y: 200, sc: 6, r: 30, lit: false, flat }); ok(`${name}: paints at 3D ${flat ? 'On' : 'Off'}`); } catch (err) { fail(`${name}: painting at 3D ${flat ? 'On' : 'Off'} throws ${err.message}`); }
    if (flat) flatShapes = shapes;
  }
  const mat = new THREE.MeshBasicMaterial();
  // Whether the solid wears the painted face: only then does the flat painter reach the 3D view, and it must draw no shapes there.
  let faceWorn = false;
  const c = { hw: 0.1, hh: 0.08, s: 0.008, mats: anyMats(), own: m => m, label: () => new THREE.Group(), paint: () => new THREE.Group(), face: () => { faceWorn = true; return mat; }, faceInfo: () => { faceWorn = true; return { mat, body: '#888888' }; }, skin: e.skin };
  const build = () => { try { return kit.piece3d?.(p, table, c) || null; } catch (err) { fail(`${name}: building the solid throws ${err.message} ${process.env.VV_STACK ? err.stack : ""}`); return null; } };
  const g = build();
  if (!g) { fail(`${name}: no solid at 3D On`); return; }
  ok(`${name}: solid of ${meshes(g)} meshes`);
  if (!faceWorn) ok(`${name}: at 3D On the solid replaces the painted face`);
  else flatShapes === 0 ? ok(`${name}: at 3D On the face keeps only words; the picture is solid`) : fail(`${name}: at 3D On the face still draws ${flatShapes} flat shapes`);
  const a = sig(g);
  for (let k = 0; k < 90; k++) g.userData.tick?.(1 / 30, false);
  a !== sig(g) ? ok(`${name}: moves over 90 frames`) : fail(`${name}: the solid stands still`);
  const g2 = build();
  const s0 = sig(g2);
  for (let k = 0; k < 30; k++) g2.userData.tick?.(1 / 30, true);
  s0 === sig(g2) ? ok(`${name}: holds still under reduced motion`) : fail(`${name}: moves under reduced motion`);
}

console.log('Visual audit pictures\n');
for (const e of ENTRIES) {
  const name = `${e.unit}/${e.quest}:${e.stage} ${e.fixture || e.piece}`;
  const mod = await imp(`src/learn/quests/${e.unit}/${e.quest}.js`);
  const st = mod.STAGES[e.stage - 1];
  if (!st?.table) { fail(`${name}: no such table stage`); continue; }
  let table;
  if (e.script) table = play(MODEL.createTable(st.table, st.title), e.script);
  else { try { table = RUNNER.stateFromScript(st, mod.SOLUTIONS?.[e.stage - 1] ?? []).table; } catch { table = RUNNER.stateFromScript(st, []).table; } }
  const kit = REG.getKit(table.kit);
  if (e.piece) { await checkPiece(e, name, table, kit); continue; }
  const f = table.fixtures[e.fixture];
  if (!f) { fail(`${name}: no such fixture on the table`); continue; }
  const lay = T2D.fixtureLayout(f);
  if (e.press) { checkPress(e, name, table, kit, f, lay); continue; }
  // The flat picture, at 3D Off and with the bodies standing up at 3D On.
  for (const bodies of [false, true]) {
    try {
      const at = clock => kit.paintFixture?.(ctx, f, table, { x0: lay.box.x0 * 6, y0: lay.box.y0 * 6, x1: lay.box.x1 * 6, y1: lay.box.y1 * 6, sc: 6, X: x => x * 6, Y: y => y * 6, lay, bodies, clock, scope: '' });
      // `later`: a picture that plays out after a key (a salt dissolving) is looked at once it has played.
      if (e.later) at(1.3);
      shapes = 0;
      at(e.later ? 1.3 + e.later : 1.3);
      ok(`${name}: paints at 3D ${bodies ? 'On' : 'Off'}`);
      if (bodies) shapes <= (e.keeps || 0) ? ok(`${name}: at 3D On the plate keeps only words; the picture is solid`) : fail(`${name}: at 3D On the plate still draws ${shapes} flat shapes`);
      // `notation`: the flat picture is notation drawn in lines (orbital boxes and arrows), so it has no circles to count.
      else if (e.notation) ok(`${name}: at 3D Off the picture is notation, drawn in lines`);
      else shapes > 0 ? ok(`${name}: at 3D Off the picture is drawn (${shapes} shapes)`) : fail(`${name}: at 3D Off nothing is drawn`);
    } catch (err) { fail(`${name}: painting at 3D ${bodies ? 'On' : 'Off'} throws ${err.message}`); }
  }
  const c = { THREE, scale: 0.008, mats: anyMats(), toPlate: p => ({ x: p.x * 0.008, z: p.y * 0.008 }), own: m => m, box: lay.box, ground: 0 };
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

/** A picture that plays when its key is pressed: drawn after the press at both settings, and its dress moves once synced to it. */
function checkPress(e, name, table, kit, f, lay) {
  const after = play(table, e.press);
  const f1 = after.fixtures[e.fixture];
  for (const bodies of [false, true]) {
    try {
      const scope = `press-${name}-${bodies}`;
      const at = (t, fx, clock) => kit.paintFixture?.(ctx, fx, t, { x0: lay.box.x0 * 6, y0: lay.box.y0 * 6, x1: lay.box.x1 * 6, y1: lay.box.y1 * 6, sc: 6, X: x => x * 6, Y: y => y * 6, lay, bodies, clock, scope });
      at(table, f, 0.5);
      shapes = 0;
      at(after, f1, 0.6);
      at(after, f1, 1.8);
      ok(`${name}: paints at 3D ${bodies ? 'On' : 'Off'} once pressed`);
      if (bodies) shapes <= (e.keeps || 0) ? ok(`${name}: at 3D On the plate keeps only words; the picture is solid`) : fail(`${name}: at 3D On the plate still draws ${shapes} flat shapes`);
      else shapes > 0 ? ok(`${name}: at 3D Off the press plays (${shapes} shapes)`) : fail(`${name}: at 3D Off nothing plays when the key is pressed`);
    } catch (err) { fail(`${name}: painting at 3D ${bodies ? 'On' : 'Off'} throws ${err.message}`); }
  }
  const c = { THREE, scale: 0.008, mats: anyMats(), toPlate: p => ({ x: p.x * 0.008, z: p.y * 0.008 }), own: m => m, box: lay.box, ground: 0 };
  const g = kit.dress3d?.(f, table, c);
  if (!g) { fail(`${name}: no 3D dress at 3D On`); return; }
  const n = meshes(g);
  n > 0 ? ok(`${name}: 3D dress of ${n} meshes`) : fail(`${name}: the 3D dress is empty`);
  n <= 260 ? ok(`${name}: under the 260-mesh cap`) : fail(`${name}: ${n} meshes (cap 260)`);
  g.userData.sync?.(f1, after);
  const a = sig(g);
  for (let k = 0; k < 45; k++) g.userData.tick?.(1 / 30, false);
  a !== sig(g) ? ok(`${name}: plays in 3D once the key is pressed`) : fail(`${name}: the 3D dress stands still after the key is pressed`);
  const g2 = kit.dress3d(f, table, c);
  g2.userData.sync?.(f1, after);
  const s0 = sig(g2);
  for (let k = 0; k < 30; k++) g2.userData.tick?.(1 / 30, true);
  s0 === sig(g2) ? ok(`${name}: holds still under reduced motion`) : fail(`${name}: moves under reduced motion`);
}

console.log(failures ? `\n${failures} failure(s)` : '\nall pictures stand');
process.exit(failures ? 1 : 0);
