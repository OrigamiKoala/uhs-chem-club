/**
 * quicklight/stations.js — The six hosts: what the refinery keeps in each of its rooms, and the bench built into it.
 *
 * A bench on Quicklight stands in a ROOM of the refinery (`refinery-plan.js`). The room's shell (floor, walls, roof) and the
 * structure over it are the refinery's (`terrain.js`). The HOST is what stands in it and its bench, as ONE object: so the overlap
 * rule (which exempts a body's own parts) lets the bench be bolted to the thing it belongs to, and the bay contract
 * (`bench-bay.js`) keeps the volume the plate, the instrument, the screens and the camera need empty of it.
 *
 *   1 analyser bunker   three analyser ovens on the back wall, the sample lines in from the plant through the headwall; the
 *                       sample-conditioning panel with its flow meters on the left; the carrier-gas cylinders chained on the
 *                       right; a timed sample on the clock
 *   2 control room      the mimic board of the feed manifold across the back wall, its three feed lines drawn on it; the
 *                       operators' console on the left, the marshalling cabinets on the right
 *   3 pump cellar       two transfer pumps on their plinths on the left, their lines up through the deck; the tank's sample
 *                       cooler and the rack of samples drawn day by day on the right; the valve manifold on the back wall
 *   4 reactor skirt     inside the cracking reactor's skirt: the feed nozzles' lines dropping from the vessel's head on either
 *                       side, the feed heater's thermocouple heads and its recorder, the refractory stock for relining
 *   5 reactor table     under the reactor train: the three reactors' bottom outlets coming down through the table behind the
 *                       plate, each with its valve and sample point; the chain hoist on its runway; the dosing skid
 *   6 catalyst bunker   the loading hopper coming down through the roof in the back corner, a drum under its slide gate; new
 *                       catalyst in drums on pallets on the right; spent catalyst in open drums on the left; the sieve
 *
 * THE HOST FRAME. Origin on the room's floor under the middle of the plate; +z toward the door (and the player), +x to the
 * player's right. Every builder is given its room in that frame (`h.room`: `x0, x1, z0, z1` with the walls' colliders taken
 * off, `topAt(lx, lz)` the height a lamp's rod is fixed at). Machinery stands to the sides (|x| > 2.85), behind the plate
 * (z < -2.0), or above 2.4 m; `verify:bench` measures all of it and `verify:quicklight` measures that no host leaves its room.
 *
 * ONLY LAMPS ARE LIT. A host hangs its room's lamps (`lampMark`s the world pools); nothing here owns a PointLight.
 * NO SIGN STANDS IN THE REFINERY. Nothing here carries lettering.
 *
 * @returns {{ group, bench, benchLocal, colliders, movers }} `colliders` are host-local discs `{ lx, lz, r }` and boxes
 *   `{ lx, lz, hw, hd }`; the world turns them to its own frame. `movers` have `update(t)`.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBayBench } from '../bench-bay.js';
import { HOST_PLAN, hostExtent, toWorld } from './host-plan.js';
import { ROOMS, SKIRT } from './refinery-plan.js';
import { Forge } from '../mirrowen/forge.js';
import { out, shell, vessel, band, pipe, flange, valve, gauge, hsec, motor, pumpSet, tray } from './parts.js';

const PI = Math.PI, TAU = PI * 2;
/** What a room's lamps give: a filament's light, paler than the glass of a street lamp, so that a colour can still be told by it. */
const LAMP = 0xffe3c6;

/* ----------------------------------------------------------------- the bench */

/** The bench: the shared bay bench in the host's skin, in the works' steel, its cased instrument for `kind`. */
export function buildQlBench(ctx, { kind = 'vessel', plate = 'QKL-01', skin = 'deck' } = {}) {
  const M = ctx.M;
  const mesh = (geo, mat, x, y, z, rot = null) => {
    const m = new THREE.Mesh(ctx.own(geo), mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    return m;
  };
  return buildBayBench(ctx, {
    skin, plate,
    mats: { top: M.benchTop, dark: M.benchDark, tray: M.benchTray },
    tagStyle: { fg: '#1a1e24', bg: '#cfd4dc' },
    dormant(dormant, { height }) {
      const y0 = height + 0.045;
      const add = (...a) => dormant.add(mesh(...a));
      const housing = mesh(new THREE.BoxGeometry(1.18, 0.6, 0.44), M.case, -0.35, height + 0.345, -0.2);
      housing.castShadow = housing.receiveShadow = ctx.t4;
      dormant.add(housing);
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 22), M.brass, -0.62, height + 0.41, 0.04, [Math.PI / 2, 0, 0]);
      add(new THREE.CircleGeometry(0.12, 22), M.glassDark, -0.62, height + 0.41, 0.062);
      if (kind === 'vessel') {            // a stoppered flask of fuel and a stopwatch case
        add(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 20), M.glass, 0.56, y0 + 0.14, 0.1);
        add(new THREE.CylinderGeometry(0.125, 0.125, 0.16, 20), M.fuel, 0.56, y0 + 0.09, 0.1);
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), M.brass, 0.56, y0 + 0.32, 0.1);
        add(new THREE.BoxGeometry(0.28, 0.14, 0.18), M.caseDark, 0.94, y0 + 0.07, 0.12);
      } else if (kind === 'board') {      // three feed valves on a strip
        add(new THREE.BoxGeometry(0.54, 0.04, 0.2), M.caseDark, 0.68, y0 + 0.02, 0.1);
        [0.5, 0.68, 0.86].forEach(x => add(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 14), M.copper, x, y0 + 0.15, 0.1));
      } else if (kind === 'plotter') {    // a chart recorder with a roll of paper
        add(new THREE.BoxGeometry(0.46, 0.18, 0.3), M.caseDark, 0.62, y0 + 0.09, 0.1);
        add(new THREE.BoxGeometry(0.36, 0.02, 0.22), M.paint, 0.62, y0 + 0.19, 0.1);
        add(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 10), M.brass, 0.96, y0 + 0.1, 0.12);
      } else if (kind === 'profile') {    // a heated cell on a base and its lead
        add(new THREE.BoxGeometry(0.52, 0.04, 0.22), M.caseDark, 0.66, y0 + 0.02, 0.1);
        add(new THREE.CylinderGeometry(0.07, 0.1, 0.22, 16), M.rusted, 0.66, y0 + 0.13, 0.1);
        add(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 10), M.copper, 0.94, y0 + 0.04, 0.2, [0, 0, Math.PI / 2]);
      } else if (kind === 'stack') {      // three small reactors in a row
        [0.48, 0.68, 0.88].forEach((x, i) => {
          add(new THREE.CylinderGeometry(0.07, 0.07, 0.16 + i * 0.05, 16), M.steel, x, y0 + 0.08 + i * 0.025, 0.1);
        });
      } else {                            // a bed of pellets in a tube, and a sample jar
        add(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 18), M.darkSteel, 0.56, y0 + 0.11, 0.1);
        add(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 18), M.catalyst, 0.56, y0 + 0.225, 0.1);
        add(new THREE.BoxGeometry(0.24, 0.12, 0.18), M.caseDark, 0.9, y0 + 0.06, 0.12);
      }
    }
  });
}

/* --------------------------------------------------------------- start and finish */

const ROOM_LAMP = { intensity: 9, distance: 12 };

/**
 * The height (over the floor) a lamp's rod is fixed at over a host-frame point: the underside of the roof, or of the member it
 * hangs from.
 */
function roofUnder(room, plan, lx, lz) {
  const r = room.rect;
  const [x, z] = toWorld(plan, lx, lz);
  if (room.shell === 'arch') {
    const half = (r.maxZ - r.minZ) / 2, rise = room.top + 0.4 - 2.0;
    const R = (half * half + rise * rise) / (2 * rise), cy = 2.0 + rise - R;
    const off = z - (r.minZ + r.maxZ) / 2;
    return cy + Math.sqrt(Math.max(0, R * R - off * off)) - 0.12;
  }
  if (room.shell === 'block') return room.top + 0.1;
  if (room.shell === 'cellar') return room.top;
  if (room.shell === 'skirt') {
    const d = Math.hypot(x - SKIRT.x, z - SKIRT.z) / (SKIRT.r + SKIRT.t);
    return 6.8 + 1.2 * d * d - 0.1;
  }
  if (room.shell === 'table') return room.top + 0.45;
  return room.top + 0.2;
}

function start(w, siteId, name) {
  const plan = HOST_PLAN[siteId], room = ROOMS.find(r => r.id === plan.room), g = new THREE.Group(), M = w.M;
  g.name = name;
  const bench = buildQlBench(w.ctx, { kind: plan.kind, plate: plan.plate, skin: plan.skin });
  g.add(bench.group);
  const [x0, x1, z0, z1] = hostExtent(plan), topAt = (lx, lz) => roofUnder(room, plan, lx, lz), F = new Forge(w.ctx, 211 + plan.plate.charCodeAt(5));
  F.lod = 0;
  const colliders = [{ lx: 0, lz: 0, hw: 2.4, hd: 0.65 }], glass = [];
  return {
    F, M, g, bench, colliders, movers: [], w, plan, glass, room: { x0, x1, z0, z1, top: room.top, topAt, room },
    hang: (x, z, y = 3.5, opts = ROOM_LAMP) => pendant(F, g, w, x, y, z, topAt(x, z) - 0.02, opts),
    solid: (lx, lz, hw, hd) => colliders.push({ lx, lz, hw, hd }), round: (lx, lz, r) => colliders.push({ lx, lz, r }),
    /** Glass is drawn sorted, one draw per mesh: a host's glass is gathered and drawn as ONE mesh (`finish`). */
    pane: (geo, x, y, z) => { geo.translate(x, y, z); glass.push(geo); }
  };
}

/** A lamp hung on a conduit from `from`, under an enamelled shade, its glass in a cage; and the mark the pool lights from. */
function pendant(F, g, w, x, y, z, from, { intensity, distance }) {
  F.tube('darkSteel', [x, y + 0.42, z], [x, from, z], 0.018, 7); F.cyl('darkSteel', 0.07, 0.07, 0.05, 12, x, from - 0.03, z); F.cyl('darkSteel', 0.055, 0.07, 0.16, 12, x, y + 0.4, z);
  shell(F, 'darkSteel', [[0.36, 0], [0.34, 0.03], [0.15, 0.17], [0.07, 0.24]], x, y + 0.12, z, 24); shell(F, 'paint', [[0.13, 0.15], [0.33, 0.025], [0.355, 0]], x, y + 0.12, z, 24);
  F.cyl('lantern', 0.07, 0.085, 0.16, 14, x, y + 0.14, z); for (let i = 0; i < 4; i++) { const [a, b] = out(i * PI / 2, 0.11); F.tube('darkSteel', [x + a, y + 0.22, z + b], [x + a * 0.7, y + 0.02, z + b * 0.7], 0.006, 3); }
  const mark = new THREE.Object3D(); mark.position.set(x, y, z); mark.userData.lamp = { color: LAMP, intensity, distance, decay: 1.4 }; mark.userData.lampMount = { kind: 'pendant', anchor: [x, from, z] };
  g.add(mark); w.lamps.push(mark);
}

/** The lamp over the plate, one by the door, what was made drawn into the host, and the host handed back. */
const finish = (h, { plateZ = -0.3, doorZ = null, y = 3.5, more = [] } = {}) => {
  if (h.glass.length) {
    const geo = mergeGeometries(h.glass.map(gg => (gg.index ? gg.toNonIndexed() : gg)));
    for (const gg of h.glass) gg.dispose();
    const m = new THREE.Mesh(h.w.own(geo), h.M.glass);
    m.name = `${h.g.name}:glass`;
    h.g.add(m);
  }
  h.hang(0, plateZ, y);
  const dz = doorZ ?? h.room.z1 - 2.2;
  h.hang(0, dz, Math.min(3.3, h.room.topAt(0, dz) - 0.6));
  for (const [x, z, yy] of more) h.hang(x, z, yy ?? Math.min(3.4, h.room.topAt(x, z) - 0.6));
  const fit = new THREE.Group(); fit.name = `${h.g.name}:fit`; fit.userData.noMerge = true; h.F.finish(fit, fit.name, { shadow: false }); h.g.add(fit);
  return { group: h.g, bench: h.bench, benchLocal: [0, 0, 0], colliders: h.colliders, movers: h.movers };
};

/* ------------------------------------------------------------------------ shared pieces */

const UP = [0, 1, 0];
/** A steel drum: rolled hoops, a rim; `open` takes the lid off and shows what is in it. */
function drum(F, x, y, z, key, { open = null } = {}) {
  shell(F, key, [[0, 0.01], [0.275, 0.01], [0.285, 0], [0.285, 0.27], [0.3, 0.285], [0.285, 0.3], [0.285, 0.57], [0.3, 0.585], [0.285, 0.6], [0.285, 0.86], [0.297, 0.87], [0.29, 0.885], [0.272, 0.88], [0.272, open ? 0.72 : 0.865], ...(open ? [] : [[0, 0.865]])], x, y, z, 26);
  if (!open) { F.cyl('steel', 0.035, 0.035, 0.03, 10, x + 0.17, y + 0.875, z); F.cyl('steel', 0.022, 0.022, 0.03, 8, x - 0.18, y + 0.875, z + 0.03); return; }
  // Pellets, heaped a little to one side.
  F.heap(open, 0.268, 0.268, 0.09, x, y + 0.74, z, { rings: 6, seg: 18 }); const r = F.r; for (let i = 0; i < 26; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.23; F.turned(x + Math.cos(a) * q, y + 0.80 - q * 0.12, z + Math.sin(a) * q, r() * 3, r() * 3, 0, () => F.cyl(open, 0.012, 0.012, 0.035, 6, 0, 0, 0, 0, 0, 0, 0)); }
}
/** A pallet, `w` along x, `d` along z: three bearers, seven boards on them, three under. */
function pallet(F, x, z, w = 1.2, d = 1.0, y = 0) {
  for (const q of [-1, 0, 1]) { F.box('timber', w, 0.022, 0.1, x, y + 0.011, z + q * (d / 2 - 0.05)); for (const p of [-1, 0, 1]) F.box('timber', 0.14, 0.09, 0.1, x + p * (w / 2 - 0.07), y + 0.067, z + q * (d / 2 - 0.05)); }
  for (let i = 0; i < 7; i++) F.box('timber', 0.1 + (i % 3) * 0.012, 0.022, d, x - w / 2 + 0.06 + i * (w - 0.12) / 6, y + 0.125, z);
}
/** A gas cylinder: its shoulder, neck, valve and guard. */
function bottle(F, x, z, key, h = 1.42) {
  shell(F, key, [[0, 0.02], [0.1, 0.0], [0.115, 0.03], [0.115, h - 0.14], [0.1, h - 0.06], [0.05, h]], x, 0, z, 22); band(F, 'paint', x, h - 0.26, z, 0.1152, 0.08, 0.001, 22);
  F.cyl('brass', 0.022, 0.026, 0.1, 10, x, h + 0.04, z); F.tube('brass', [x, h + 0.06, z], [x - 0.09, h + 0.06, z], 0.013, 8); F.cyl('darkSteel', 0.035, 0.035, 0.02, 12, x, h + 0.1, z);
}
/** A regulator on a cylinder: its bonnet and two gauges. */
function regulator(F, x, y, z) { F.tube('brass', [x + 0.02, y, z], [x - 0.1, y, z], 0.035, 12); F.tube('brass', [x - 0.1, y, z], [x - 0.18, y, z], 0.02, 10); gauge(F, [x, y + 0.02, z - 0.05], [-1, 0, 0], 0.09); gauge(F, [x, y + 0.02, z + 0.1], [-1, 0, 0], 0.09); }
/** A cabinet standing at (x, z) looking along `turn`: a sheet-steel case on a plinth, a door in it with its lock, hinges and louvres. */
function cabinet(F, x, z, turn, w, h, d, key = 'pipeGrey', { door = key, glass = false, vents = true, lights = 0 } = {}) {
  F.at(x, 0, z, turn, () => {
    F.box('darkSteel', w - 0.04, 0.1, d - 0.04, 0, 0.05, 0); F.box(key, w, h - 0.1, d, 0, h / 2 + 0.05, 0, 0, 0, 0, 0.012); F.box(door, w - 0.07, h - 0.24, 0.022, 0, h / 2 + 0.06, d / 2 + 0.008); F.box('steel', 0.03, 0.14, 0.03, w / 2 - 0.1, h * 0.55, d / 2 + 0.035); F.tube('steel', [w / 2 - 0.1, h * 0.55 + 0.04, d / 2 + 0.05], [w / 2 - 0.19, h * 0.55 + 0.04, d / 2 + 0.05], 0.009, 6);
    for (const q of [0.2, 0.8]) F.cyl('steel', 0.012, 0.012, 0.09, 8, -w / 2 + 0.03, h * q, d / 2 + 0.024); if (glass) { F.box('pane', w - 0.26, h * 0.44, 0.012, 0, h * 0.68, d / 2 + 0.02, 0, 0, 0, 0); } if (vents) for (let i = 0; i < 6; i++) F.box('darkSteel', w * 0.45, 0.012, 0.012, 0, 0.32 + i * 0.045, d / 2 + 0.022, 0.5, 0, 0, 0);
    for (let i = 0; i < lights; i++) { F.tube('stainless', [-w / 2 + 0.16 + i * 0.11, h * 0.92, d / 2 + 0.01], [-w / 2 + 0.16 + i * 0.11, h * 0.92, d / 2 + 0.03], 0.026, 12); F.tube(['paintRed', 'pipeGreen', 'pipeOchre'][i % 3], [-w / 2 + 0.16 + i * 0.11, h * 0.92, d / 2 + 0.03], [-w / 2 + 0.16 + i * 0.11, h * 0.92, d / 2 + 0.042], 0.018, 10); }
  });
}
/** A sample bomb lying along z in its cradle: a small steel cylinder with a needle valve at each end. */
function bomb(F, x, y, z) { F.turned(x, y, z, PI / 2, 0, 0, () => shell(F, 'stainless', [[0.015, -0.17], [0.045, -0.13], [0.045, 0.13], [0.015, 0.17]], 0, 0, 0, 16)); for (const s of [-1, 1]) { F.tube('brass', [x, y, z + s * 0.16], [x, y, z + s * 0.22], 0.012, 6); F.tube('brass', [x, y, z + s * 0.19], [x, y + 0.05, z + s * 0.19], 0.006, 5); F.cyl('darkSteel', 0.018, 0.018, 0.012, 8, x, y + 0.055, z + s * 0.19); } }

/* ------------------------------------------------------------------------ the hosts */

/**
 * 1 THE ANALYSER BUNKER. Where the plant's product is sampled and its make-up measured, again and again, so the operators can see how fast it changes. Three
 * analyser ovens stand against the back wall, the sample lines coming in through the headwall and along the arch; the sample-conditioning panel with its
 * glass flow meters on the left; the carrier-gas cylinders chained in their rack on the right; a clock on the arch's end over the plate.
 */
function analyserBunker(w) {
  const h = start(w, 'site-1', 'host-analyser-bunker'), { F, room } = h, zb = room.z0 + 0.36;
  for (const x of [-4.2, 0, 4.2]) {
    // An oven: its door on a big latch with a window onto the column's coil, the controller over it, the detectors and their lines on top.
    F.box('darkSteel', 1.46, 0.1, 0.62, x, 0.05, zb); F.box('pipeGrey', 1.5, 1.92, 0.62, x, 1.06, zb, 0, 0, 0, 0.02); F.box('tankGrey', 1.16, 1.1, 0.05, x - 0.12, 1.36, zb + 0.33, 0, 0, 0, 0.012); F.box('void', 0.76, 0.6, 0.012, x - 0.18, 1.44, zb + 0.356, 0, 0, 0, 0);
    for (let k = 0; k < 7; k++) F.ring('copper', 0.2 - k * 0.004, 0.007, x - 0.18, 1.44, zb + 0.365 + k * 0.004, 0, 0, 30, 5); h.pane(new THREE.BoxGeometry(0.76, 0.6, 0.008), x - 0.18, 1.44, zb + 0.4); for (const s of [-1, 1]) { F.box('stainless', 0.05, 0.7, 0.03, x - 0.18 + s * 0.4, 1.44, zb + 0.39); F.box('stainless', 0.85, 0.05, 0.03, x - 0.18, 1.44 + s * 0.325, zb + 0.39); }
    F.box('stainless', 0.05, 0.26, 0.05, x + 0.4, 1.32, zb + 0.385); for (const y of [0.98, 1.75]) F.cyl('steel', 0.02, 0.02, 0.12, 10, x - 0.71, y, zb + 0.35); for (let i = 0; i < 7; i++) F.box('darkSteel', 1.0, 0.014, 0.012, x, 0.3 + i * 0.05, zb + 0.312, 0.5, 0, 0, 0); for (let i = 0; i < 3; i++) { F.tube('caseDark', [x + 0.6, 1.02 + i * 0.32, zb + 0.31], [x + 0.6, 1.02 + i * 0.32, zb + 0.345], 0.045, 14); F.box('paint', 0.008, 0.035, 0.006, x + 0.6, 1.04 + i * 0.32, zb + 0.348, 0, 0, 0, 0); }
    F.box('caseDark', 1.42, 0.46, 0.5, x, 2.3, zb - 0.02, 0, 0, 0, 0.02); F.box('pane', 0.5, 0.24, 0.01, x - 0.38, 2.34, zb + 0.235, 0, 0, 0, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) F.tube('stainless', [x + 0.08 + i * 0.13, 2.2 + j * 0.16, zb + 0.22], [x + 0.08 + i * 0.13, 2.2 + j * 0.16, zb + 0.255], 0.03, 12);
    for (const q of [-0.45, 0.45]) { F.cyl('stainless', 0.06, 0.07, 0.2, 14, x + q, 2.63, zb - 0.05); pipe(F, 'stainless', [[x + q, 2.72, zb - 0.05], [x + q, 3.86, zb - 0.05], [x + q + 0.3, 3.86, zb - 0.05]], 0.011, { seg: 6, bend: 0.1 }); } pipe(F, 'copper', [[x + 0.62, 2.0, zb - 0.1], [x + 0.62, 3.9, zb - 0.1]], 0.009, { seg: 6 });
  }
  h.solid(0, zb, 5.0, 0.34);
  // The tube tray over them, the bundle in it running on to the headwall; steam-traced lines under their lagging.
  tray(F, -4.6, 4.6, 3.84, zb + 0.04, 0.34); for (let i = 0; i < 7; i++) F.tube(i % 3 ? 'stainless' : 'copper', [-4.6, 3.9, zb - 0.1 + i * 0.045], [4.6, 3.9, zb - 0.1 + i * 0.045], 0.009, 6); for (const x of [-3, 0, 3]) F.tube('steel', [x, 3.84, zb + 0.04], [x, room.topAt(x, zb), zb + 0.04], 0.01, 5);
  // Left: the sample-conditioning panel: glass flow meters, needle valves, filter pots, a header along its top.
  const L = room.x0 + 0.42;
  F.box('pipeGrey', 0.05, 2.0, 3.7, L, 1.36, 1.2); for (const z of [-0.6, 1.2, 3.0]) { F.box('galv', 0.06, 2.5, 0.06, L - 0.07, 1.25, z); F.box('galv', 0.34, 0.05, 0.08, L + 0.05, 0.04, z); } F.box('stainless', 0.34, 0.03, 3.6, L + 0.16, 0.42, 1.2); F.box('stainless', 0.015, 0.07, 3.6, L + 0.325, 0.455, 1.2, 0, 0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const z = -0.35 + i * 0.62; h.pane(new THREE.CylinderGeometry(0.026, 0.026, 0.46, 14), L + 0.1, 1.75, z); F.cyl('stainless', 0.011, 0.007, 0.03, 8, L + 0.1, 1.62 + (i * 0.37 % 0.24), z);
    for (const y of [1.48, 2.02]) F.box('brass', 0.07, 0.08, 0.08, L + 0.09, y, z); for (const q of [-0.045, 0.045]) F.tube('stainless', [L + 0.1, 1.5, z + q], [L + 0.1, 2.0, z + q], 0.005, 4); F.tube('brass', [L + 0.12, 1.48, z], [L + 0.2, 1.48, z], 0.012, 6); F.turned(L + 0.21, 1.48, z, 0, 0, PI / 2, () => F.cyl('darkSteel', 0.03, 0.03, 0.02, 12, 0, 0, 0));
    pipe(F, 'stainless', [[L + 0.09, 1.44, z], [L + 0.09, 1.12, z]], 0.008, { seg: 6 }); shell(F, 'stainless', [[0.02, 0], [0.055, 0.03], [0.055, 0.22], [0.065, 0.23], [0.065, 0.27], [0.02, 0.3]], L + 0.1, 0.82, z, 16); pipe(F, 'stainless', [[L + 0.09, 0.82, z], [L + 0.09, 0.62, z], [L + 0.04, 0.62, z]], 0.008, { seg: 6, bend: 0.04 }); pipe(F, 'stainless', [[L + 0.09, 2.06, z], [L + 0.09, 2.22, z]], 0.008, { seg: 6 });
  }
  F.tube('stainless', [L + 0.09, 2.24, -0.6], [L + 0.09, 2.24, 3.0], 0.022, 10); gauge(F, [L + 0.09, 2.24, 0.3], [1, 0, 0], 0.12); gauge(F, [L + 0.09, 2.24, 2.4], [1, 0, 0], 0.12); h.solid(L + 0.1, 1.2, 0.28, 1.9);
  // Left, toward the door: the bin the spent sample bombs go in.
  F.box('pipeGreen', 0.72, 0.62, 1.1, L + 0.38, 0.4, 5.6, 0, 0, 0, 0.015); F.box('void', 0.62, 0.01, 1.0, L + 0.38, 0.712, 5.6, 0, 0, 0, 0); for (let i = 0; i < 6; i++) F.at(L + 0.2 + (i % 3) * 0.18, 0, 5.3 + (i > 2 ? 0.5 : 0), i * 0.5, () => bomb(F, 0, 0.74, 0)); for (const z of [5.15, 6.05]) F.box('darkSteel', 0.6, 0.09, 0.08, L + 0.38, 0.045, z); h.solid(L + 0.38, 5.6, 0.4, 0.58);
  // Right: the carrier-gas cylinders chained in a rack, their regulators, the manifold to the ovens.
  const R = room.x1 - 0.4;
  for (const z of [-0.6, 1.0, 2.6]) { F.box('frame', 0.07, 1.75, 0.07, R, 0.88, z); F.beam('frame', [R - 0.42, 0.03, z], [R, 0.03, z], 0.06, 0.05); } for (const y of [0.5, 1.15]) F.box('frame', 0.05, 0.07, 3.3, R - 0.05, y, 1.0); F.box('chequer', 0.5, 0.03, 3.3, R - 0.24, 0.065, 1.0, 0, 0, 0, 0);
  const K = ['tankGrey', 'pipeGreen', 'craneRed', 'tankGrey', 'pipeBlue', 'tankGrey', 'pipeGreen'];
  F.at(0, 0.08, 0, 0, () => { for (let i = 0; i < 7; i++) { const z = -0.35 + i * 0.45; bottle(F, R - 0.24, z, K[i]); if (i % 2 === 0) regulator(F, R - 0.32, 1.5, z); pipe(F, 'copper', [[R - 0.36, 1.52, z], [R - 0.36, 1.78, z], [R - 0.1, 1.78, z]], 0.008, { seg: 6, bend: 0.06 }); } }); for (const y of [0.52, 1.17]) F.rope('steel', [R - 0.37, y, -0.62], [R - 0.37, y, 2.62], 0.03, 0.009, 4, 10);
  F.tube('copper', [R - 0.1, 1.86, -0.6], [R - 0.1, 1.86, 2.6], 0.016, 8); h.solid(R - 0.2, 1.0, 0.34, 1.7);
  // Right, toward the door: a bench where the sample bombs are laid out in their order.
  F.box('timber', 0.78, 0.06, 1.9, R - 0.34, 0.9, 5.0); for (const z of [4.15, 5.85]) for (const q of [-0.32, 0.32]) F.box('frame', 0.06, 0.87, 0.06, R - 0.34 + q, 0.435, z); for (const z of [4.15, 5.85]) F.box('frame', 0.64, 0.05, 0.05, R - 0.34, 0.2, z); F.box('timber', 0.62, 0.03, 1.7, R - 0.34, 0.24, 5.0); F.box('stainless', 0.52, 0.02, 1.3, R - 0.4, 0.94, 4.9);
  for (let i = 0; i < 6; i++) F.at(R - 0.4, 0, 4.4 + i * 0.2, PI / 2, () => bomb(F, 0, 1.0, 0)); h.solid(R - 0.34, 5.0, 0.42, 0.98);
  // The clock over the middle oven: a plain face, its hours marked, two hands.
  F.turned(0, 3.2, zb + 0.18, PI / 2, 0, 0, () => { shell(F, 'caseDark', [[0, -0.04], [0.3, -0.04], [0.32, 0.03], [0.3, 0.05], [0.275, 0.03]], 0, 0, 0, 36); F.cyl('paint', 0.28, 0.28, 0.01, 36, 0, 0.022, 0); }); for (let i = 0; i < 12; i++) F.turned(Math.sin(i / 12 * TAU) * 0.235, 3.2 + Math.cos(i / 12 * TAU) * 0.235, zb + 0.212, 0, 0, -i / 12 * TAU, () => F.box('caseDark', 0.012, i % 3 ? 0.035 : 0.06, 0.004, 0, 0, 0, 0, 0, 0, 0)); F.box('caseDark', 0.014, 0.2, 0.006, 0, 3.27, zb + 0.216, 0, 0, 0, 0); F.box('caseDark', 0.14, 0.016, 0.006, 0.06, 3.2, zb + 0.216, 0, 0, 0, 0);
  return finish(h, { more: [[-4.2, 2.0], [4.2, 2.0]] });
}

/**
 * 2 THE CONTROL ROOM. The feed manifold is run from here: its mimic board across the back wall shows the three feeds that meet in the reactor, each line with
 * its control valve drawn as a valve; the operators' console on the left with its dark screens; the marshalling cabinets that the plant's wiring comes into
 * on the right.
 */
function controlRoom(w) {
  const h = start(w, 'site-2', 'host-control-room'), { F, room } = h, zb = room.z0 + 0.22, W = room.x1 - room.x0 - 0.8, zf = zb + 0.075;
  // The mimic board: enamelled steel panels in a frame, the plant inlaid on them in its own colours; under it a sloped desk of recorders and dials.
  for (let i = 0; i < 8; i++) { const x = -W / 2 + (i + 0.5) * W / 8; F.box('pipeGrey', W / 8 - 0.012, 2.5, 0.1, x, 2.35, zb, 0, 0, 0, 0.008); for (const a of [-1, 1]) for (const b of [-1, 1]) F.tube('steel', [x + a * (W / 16 - 0.05), 2.35 + b * 1.19, zb + 0.05], [x + a * (W / 16 - 0.05), 2.35 + b * 1.19, zb + 0.058], 0.014, 8); }
  for (const y of [1.06, 3.64]) F.box('darkSteel', W + 0.1, 0.09, 0.16, 0, y, zb); for (const x of [-W / 2 - 0.03, W / 2 + 0.03]) F.box('darkSteel', 0.07, 2.6, 0.16, x, 2.35, zb);
  const line = (key, pts) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; F.box(key, Math.abs(b[0] - a[0]) + 0.05, Math.abs(b[1] - a[1]) + 0.05, 0.02, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zf - 0.012, 0, 0, 0, 0); } };
  [[3.2, 'pipeOchre'], [2.65, 'pipeGreen'], [2.1, 'pipeBlue']].forEach(([y, key], i) => {
    const X = -0.9 + i * 0.35; line(key, [[-5.0, y], [X, y], [X, 1.62]]);
    // Its tank, its pump, its control valve: a bow tie with a dome on it.
    F.box('tankWhite', 0.62, 0.36, 0.03, -5.05, y, zf, 0, 0, 0, 0.01); F.tube('caseDark', [-4.1, y, zf - 0.02], [-4.1, y, zf + 0.012], 0.12, 22); F.tube(key, [-4.1, y, zf + 0.01], [-4.1, y, zf + 0.018], 0.085, 20);
    for (const s of [-1, 1]) F.prism('caseDark', [[0, 0], [s * 0.17, 0.11], [s * 0.17, -0.11]], 0.022, g => g.translate(-2.6, y, zf - 0.008)); F.tube('caseDark', [-2.6, y, zf], [-2.6, y + 0.16, zf], 0.012, 5); F.turned(-2.6, y + 0.16, zf - 0.01, PI / 2, 0, 0, () => F.cyl('caseDark', 0.085, 0.085, 0.022, 18, 0, 0, 0));
    F.box('caseDark', 0.34, 0.2, 0.05, -1.75, y + 0.2, zf + 0.01); F.box('pane', 0.28, 0.13, 0.01, -1.75, y + 0.2, zf + 0.037, 0, 0, 0, 0);
  });
  line('stainless', [[-0.9, 1.62], [3.6, 1.62]]); F.prism('tankGrey', [[-0.55, -0.8], [-0.4, -0.95], [0.4, -0.95], [0.55, -0.8], [0.55, 0.8], [0.4, 0.95], [-0.4, 0.95], [-0.55, 0.8]], 0.035, g => g.translate(4.1, 2.35, zf - 0.02)); for (const y of [1.9, 2.35, 2.8]) F.box('caseDark', 0.9, 0.02, 0.01, 4.1, y, zf + 0.02, 0, 0, 0, 0); line('stainless', [[4.1, 3.3], [4.1, 3.45], [5.3, 3.45]]); for (const x of [0.4, 1.3, 2.2]) { F.box('caseDark', 0.4, 0.4, 0.06, x, 2.7, zf + 0.01, 0, 0, 0, 0.01); F.box('paper', 0.32, 0.28, 0.008, x, 2.72, zf + 0.042, 0, 0, 0, 0); F.tube('paintRed', [x - 0.14, 2.7, zf + 0.047], [x + 0.13, 2.76, zf + 0.047], 0.003, 3); }
  F.prism('darkSteel', [[0, 0], [0.46, 0], [0.46, 0.72], [0.08, 0.98], [0, 0.98]], W, g => { g.rotateY(-PI / 2); g.scale(1, 1, 1); g.translate(W / 2, 0, zb + 0.06); }); F.turned(0, 0.86, zb + 0.34, 0.97, 0, 0, () => { for (let i = 0; i < 22; i++) { const x = -W / 2 + 0.4 + i * (W - 0.8) / 21; if (i % 3 === 0) { F.box('caseDark', 0.22, 0.03, 0.22, x, 0.0, 0.0); F.cyl('paint', 0.085, 0.085, 0.01, 22, x, 0.018, 0.0); F.box('caseDark', 0.005, 0.005, 0.07, x + 0.015, 0.025, -0.02, 0, 0.5, 0, 0); } else { F.cyl('stainless', 0.03, 0.03, 0.03, 12, x, 0.01, -0.07); F.cyl(i % 2 ? 'caseDark' : 'paintRed', 0.022, 0.026, 0.05, 12, x, 0.03, 0.08); } } });
  h.solid(0, zb + 0.15, W / 2, 0.32);
  // Left: the console: two desks of screens and keys, a chair at each.
  const L = room.x0 + 0.75;
  for (let i = 0; i < 2; i++) {
    const z = 0.8 + i * 1.9; F.at(L, 0, z, PI / 2, () => {
      F.box('pipeGrey', 1.82, 0.66, 0.6, 0, 0.36, -0.08, 0, 0, 0, 0.015); F.box('darkSteel', 1.78, 0.08, 0.5, 0, 0.04, -0.1); F.box('timber', 1.9, 0.045, 0.98, 0, 0.74, 0.08); F.prism('pipeGrey', [[0, 0], [0.34, 0], [0.2, 0.62], [0, 0.66]], 1.8, g => { g.rotateY(-PI / 2); g.translate(0.9, 0.765, -0.42); });
      for (const x of [-0.45, 0.45]) { F.turned(x, 1.09, -0.135, -0.22, 0, 0, () => { F.box('caseDark', 0.74, 0.52, 0.04, 0, 0, 0, 0, 0, 0, 0.012); F.box('pane', 0.62, 0.4, 0.01, 0, 0.02, 0.024, 0, 0, 0, 0); for (let k = 0; k < 4; k++) F.tube('stainless', [0.12 + k * 0.05, -0.215, 0.015], [0.12 + k * 0.05, -0.215, 0.03], 0.011, 8); }); F.box('caseDark', 0.46, 0.022, 0.17, x, 0.775, 0.28); for (let a = 0; a < 4; a++) F.box('paint', 0.42, 0.012, 0.028, x, 0.788, 0.22 + a * 0.038, 0, 0, 0, 0); }
    });
    const cx = L + 1.05; F.at(cx, 0, z, -PI / 2 + 0.25 * (i ? 1 : -1), () => { F.box('rubber', 0.48, 0.08, 0.46, 0, 0.48, 0, 0, 0, 0, 0.03); F.box('rubber', 0.44, 0.5, 0.07, 0, 0.86, -0.24, -0.12, 0, 0, 0.03); F.beam('steel', [0, 0.46, -0.18], [0, 0.72, -0.26], 0.05, 0.02); F.tube('steel', [0, 0.1, 0], [0, 0.45, 0], 0.028, 10); for (let f = 0; f < 5; f++) { const [a, b] = out(f / 5 * TAU, 0.27); F.beam('darkSteel', [0, 0.11, 0], [a, 0.07, b], 0.04, 0.03); F.turned(a, 0.03, b, 0, 0, PI / 2, () => F.cyl('rubber', 0.03, 0.03, 0.03, 10, 0, 0, 0)); } }); h.round(cx, z, 0.32);
  }
  h.solid(L, 1.75, 0.55, 1.95);
  // Right: the marshalling cabinets in a row, their cables down out of the trays in risers.
  const R = room.x1 - 0.42;
  for (let i = 0; i < 5; i++) { const z = -1.35 + i * 0.86; cabinet(F, R, z, -PI / 2, 0.84, 2.15, 0.62, 'pipeGrey', { glass: i % 2 === 1, lights: 3 + i % 3 }); if (i % 2 === 0) { F.box('galv', 0.22, room.top - 2.1, 0.4, R + 0.1, 2.2 + (room.top - 2.2) / 2, z); for (let k = 0; k < 5; k++) F.tube('rubber', [R - 0.03, 2.15, z - 0.14 + k * 0.07], [R - 0.03, room.top, z - 0.14 + k * 0.07], 0.017, 5); } }
  h.solid(R, 0.37, 0.4, 2.2);
  // Right, toward the door: the shift desk, its log open on it.
  F.at(R - 0.1, 0, 5.4, -PI / 2, () => { F.box('timber', 1.5, 0.05, 0.76, 0, 0.75, 0); for (const q of [-0.5, 0.5]) { F.box('pipeGreen', 0.42, 0.68, 0.66, q, 0.38, 0, 0, 0, 0, 0.012); for (let k = 0; k < 3; k++) { F.box('pipeGreen', 0.38, 0.19, 0.02, q, 0.17 + k * 0.22, 0.335); F.box('steel', 0.12, 0.018, 0.02, q, 0.2 + k * 0.22, 0.352); } } for (const q of [-1, 1]) F.box('paper', 0.22, 0.02, 0.32, q * 0.112, 0.79, 0.08, 0, 0, q * 0.04, 0); F.tube('caseDark', [0.3, 0.785, 0.0], [0.36, 0.785, 0.15], 0.006, 5); F.cyl('paint', 0.04, 0.035, 0.09, 14, -0.42, 0.82, 0.1); F.cyl('caseDark', 0.09, 0.1, 0.02, 18, 0.55, 0.785, -0.2); pipe(F, 'brass', [[0.55, 0.79, -0.2], [0.55, 1.12, -0.2], [0.42, 1.2, -0.1]], 0.009, { seg: 6, bend: 0.08 }); F.tube('pipeGreen', [0.28, 1.19, -0.1], [0.56, 1.19, -0.1], 0.05, 14); }); h.solid(R - 0.1, 5.4, 0.44, 0.8);
  return finish(h, { more: [[-4.5, 1.8], [4.5, 1.8], [-4.5, 6.6], [4.5, 6.6]] });
}

/**
 * 3 THE PUMP CELLAR under the tank bund's manifold. The tanks' product is pumped out from here, and here their samples are drawn and kept, day after day. Two
 * transfer pumps on their plinths on the left, their lines up through the deck; the valve manifold across the back wall; the sample cooler and the rack of
 * dated samples on the right.
 */
function pumpCellar(w) {
  const h = start(w, 'site-3', 'host-pump-cellar'), { F, room } = h, zb = room.z0 + 0.42, top = room.top - 0.02;
  pipe(F, 'pipeGreen', [[room.x0 + 0.1, 1.1, zb], [room.x1 - 0.1, 1.1, zb]], 0.16, { seg: 18, ends: true });
  for (const [i, x] of [-4.4, -1.5, 1.5, 4.4].entries()) { pipe(F, i % 2 ? 'pipeOchre' : 'pipeGreen', [[x, 1.1, zb], [x, top, zb]], 0.11, { seg: 16 }); F.tube('pipeGreen', [x, 1.0, zb], [x, 1.42, zb], 0.15, 16); flange(F, [x, 1.42, zb], UP, 0.11, { pair: true }); valve(F, [x, 2.1, zb], UP, 0.11, { up: [x < 0 ? -1 : 1, 0, 0], key: 'pipeGrey' }); flange(F, [x, 3.3, zb], UP, 0.11, { pair: true }); gauge(F, [x + 0.12, 2.75, zb + 0.06], [0, 0, 1], 0.1); }
  for (const x of [-5.2, -3, 0, 3, 5.2]) { F.box('concrete', 0.34, 0.8, 0.34, x, 0.4, zb); F.box('steel', 0.2, 0.13, 0.3, x, 0.86, zb, 0, 0, 0, 0); } h.solid(0, zb, (room.x1 - room.x0) / 2 - 0.1, 0.34);
  // Left: the pumps, suction from the header, discharge up and out through the deck.
  const L = room.x0 + 0.95;
  for (const z of [0.9, 4.6]) { const p = pumpSet(F, L, 0, z, PI / 2, 0.92, { body: 'paintRed' }), u = p.up, n = p.nose; pipe(F, 'pipeGrey', [u, [u[0], top, u[2]]], 0.1, { seg: 14 }); valve(F, [u[0], 2.2, u[2]], UP, 0.1, { up: [1, 0, 0] }); gauge(F, [u[0], 1.72, u[2] + 0.1], [1, 0, 0], 0.1); flange(F, [u[0], 3.4, u[2]], UP, 0.1, { pair: true }); pipe(F, 'pipeGreen', [n, [n[0], n[1], n[2] - 0.24], [room.x0 + 0.18, n[1], n[2] - 0.24], [room.x0 + 0.18, 0.4, n[2] - 0.24]], 0.12, { seg: 14, bend: 0.22 }); h.solid(L, z, 0.62, 1.3); }
  // Right: the sample cooler (a coil in a can), its valve over a drip tray; the rack of samples beside it, a bottle for each day.
  const R = room.x1 - 0.38;
  vessel(F, 'cladding', R - 0.05, 1.25, -0.7, 0.2, 0.72, { top: 0.4, bot: 0.4, seg: 22 }); pipe(F, 'stainless', [[R - 0.05, 2.02, -0.7], [R - 0.05, top, -0.7]], 0.028, { seg: 10 }); pipe(F, 'stainless', [[R - 0.05, 1.19, -0.7], [R - 0.05, 1.02, -0.7], [R - 0.22, 1.02, -0.7], [R - 0.22, 0.88, -0.7]], 0.014, { seg: 8, bend: 0.05 }); valve(F, [R - 0.12, 1.02, -0.7], [1, 0, 0], 0.014); F.box('stainless', 0.46, 0.05, 0.46, R - 0.14, 0.72, -0.7); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) F.box('frame', 0.035, 0.7, 0.035, R - 0.14 + a, 0.35, -0.7 + b, 0, 0, 0, 0); F.beam('frame', [R + 0.14, 1.6, -0.9], [R - 0.05, 1.6, -0.9], 0.04, 0.04); h.solid(R - 0.1, -0.7, 0.32, 0.32);
  for (const z of [0.45, 2.45, 4.45]) for (const q of [-0.22, 0.22]) F.box('frame', 0.045, 2.0, 0.045, R - 0.08 + q, 1.0, z, 0, 0, 0, 0);
  for (const y of [0.35, 0.86, 1.37, 1.88]) { F.box('galv', 0.5, 0.025, 4.05, R - 0.08, y, 2.45, 0, 0, 0, 0); F.box('galv', 0.012, 0.06, 4.05, R - 0.33, y + 0.03, 2.45, 0, 0, 0, 0); if (y > 1.8) continue; for (let i = 0; i < 12; i++) for (const q of [-0.1, 0.1]) { const z = 0.65 + i * 0.325; h.pane(new THREE.LatheGeometry([[0.0, 0], [0.055, 0], [0.055, 0.15], [0.022, 0.2], [0.022, 0.235]].map(([a, b]) => new THREE.Vector2(a, b)), 12), R - 0.08 + q, y + 0.013, z); F.cyl('fuel', 0.05, 0.05, 0.13, 10, R - 0.08 + q, y + 0.082, z, 0, 0, 0, 0); F.cyl('caseDark', 0.026, 0.026, 0.03, 8, R - 0.08 + q, y + 0.255, z, 0, 0, 0, 0); } }
  h.solid(R - 0.08, 2.45, 0.32, 2.1);
  return finish(h, { more: [[-3.6, 4.2], [3.6, 2.5]] });
}

/**
 * 4 INSIDE THE CRACKING REACTOR'S SKIRT. Over the room the vessel's bottom head; through it come the feed nozzles' lines, dropping on either side of the room
 * to their isolating valves and out through the skirt to the feed heater. The heater's thermocouple heads and the temperature recorder stand on the left;
 * the stock of refractory brick for relining on the right.
 */
function reactorSkirt(w) {
  const h = start(w, 'site-4', 'host-reactor-skirt'), { F, room } = h, cz = (room.z0 + room.z1) / 2;
  for (const s of [-1, 1]) for (const z of [-1.4, 1.6]) {
    const x = s * (room.x1 - 0.62), top = room.topAt(x, z);
    pipe(F, 'cladding', [[x, top + 0.02, z], [x, 2.75, z]], 0.2, { seg: 20, laps: 1.2 }); flange(F, [x, 2.75, z], [0, -1, 0], 0.17, { pair: true }); valve(F, [x, 2.05, z], UP, 0.13, { up: [-s, 0, 0], key: 'pipeGrey' }); pipe(F, 'pipeBare', [[x, 1.7, z], [x, 0.62, z], [x, 0.62, z - 0.75]], 0.14, { seg: 16, bend: 0.3, ends: true }); F.box('concrete', 0.5, 0.32, 0.5, x, 0.16, z); F.box('steel', 0.18, 0.2, 0.18, x, 0.41, z); pipe(F, 'pipeOchre', [[x - s * 0.12, 2.45, z], [x - s * 0.36, 2.45, z], [x - s * 0.36, 3.6, z], [x + s * 0.28, 3.6, z]], 0.03, { seg: 8, bend: 0.1 }); h.round(x, z, 0.34); h.solid(x, z - 0.5, 0.24, 0.5);
  }
  // The steam ring round the walls that purges them, lagged, on its brackets.
  const yr = 3.65, a = room.x0 + 0.26, b = room.x1 - 0.26; pipe(F, 'insul', [[a, yr, room.z1 - 0.4], [a, yr, room.z0 + 0.3], [b, yr, room.z0 + 0.3], [b, yr, room.z1 - 0.4]], 0.075, { seg: 12, bend: 0.3, laps: 1.4 }); for (let z = room.z0 + 1.2; z < room.z1; z += 2) for (const s of [-1, 1]) F.beam('steel', [s * 5.92, yr - 0.13, z], [s * 5.5, yr - 0.13, z], 0.05, 0.05);
  // Overhead, under the head: the ring main, a nozzle to it every sixth of the way round, and the manway in the middle.
  F.ring('cladding', 2.9, 0.15, 0, 5.6, cz, PI / 2, 0, 60, 14); for (let i = 0; i < 8; i++) { const [p, q] = out((i + 0.5) / 8 * TAU, 2.9), t = room.topAt(p, cz + q); pipe(F, 'cladding', [[p, 5.62, cz + q], [p, t + 0.05, cz + q]], 0.09, { seg: 12 }); flange(F, [p, 5.98, cz + q], UP, 0.09, { pair: true }); F.tube('steel', [p * 1.08, 5.55, cz + q * 1.08], [p * 1.35, room.topAt(p * 1.35, cz + q * 1.35), cz + q * 1.35], 0.02, 5); }
  F.tube('cladding', [0, 6.35, cz], [0, room.topAt(0, cz) + 0.05, cz], 0.55, 30); flange(F, [0, 6.35, cz], [0, -1, 0], 0.42, { pair: true }); pipe(F, 'cladding', [[2.8, 5.6, cz + 0.6], [room.x1 - 0.2, 5.6, cz + 0.6]], 0.15, { seg: 16, laps: 1.2 });
  // Left: thermocouple heads on a frame, one for each point up the riser, their leads to the recorder in its cabinet.
  const L = room.x0 + 0.34;
  F.box('pipeGrey', 0.05, 1.7, 2.6, L, 1.3, 3.75); for (const z of [2.45, 5.05]) F.box('galv', 0.06, 2.3, 0.06, L - 0.06, 1.15, z); for (let i = 0; i < 12; i++) { const z = 2.8 + (i % 4) * 0.63, y = 0.95 + Math.floor(i / 4) * 0.48; F.turned(L + 0.09, y, z, 0, 0, -PI / 2, () => shell(F, 'stainless', [[0.03, -0.06], [0.055, -0.04], [0.055, 0.03], [0.065, 0.035], [0.065, 0.06], [0, 0.065]], 0, 0, 0, 16)); pipe(F, 'rubber', [[L + 0.08, y + 0.05, z], [L + 0.08, 2.2 + (i % 4) * 0.02, z], [L + 0.08, 2.2 + (i % 4) * 0.02, 5.3]], 0.008, { seg: 5, bend: 0.06 }); }
  F.box('galv', 0.1, 0.08, 3.4, L + 0.06, 2.27, 4.2); cabinet(F, L + 0.24, 5.75, PI / 2, 0.86, 2.0, 0.6, 'pipeGrey', { glass: true, lights: 4 }); F.at(L + 0.24, 0, 5.75, PI / 2, () => { F.box('paper', 0.5, 0.5, 0.008, 0, 1.4, 0.33, 0, 0, 0, 0); for (let i = 0; i < 9; i++) F.tube('paintRed', [-0.22 + i * 0.05, 1.22 + 0.3 * (1 - Math.exp(-i * 0.35)), 0.336], [-0.17 + i * 0.05, 1.22 + 0.3 * (1 - Math.exp(-(i + 1) * 0.35)), 0.336], 0.004, 4); }); h.solid(L + 0.06, 3.75, 0.22, 1.4); h.solid(L + 0.24, 5.75, 0.36, 0.48);
  // Right: refractory brick on pallets, some of it broken out; a tub of castable, a trowel in it.
  const R = room.x1 - 0.72; for (const [z, tall] of [[3.4, 7], [4.75, 5]]) { pallet(F, R, z, 1.15, 1.1); const cut = tall === 5 ? 9 : 99; let n = 0; for (let y = 0; y < tall; y++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if (y === tall - 1 && n++ >= cut) continue; F.box('insul', 0.235, 0.072, 0.25, R - 0.4 + i * 0.262 + (y % 2) * 0.02, 0.175 + y * 0.0755, z - 0.385 + j * 0.257, 0, (F.r() - 0.5) * 0.05, 0, 0.006); } h.solid(R, z, 0.62, 0.58); }
  shell(F, 'darkSteel', [[0, 0.02], [0.3, 0], [0.4, 0.42], [0.42, 0.42], [0.42, 0.44], [0.385, 0.43], [0.36, 0.3]], R, 0, 6.1, 26); F.heap('concrete', 0.36, 0.36, 0.08, R, 0.3, 6.1, { rings: 6, seg: 18 }); F.tube('timber', [R + 0.05, 0.4, 6.05], [R + 0.3, 0.78, 5.95], 0.016, 7); h.round(R, 6.1, 0.46);
  return finish(h, { y: 3.8, more: [[-4.0, 4.0, 3.6], [4.0, 4.0, 3.6]] });
}

/**
 * 5 UNDER THE REACTOR TRAIN'S TABLE. The three reactors stand on the table over the room, the product of one going on to the next. Each one's bottom outlet
 * comes down through the table behind the plate, to a valve and a sample point; a chain hoist on a runway beam to lift the valves out; the dosing skid on the
 * left; the sample bombs from each step racked on the right.
 */
function reactorTable(w) {
  const h = start(w, 'site-5', 'host-reactor-table'), { F, room } = h, zb = room.z0 + 0.5, top = room.top + 0.46;
  for (const x of [-6.4, 0, 6.4]) {
    shell(F, 'cladding', [[0.24, 0], [0.24, 0.9], [0.48, 1.5]], x, top - 1.5, zb, 28); flange(F, [x, top - 1.5, zb], [0, -1, 0], 0.22, { pair: true }); pipe(F, 'cladding', [[x, top - 1.66, zb], [x, 2.35, zb]], 0.2, { seg: 20, laps: 0.9 }); flange(F, [x, 2.38, zb], [0, -1, 0], 0.18, { pair: true }); valve(F, [x, 1.72, zb], UP, 0.17, { up: [1, 0, 0], key: 'pipeGrey' });
    pipe(F, 'pipeGrey', [[x, 1.2, zb], [x, 0.45, zb], [x + 1.6, 0.45, zb], [x + 1.6, 0.45, zb - 0.45]], 0.15, { seg: 16, bend: 0.34 }); F.box('concrete', 0.4, 0.28, 0.4, x, 0.14, zb); F.box('concrete', 0.3, 0.28, 0.4, x + 1.1, 0.14, zb); pipe(F, 'stainless', [[x + 0.1, 1.05, zb], [x + 0.45, 1.05, zb], [x + 0.45, 0.9, zb]], 0.014, { seg: 7, bend: 0.05 }); valve(F, [x + 0.3, 1.05, zb], [1, 0, 0], 0.014); F.box('stainless', 0.34, 0.04, 0.3, x + 0.45, 0.66, zb); F.at(x + 0.45, 0, zb, PI / 2, () => bomb(F, 0, 0.73, 0)); gauge(F, [x - 0.14, 2.55, zb + 0.16], [0, 0, 1], 0.12); pipe(F, 'pipeOchre', [[x - 0.2, 2.8, zb], [x - 0.5, 2.8, zb], [x - 0.5, top, zb]], 0.035, { seg: 8, bend: 0.1 });
  }
  h.solid(0, zb, 8.2, 0.42);
  // The runway beam along the room under the table, the chain hoist parked on it at the west end, a valve body slung from it.
  const yb = room.top + 0.14, zh = zb + 1.25; hsec(F, 'rail', [room.x0 + 0.1, yb, zh], [room.x1 - 0.1, yb, zh], 0.32, 0.2); for (const x of [-8.4, -3, 3, 8.4]) F.box('steel', 0.2, 0.18, 0.26, x, yb + 0.23, zh);
  for (const s of [-1, 1]) for (const q of [-0.12, 0.12]) F.turned(-6.4 + q, yb - 0.1, zh + s * 0.05, PI / 2, 0, 0, () => F.cyl('darkSteel', 0.055, 0.055, 0.05, 14, 0, 0, 0)); F.box('rail', 0.42, 0.34, 0.3, -6.4, yb - 0.42, zh, 0, 0, 0, 0.03); for (const s of [-1, 1]) F.box('darkSteel', 0.36, 0.24, 0.02, -6.4, yb - 0.2, zh + s * 0.11, 0, 0, 0, 0); for (const q of [-0.05, 0.05]) for (let k = 0; k < 26; k++) F.turned(-6.4 + q, yb - 0.62 - k * 0.05, zh, 0, k % 2 ? PI / 2 : 0, 0, () => F.ring('steel', 0.022, 0.005, 0, 0, 0, 0, 0, 8, 4)); F.box('rail', 0.16, 0.18, 0.1, -6.4, yb - 1.98, zh); F.ring('steel', 0.055, 0.016, -6.4, yb - 2.14, zh, 0, 0, 14, 6);
  // Left: the dosing skid: two tanks, their level glasses, a metering pump each.
  const L = room.x0 + 1.0; F.box('chequer', 1.7, 0.05, 2.9, L, 0.14, 2.6); for (const q of [-0.8, 0.8]) F.box('rail', 0.1, 0.14, 2.9, L + q, 0.07, 2.6); for (const z of [1.8, 3.4]) {
    vessel(F, 'stainless', L - 0.25, 0.42, z, 0.44, 1.15, { top: 0.35, bot: 0.35, seg: 28 }); for (const t of [0.5, 2.6, 4.7]) { const [p, q] = out(t, 0.36); F.tube('steel', [L - 0.25 + p, 0.16, z + q], [L - 0.25 + p, 0.62, z + q], 0.025, 8); } F.cyl('stainless', 0.12, 0.12, 0.05, 18, L - 0.25, 1.75, z); F.at(L - 0.25, 1.78, z, 0, () => { F.cyl('motorGreen', 0.1, 0.1, 0.3, 16, 0, 0.2, 0); F.cyl('steel', 0.13, 0.13, 0.04, 16, 0, 0.03, 0); });
    F.box('pumpBlue', 0.34, 0.24, 0.24, L + 0.5, 0.29, z, 0, 0, 0, 0.02); F.tube('motorGreen', [L + 0.5, 0.41, z], [L + 0.5, 0.68, z], 0.085, 16); pipe(F, 'stainless', [[L + 0.18, 0.62, z], [L + 0.34, 0.62, z], [L + 0.34, 0.3, z]], 0.018, { seg: 8, bend: 0.06 }); pipe(F, 'stainless', [[L + 0.62, 0.34, z + 0.1], [L + 0.62, 2.0, z + 0.1], [L - 0.7, 2.0, z + 0.1], [L - 0.7, 2.0, zb]], 0.018, { seg: 8, bend: 0.12 }); h.pane(new THREE.CylinderGeometry(0.014, 0.014, 0.8, 10), L + 0.21, 1.0, z - 0.1); for (const y of [0.6, 1.4]) F.box('brass', 0.05, 0.04, 0.04, L + 0.2, y, z - 0.1);
  } h.solid(L, 2.6, 0.9, 1.5);
  // Right: three racks of sample bombs, one for each reactor's outlet, side by side.
  const R = room.x1 - 0.32; for (let j = 0; j < 3; j++) { const z = 1.0 + j * 1.6; for (const e of [-0.66, 0.66]) for (const q of [-0.2, 0.2]) F.box('frame', 0.045, 1.7, 0.045, R - 0.05 + q, 0.85, z + e, 0, 0, 0, 0); for (const y of [0.3, 0.75, 1.2, 1.65]) { F.box('galv', 0.46, 0.022, 1.36, R - 0.05, y, z, 0, 0, 0, 0); if (y < 1.6) for (let i = 0; i < 6; i++) F.at(R - 0.05, 0, z - 0.52 + i * 0.208, PI / 2, () => bomb(F, 0, y + 0.06, 0)); } F.box(['pipeOchre', 'pipeGreen', 'pipeBlue'][j], 0.03, 0.12, 1.3, R - 0.29, 1.74, z); } h.solid(R - 0.05, 2.6, 0.32, 2.35);
  return finish(h, { y: 3.8, more: [[-6.4, 3.0, 3.6], [6.4, 3.0, 3.6]] });
}

/**
 * 6 THE CATALYST BUNKER. The catalyst for the reactors is kept here, out of the weather and the storm: new in sealed drums on pallets along the right, spent
 * in open drums on the left, grey and broken; the loading hopper comes down through the roof in the back-left corner with a drum under its slide gate; a
 * sieve on a stand where fines are screened out.
 */
function catalystBunker(w) {
  const h = start(w, 'site-6', 'host-catalyst-bunker'), { F, room } = h, hx = room.x0 + 1.35, hz = room.z0 + 1.25, top = room.topAt(hx, hz);
  // The hopper, its cone stiffened, a vibrator on its side; the slide gate; a drum on the scale under it.
  shell(F, 'steel', [[0.16, 1.92], [0.92, 3.2], [0.92, top]], hx, 0, hz, 32); band(F, 'steel', hx, 3.17, hz, 0.92, 0.09, 0.07, 32); band(F, 'steel', hx, 2.55, hz, 0.535, 0.05, 0.05, 28); flange(F, [hx, 1.92, hz], [0, -1, 0], 0.16, { pair: true }); F.box('darkSteel', 0.5, 0.07, 0.62, hx, 1.78, hz + 0.06); F.box('stainless', 0.32, 0.02, 0.5, hx, 1.79, hz + 0.42); F.tube('steel', [hx - 0.12, 1.79, hz + 0.68], [hx + 0.12, 1.79, hz + 0.68], 0.014, 7); F.tube('rubber', [hx, 1.74, hz], [hx, 1.1, hz], 0.13, 20, 0.15); motor(F, hx + 0.62, 2.7, hz + 0.3, 0.09, 0.28);
  for (const a of [-0.98, 0.98]) for (const b of [-0.72, 0.72]) { hsec(F, 'frame', [hx + a, 0.03, hz + b], [hx + a, top, hz + b], 0.12, 0.12); F.box('steel', 0.24, 0.03, 0.24, hx + a, 0.015, hz + b, 0, 0, 0, 0); } for (const b of [-0.72, 0.72]) F.beam('frame', [hx - 0.98, 3.1, hz + b], [hx + 0.98, 3.1, hz + b], 0.1, 0.14); F.beam('frame', [hx - 0.98, 0.3, hz - 0.72], [hx + 0.98, 2.9, hz - 0.72], 0.05, 0.05);
  F.box('pumpBlue', 0.9, 0.1, 0.9, hx, 0.05, hz); F.box('chequer', 0.84, 0.02, 0.84, hx, 0.11, hz, 0, 0, 0, 0); F.tube('steel', [hx + 0.42, 0.1, hz + 0.4], [hx + 0.42, 1.2, hz + 0.4], 0.025, 8); F.turned(hx + 0.42, 1.3, hz + 0.4, PI / 2, 0, 0, () => { F.cyl('pumpBlue', 0.17, 0.17, 0.07, 26, 0, 0, 0); F.cyl('paint', 0.15, 0.15, 0.01, 26, 0, 0.038, 0); }); F.box('caseDark', 0.008, 0.11, 0.004, hx + 0.44, 1.33, hz + 0.445, 0, 0, -0.5, 0); drum(F, hx, 0.12, hz, 'pipeBlue', { open: 'catalyst' }); h.solid(hx, hz, 1.08, 0.95);
  // Left, toward the door: spent catalyst in open drums, two rows, a shovel stood in one.
  const L = room.x0 + 0.42; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) drum(F, L + j * 0.66, 0, 1.6 + i * 0.68, (i + j) % 3 ? 'pipeBare' : 'rusted', { open: 'catalyst' }); F.tube('timber', [L + 0.62, 0.75, 1.62], [L + 0.86, 1.75, 1.9], 0.017, 8); h.solid(L + 0.33, 2.62, 0.68, 1.4);
  // Behind the plate: the sieve on its springs, its motor, the chutes for what stays on it and what falls through.
  const sx = 1.4, sz = room.z0 + 0.39; for (const a of [-0.55, 0.55]) for (const b of [-0.28, 0.28]) { F.box('frame', 0.07, 0.72, 0.07, sx + a, 0.36, sz + b); for (let k = 0; k < 5; k++) F.ring('steel', 0.035, 0.007, sx + a, 0.76 + k * 0.022, sz + b, PI / 2, 0, 12, 5); } F.box('frame', 1.18, 0.06, 0.64, sx, 0.9, sz); shell(F, 'stainless', [[0.33, 0], [0.33, 0.12], [0.35, 0.125], [0.35, 0.145], [0.33, 0.15], [0.33, 0.3], [0.35, 0.305], [0.32, 0.31], [0.32, 0.2]], sx, 0.94, sz, 36); F.cyl('galv', 0.32, 0.32, 0.012, 32, sx, 1.14, sz); F.heap('catalyst', 0.28, 0.26, 0.05, sx, 1.145, sz, { rings: 5, seg: 18 }); F.cyl('motorGreen', 0.12, 0.12, 0.26, 16, sx, 0.72, sz); F.beam('stainless', [sx + 0.34, 1.02, sz], [sx + 0.78, 0.78, sz], 0.14, 0.06); drum(F, sx + 1.02, 0, sz + 0.02, 'pipeGrey', { open: 'catalyst' }); h.solid(sx + 0.3, sz, 1.05, 0.36);
  // Right: new catalyst, sealed drums on pallets, four to each; the middle pallet stacked two high.
  const R = room.x1 - 0.62; for (let p = 0; p < 3; p++) { const z = -0.1 + p * 1.36; for (const y of p === 1 ? [0, 1.03] : [0]) { pallet(F, R, z, 1.24, 1.24, y); for (const a of [-0.3, 0.3]) for (const b of [-0.3, 0.3]) drum(F, R + a, y + 0.136, z + b, 'pipeBlue'); for (const q of [0.4, 0.72]) for (const b of [-0.605, 0.605]) F.box('caseDark', 0.62, 0.016, 0.004, R, y + 0.136 + q, z + b, 0, 0, 0, 0); } } h.solid(R, 1.26, 0.66, 2.05);
  // A big bag in its frame near the door, half emptied, the spout tied.
  const bz = 5.5; for (const a of [-0.56, 0.56]) for (const b of [-0.56, 0.56]) { F.box('rail', 0.08, 2.3, 0.08, R + a, 1.15, bz + b); F.box('steel', 0.18, 0.02, 0.18, R + a, 0.01, bz + b, 0, 0, 0, 0); F.tube('paper', [R + a, 2.3, bz + b], [R + a * 0.78, 1.95, bz + b * 0.78], 0.02, 6); } for (const s of [-0.56, 0.56]) { F.box('rail', 1.2, 0.08, 0.08, R, 2.3, bz + s); F.box('rail', 0.08, 0.08, 1.2, R + s, 2.3, bz); } { const sq = (s, y, k) => Array.from({ length: 24 }, (_, i) => { const t = i / 24 * TAU, c = Math.cos(t), n = Math.sin(t), q = 1 / Math.pow(Math.abs(c) ** k + Math.abs(n) ** k, 1 / k); return [R + c * q * s, y + Math.sin(i * 2.7) * 0.012, bz + n * q * s]; }); F.loft('sack', [sq(0.1, 0.82, 2), sq(0.12, 1.0, 2), sq(0.36, 1.08, 3), sq(0.5, 1.22, 5), sq(0.485, 1.5, 6), sq(0.46, 1.72, 6), sq(0.475, 1.95, 7)], { close: true, capB: true }); } F.ring('timber', 0.11, 0.012, R, 0.98, bz, PI / 2, 0, 16, 5); h.solid(R, bz, 0.66, 0.66);
  return finish(h, { more: [[-4.0, 4.6], [4.0, 4.6]] });
}

/** Builder per site id. */
export const HOST_BUILDERS = {
  'site-1': analyserBunker,
  'site-2': controlRoom,
  'site-3': pumpCellar,
  'site-4': reactorSkirt,
  'site-5': reactorTable,
  'site-6': catalystBunker
};
