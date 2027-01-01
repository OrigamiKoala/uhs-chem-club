/**
 * kettle/bay-parts.js — What every bay of the works is put together from: the bench and its cased instrument, the host's own frame and lamps, tanks,
 * vessels, racks, bottles. The fourteen hosts are in `stations.js`, `chemists.js` and `ion-rooms.js`.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildBayBench } from '../bench-bay.js';
import { HOST_PLAN, hostExtent } from './host-plan.js';
import { ROOMS } from './works-plan.js';
import { kitFor } from './kit.js';
import { gearFor, TINT } from './gear.js';
import { labware } from '../labware.js';

const H = Math.PI / 2;

/* ----------------------------------------------------------------- the bench */

/** What stands beside the case, by the bench's subject, about its own middle. */
const STANDS = {
  heap(L, M) {                                // three little heaps of ore on a tile
    L.slab(M.firebrick, 1.0, 0.035, 0.36, 0, 0.0175, 0, 0.007); [M.ore, M.oreB, M.lime].forEach((of, i) => { L.lathe(of, [[0.115, 0.034], [0.1, 0.05], [0.062, 0.1], [0.026, 0.135], [0, 0.142]], (i - 1) * 0.3, 0, 0, { n: 11 }); for (let j = 0; j < 9; j++) { const a = j * 2.4 + i, d = 0.09 + (j % 4) * 0.014, g = new THREE.IcosahedronGeometry(0.012 + (j % 3) * 0.006, 0); g.setIndex([...Array(g.attributes.position.count).keys()]); L.add(of, g, (i - 1) * 0.3 + Math.cos(a) * d, 0.042 + (j % 2) * 0.012, Math.sin(a) * d, j, a, 0); } });
  },
  samples(L, M) {                             // three samples in their basins on a tile, a scoop
    L.slab(M.firebrick, 0.86, 0.03, 0.34, 0, 0.015, 0, 0.006); [M.rust, M.black, M.white].forEach((of, i) => L.at((i - 1) * 0.27, 0.03, -0.02, () => L.basin(0.105, { of, level: 0.8 })));
    L.at(0.1, 0.033, 0.13, { ry: 0.3 }, () => { L.rod(M.nickel, [-0.12, 0.006, 0], [0.03, 0.006, 0], 0.004); L.slab(M.nickel, 0.06, 0.003, 0.03, 0.055, 0.006, 0, 0.001); });
  },
  cards(L, M) { for (let i = 0; i < 4; i++) L.lathe(i % 2 ? M.china : M.paintYellow, L.soft([[0, 0], [0.12, 0], [0.12, 0.028], [0, 0.028]], 0.006), -0.12 + (i % 2) * 0.3, (i >> 1) * 0.029, 0, { n: 26 }); },
  pot(L, M) {                                 // a lidded iron pot on a small balance
    L.slab(M.caseDark, 0.6, 0.07, 0.4, 0, 0.045, 0, 0.012); for (const a of [-1, 1]) for (const b of [-1, 1]) L.lathe(M.rubber, [[0, 0], [0.02, 0], [0.02, 0.012]], a * 0.25, 0, b * 0.15, { n: 10 }); L.at(0.19, 0.045, 0.2, () => L.dial(0.032)); L.lathe(M.steelBright, L.soft([[0.05, 0.08], [0.05, 0.095], [0.19, 0.095], [0.19, 0.107], [0, 0.107]], 0.004), 0, 0, 0, { n: 26 });
    L.lathe(M.darkIron, L.soft([[0, 0.108], [0.135, 0.108], [0.165, 0.14], [0.17, 0.33], [0.182, 0.34], [0.182, 0.352], [0.16, 0.354]], 0.014), 0, 0, 0, { n: 28 }); L.lathe(M.darkIron, L.soft([[0.176, 0.354], [0.176, 0.368], [0.06, 0.392], [0.018, 0.394], [0.014, 0.41], [0.03, 0.424], [0.022, 0.438], [0, 0.44]], 0.008), 0, 0, 0, { n: 28 });
    for (const q of [-1, 1]) L.bent(M.darkIron, [[q * 0.165, 0.3, -0.045], [q * 0.205, 0.295, -0.04], [q * 0.212, 0.293, 0], [q * 0.205, 0.295, 0.04], [q * 0.165, 0.3, 0.045]], 0.009, 7, 14);
  },
  reagents(L, M) {                            // bottles off the shelf, a beaker, tubes in their rack
    L.at(-0.17, 0, -0.04, () => L.bottle({ h: 0.34, of: M.blue, full: 0.8 })); L.at(0.17, 0, -0.06, () => L.bottle({ h: 0.3, kind: 'amber' })); L.at(0.0, 0, 0.08, () => L.open('beaker', 0.17, { of: M.pale, level: 0.4 })); L.at(0.27, 0, 0.1, () => L.tubeRack(4, [{ of: M.blue, level: 0.4 }, {}, { of: M.rust, level: 0.25, powder: true }, {}]));
  },
  board(L, M) { L.slab(M.caseDark, 0.7, 0.4, 0.03, 0, 0.21, -0.06, 0.006, [-0.3, 0, 0]); for (let i = 0; i < 6; i++) L.slab(i % 2 ? M.sheet : M.paper, 0.17, 0.1, 0.004, -0.21 + (i % 3) * 0.21, 0.16 + (i > 2) * 0.13, -0.022 - (i > 2) * 0.039, 0.001, [-0.3, 0, 0]); },
  ionic(L, M) {                               // a beaker between two electrodes
    L.at(0, 0, 0, () => L.open('beaker', 0.27, { of: M.water, level: 0.6 })); for (const q of [-1, 1]) { L.slab(M.black, 0.018, 0.27, 0.05, q * 0.05, 0.185, 0, 0.004); L.slab(M.brass, 0.03, 0.03, 0.03, q * 0.05, 0.325, 0, 0.005); L.lathe(M.brass, L.soft([[0, 0], [0.011, 0], [0.011, 0.012], [0, 0.014]], 0.002), q * 0.05, 0.34, 0, { n: 12 }); L.bent(q < 0 ? M.gum : M.rubber, [[q * 0.05, 0.352, 0], [q * 0.1, 0.4, 0], [q * 0.19, 0.24, 0.03], [q * 0.22, 0.006, 0.05], [q * 0.3, 0.005, 0.02]], 0.004, 6, 30); } L.board(0.2, 0.012, 0.024, 0, 0.3, 0, { grain: 'x' });
  },
  filter(L, M) {                              // a solid on its paper over a flask, and what it is washed with
    L.at(-0.06, 0, -0.06, () => { L.stand(0.5); L.ringArm(0.27, 0.1, 0.04); L.at(0, 0.215, 0.1, () => L.funnel(0.052, { paper: true, cake: M.blueSalt })); L.at(0, 0.021, 0.1, () => L.open('conical', 0.17, { of: M.pale, level: 0.35 })); }); L.at(0.2, 0, 0.04, () => L.washBottle(0.27)); L.at(-0.27, 0, 0.06, () => L.basin(0.07, { of: M.blueSalt }));
  },
  burette(L, M) { L.at(0, 0, -0.07, () => { L.stand(0.76); L.clamp(0.52, 0.1, 0.0085); L.at(0, 0.19, 0.1, () => L.burette(0.56, { of: M.pale })); L.at(0, 0.022, 0.1, () => L.open('conical', 0.16, { of: M.water, level: 0.35 })); }); },
  flames(L, M) {                              // a burner, three salts in their dishes, the wire they are held in the flame on
    L.at(-0.2, 0, -0.03, () => L.bunsen({ h: 0.19 })); [M.white, M.blueSalt, M.yellow].forEach((of, i) => L.at(0.02 + i * 0.15, 0, -0.06 + (i % 2) * 0.05, () => L.basin(0.062, { of, level: 0.7 })));
    L.rod(M.glass, [-0.02, 0.006, 0.13], [0.16, 0.006, 0.16], 0.0045, 9); L.rod(M.nickel, [0.16, 0.006, 0.16], [0.24, 0.006, 0.173], 0.0009, 5); L.ring(M.nickel, 0.004, 0.0008, 0.244, 0.006, 0.174, [H, 0, 0], Math.PI * 2, 10);
  },
  metals(L, M) {                              // a metal kept under oil, the tongs it is lifted with, a crucible
    L.at(-0.16, 0, -0.03, () => { L.bottle({ h: 0.26, r: 0.07, of: M.straw, full: 0.8, wideMouth: true, tag: false }); [[0, 0.03, 0], [0.024, 0.055, 0.012], [-0.022, 0.06, -0.01]].forEach(([x, y, z], i) => L.slab(M.nickel, 0.042, 0.03, 0.034, x, y, z, 0.006, [i * 0.4, i, i * 0.3])); });
    L.at(0.08, 0, -0.04, () => { L.slab(M.bisque, 0.17, 0.03, 0.17, 0, 0.015, 0, 0.005); L.at(0, 0.03, 0, () => L.crucible(0.09, { of: M.white })); }); L.at(0.14, 0.004, 0.13, { ry: 0.25, s: 1.3 }, () => L.tongs());
  },
  gases(L, M) {                               // a stoppered flask of a heavy gas, and two bottles that are kept apart
    L.at(-0.15, 0, -0.02, () => { L.ring(M.cork, 0.05, 0.013, 0, 0.013, 0); L.at(0, 0.014, 0, () => L.open('round', 0.25, { of: M.gasGreen, level: 0.96, stopper: true, marks: false })); }); L.at(0.1, 0, -0.05, () => L.bottle({ h: 0.27, kind: 'amber' })); L.at(0.26, 0, 0.02, () => L.bottle({ h: 0.23, kind: 'white' }));
  },
  tests(L, M) { L.at(0, 0, 0, { s: 1.4 }, () => L.tubeRack(5, [{}, { of: M.water, level: 0.3 }, {}, { of: M.straw, level: 0.3 }, {}])); L.at(0.26, 0, 0.02, () => L.bunsen({ h: 0.17 })); }
};

/** The bench: the shared bay bench in the host's skin, dressed in the works' cast iron, its cased instrument for `kind`. */
export function buildKtBench(ctx, { kind = 'heap', plate = 'KET-01', skin = 'shelf' } = {}) {
  const M = ctx.M;
  const mesh = (geo, mat, x, y, z, rot = null) => {
    const m = new THREE.Mesh(ctx.own(geo), mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    return m;
  };
  return buildBayBench(ctx, {
    skin, plate,
    // The same dress the foundry room gave the table: cast-iron plate, blackened rims, firebrick trays.
    mats: { top: M.castIron, dark: M.darkIron, tray: M.firebrick },
    tagStyle: { fg: '#1e1a14', bg: '#d8c9a2' },
    dormant(dormant, { height }) {
      const L = labware({ mats: { ...M, ...ctx.lab }, wood: M.joinery, detail: 0.8, emit: (geo, mat, cast) => { const m = mesh(geo, mat, 0, 0, 0); m.castShadow = m.receiveShadow = ctx.t4 && cast; dormant.add(m); } });
      L.cased(-0.35, height, -0.2);
      L.at(0.62, height + 0.045, 0.12, () => (STANDS[kind] || STANDS.tests)(L, { ...M, ...ctx.lab }));
    }
  });
}

/* --------------------------------------------------------------- start and finish */

/** A host's lamps: bright enough to read the room and crew clearly at zero extra light cost. */
const BAY_LAMP = { intensity: 28, distance: 22 };
/** Rooms added beside others: a lamp reaches across its own room and no further. Sixteen is the most lamps that may reach one spot (`verify:shaders`). The pickling room has five lamps of its own, so the one over its bench lights the bench. */
const LAMP_REACH = { filter: 13, laboratory: 11, pickling: 9, flame: 10, analysis: 10, gas: 10, metals: 10 };

export function start(w, siteId, name) {
  const k = kitFor(w);
  const G = gearFor(w, k);
  const plan = HOST_PLAN[siteId];
  const g = new THREE.Group();
  g.name = name;
  const bench = buildKtBench(w.ctx, { kind: plan.kind, plate: plan.plate, skin: plan.skin });
  g.add(bench.group);
  const [x0, x1, z0, z1] = hostExtent(plan);
  const spec = ROOMS.find(r => r.id === plan.room);
  const room = { x0, x1, z0, z1, top: spec.top - spec.floor.y0 };
  const colliders = [{ lx: 0, lz: 0, hw: 2.4, hd: 0.65 }];
  const lamp = { ...BAY_LAMP, distance: LAMP_REACH[plan.room] ?? BAY_LAMP.distance };
  /** Hang a lamp from the room's roof at (x, z), `y` over the floor. */
  const hang = (x, z, y = Math.min(3.6, room.top - 0.9), opts = lamp) => k.pendant(g, x, y, z, room.top, opts);
  /** A body's footprint for the walk: a box by its centre and half sizes. */
  const solid = (lx, lz, hw, hd) => colliders.push({ lx, lz, hw, hd });
  const round = (lx, lz, r) => colliders.push({ lx, lz, r });
  const glassware = detail => labware({ mats: { ...w.M, ...w.lab }, wood: w.M.joinery, detail, emit: (geo, mat, cast) => { const m = G.mesh(g, geo, mat, 0, 0, 0, cast); if (geo.boundingSphere === null) geo.computeBoundingSphere(); if (geo.boundingSphere.radius < 0.62) m.userData.near = true; } });
  // `F` turns the same pieces in fewer faces, for what stands on shelves by the hundred.
  const L = glassware(0.75), F = glassware(0.45);
  return { k, G, L, F, M: w.M, S: w.lab, g, bench, colliders, room, hang, solid, round };
}

/** What a host has that is seen through (glass, liquids, stains), all of one kind drawn at once: no other pass may merge it. */
function pourGlass(h) {
  const { g, M, G } = h, kinds = new Map(), at = new THREE.Matrix4();
  g.updateMatrixWorld(true); at.copy(g.matrixWorld).invert();
  g.traverse(o => {
    if (!o.isMesh || !o.material.transparent || o.material === M.mesh) return;
    for (let n = o; n !== g; n = n.parent) if (n.userData.bench) return;
    if (!kinds.has(o.material)) kinds.set(o.material, []);
    kinds.get(o.material).push(o);
  });
  for (const [mat, list] of kinds) {
    if (list.length < 2) continue;
    const geos = list.map(o => {
      const q = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(at, o.matrixWorld));
      for (const name of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(name)) q.deleteAttribute(name);
      return q.index ? q : q.setIndex([...Array(q.attributes.position.count).keys()]);
    });
    for (const o of list) o.parent.remove(o);
    G.mesh(g, mergeGeometries(geos, false), mat, 0, 0, 0, false);
    for (const q of geos) q.dispose();
  }
}

/** The lamp over the plate, and the host handed back. */
export const finish = (h) => {
  pourGlass(h);
  h.hang(0, -0.3, Math.min(3.5, h.room.top - 0.8));
  return { group: h.g, bench: h.bench, benchLocal: [0, 0, 0], colliders: h.colliders };
};

/* ------------------------------------------------------------------------ shared pieces */

/** An open tank standing on the floor: four walls under a rolled rim, stiffened down their length, and the liquid lying level in it. */
export function tank(h, x0, x1, z0, z1, { rim = 1.05, wall = 0.25, mat, liquid, level = 0.8 } = {}) {
  const { k, G, g, M } = h;
  const L = x1 - x0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, lined = mat === M.concrete;
  k.box(g, [L, rim, wall], mat, [xc, rim / 2, z0 + wall / 2]);
  k.box(g, [L, rim, wall], mat, [xc, rim / 2, z1 - wall / 2]);
  for (const x of [x0 + wall / 2, x1 - wall / 2]) k.box(g, [wall, rim, z1 - z0 - wall * 2], mat, [x, rim / 2, zc]);
  k.box(g, [L - wall * 2, 0.06, z1 - z0 - wall * 2], liquid, [xc, level, zc], null, false);
  // The rim: a steel angle on a concrete tank, a rolled channel on a steel one; the front face braced every metre and a quarter.
  for (const z of [z0 + wall / 2, z1 - wall / 2]) k.box(g, [L + 0.04, 0.07, wall + 0.05], M.darkSteel, [xc, rim + 0.02, z]);
  for (const x of [x0 + wall / 2, x1 - wall / 2]) k.box(g, [wall + 0.05, 0.07, z1 - z0], M.darkSteel, [x, rim + 0.02, zc]);
  const n = Math.max(2, Math.round(L / 1.25));
  for (let i = 0; i <= n; i++) k.box(g, [lined ? 0.18 : 0.08, rim - 0.06, 0.07], lined ? M.concrete : M.darkSteel, [x0 + 0.1 + (L - 0.2) * (i / n), rim / 2 - 0.02, z1 + 0.035]);
  if (!lined) for (const y of [0.3, 0.68]) k.box(g, [L, 0.06, 0.05], M.darkSteel, [xc, y, z1 + 0.025], null, false);
  // The drain cock at its foot, and what it has let go down the front.
  G.run(g, [[x1 - 0.7, 0.22, z1], [x1 - 0.7, 0.22, z1 + 0.26]], 0.05, M.rusted);
  G.wheel(g, x1 - 0.7, 0.42, z1 + 0.16, 0.09, 'y');
  h.solid(xc, zc, L / 2, (z1 - z0) / 2);
}

/** A drum standing on its end. */
export const drum = (h, x, z, tint = TINT.bare, y = 0) => h.G.piece(h.g, 'drum', x, y, z, { tint, ry: x * 5 + z * 3 });

/** A riveted vessel on four legs: a shell between its flanged ends, a dished top with a manhole, a cone to its outlet, a gauge glass up its side. */
export function vessel(h, x, z, { r = 1.2, y0 = 1.0, body = 2.0, mat, legs = true, cone = 0.8 } = {}) {
  const { k, G, g, M } = h;
  const y1 = y0 + body, shell = mat === M.rusted ? M.rusted : M.shell;
  G.lathe(g, [[0.14, y0 - cone], [r, y0], [r, y1], [r * 0.96, y1 + 0.1], [r * 0.8, y1 + 0.22], [r * 0.5, y1 + 0.31], [r * 0.24, y1 + 0.34], [0.001, y1 + 0.35]], shell, x, 0, z);
  for (const y of [y0, y1]) { k.cyl(g, [r + 0.07, r + 0.07, 0.05, 28], M.darkSteel, [x, y, z], null, false); G.bolts(g, x, y + 0.02, z, r + 0.04, 20); }
  k.cyl(g, [r + 0.02, r + 0.02, 0.09, 28], M.darkSteel, [x, (y0 + y1) / 2, z], null, false);
  k.cyl(g, [0.26, 0.26, 0.14, 18], M.darkSteel, [x + r * 0.42, y1 + 0.33, z]);
  G.bolts(g, x + r * 0.42, y1 + 0.4, z, 0.2, 8);
  G.run(g, [[x - r * 0.35, y1 + 0.2, z], [x - r * 0.35, y1 + 0.75, z], [x - r - 0.25, y1 + 0.75, z], [x - r - 0.25, y1 + 0.2, z]], 0.055, M.rusted);
  k.strut(g, [x, y0 - cone + 0.02, z], [x, y0 - cone - 0.16, z], 0.13, M.rusted, 12);
  G.wheel(g, x, y0 - cone - 0.02, z + 0.36, 0.13, 'z');
  // The gauge glass on the side the player sees.
  const gx = x - r * 0.38, gz = z + Math.sqrt(1 - 0.38 ** 2) * r;
  k.cyl(g, [0.02, 0.02, body * 0.62, 8], M.glass, [gx, (y0 + y1) / 2, gz + 0.09], null, false);
  for (const s of [-1, 1]) k.box(g, [0.07, 0.07, 0.12], M.brass, [gx, (y0 + y1) / 2 + s * body * 0.32, gz + 0.05], null, false);
  G.gauge(g, x + r * 0.3, y0 + body * 0.72, z + Math.sqrt(1 - 0.09) * r + 0.03, [0.3, 1]);
  if (legs) for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    k.post(g, x + dx * r * 0.72, z + dz * r * 0.72, y0 + 0.2, 0.12);
    k.bar(g, [x + dx * r * 0.72, 0.35, z + dz * r * 0.72], [x + dx * r * 0.72 * 0.1, y0 * 0.72, z + dz * r * 0.72], 0.05, M.darkSteel);
  }
  h.round(x, z, r + 0.05);
}

/** A steel rack against a wall: uprights cross-braced at the back, lipped shelves, and whatever `load(x, y, z, i, j)` puts on each shelf bay. */
export function rack(h, x0, x1, z, { depth = 0.7, top = 4.0, shelves = [0.5, 1.5, 2.5, 3.4], bay = 1.8, load = null } = {}) {
  const { k, g, M } = h;
  const n = Math.max(1, Math.round((x1 - x0) / bay));
  const step = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) for (const dz of [-depth / 2 + 0.04, depth / 2 - 0.04]) {
    k.box(g, [0.06, top, 0.008], M.steel, [x0 + i * step, top / 2, z + dz]);
    k.box(g, [0.008, top, 0.06], M.steel, [x0 + i * step - 0.026, top / 2, z + dz * 0.92]);
    k.box(g, [0.13, 0.012, 0.13], M.steel, [x0 + i * step, 0.006, z + dz], null, false);
  }
  for (let i = 0; i < n; i += 3) for (const s of [0, 1]) k.bar(g, [x0 + (i + s) * step, 0.2, z - depth / 2 + 0.02], [x0 + (i + 1 - s) * step, top - 0.2, z - depth / 2 + 0.02], 0.025, M.steel);
  shelves.forEach((y, j) => {
    k.box(g, [x1 - x0, 0.02, depth], M.steel, [(x0 + x1) / 2, y, z]);
    k.box(g, [x1 - x0, 0.07, 0.012], M.rusted, [(x0 + x1) / 2, y - 0.012, z + depth / 2]);
    if (load) for (let i = 0; i < n; i++) load(x0 + (i + 0.5) * step, y + 0.012, z, i, j);
  });
  h.solid((x0 + x1) / 2, z, (x1 - x0) / 2, depth / 2);
}

/** A stoppered reagent bottle, `s` its height in metres: `mat` says what glass (dark, white, clear). What is in it goes by where it stands. */
export function bottle(h, x, y, z, s, mat) {
  const { L, M, S } = h, n = Math.abs(Math.round(x * 37 + z * 53 + y * 11)), kind = mat === M.glassDark ? (n % 4 ? 'amber' : 'green') : mat === M.paint2 ? 'white' : 'clear';
  const powder = kind !== 'amber' && n % 3 === 0, of = powder ? [S.white, S.blueSalt, S.rust, S.yellow][n % 4] : [S.water, S.pale, S.straw, S.water][n % 4];
  L.at(x, y, z, { ry: ((n % 7) - 3) * 0.16 }, () => L.bottle({ h: s, kind, powder, of, full: 0.35 + (n % 5) * 0.14, stop: n % 3 === 1 ? 'cork' : 'glass' }));
}

/** A carboy of green glass, corked, in its slatted basket on a bed of straw. */
export function carboy(h, x, y, z, s = 1) {
  const { k, G, L, g, M, S } = h;
  L.at(x, y, z, { s, ry: x * 3 }, () => {
    const P = [[0.17, 0.03], [0.235, 0.05], [0.262, 0.14], [0.258, 0.3], [0.21, 0.43], [0.1, 0.52], [0.055, 0.56], [0.052, 0.63], [0.072, 0.638], [0.072, 0.662], [0.045, 0.668]];
    L.lathe(S.bottleGreen, L.soft([[0, 0.03], ...P], 0.03), 0, 0, 0, { n: 26 }); L.fill(S.straw, P, 0.16 + (Math.abs(x * 7) % 1) * 0.2, { n: 20, inset: 0.008 }); L.lathe(S.cork, [[0.04, 0.645], [0.05, 0.7], [0.046, 0.706], [0, 0.706]], 0, 0, 0, { n: 12 });
    L.lathe(S.paper, [[0, 0.02], [0.2, 0.02], [0.27, 0.05], [0.276, 0.1], [0.255, 0.115]], 0, 0, 0, { n: 14 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; L.at(Math.sin(a) * 0.287, 0, Math.cos(a) * 0.287, { ry: a }, () => L.board(0.058, 0.4 + (i % 3) * 0.008, 0.012, 0, 0.2, 0, { grain: 'y', c: 0.003 })); }
    for (const dy of [0.075, 0.33]) L.lathe(S.iron, [[0.2945, dy - 0.012], [0.2965, dy - 0.012], [0.2965, dy + 0.012], [0.2945, dy + 0.012]], 0, 0, 0, { n: 28 });
    for (const q of [-1, 1]) L.bent(S.iron, [[q * 0.297, 0.33, -0.06], [q * 0.32, 0.4, -0.05], [q * 0.325, 0.42, 0], [q * 0.32, 0.4, 0.05], [q * 0.297, 0.33, 0.06]], 0.006, 6, 14);
  });
}

/** A chain of oval links from a to b, hanging. */
export function chain(L, mat, a, b, { link = 0.034, r = 0.0045 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.max(2, Math.round(A.distanceTo(B) / link)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  for (let i = 0; i < n; i++) { const g = new THREE.TorusGeometry(link * 0.42, r, 5, 10); g.scale(0.72, 1.55, 1); if (i % 2) g.rotateY(H); g.applyQuaternion(q); L.add(mat, g, ...A.clone().lerp(B, (i + 0.5) / n).toArray()); }
}

/** A fume cupboard against the back wall, its middle at `fx`: a sashed timber case on a cupboard, tiled at the back, its duct to the roof in flanged lengths. What stands in it stands at 0.93. */
export function fumeCupboard(h, fx) {
  const { L, M, S, room } = h, fz = room.z0 + 0.47, fd = 0.88, front = room.z0 + 0.02 + fd;
  L.cupboards(fx - 0.76, fx + 0.76, room.z0 + 0.02, { d: fd, bays: 3, stone: M.stone });
  for (const a of [-1, 1]) for (const z of [room.z0 + 0.07, front - 0.05]) L.board(0.07, 1.42, 0.07, fx + a * 0.72, 0.93 + 0.71, z, { grain: 'y', c: 0.006 });
  L.slab(S.bisque, 1.38, 1.4, 0.012, fx, 1.64, room.z0 + 0.032, 0); L.tiles(M.tile, fx - 0.685, fx + 0.685, 0.935, 2.285, room.z0 + 0.038, { seed: 11, missing: 0.03 });
  for (const a of [-1, 1]) { L.slab(S.glass, 0.004, 1.34, fd - 0.19, fx + a * 0.72, 1.63, (room.z0 + front) / 2 + 0.02, 0); L.board(0.05, 0.05, fd - 0.18, fx + a * 0.72, 0.96, (room.z0 + front) / 2 + 0.02, { grain: 'z' }); }
  L.board(1.56, 0.09, fd + 0.05, fx, 2.385, (room.z0 + front) / 2 + 0.02, { grain: 'x', c: 0.012 }); L.board(1.5, 0.05, 0.03, fx, 2.45, front + 0.02, { grain: 'x', c: 0.01 }); L.board(1.37, 0.12, 0.05, fx, 2.28, front - 0.05, { grain: 'x' });
  { const y = 1.44, hh = 0.8, z = front - 0.045; for (const q of [0, 1]) L.board(1.36, 0.055, 0.032, fx, y + q * hh, z, { grain: 'x' }); for (const a of [-1, 0, 1]) L.board(a ? 0.05 : 0.026, hh - 0.055, 0.032, fx + a * 0.655, y + hh / 2, z, { grain: 'y' }); L.slab(S.glass, 1.28, hh - 0.04, 0.003, fx, y + hh / 2, z, 0); for (const a of [-1, 1]) { L.at(fx + a * 0.4, y, z + 0.016, () => L.bent(S.brass, [[-0.04, 0, 0], [-0.034, 0, 0.026], [0.034, 0, 0.026], [0.04, 0, 0]], 0.005, 7, 12)); L.rod(S.sheet, [fx + a * 0.672, y + 0.03, z + 0.02], [fx + a * 0.672, 2.23, z + 0.02], 0.003, 6); } }
  L.lathe(M.lag, [[0.24, 0], [0.24, 0.1], [0.16, 0.24], [0.16, room.top - 2.42]], fx, 2.43, fz - 0.08, { n: 24, r: 0.02 }); for (const y of [2.68, 3.6, 4.6]) L.lathe(M.darkSteel, L.soft([[0.158, 0], [0.2, 0], [0.2, 0.04], [0.158, 0.04]], 0.004), fx, y, fz - 0.08, { n: 24 });
  for (const [a, y] of [[-0.55, 0.8], [0.55, 0.8]]) L.at(fx + a, y + 0.06, front + 0.03, () => { L.lathe(S.brass, L.soft([[0, 0], [0.02, 0], [0.02, 0.006], [0.009, 0.01], [0.009, 0.03], [0, 0.031]], 0.002), 0, 0, 0, { n: 14, rot: [H, 0, 0] }); L.slab(S.brass, 0.045, 0.012, 0.007, 0, 0, 0.032, 0.002); });
  h.solid(fx, fz, 0.8, 0.5);
}

/** A stoneware trough in its own bench under a swan-necked tap, against the right wall with its middle at z = `sk`, a peg board of draining glass over it. */
export function sinkBench(h, sk) {
  const { G, L, M, S, g, room } = h, back = room.x1 - 0.02;
  L.at(back, 0, sk, { ry: -H }, () => {
    const X = 1.15, d = 0.62; L.cupboards(-X, X, 0, { d, bays: 4, hollow: 0.22 });
    for (const [a, b] of [[-X - 0.03, -0.62], [0.06, X + 0.03]]) L.slab(M.stone, b - a, 0.04, d + 0.045, (a + b) / 2, 0.91, (d + 0.045) / 2, 0.009); L.slab(M.stone, 0.68, 0.04, 0.13, -0.28, 0.91, 0.065, 0.006); L.slab(M.stone, 0.68, 0.04, 0.09, -0.28, 0.91, d, 0.009);
    L.at(-0.28, 0.915, 0.354, () => L.sink(0.68, 0.46, 0.2)); L.at(-0.28, 0.93, 0.065, () => L.swanTap(0.36, { reach: 0.24 }));
    L.slab(S.bisque, X * 2, 0.6, 0.008, 0, 1.23, 0.002, 0); L.tiles(M.tile, -X, X, 0.93, 1.53, 0.006, { seed: 23 });
    L.board(1.0, 0.62, 0.025, 0.56, 1.27, 0.03, { grain: 'x' }); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = 0.15 + c * 0.165, y = 1.04 + r * 0.19; L.rod(M.joinery, [x, y, 0.04], [x, y + 0.045, 0.15], 0.0065, 8); const n = (r * 5 + c * 3) % 7; if (n > 4) continue; L.at(x, y + 0.03 + (n % 2 ? 0.105 : 0.12), 0.125, { rot: [Math.PI - 0.32, 0, 0] }, () => (n === 0 ? L.open('conical', 0.13) : n === 1 ? L.open('beaker', 0.1) : n === 2 ? L.tube(0.15) : n === 3 ? L.open('round', 0.11) : L.funnel(0.04))); }
    for (let i = 0; i < 8; i++) L.slab(M.joinery, 0.022, 0.008, 0.46, 0.16 + i * 0.045, 0.936, 0.32, 0.002); for (const z of [0.12, 0.52]) L.slab(M.joinery, 0.37, 0.007, 0.024, 0.318, 0.9335, z, 0.001); L.at(0.24, 0.94, 0.3, { rot: [Math.PI, 0, 0] }, () => L.at(0, -0.12, 0, () => L.open('beaker', 0.12))); L.at(0.4, 1.06, 0.24, { rot: [Math.PI, 0, 0] }, () => L.open('beaker', 0.12));
    L.at(0.92, 0.93, 0.32, () => L.bottle({ h: 0.3, kind: 'green', stop: 'cork' })); L.at(0.74, 0.93, 0.42, () => L.cylinder(0.25)); L.at(-0.92, 0.93, 0.34, () => { L.slab(S.yellow, 0.095, 0.03, 0.06, 0, 0.015, 0, 0.011); L.rod(M.joinery, [-0.04, 0.012, 0.13], [0.09, 0.012, 0.16], 0.006, 8); L.rod(S.sheet, [0.09, 0.012, 0.16], [0.17, 0.012, 0.178], 0.013, 10, 0.016); }); L.at(-0.6, 0.86, d + 0.024, () => { L.rod(S.brass, [-0.18, 0, 0.02], [0.18, 0, 0.02], 0.005, 8); L.at(0, 0, 0.02, () => L.hung(M.cloth, 0.26, 0.42, 0.3, 4)); });
  });
  G.run(g, [[room.x1 - 0.1, room.top, sk - 0.55], [room.x1 - 0.1, 1.72, sk - 0.55], [room.x1 - 0.1, 1.72, sk - 0.31], [room.x1 - 0.1, 1.5, sk - 0.31]], 0.018, M.lag, { flanges: false });
  h.solid(room.x1 - 0.36, sk, 0.38, 1.2);
}
