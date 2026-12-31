/**
 * kettle/bay-parts.js — What every bay of the works is put together from: the bench and its cased instrument, the host's own frame and lamps, tanks,
 * vessels, racks, bottles. The ten hosts are in `stations.js` and `chemists.js`.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildBayBench } from '../bench-bay.js';
import { HOST_PLAN, hostExtent } from './host-plan.js';
import { ROOMS } from './works-plan.js';
import { kitFor } from './kit.js';
import { gearFor, TINT } from './gear.js';
import { labware } from '../labware.js';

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
const LAMP_REACH = { filter: 13, laboratory: 11, pickling: 9 };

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
  const L = labware({ mats: { ...w.M, ...w.lab }, wood: w.M.joinery, detail: 0.75, emit: (geo, mat, cast) => { const m = G.mesh(g, geo, mat, 0, 0, 0, cast); if (geo.boundingSphere === null) geo.computeBoundingSphere(); if (geo.boundingSphere.radius < 0.62) m.userData.near = true; } });
  return { k, G, L, M: w.M, S: w.lab, g, bench, colliders, room, hang, solid, round };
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
