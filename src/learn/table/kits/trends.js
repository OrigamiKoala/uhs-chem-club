/**
 * kits/trends.js — The trends kit: scale-model atoms, a spring gauge that tugs an electron, a size gauge and a stripper.
 *
 * LANTERNFALL'S EIGHTH BENCH, WORKED WITH THE HANDS (plan `bench-tabletop.md`, T4c): `q8-trends`. An atom card is drawn TO SCALE (a bigger atom
 * is a bigger circle on every card) and laid in a holder: the SPRING GAUGE tugs the electron the dial names and reads the pull, with the charge at
 * the middle, the distance and (when the stage names them) the electrons between and the charge the electron feels; the SIZE GAUGE reads the
 * radius of whatever is laid in it; the STRIPPER takes the outermost electron off and reads what it cost; an ELECTRON laid on a card puts one
 * back. Ions are made by hand and sized the same way, and cards are ranked on the shared rail.
 *
 * A THIN WRAPPER over `electronbench.js` `planPull` and `electrons.js` (`RADIUS`, `ION_RADIUS`, `IONIZATION`, `MG_SUCCESSIVE`) and it authors
 * nothing: a pull, a size and a cost are the planners' and the measured tables' answers, shown as the picture.
 */

import { registerKit } from './registry.js';
import { paintPiece, paintFixture, faceKey, RECTS, tugLayout } from './trends-draw.js';
import { sceneDress } from './lantern-scene.js';
import { swellScene, arriveScene } from './trends-ions.js';
import { seatedIn, pullOf, costOf, itemOf, shellsNow, radiusOf, gainOf, springRead } from './trends-read.js';

export const TRENDS_KIT_ID = 'trends';
export const TRENDS_BOUNDS_H = 64;

/* ------------------------------------------------------------------
   THE KIT
   ------------------------------------------------------------------ */

function run(state, fixtureId) {
  const f = state.fixtures[fixtureId];
  if (!f || f.noRun) return null;
  const piece = seatedIn(state, f.props.slot);
  if (f.kind === 'spring') {
    if (!piece) return { noop: 'Place an atom in the mount first.' };
    const p = pullOf(piece, f.dials.which.value === 2 ? 'inner' : 'outer');
    if (!p) return { noop: 'There is no measured size for that ion.' };
    return { x: p.distPm, y: p.pull, label: piece.props.sym, stamp: { [piece.id]: { lastPull: p.pull } } };
  }
  if (f.kind === 'strip') {
    if (!piece) return { noop: 'Place an atom in the mount first.' };
    const charge = piece.props.charge || 0;
    if (charge < 0) return { noop: 'That atom holds an extra electron already.' };
    const cost = costOf(piece.props.sym, charge);
    if (cost == null) return { noop: 'The remover has no measurement beyond that.' };
    return { x: charge + 1, y: cost, label: piece.props.sym, stamp: { [piece.id]: { charge: charge + 1, lastCost: cost } } };
  }
  if (f.kind === 'gain') {
    if (!piece) return { noop: 'Place an atom in the mount first.' };
    if ((piece.props.charge || 0) !== 0) return { noop: 'This instrument reads neutral atoms only.' };
    const v = gainOf(piece.props.sym, f.props.mode);
    if (v == null) return { noop: 'There is no measurement for that atom.' };
    return { x: 1, y: v, label: piece.props.sym, stamp: { [piece.id]: { lastGain: v } } };
  }
  if (f.kind === 'sizer') {
    if (!piece) return { noop: 'Place an atom in the mount first.' };
    return { stamp: { [piece.id]: { measured: true } } };
  }
  return null;
}

/** An electron laid on an atom card puts one more on its outermost shell; nothing else joins anything. */
function planJoin(a, b) {
  if (a.kind === 'electron' && b.kind === 'atom') {
    const charge = b.props.charge || 0;
    const shells = shellsNow(b.props.sym, charge);
    if (shells[shells.length - 1] >= 8) return { holds: false, home: true, reason: 'That outer shell is already full: there is no room for another electron.' };
    return { holds: true, once: true, set: { b: { charge: charge - 1, lastCost: null } }, reason: 'An electron added.' };
  }
  return { holds: false, home: true, reason: 'Nothing here joins.' };
}

/**
 * The pull gauge at 3D On (`show.tug`): the nucleus and the electron as balls, the electron swinging on its arc at the measured
 * distance, and one thin rod per unit of charge felt from the nucleus to it. Follows the atom in the holder and the Electron dial.
 */
function tugDress(f, state, c) {
  const { THREE, scale: s, toPlate, ground, box, own } = c;
  const group = new THREE.Group();
  group.name = 'trends-tug-3d';
  const nucMat = own(new THREE.MeshStandardMaterial({ color: 0xc8432f, roughness: 0.45, metalness: 0.1 }));
  const eMat = own(new THREE.MeshStandardMaterial({ color: 0xf2ecdf, roughness: 0.3, metalness: 0.1 }));
  const rodMat = own(new THREE.MeshStandardMaterial({ color: 0x9fbf6a, roughness: 0.5, metalness: 0.1 }));
  const ball = own(new THREE.SphereGeometry(1, 16, 12));
  const rodGeo = own(new THREE.CylinderGeometry(1, 1, 1, 6));
  const nucleus = new THREE.Mesh(ball, nucMat);
  const electron = new THREE.Mesh(ball, eMat);
  nucleus.castShadow = true; electron.castShadow = true;
  group.add(nucleus, electron);
  const rods = [];
  const lift = 0.012;
  let L = null; let t = 0;
  const at = (x, y) => toPlate({ x: box.x0 + x, y: box.y0 + y });
  const up = new THREE.Vector3(0, 1, 0);
  const place = swing => {
    if (!L) return;
    const n = at(L.nucleus.x, L.nucleus.y);
    const d = (L.electron.x - L.nucleus.x) * s;
    const a = Math.sin(swing) * 0.35;
    const N = new THREE.Vector3(n.x, ground + lift, n.z);
    const E = new THREE.Vector3(n.x + Math.cos(a) * d, ground + lift + Math.max(0, Math.sin(a)) * d * 0.25, n.z - Math.sin(a) * d * 0.6);
    nucleus.position.copy(N);
    electron.position.copy(E);
    rods.forEach((rod, k) => {
      const off = rods.length > 1 ? (k / (rods.length - 1) - 0.5) * 2 : 0;
      // Each rod runs from the nucleus to the electron through a point bowed out sideways, as the flat picture's lines bow.
      const mid = N.clone().lerp(E, 0.5); mid.z += off * d * 0.3; mid.y += Math.abs(off) * d * 0.05;
      const half = (A, B, seg) => {
        const dir = B.clone().sub(A); const len = dir.length();
        seg.position.copy(A).lerp(B, 0.5);
        seg.scale.set(seg.userData.r, Math.max(1e-4, len), seg.userData.r);
        seg.quaternion.setFromUnitVectors(up, dir.normalize());
      };
      half(N, mid, rod[0]); half(mid, E, rod[1]);
    });
  };
  const sync = (fx, st) => {
    const r = springRead(st, fx.id);
    const ok = Boolean(r.piece && r.pull != null);
    group.visible = ok;
    if (!ok) { L = null; return; }
    L = tugLayout(fx, r);
    nucleus.scale.setScalar(Math.max(0.003, 1.6 * s));
    electron.scale.setScalar(Math.max(0.002, 1.1 * s));
    while (rods.length < L.lines) {
      const pair = [new THREE.Mesh(rodGeo, rodMat), new THREE.Mesh(rodGeo, rodMat)];
      pair.forEach(m => { m.userData.r = Math.max(0.0006, 0.18 * s); group.add(m); });
      rods.push(pair);
    }
    while (rods.length > L.lines) rods.pop().forEach(m => group.remove(m));
    place(t);
  };
  sync(f, state);
  group.userData.sync = sync;
  group.userData.update = sync;
  group.userData.tick = (dt, still) => {
    if (still || !L) return;
    t += Math.min(0.05, Math.max(0, dt)) * 1.4;
    place(t);
  };
  return group;
}

function dress3d(f, state, c) {
  if (f.kind === 'spring' && f.props?.show?.tug) return tugDress(f, state, c);
  if (f.kind === 'swell') return sceneDress(f, state, c, swellScene);
  if (f.kind === 'arrive') return sceneDress(f, state, c, arriveScene);
  return null;
}

export const TRENDS_KIT = {
  id: TRENDS_KIT_ID,
  kinds: {
    atom: { r: 9.5, rect: RECTS.atom },
    electron: { r: 7, rect: RECTS.electron, tool: true }
  },
  // Only an electron is ever laid on an atom; a card set down beside another is just set down.
  pairable: (a, b) => a.kind === 'electron' && b.kind === 'atom',
  // The ion and arriving-electron close-ups move.
  live: state => Object.values(state.fixtures || {}).some(f => f.kind === 'swell' || f.kind === 'arrive'),
  planJoin,
  run,
  paintPiece,
  paintFixture,
  dress3d,
  slot3d: () => 'holder',
  deckStyle: () => 'instrument',
  printed: p => String(p.label),
  faceKey
};

registerKit(TRENDS_KIT);

/** A stage's declaration with the trends kit's defaults: the kit, the bounds, a parked recorder strip. */
export function trendsTable(spec, { w = 150, h = TRENDS_BOUNDS_H, recorder = null } = {}) {
  const bounds = spec?.bounds ? { ...spec.bounds } : { w, h };
  const rec = spec?.recorder !== undefined ? spec.recorder : (recorder || { at: { x: bounds.w - 2.6, y: bounds.h - 2.4 }, size: { w: 5, h: 3.4 } });
  return { kit: TRENDS_KIT_ID, bounds, tools: [], ...spec, bounds, recorder: rec };
}

/* ------------------------------------------------------------------
   PIECES AND FIXTURES
   ------------------------------------------------------------------ */

/** A scale-model atom card of element `sym`. */
export const atomCard = (id, label, sym, at, { zone = null, charge = 0, plain = false, fixed = false } = {}) => ({
  id, kind: 'atom', label, at, ...(zone ? { zone } : {}), ...(fixed ? { fixed: true } : {}), props: { sym, ...(charge ? { charge } : {}), ...(plain ? { plain: true } : {}) }
});

/** An atom card standing in a fixture's holder and fixed there: the one case the instrument measures, which the stage's other cards are reasoned from. */
export const seatedAtom = (id, label, sym, built, opts = {}) => atomCard(id, label, sym, { ...built.slots[0].at }, { ...opts, fixed: true, zone: `slot:${built.slots[0].id}` });

/** The loose electron that puts one back on an atom. */
export const electronPiece = (id, at, label = 'Add Electron') => ({ id, kind: 'electron', label, at, props: {} });

/** The spring gauge: a holder, a dial naming which electron, the readings the stage shows, and a Tug Electron key. */
export function springFixture(id, at, { show = {}, feelWord = 'CHARGE FELT', label = 'Charge on an electron' } = {}) {
  // The pull picture (`show.tug`) takes a strip under the numbers.
  const size = { w: 62, h: show.tug ? 41 : 38 };
  const slotId = `${id}.atom`;
  const x0 = at.x - size.w / 2;
  const y0 = at.y - size.h / 2;
  return {
    fixture: {
      id, kind: 'spring', label, at: { ...at }, size, noRun: true,
      dials: { which: { min: 1, max: 2, step: 1, value: 1, label: 'Electron', labels: ['Outermost', 'Innermost'] } },
      props: { backdrop: true, slot: slotId, show, feelWord }
    },
    slots: [{ id: slotId, label: 'Atom', at: { x: x0 + 10.5, y: y0 + 21 }, size: { w: 20, h: 19 } }],
    size
  };
}

/** The size gauge: a holder and the radius laid along a scale; `measure` gives it a Measure Atom key, and the reading waits for it. */
/**
 * Two atoms' subshells side by side, each drawn at its energy with its electrons as arrows and the outermost one marked: where the electron
 * a remover takes comes from. `atoms` are element symbols.
 */
export function levelsFixture(id, at, atoms, { label = 'Subshells', size = { w: 56, h: 32 } } = {}) {
  return { id, kind: 'levels', label, at: { ...at }, size, noRun: true, dials: {}, props: { backdrop: true, atoms: atoms.slice() } };
}

export function sizerFixture(id, at, { measure = false, label = 'Radius meter', w = 44 } = {}) {
  const size = { w, h: 28 };
  const slotId = `${id}.atom`;
  const x0 = at.x - size.w / 2;
  const y0 = at.y - size.h / 2;
  return {
    fixture: {
      id, kind: 'sizer', label, at: { ...at }, size, ...(measure ? { runLabel: 'Measure Atom' } : { noRun: true }), dials: {},
      props: { backdrop: true, slot: slotId, measure }
    },
    slots: [{ id: slotId, label: 'Atom', at: { x: x0 + 10.5, y: y0 + 14 }, size: { w: 20, h: 19 } }],
    size
  };
}

/** The stripper: a holder and a Strip Electron key; each press takes the outermost electron off and reads what it cost. */
export function stripFixture(id, at, { label = 'Electron Remover', runLabel = 'Remove Electron' } = {}) {
  const size = { w: 46, h: 32 };
  const slotId = `${id}.atom`;
  const x0 = at.x - size.w / 2;
  const y0 = at.y - size.h / 2;
  return {
    fixture: { id, kind: 'strip', label, at: { ...at }, size, runLabel, dials: {}, props: { backdrop: true, slot: slotId } },
    slots: [{ id: slotId, label: 'Atom', at: { x: x0 + 10.5, y: y0 + 15 }, size: { w: 20, h: 19 } }],
    size
  };
}

/** The adder (`mode: 'affinity'`) or the bond gauge (`mode: 'pauling'`): a holder and one key that prints a reading for the neutral atom in it. */
export function gainFixture(id, at, { mode = 'affinity', label = 'Electron Adder', runLabel = 'Add Electron' } = {}) {
  const size = { w: 46, h: 32 };
  const slotId = `${id}.atom`;
  const x0 = at.x - size.w / 2;
  const y0 = at.y - size.h / 2;
  return {
    fixture: { id, kind: 'gain', label, at: { ...at }, size, runLabel, dials: {}, props: { backdrop: true, slot: slotId, mode } },
    slots: [{ id: slotId, label: 'Atom', at: { x: x0 + 10.5, y: y0 + 15 }, size: { w: 20, h: 19 } }],
    size
  };
}

export * from './trends-read.js';
export { itemOf, radiusOf };
export { reachView } from './lantern-reach.js';
export { ionView } from './trends-ions.js';
