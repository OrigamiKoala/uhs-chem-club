/**
 * thornmere/regions/channels.js — The Channels, built. Where the tar moves: three slow streams between steep banks of pitch, a pond held
 * behind a sluice as tall as a house, bridges of logs, and six rooms belonging to the people who work the sluices. The plan (levels,
 * streams, banks, rooms, bridges) is `channels-plan.js`; this file is what stands on it.
 *
 *   1 log crib        a square cabin of round logs, notched at the corners, under a roof of split logs
 *   2 skimmers' shed  a frame shed boarded upright, its long front open: skimming rakes, barrels, a drying rack
 *   3 winding house   twelve-sided, plated below and boarded above; the great wheel that lifts the head sluice, its rope going out by the roof
 *   4 bank gallery    cut into a bank of layered pitch, held up by timber sets like a mine, roofed with logs
 *   5 wheelhouse      clapboard on a ten-sided frame; a paddle wheel in the stream outside turns the gears on its back wall
 *   6 Flanker's bowl  a ring of living root, arched over, with a second way out at the side
 *
 * Round them stands the works that lifts the tar, settles it and mends the gates (`channels-works.js`).
 *
 * `buildChannels` is a generator: it yields after every few parts, so the world can lay the region while the player drives up to it.
 */

import * as THREE from 'three';
import { ROOM, hostToWorld } from '../site-plan.js';
import { landHeight, groundHeight, trackAt, regionOf, REGION_HOSTS, TRACK_CLEAR } from '../map-plan.js';
import { STREAMS, STATIONS, BRIDGES, POND, streamsNear, levelAt, rimAt, onBridge } from './channels-plan.js';
import { kitFor, start, finish, ring, jag } from '../stations.js';
import { shapes, buildLampPost } from '../plant.js';
import { barrel } from '../trackside.js';
import { trunkGeometry, rootGeometry, furrowCylinder } from '../trunk.js';
import { rng, noise3 } from '../../ember/kit.js';
import { mergeStatic } from '../../materials/pbr-kit.js';
import { FOOTPRINTS, buildChannelsWorks, worksTar } from './channels-works.js';

const { cyl, box, tree, limb, between } = shapes;
const R0 = regionOf('s2-nucleophiles');
const CZ = ROOM.cz;
const land = (u, v) => landHeight(R0.x + u, R0.z + v);
const feet = (u, v) => groundHeight(R0.x + u, R0.z + v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** A geometry from plain lists; normals worked out. */
function mesh(pos, uv, idx, col = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ the streams */

/** How far the tar reaches either side of a stream's middle: past where the bank comes up through it. */
const SPILL = 1.95;

/** One reach of a stream: a ribbon of tar at one level, its uvs running with the flow so the skin can slide along it. */
function reachGeometry(line, half, level) {
  const pos = [], uv = [], idx = [];
  const across = 6;
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const L = Math.hypot(b.u - a.u, b.v - a.v) || 1;
    const nu = -(b.v - a.v) / L, nv = (b.u - a.u) / L;
    for (let j = 0; j <= across; j++) {
      const o = (j / across * 2 - 1) * (half + SPILL);
      pos.push(p.u + nu * o, level, p.v + nv * o);
      uv.push(o / 9, p.s / 9);
    }
    if (i) for (let j = 0; j < across; j++) { const c = (i - 1) * (across + 1) + j, d = c + across + 1; idx.push(c, c + 1, d, c + 1, d + 1, d); }
  });
  return mesh(pos, uv, idx);
}

/** The tar going over a sluice: out over the lip, then straight down in a thick sheet that spreads where it lands. */
function fallGeometry(half, drop) {
  const pos = [], uv = [], idx = [];
  const across = 10, down = 12;
  for (let i = 0; i <= down; i++) {
    const t = i / down;
    const y = -drop * (t < 0.15 ? 0.02 * (t / 0.15) : 0.02 + 0.98 * smooth(0.05, 1, t));
    const out = 0.62 * Math.sqrt(Math.min(1, t * 2.2)) + 0.4 * smooth(0.8, 1, t);
    for (let j = 0; j <= across; j++) {
      const k = j / across * 2 - 1;
      // It hangs in thick folds, not a flat sheet.
      const fold = 0.1 * Math.sin(k * 7 + 1.3) * smooth(0.1, 0.5, t) + 0.05 * Math.sin(k * 17);
      pos.push(k * half * (1 + 0.06 * smooth(0.7, 1, t)), y, out + fold);
      uv.push(k * half / 9, t * drop / 9);
    }
    if (i) for (let j = 0; j < across; j++) { const c = (i - 1) * (across + 1) + j, d = c + across + 1; idx.push(c, d, c + 1, c + 1, d, d + 1); }
  }
  return mesh(pos, uv, idx);
}

function buildTarways(ctx) {
  const g = new THREE.Group();
  g.name = 'channels-tar';
  // A ground like the lake: the sluices, bridges and the wheel stand in it.
  g.userData.phys = 'ground';
  const add = geo => { const m = new THREE.Mesh(ctx.own(geo), ctx.M.flow); m.receiveShadow = ctx.t4; g.add(m); return m; };
  for (const st of STREAMS) {
    const cuts = st.sluices.map(q => q.s);
    for (let i = 0; i < st.sluices.length; i++) {
      const s0 = i ? cuts[i - 1] : 0, s1 = cuts[i];
      const level = levelAt(st, (s0 + s1) / 2);
      let run = st.line.filter(p => p.s >= s0 && p.s <= s1 + 0.5);
      // The pond and stream A already lie where B and C begin.
      if (i === 0) run = run.filter(p => (st.id === 'C' ? streamsNear(p.u, p.v).every(q => q.stream.id !== 'A' || q.d > q.stream.half + SPILL - 0.4) : Math.hypot(p.u - POND.u, p.v - POND.v) > POND.r + SPILL - 0.4));
      // Where a stream leaves another it starts a hair lower, so the two skins never lie in one plane.
      if (run.length > 1) add(reachGeometry(run, st.half, level - (i === 0 ? 0.012 : 0)));
    }
    for (const q of st.sluices) {
      const m = add(fallGeometry(q.half - 0.45, q.above - q.below + 0.06));
      m.position.set(q.u + q.dir[0] * 0.1, q.above + 0.03, q.v + q.dir[1] * 0.1);
      m.rotation.y = Math.atan2(q.dir[0], q.dir[1]);
    }
  }
  // The tar in the flume and the vats is drawn with it.
  const works = worksTar();
  works.flow.forEach(add);
  for (const geo of works.still) { const q = new THREE.Mesh(ctx.own(geo), ctx.M.tarPond); q.receiveShadow = ctx.t4; g.add(q); }
  const pond = new THREE.CircleGeometry(POND.r + SPILL, 40);
  pond.rotateX(-Math.PI / 2);
  const uv = pond.attributes.uv, p = pond.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9);
  // The pond stands: the still tar's own material.
  const m = new THREE.Mesh(ctx.own(pond), ctx.M.tarPond);
  m.position.set(POND.u, POND.level, POND.v);
  m.receiveShadow = ctx.t4;
  g.add(m);
  return mergeStatic(g);
}

/* ------------------------------------------------------------------ the sluices */

/** A small sluice: cribbed logs at each bank, a gate of planks between, a screw and a hand wheel to lift it. +z is downstream. */
function* buildSluice(ctx, q) {
  const { M } = ctx;
  const g = new THREE.Group();
  g.name = `sluice-${q.id}`;
  g.position.set(q.u, 0, q.v);
  g.rotation.y = Math.atan2(q.dir[0], q.dir[1]);
  const w = q.half + 0.3, foot = Math.min(q.below, 0) - 0.9, top = q.above + 0.75;
  for (const s of [-1, 1]) {
    for (let y = foot, i = 0; y < top; y += 0.4, i++) {
      if (i % 2) for (const z of [-0.8, 0.8]) g.add(limb(ctx, [s * (w - 0.35), y, z], [s * (w + 1.7), y, z], 0.21, 0.19, M.barkV, { seed: 60 + i, cols: 9, rows: 2, depth: 0.05 }));
      else for (const x of [w + 0.05, w + 1.35]) g.add(limb(ctx, [s * x, y, -1.15], [s * x, y, 1.15], 0.21, 0.19, M.barkDarkV, { seed: 70 + i, cols: 9, rows: 2, depth: 0.05 }));
    }
    yield;
    box(ctx, g, 0.32, q.above - foot + 2.9, 0.32, M.timberDark, s * (w - 0.2), (q.above + foot + 2.9) / 2, -0.12);
  }
  // The gate: planks on edge, the tar running over the top one.
  for (let y = foot + 0.2, i = 0; y < q.above - 0.12; y += 0.42, i++) box(ctx, g, 2 * w - 0.5, 0.4, 0.14, i % 2 ? M.timber : M.timberDark, 0, y, -0.14);
  box(ctx, g, 2 * w + 0.6, 0.34, 0.4, M.timberDark, 0, q.above + 2.72, -0.12);
  cyl(ctx, g, 0.055, 0.055, 3.4, M.steel, 0, q.above + 1.6, -0.12, 10);
  const wheel = new THREE.Group(); wheel.position.set(0, q.above + 3.34, -0.12);
  const rim = new THREE.Mesh(ctx.own(new THREE.TorusGeometry(0.46, 0.035, 6, 20)), M.rusted); rim.rotation.x = Math.PI / 2; wheel.add(rim);
  for (let i = 0; i < 3; i++) { const b = box(ctx, wheel, 0.9, 0.04, 0.05, M.rusted, 0, 0, 0, false); b.rotation.y = i * Math.PI / 3; }
  g.add(wheel);
  yield;
  return g;
}

/**
 * The head sluice: the one thing seen from every part of the region and from the swamp. A frame of whole trunks fourteen metres high stands
 * astride the pond's mouth; a windlass across its top lifts the gate, and the tar goes over in one fall three metres down.
 */
function* buildHeadSluice(ctx, q) {
  const { M } = ctx;
  const g = new THREE.Group();
  g.name = 'head-sluice';
  g.position.set(q.u, 0, q.v);
  g.rotation.y = Math.atan2(q.dir[0], q.dir[1]);
  const w = q.half + 0.5, T = q.above + 9.4;
  for (const s of [-1, 1]) {
    // The cribs that hold the dam's ends.
    for (let y = 0.6, i = 0; y < q.above + 1.2; y += 0.5, i++) {
      if (i % 2) for (const z of [-1.3, 0, 1.3]) g.add(limb(ctx, [s * (w - 0.3), y, z], [s * (w + 2.7), y, z], 0.27, 0.24, M.barkV, { seed: 80 + i, cols: 10, rows: 2, depth: 0.06 }));
      else for (const x of [0.1, 2.2]) g.add(limb(ctx, [s * (w + x), y, -1.8], [s * (w + x), y, 1.8], 0.27, 0.24, M.barkDarkV, { seed: 90 + i, cols: 10, rows: 2, depth: 0.06 }));
      if (i % 4 === 3) yield;
    }
    // Two legs a side, leaning together, and a brace between them.
    for (const z of [-1, 1]) g.add(limb(ctx, [s * (w + 1.1), q.above - 1.5, z * 2.5], [s * (w - 0.1), T, z * 0.7], 0.5, 0.36, M.barkV, { seed: 100 + s + z * 3, cols: 16, rows: 14, depth: 0.09 }));
    yield;
    for (const y of [0.35, 0.68]) { const z = lerp(2.5, 0.7, y), x = lerp(w + 1.1, w - 0.1, y), yy = lerp(q.above - 1.5, T, y); g.add(between(ctx, [s * x, yy, -z], [s * x, yy, z], 0.16, M.timberDark, 10)); }
    g.add(between(ctx, [s * (w + 0.62), q.above + 2.9, -1.75], [s * (w + 0.25), q.above + 6.0, 1.2], 0.12, M.timber, 10));
    box(ctx, g, 0.6, 0.5, 2.4, M.darkSteel, s * (w - 0.1), T + 0.1, 0);
  }
  yield;
  // The head beams, the windlass drum between them, and its wheel out at the side.
  for (const z of [-0.85, 0.85]) g.add(limb(ctx, [-w - 1.4, T + 0.55, z], [w + 1.4, T + 0.55, z], 0.34, 0.32, M.barkDarkV, { seed: 110, cols: 14, rows: 14, depth: 0.06 }));
  const drum = cyl(ctx, g, 0.42, 0.42, 2 * w - 0.4, M.timber, 0, T + 1.12, 0, 18); drum.rotation.z = Math.PI / 2;
  for (const x of [-2.2, -1.9, 1.9, 2.2]) { const c = cyl(ctx, g, 0.5, 0.5, 0.2, M.darkSteel, x, T + 1.12, 0, 18, false); c.rotation.z = Math.PI / 2; }
  const wheel = new THREE.Group(); wheel.position.set(w + 1.75, T + 1.12, 0); wheel.rotation.y = Math.PI / 2;
  wheel.add(new THREE.Mesh(ctx.own(new THREE.TorusGeometry(1.7, 0.1, 8, 30)), M.timberDark));
  for (let i = 0; i < 4; i++) { const b = box(ctx, wheel, 3.3, 0.14, 0.12, M.timber, 0, 0, 0); b.rotation.z = i * Math.PI / 4; }
  for (const o of wheel.children) o.castShadow = ctx.t4;
  g.add(wheel);
  const axle = cyl(ctx, g, 0.13, 0.13, 2.4, M.steel, w + 0.8, T + 1.12, 0, 12); axle.rotation.z = Math.PI / 2;
  yield;
  // The gate, hung on two ropes, its planks bound with plate.
  for (let y = q.below - 0.6, i = 0; y < q.above - 0.15; y += 0.48, i++) box(ctx, g, 2 * w - 0.7, 0.46, 0.2, i % 2 ? M.timber : M.timberDark, 0, y, -0.2);
  for (const x of [-2.05, 2.05]) { box(ctx, g, 0.3, q.above - q.below + 0.9, 0.08, M.rusted, x, (q.above + q.below) / 2 - 0.05, -0.36, false); g.add(between(ctx, [x, q.above + 0.3, -0.3], [x, T + 0.75, -0.3], 0.045, M.darkSteel, 8)); }
  for (const s of [-1, 1]) box(ctx, g, 0.4, q.above - q.below + 3.6, 0.5, M.timberDark, s * (w - 0.18), (q.above + q.below) / 2 + 1.2, -0.2);
  // Lamps hang off the head beams, so it is seen from the track.
  for (const x of [-2.9, 2.9]) { g.add(between(ctx, [x, T + 0.3, 0.86], [x, T - 0.5, 0.86], 0.025, M.darkSteel, 6)); box(ctx, g, 0.34, 0.42, 0.34, M.darkSteel, x, T - 0.7, 0.86, false); box(ctx, g, 0.24, 0.26, 0.4, M.lantern, x, T - 0.72, 0.86, false); }
  yield;
  return g;
}

/* ------------------------------------------------------------------ the bridges */

function* buildBridge(ctx, b) {
  const { M } = ctx;
  const g = new THREE.Group();
  g.name = `bridge-${b.id}`;
  g.userData.phys = 'ground';
  // +x along the deck.
  g.position.set(b.at[0], 0, b.at[1]);
  const yaw = Math.atan2(-b.dir[1], b.dir[0]);
  g.rotation.y = yaw;
  const topAt = a => feet(b.at[0] + b.dir[0] * a, b.at[1] + b.dir[1] * a);
  const y0 = topAt(-b.hl + 0.1), y1 = topAt(b.hl - 0.1);
  const track = b.kind === 'track';
  // The deck: split logs side by side, flat face up, each of its own length and a little uneven at the ends.
  const step = track ? 0.42 : 0.3, thick = track ? 0.2 : 0.1;
  let i = 0;
  for (let a = -b.hl + step / 2; a < b.hl; a += step, i++) {
    const m = box(ctx, g, step - 0.03, thick, 2 * b.hw - 0.12 + (jag(i, 3) - 0.5) * 0.16, jag(i) < 0.5 ? M.timber : M.timberDark, a, topAt(a) + 0.03 - thick / 2, (jag(i, 5) - 0.5) * 0.08);
    m.rotation.z = Math.atan2(topAt(a + 0.4) - topAt(a - 0.4), 0.8);
    if (i % 12 === 11) yield;
  }
  // What carries it: whole trunks from bank to bank, on a trestle in the stream.
  const under = track ? 0.55 : 0.28;
  for (const z of track ? [-3.1, -1.05, 1.05, 3.1] : [-0.95, 0.95]) g.add(limb(ctx, [-b.hl - 0.2, y0 - thick - under + 0.06, z], [b.hl + 0.2, y1 - thick - under + 0.06, z], under * 0.94, under * 0.84, M.barkDarkV, { seed: 120 + z * 3, cols: 11, rows: 8, depth: 0.06 }));
  yield;
  if (track) for (const z of [-3.1, 0, 3.1]) cyl(ctx, g, 0.3, 0.34, 6.4, M.timberDark, 0, topAt(0) - 4.5, z, 12);
  if (track) box(ctx, g, 0.5, 0.5, 7.6, M.timberDark, 0, topAt(0) - 1.55, 0);
  // Rails: posts bolted to the deck's edge, two poles along them.
  for (const s of [-1, 1]) {
    const z = s * (b.hw - 0.1), n = track ? 6 : 5, h = track ? 1.05 : 1.0, pr = track ? 0.11 : 0.055;
    for (let k = 0; k <= n; k++) { const a = -b.hl + 0.15 + (k / n) * (2 * b.hl - 0.3); cyl(ctx, g, pr, pr * 1.15, h + 0.35, M.timberDark, a, topAt(a) + h / 2 - 0.15, z, 8); }
    for (const y of [0.52, 0.98]) g.add(limb(ctx, [-b.hl - 0.1, y0 + y, z], [b.hl + 0.1, y1 + y, z], pr * 0.9, pr * 0.76, M.barkV, { seed: 130 + s + y * 9, cols: 7, rows: 5, depth: 0.02 }));
  }
  yield;
  return g;
}

/* ------------------------------------------------------------------ the rooms */

/** A round log between two points of a room, bark on, cut ends showing. */
const log = (k, g, a, b, r, mat, seed, cols = 12, rows = 8) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const m = k.add(g, trunkGeometry(r * 0.92, r, va.distanceTo(vb), { seed, flare: 0, cols, rows, depth: 0.05, bottom: true }), mat, [0, 0, 0]);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return m;
};
/** Colliders along a straight wall from `a` to `b` in the room's plan. */
const wall = (h, [ax, az], [bx, bz], r = 0.45) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (r * 1.3))); for (let i = 0; i <= n; i++) h.colliders.push({ lx: ax + (bx - ax) * i / n, lz: az + (bz - az) * i / n, r }); };

/**
 * A roof of `n` boards fanned round the room's middle: from radius `r0` at height `y0` down to `r1` at `y1`, each board a slab `t` thick, its
 * edges lapped over the next.
 */
function fanRoof(k, g, { n, r0, r1, y0, y1, t = 0.12, mats, turn = 0 }) {
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2, da = Math.PI / n * 1.04, lift = (i % 2) * 0.05;
    const pos = [], uv = [], idx = [];
    const P = (r, s, y) => { const q = a + s * da; const f = Math.cos(da); return [Math.sin(q) * r / f, y + lift, CZ + Math.cos(q) * r / f]; };
    const top = [P(r0, -1, y0), P(r0, 1, y0), P(r1, 1, y1), P(r1, -1, y1)];
    const bot = top.map(([x, y, z]) => [x, y - t, z]);
    const L = Math.hypot(r1 - r0, y1 - y0);
    const quad = (q, w, h) => { const b = pos.length / 3; for (const p of q) pos.push(...p); uv.push(0, 0, w, 0, w, h, 0, h); idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    quad(top, 2 * r1 * da, L); quad([bot[1], bot[0], bot[3], bot[2]], 2 * r1 * da, L);
    quad([top[1], bot[1], bot[2], top[2]], t, L); quad([bot[0], top[0], top[3], bot[3]], t, L); quad([top[2], bot[2], bot[3], top[3]].map((p, j, q) => q[(j + 1) % 4]), t, 2 * r1 * da); quad([top[0], bot[0], bot[1], top[1]], t, 1);
    k.add(g, mesh(pos, uv, idx), mats[i % mats.length], [0, 0, 0]);
  }
}

/** The mill's gear in the wheelhouse's own frame: the angle round the room from the door, and how far out. */
const MILL_GEAR = (() => {
  const p = REGION_HOSTS['s2-5'], [fx, fz] = p.face, du = R0.x + 0.4 - p.centre[0], dv = R0.z + 28 - p.centre[1];
  return [Math.atan2(du * fz - dv * fx, du * fx + dv * fz), ROOM.r - 1.15];
})();
const GEAR_Y = 1.35;

const ROOMS = {
  *'log-crib'(w, site) {
    const h = start(w, site.id, 'log-crib'); const { k, M, g } = h;
    const H = 6.9, r = 0.34, zb = CZ - H, zf = CZ + H;
    // Round logs laid in turn, each course's ends notched over the one below and left long.
    for (let i = 0; i < 9; i++) {
      const y = 0.26 + i * 0.63, y2 = y + 0.31, o = 0.62 + jag(i) * 0.3;
      log(k, g, [-H - o, y, zb], [H + o, y, zb], r, i % 3 ? M.barkV : M.barkDarkV, 0x400 + i, 11, 4);
      for (const s of [-1, 1]) log(k, g, [s * H, y2, zb - o], [s * H, y2, zf + o], r, i % 2 ? M.barkV : M.barkDarkV, 0x410 + i * 2 + s, 11, 4);
      // The front has the way in: two short logs a course, and whole ones over the door.
      if (y < 4.2) for (const s of [-1, 1]) log(k, g, [s * 2.05, y, zf], [s * (H + o), y, zf], r, i % 2 ? M.barkDarkV : M.barkV, 0x430 + i * 2 + s, 11, 3);
      else log(k, g, [-H - o, y, zf], [H + o, y, zf], r, M.barkV, 0x450 + i, 11, 4);
      yield;
    }
    for (const s of [-1, 1]) k.box(g, [0.34, 4.5, 0.86], M.timberDark, [s * 1.9, 2.2, zf]);
    k.box(g, [4.2, 0.36, 0.86], M.timberDark, [0, 4.36, zf]);
    // Roof: three purlins, the middle one highest, and split logs down each side.
    for (const [x, y] of [[-H + 0.3, 5.95], [0, 7.6], [H - 0.3, 5.95]]) log(k, g, [x, y, zb - 0.9], [x, y, zf + 0.9], 0.3, M.barkDarkV, 0x460 + x, 11, 4);
    yield;
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
      const z = zb - 0.6 + i * ((2 * H + 1.2) / 16);
      const m = k.box(g, [8.2, 0.22, 0.86], jag(i + s, 2) < 0.5 ? M.timber : M.timberDark, [s * 3.85, 7.08 + (i % 2) * 0.05, z]);
      m.rotation.z = -s * 0.236;
      if (i % 6 === 5) yield;
    }
    // Two vats joined by one trough: what one gives up, the other takes.
    for (const s of [-1, 1]) { k.cyl(g, [1.15, 1.0, 2.1, 22], M.timber, [s * 3.7, 1.05, zb + 1.7]); for (const y of [0.4, 1.7]) k.cyl(g, [1.14 + y * 0.03, 1.14 + y * 0.02, 0.09, 22], M.rusted, [s * 3.7, y, zb + 1.7], null, false); k.cyl(g, [1.0, 1.0, 0.04, 22], M.pitch, [s * 3.7, 2.04, zb + 1.7], null, false); h.colliders.push({ lx: s * 3.7, lz: zb + 1.7, r: 1.2 }); }
    k.box(g, [5.2, 0.24, 0.5], M.timberDark, [0, 1.92, zb + 1.5]); k.box(g, [5.0, 0.06, 0.34], M.pitch, [0, 2.05, zb + 1.5], null, false);
    for (const x of [-1.4, 1.4]) k.box(g, [0.16, 1.8, 0.4], M.timberDark, [x, 0.9, zb + 1.5]);
    h.colliders.push({ lx: 0, lz: zb + 1.5, hw: 2.6, hd: 0.5 });
    wall(h, [-H, zb], [H, zb]); for (const s of [-1, 1]) { wall(h, [s * H, zb], [s * H, zf]); wall(h, [s * 2.3, zf], [s * H, zf]); }
    k.lamp(g, -2.6, 4.7, 1.6); k.lamp(g, 2.6, 4.7, 5.6, { intensity: 6, distance: 12 });
    return finish(h);
  },

  *'skimmers-shed'(w, site) {
    const h = start(w, site.id, 'skimmers-shed'); const { k, M, g } = h;
    const H = 7.0, D = 6.3, zb = CZ - D, zf = CZ + D;
    for (const x of [-H, -H / 3, H / 3, H]) { k.box(g, [0.34, 5.4, 0.34], M.timberDark, [x, 2.5, zb]); k.box(g, [0.38, 6.8, 0.38], M.timberDark, [x, 3.2, zf]); }
    for (const x of [-H, H]) k.box(g, [0.34, 6.1, 0.34], M.timberDark, [x, 2.85, CZ]);
    k.box(g, [2 * H + 1, 0.36, 0.3], M.timberDark, [0, 5.32, zb]); k.box(g, [2 * H + 1.2, 0.42, 0.34], M.timberDark, [0, 6.72, zf]);
    for (const s of [-1, 1]) k.strut(g, [s * H, 5.35, zb - 0.3], [s * H, 6.75, zf + 0.3], 0.17, M.timberDark, 10);
    yield;
    // Upright boards, no two quite alike, down three sides; the front is open but for a low rail at each end.
    const boards = (x0, z0, x1, z1, top0, top1, skip) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.44), yaw = Math.atan2(-(z1 - z0), x1 - x0);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n; if (skip && skip(t)) continue;
        const top = lerp(top0, top1, t) - jag(i + n) * 0.12, y0 = -0.15 - jag(i, 4) * 0.1;
        const m = k.box(g, [0.42 - jag(i, 6) * 0.05, top - y0, 0.07], jag(i, 2) < 0.55 ? M.timber : M.timberDark, [x0 + (x1 - x0) * t, (top + y0) / 2, z0 + (z1 - z0) * t]);
        m.rotation.y = yaw; m.rotateZ((jag(i, 9) - 0.5) * 0.02);
      }
    };
    boards(-H, zb - 0.2, H, zb - 0.2, 5.3, 5.3); yield;
    boards(-H - 0.2, zb, -H - 0.2, zf, 5.3, 6.6); boards(H + 0.2, zf, H + 0.2, zb, 6.6, 5.3); yield;
    // The lean-to roof: tarred boards from front to back, held down with battens and stones of pitch.
    const slope = Math.atan2(1.4, 2 * D), Lr = 2 * D + 2.2;
    for (let i = 0; i < 26; i++) { const x = -H - 0.55 + i * ((2 * H + 1.1) / 25); const m = k.box(g, [0.62, 0.1, Lr], i % 3 ? M.timberDark : M.timber, [x, 6.3 + (i % 2) * 0.07, CZ + 0.1]); m.rotation.x = -slope; if (i % 9 === 8) yield; }
    for (const z of [-4.6, 0, 4.6]) k.box(g, [2 * H + 1.3, 0.1, 0.18], M.timber, [0, 6.47 + z * Math.tan(slope), CZ + 0.1 + z]);
    // Skimming rakes on their pegs, long as a boat's oars.
    k.box(g, [8.4, 0.16, 0.14], M.timberDark, [0, 3.35, zb + 0.24]); k.box(g, [8.4, 0.16, 0.14], M.timberDark, [0, 1.2, zb + 0.24]);
    for (let i = 0; i < 7; i++) { const x = -3.7 + i * 1.22; const m = k.cyl(g, [0.035, 0.04, 4.6, 10], M.timber, [x, 2.45, zb + 0.42]); m.rotation.x = -0.05; k.box(g, [0.86, 0.09, 0.09], M.rusted, [x, 4.72, zb + 0.3]); for (let q = -2; q <= 2; q++) k.add(g, new THREE.BoxGeometry(0.03, 0.22, 0.03), M.rusted, [x + q * 0.18, 4.58, zb + 0.32], null, false); }
    yield;
    // Barrels: a stack on each side, one tier on another, and the skimming table.
    for (const s of [-1, 1]) for (const [dx, y, dz] of [[0, 0.56, 0], [0, 0.56, 1.05], [-0.98, 0.56, 0.5], [-0.3, 1.66, 0.52]]) barrel(w.ctx, g, s * (5.7 + dx * 1), y, zb + 1.3 + dz);
    for (const s of [-1, 1]) h.colliders.push({ lx: s * 5.4, lz: zb + 1.8, r: 1.3 });
    k.box(g, [1.1, 0.14, 3.6], M.timber, [5.7, 0.95, CZ + 2.6]); for (const z of [1.1, 4.1]) k.box(g, [0.9, 0.9, 0.16], M.timberDark, [5.7, 0.45, CZ + z]);
    k.box(g, [0.86, 0.07, 3.2], M.pitch, [5.7, 1.04, CZ + 2.6], null, false);
    h.colliders.push({ lx: 5.7, lz: CZ + 2.6, hw: 0.6, hd: 1.8 });
    wall(h, [-H, zb], [H, zb]); for (const s of [-1, 1]) wall(h, [s * (H + 0.1), zb], [s * (H + 0.1), zf]);
    for (const x of [-H / 3, H / 3]) h.colliders.push({ lx: x, lz: zf, r: 0.3 });
    k.lamp(g, -2.8, 4.7, 1.6); k.lamp(g, 2.8, 4.9, 5.2, { intensity: 6, distance: 12 });
    return finish(h);
  },

  *'winding-house'(w, site) {
    const h = start(w, site.id, 'winding-house'); const { k, M, g } = h;
    const R = ROOM.r + 0.35, N = 12;
    // Twelve posts, riveted plate between them below, boards above.
    for (let i = 0; i < N; i++) { const a = Math.PI + (i + 0.5) / N * Math.PI * 2; k.box(g, [0.42, 6.2, 0.42], M.timberDark, [Math.sin(a) * R, 2.9, CZ + Math.cos(a) * R], [0, a, 0]); }
    h.colliders.push(...ring(N, R, 1.5, (i, at) => {
      const wide = 2 * R * Math.tan(Math.PI / N) - 0.16;
      k.box(g, [wide, 3.0, 0.14], i % 2 ? M.armour : M.armourDark, [at.x, 1.4, at.z], [0, at.a, 0]);
      for (const y of [0.2, 2.75]) k.box(g, [wide, 0.16, 0.24], M.rusted, [at.x, y, at.z], [0, at.a, 0], false);
      const n = 8; for (let q = 0; q < n; q++) { const o = ((q + 0.5) / n - 0.5) * wide; k.box(g, [wide / n - 0.03, 2.9 - jag(i * 9 + q) * 0.12, 0.08], jag(i * 7 + q, 2) < 0.5 ? M.timber : M.timberDark, [at.x + Math.cos(at.a) * o, 4.4, at.z - Math.sin(at.a) * o], [0, at.a, 0]); }
    }));
    yield;
    k.box(g, [4.4, 1.5, 0.3], M.timberDark, [0, 5.15, CZ + R]);
    for (let i = 0; i < N; i++) { const a = Math.PI + i / N * Math.PI * 2; k.box(g, [4.5, 0.34, 0.36], M.timberDark, [Math.sin(a) * R, 5.98, CZ + Math.cos(a) * R], [0, a, 0]); }
    fanRoof(k, g, { n: 24, r0: 1.1, r1: R + 1.1, y0: 9.0, y1: 5.95, mats: [M.timber, M.timberDark, M.timberDark] });
    k.cyl(g, [1.0, 1.35, 1.3, 16], M.darkSteel, [0, 9.4, CZ]); k.cyl(g, [0.2, 1.5, 0.7, 16], M.rusted, [0, 10.4, CZ]);
    yield;
    // The great wheel on the back wall, its drum, the pawl that holds it, and the rope going up and out toward the head sluice.
    const zb = CZ - R + 2.0, wheel = new THREE.Group(); wheel.position.set(-3.4, 2.75, zb);
    k.add(wheel, new THREE.TorusGeometry(2.25, 0.13, 8, 34), M.timberDark, [0, 0, 0]); k.add(wheel, new THREE.TorusGeometry(2.25, 0.05, 6, 34), M.rusted, [0, 0, 0.15], null, false);
    for (let i = 0; i < 4; i++) k.box(wheel, [4.4, 0.16, 0.14], M.timber, [0, 0, 0], [0, 0, i * Math.PI / 4]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.cyl(wheel, [0.045, 0.045, 0.6, 10], M.timber, [Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0.36], [Math.PI / 2, 0, 0]); }
    g.add(wheel); wheel.rotation.z = 0.2;
    k.cyl(g, [0.55, 0.55, 1.5, 20], M.timber, [-3.4, 2.75, zb - 0.55], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) k.add(g, new THREE.TorusGeometry(0.58, 0.045, 5, 15), M.darkSteel, [-3.4, 2.75, zb - 0.95 + i * 0.09], null, false);
    for (const z of [zb - 1.25, zb + 0.32]) k.box(g, [0.3, 3.1, 0.24], M.timberDark, [-3.4, 1.5, z]);
    k.strut(g, [-3.4, 3.3, zb - 0.7], [-5.6, 6.1, zb + 0.6], 0.04, M.darkSteel, 8);
    h.colliders.push({ lx: -3.4, lz: zb, hw: 2.4, hd: 0.6 }, { lx: -3.4, lz: zb - 0.7, r: 0.8 });
    // Spare blocks and a coil of rope.
    for (let i = 0; i < 4; i++) k.add(g, new THREE.TorusGeometry(0.62 - i * 0.03, 0.07, 6, 15), M.darkSteel, [4.4, 0.1 + i * 0.12, zb + 0.4], [Math.PI / 2, 0, 0], false);
    k.box(g, [0.5, 0.9, 0.3], M.timber, [5.5, 0.5, zb + 1.5], [0, 0.5, 0]); k.cyl(g, [0.3, 0.3, 0.12, 18], M.steel, [5.5, 0.55, zb + 1.68], [Math.PI / 2, 0, -0.5]);
    h.colliders.push({ lx: 4.4, lz: zb + 0.4, r: 0.75 }, { lx: 5.5, lz: zb + 1.5, r: 0.5 });
    k.lamp(g, 2.6, 4.7, 1.6); k.lamp(g, -2.6, 4.7, 6.0, { intensity: 6, distance: 12 });
    yield;
    return finish(h);
  },

  *'bank-gallery'(w, site) {
    const h = start(w, site.id, 'bank-gallery'); const { k, M, g } = h;
    const R = ROOM.r + 0.25, half = 0.235;
    // The bank: pitch laid down a flow at a time, each layer standing out or back from the next, sheer inside and slumped outside.
    const layers = 12, seg = 58, pos = [], uv = [], col = [], idx = [];
    const a0 = half, span = Math.PI * 2 - 2 * half;
    const rows = [];
    for (let j = 0; j <= layers; j++) rows.push([R + (j % 2 ? 0.1 : -0.06), j / layers * 5.5 - 0.2, 0]);
    rows.push([R + 1.0, 5.45, 1]);
    for (let j = layers; j >= 0; j--) { const y = j / layers * 5.5 - 0.2; rows.push([R + 1.15 + 1.35 * (1 - j / layers) ** 1.6 + (j % 2 ? 0.12 : -0.05), y - 0.1, 2]); }
    rows.forEach(([r, y, side], j) => {
      for (let i = 0; i <= seg; i++) {
        const a = a0 + span * i / seg, s = Math.sin(a), c = Math.cos(a);
        const n = noise3(s * 5 + 3, y * 1.2, c * 5, 0x4a), rr = r + (n - 0.5) * (side === 0 ? 0.22 : 0.5), yy = y > 4.8 ? y + (noise3(s * 4, 9, c * 4, 0x4b) - 0.5) * 0.4 : y;
        pos.push(s * rr, yy, CZ + c * rr); uv.push(a * R / 7, (y + side * 7) / 7);
        const t = (j % 2 ? 0.34 : 0.22) + (n - 0.5) * 0.12; col.push(t, t * 0.9, t * 0.76);
      }
      if (j) for (let i = 0; i < seg; i++) { const p = (j - 1) * (seg + 1) + i, q = p + seg + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    });
    k.add(g, mesh(pos, uv, idx, col), M.bank, [0, 0, 0]);
    h.colliders.push(...ring(26, R + 0.75, 2, () => {}, 0.25));
    yield;
    // Timber sets, as in a mine: a post each side and a cap over, five of them, and the lagging behind.
    for (let i = 0; i < 5; i++) {
      const z = CZ - 5.4 + i * 2.7, x = Math.sqrt(Math.max(4, (R - 0.55) ** 2 - (z - CZ) ** 2));
      for (const s of [-1, 1]) log(k, g, [s * (x + 0.1), -0.2, z], [s * (x - 0.25), 5.35, z], 0.24, i % 2 ? M.barkV : M.barkDarkV, 0x480 + i * 2 + s, 12, 9);
      log(k, g, [-x - 0.5, 5.52, z], [x + 0.5, 5.52, z], 0.27, M.barkV, 0x490 + i, 12, 12);
      yield;
    }
    for (let i = 0; i < 17; i++) { const x = -8.6 + i * 1.075, L = Math.sqrt(Math.max(3, (R + 0.95) ** 2 - x * x)); log(k, g, [x, 6.08 + jag(i) * 0.08, CZ - L], [x, 6.08 + jag(i, 3) * 0.08, CZ + L], 0.53, i % 3 ? M.barkDarkV : M.barkV, 0x4a0 + i, 10, 9); if (i % 5 === 4) yield; }
    // The door's frame, and boards laid to it.
    for (const s of [-1, 1]) k.box(g, [0.44, 4.9, 1.5], M.timberDark, [s * 2.0, 2.3, CZ + R + 0.45]);
    k.box(g, [4.6, 0.46, 1.5], M.timberDark, [0, 4.95, CZ + R + 0.45]);
    // At the back, a cut face with two seams, each tapped into its own trough: one first, the other after it.
    const zb = CZ - R + 1.0;
    for (const [x, y] of [[-3.6, 2.1], [3.6, 2.1]]) { k.pipe(g, [[x, y, zb - 0.5], [x, y - 0.1, zb + 0.5], [x, y - 0.7, zb + 0.75]], 0.09, M.brass); k.box(g, [1.7, 0.6, 1.0], M.timber, [x, 1.0, zb + 0.9]); k.box(g, [1.4, 0.05, 0.7], M.pitch, [x, 1.29, zb + 0.9], null, false); for (const s of [-0.65, 0.65]) k.box(g, [0.14, 0.72, 0.8], M.timberDark, [x + s, 0.36, zb + 0.9]); h.colliders.push({ lx: x, lz: zb + 0.9, r: 0.95 }); }
    k.box(g, [4.6, 0.12, 0.5], M.timberDark, [0, 2.7, zb + 0.15]); for (let i = 0; i < 6; i++) k.cyl(g, [0.12, 0.14, 0.42 + jag(i) * 0.2, 14], [M.rusted, M.steel, M.brass][i % 3], [-1.9 + i * 0.76, 3.0, zb + 0.15]);
    k.lamp(g, -2.6, 4.55, 1.6); k.lamp(g, 2.6, 4.55, 5.9, { intensity: 6, distance: 12 });
    yield;
    return finish(h);
  },

  *'wheelhouse'(w, site) {
    const h = start(w, site.id, 'wheelhouse'); const { k, M, g } = h;
    const R = ROOM.r + 0.3, N = 10;
    // Ten sides of lapped boards on a frame, the lower ones black where tar has been brushed on them.
    h.colliders.push(...ring(N, R, 1.2, (i, at) => {
      const wide = 2 * R * Math.tan(Math.PI / N);
      for (let c = 0; c < 13; c++) k.box(g, [wide - 0.24, 0.5, 0.07], c < 3 ? M.timberDark : jag(i * 13 + c) < 0.62 ? M.timber : M.timberDark, [at.x, 0.1 + c * 0.44, at.z], [0.12, at.a, 0]).rotation.order = 'YXZ';
    }, 0.1));
    yield;
    for (let i = 0; i < N; i++) { const a = Math.PI + (i + 0.5) / N * Math.PI * 2, r = R / Math.cos(Math.PI / N) - 0.05; k.box(g, [0.36, 6.3, 0.36], M.timberDark, [Math.sin(a) * r, 2.95, CZ + Math.cos(a) * r], [0, a, 0]); }
    for (const s of [-1, 1]) k.box(g, [1.2, 5.6, 0.2], M.timberDark, [s * 2.25, 2.7, CZ + R]);
    k.box(g, [5.6, 1.3, 0.3], M.timberDark, [0, 5.3, CZ + R]);
    // Two pitches of bark shingle, one over the other.
    fanRoof(k, g, { n: 30, r0: 4.6, r1: R + 1.3, y0: 7.35, y1: 5.85, mats: [M.barkDark, M.bark, M.barkDark], turn: 0.1 });
    yield;
    fanRoof(k, g, { n: 22, r0: 0.4, r1: 5.2, y0: 9.5, y1: 7.55, mats: [M.bark, M.barkDark, M.barkDark] });
    k.cyl(g, [0.16, 0.3, 1.2, 12], M.rusted, [0, 9.9, CZ]);
    yield;
    // Where the shaft from the paddle wheel comes in: beside the door, on the side the stream lies. Its gear turns a pinion on an upright
    // spindle, and the spindle turns the mill standing next to it.
    const [ga, gr] = MILL_GEAR, gx = Math.sin(ga) * gr, gz = CZ + Math.cos(ga) * gr, tx = Math.cos(ga), tz = -Math.sin(ga), out = Math.sign(ga);
    const mx = gx + tx * out * 2.05, mz = gz + tz * out * 2.05;
    for (const q of [-1, 1]) k.box(g, [0.3, 1.25, 0.3], M.timberDark, [gx + tx * q * 0.42 + Math.sin(ga) * 0.62, 0.55, gz + tz * q * 0.42 + Math.cos(ga) * 0.62], [0, ga, 0]);
    k.cyl(g, [0.07, 0.07, 3.0, 12], M.steel, [mx, 1.5, mz]); k.cyl(g, [0.42, 0.42, 0.3, 16], M.timber, [mx, 1.95, mz]);
    k.cyl(g, [0.95, 1.0, 0.55, 24], M.concrete, [mx, 0.28, mz]); k.cyl(g, [0.86, 0.86, 0.3, 24], M.concrete, [mx, 0.72, mz]); k.cyl(g, [1.06, 1.06, 0.1, 24], M.rusted, [mx, 0.5, mz], null, false);
    k.box(g, [0.7, 0.7, 0.5], M.darkSteel, [Math.sin(ga) * (R + 0.02), GEAR_Y, CZ + Math.cos(ga) * (R + 0.02)], [0, ga, 0]);
    h.colliders.push({ lx: gx, lz: gz, r: 1.35 }, { lx: mx, lz: mz, r: 1.1 });
    // Against the back wall: a hopper over two rollers, and what has been pressed.
    const zb = CZ - R + 1.8;
    for (const y of [1.0, 1.75]) k.cyl(g, [0.34, 0.34, 2.0, 20], M.steel, [3.2, y, zb], [0, 0, Math.PI / 2]);
    for (const q of [-1, 1]) k.box(g, [0.2, 2.5, 1.0], M.darkSteel, [3.2 + q * 1.12, 1.25, zb]);
    k.cyl(g, [1.25, 0.45, 1.1, 20], M.rusted, [3.2, 2.85, zb]);
    for (let i = 0; i < 9; i++) k.box(g, [0.86, 0.2, 0.62], M.pitch, [-3.9 + (i % 3) * 0.94, 0.12 + Math.floor(i / 3) * 0.22, zb + (jag(i) - 0.5) * 0.1], [0, (jag(i, 2) - 0.5) * 0.12, 0]);
    h.colliders.push({ lx: 3.2, lz: zb, hw: 1.3, hd: 0.7 }, { lx: -2.96, lz: zb, hw: 1.5, hd: 0.45 });
    k.lamp(g, 2.6, 4.7, 1.6); k.lamp(g, -2.6, 4.7, 6.0, { intensity: 6, distance: 12 });
    yield;
    return finish(h);
  },

  *'flanker-bowl'(w, site) {
    const h = start(w, site.id, 'flanker-bowl'); const { k, M, g } = h;
    const R = ROOM.r + 0.55, N = 22;
    // Living roots up out of the pitch, over, and together: a bowl turned upside down. The front is one way in; the side is the other.
    const side = i => [15, 16, 17].includes(i);
    let n = 0; const made = [];
    const cols = ring(N, R, 3, (i, at) => { if (!side(i)) made.push([i, at]); });
    h.colliders.push(...cols.filter(c => made.some(([, at]) => Math.hypot(c.lx - at.x, c.lz - at.z) < 0.9)));
    for (const [i, at] of made) {
      const ux = Math.sin(at.a), uz = Math.cos(at.a), tw = (jag(i) - 0.5) * 0.5, cu = Math.cos(at.a), su = Math.sin(at.a);
      const P = (r, y, o = 0) => [ux * r + cu * o, y, CZ + uz * r - su * o];
      const r1 = 0.62 + jag(i, 2) * 0.24;
      k.add(g, rootGeometry([P(2.0, 7.5, tw * 2), P(5.0, 6.9, tw), P(R - 0.5, 4.7, -tw), P(R + 0.25, 2.0, 0), P(R + 0.55, -0.35, tw)], r1 * 0.5, r1, { seed: 0x500 + i, seg: 11, steps: 15 }), i % 2 ? M.rootV : M.barkV, [0, 0, 0]);
      // Between the big ones, thinner roots cross and close the wall.
      const q = at.a + Math.PI / N; const s2 = Math.sin(q), c2 = Math.cos(q);
      if (made.some(([j]) => j === (i + 1) % N)) k.add(g, rootGeometry([[s2 * 5.6, 6.1, CZ + c2 * 5.6], [s2 * (R - 0.35) + c2 * 0.3, 3.9, CZ + c2 * (R - 0.35) - s2 * 0.3], [s2 * R - c2 * 0.25, 1.7, CZ + c2 * R + s2 * 0.25], [s2 * (R + 0.2), -0.3, CZ + c2 * (R + 0.2)]], 0.2, 0.42, { seed: 0x540 + i, seg: 8, steps: 10 }), M.barkDarkV, [0, 0, 0]);
      if (++n % 4 === 0) yield;
    }
    // Over the ways in, one long root bent across each.
    for (const [ang, wide] of [[0, 0.52], [Math.PI + 16 / N * Math.PI * 2, 0.5]]) {
      const pts = [-1, -0.5, 0, 0.5, 1].map(t => { const q = ang + t * wide; const y = 5.6 - 2.0 * t * t; return [Math.sin(q) * (R + 0.1), y, CZ + Math.cos(q) * (R + 0.1)]; });
      k.add(g, rootGeometry(pts, 0.5, 0.46, { seed: 0x560 + wide * 9, seg: 12, steps: 18 }), M.rootV, [0, 0, 0]);
    }
    yield;
    // The crown it all grows into: a dome of matted bark, open at the top where the light would come if there were any.
    const dome = furrowCylinder(new THREE.CylinderGeometry(3.0, R + 0.35, 2.2, 88, 5, true), { seed: 0x571, depth: 0.16 });
    k.add(g, dome, M.barkShellV, [0, 6.35, CZ]);
    k.add(g, trunkGeometry(1.7, 3.2, 1.5, { seed: 0x572, flare: 0, broken: 0.8, bottom: true, cols: 30, rows: 5 }), M.barkDarkV, [0, 8.05, CZ]);
    // Scored bark and a heap of shed plates: something large turns round in here.
    const zb = CZ - R + 1.7;
    for (let i = 0; i < 7; i++) { const m = k.box(g, [1.2 + jag(i) * 0.6, 0.16, 0.9 + jag(i, 2) * 0.4], i % 2 ? M.armour : M.armourDark, [-3.9 + jag(i, 5) * 1.5, 0.14 + i * 0.13, zb + 0.4 + jag(i, 7) * 0.9]); m.rotation.set((jag(i, 3) - 0.5) * 0.4, jag(i, 4) * 3, (jag(i, 6) - 0.5) * 0.4); }
    h.colliders.push({ lx: -3.2, lz: zb + 0.8, r: 1.5 });
    for (let i = 0; i < 4; i++) { const m = k.box(g, [0.09, 2.0, 0.09], M.timber, [3.1 + i * 0.32, 2.2, zb + 0.15 + i * 0.12], [0, 0, 0.35], false); m.name = 'score'; }
    k.lamp(g, 2.6, 4.6, 1.6); k.lamp(g, -2.6, 4.6, 6.0, { intensity: 6, distance: 12 });
    yield;
    return finish(h);
  }
};

/* ------------------------------------------------------------------ the paddle wheel */

/** The wheel in stream C, the shaft to the wheelhouse, and the gear on its wall: three things that turn together. */
function* buildMill(ctx, gearAt) {
  const { M } = ctx;
  const g = new THREE.Group(); g.name = 'mill';
  const st = STREAMS.find(s => s.id === 'C');
  const p = st.line.reduce((b, q) => (Math.hypot(q.u - 0.4, q.v - 28) < Math.hypot(b.u - 0.4, b.v - 28) ? q : b));
  const level = levelAt(st, p.s);
  const [gu, gy, gv] = gearAt;
  const axis = new THREE.Vector2(gu - p.u, gv - p.v); const L = axis.length(); axis.divideScalar(L);
  const yaw = Math.atan2(axis.x, axis.y);           // +z of the shaft's frame runs from the wheel to the gear
  const y = gy;
  const spin = new THREE.Group(); spin.userData.mover = true; spin.name = 'mill-wheel';
  spin.position.set(p.u, y, p.v); spin.rotation.order = 'YXZ'; spin.rotation.y = yaw;
  const turn = new THREE.Group(); spin.add(turn);
  const Rw = y - level + 0.45;
  for (const z of [-0.95, 0.95]) {
    const rim = new THREE.Mesh(ctx.own(new THREE.TorusGeometry(Rw - 0.35, 0.09, 8, 40)), M.timberDark); rim.position.z = z; rim.castShadow = ctx.t4; turn.add(rim);
    for (let i = 0; i < 5; i++) { const b = box(ctx, turn, 2 * Rw - 0.5, 0.15, 0.12, M.timber, 0, 0, z); b.rotation.z = i * Math.PI / 5; }
  }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const b = box(ctx, turn, 0.72, 0.07, 1.96, i % 2 ? M.timber : M.timberDark, Math.cos(a) * (Rw - 0.32), Math.sin(a) * (Rw - 0.32), 0); b.rotation.z = a; }
  yield;
  const shaft = cyl(ctx, turn, 0.13, 0.13, L + 1.7, M.steel, 0, 0, L / 2 - 0.4, 12); shaft.rotation.x = Math.PI / 2;
  // The gear at its far end: a disc of timber with pegs for teeth.
  const gear = cyl(ctx, turn, 1.2, 1.2, 0.16, M.timberDark, 0, 0, L, 30); gear.rotation.x = Math.PI / 2;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const t = cyl(ctx, turn, 0.06, 0.06, 0.3, M.timber, Math.cos(a) * 1.08, Math.sin(a) * 1.08, L + 0.2, 10, false); t.rotation.x = Math.PI / 2; }
  yield;
  mergeStatic(turn);
  g.add(spin);
  // Its bearings: a trestle at each side of the wheel, standing in the stream's edge.
  const still = new THREE.Group(); still.position.set(p.u, 0, p.v); still.rotation.y = yaw; g.add(still);
  for (const z of [-1.5, 1.5]) { for (const s of [-1, 1]) still.add(between(ctx, [s * 1.15, level - 1.4, z], [s * 0.16, y - 0.12, z], 0.13, M.timberDark, 10)); box(ctx, still, 0.6, 0.26, 0.34, M.darkSteel, 0, y - 0.24, z); box(ctx, still, 1.7, 0.16, 0.2, M.timber, 0, level + 0.35, z); }
  yield;
  g.userData.spin = turn;
  // The shaft goes in through the wheelhouse's wall, in the bearing that is set there for it.
  g.userData.joins = 'wheelhouse';
  g.userData.solids = Array.from({ length: Math.ceil(L / 0.5) }, (_, i) => ({ x: p.u + axis.x * i * 0.5, z: p.v + axis.y * i * 0.5, radius: 0.3 }));
  return g;
}

/* ------------------------------------------------------------------ what stands on the banks */

const segD = (u, v, a, b) => { const du = b[0] - a[0], dv = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv || 1))); return Math.hypot(u - a[0] - du * t, v - a[1] - dv * t); };
/** How much clear ground lies round (u, v): the least distance to a track, a walk, a room, a stream, a bridge, the rim or anything placed. */
function roomAt(u, v, taken, high = 0) {
  let c = rimAt(u, v) - Math.hypot(u, v) - 6;
  const t = trackAt(R0.x + u, R0.z + v); if (t) c = Math.min(c, t.d - TRACK_CLEAR - 0.6);
  for (const s of STATIONS) { c = Math.min(c, Math.hypot(u - s.at[0], v - s.at[1]) - (s.structure === 'bank-gallery' ? 15 : 12.4) - high); const w = [...s.walk, [s.at[0] + s.face[0] * 11, s.at[1] + s.face[1] * 11]]; for (let i = 0; i < w.length - 1; i++) c = Math.min(c, segD(u, v, w[i], w[i + 1]) - 1.9); }
  for (const q of streamsNear(u, v)) c = Math.min(c, q.d - q.stream.half - 2.5);
  for (const b of BRIDGES) { const [a, k] = onBridge(b, u, v); c = Math.min(c, Math.hypot(Math.max(0, Math.abs(a) - b.hl), Math.max(0, Math.abs(k) - b.hw)) - 1.2); }
  c = Math.min(c, Math.hypot(u - POND.u, v - POND.v) - POND.r - 5.2);
  for (const p of taken) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 1);
  for (const p of FOOTPRINTS) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - high);
  return c;
}
/** Where everything on the banks stands, worked out from the plan: [{ kind, u, v, r }], the same every time. */
export const bankProps = () => { const it = layBanks(); let r; do r = it.next(); while (!r.done); return r.value; };
function* layBanks() {
  const r = rng(0x2c11), out = [];
  const want = [['tree', 3.8, 5], ['stump', 3.3, 7], ['logs', 2.9, 5], ['barrels', 1.4, 8], ['snag', 1.7, 9], ['heap', 1.15, 14]];
  for (const [kind, size, n] of want) {
    let got = 0;
    for (let tries = 0; tries < 900 && got < n; tries++) {
      if (tries % 60 === 59) yield;
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 56, u = Math.cos(a) * d, v = Math.sin(a) * d;
      // A tree's limbs reach out over the roofs, and a dead one leans.
      if (roomAt(u, v, out, kind === 'tree' ? 3.5 : kind === 'snag' ? 0.8 : 0) < size) continue;
      if (out.some(p => p.kind === kind && Math.hypot(p.u - u, p.v - v) < 13)) continue;
      out.push({ kind, u, v, r: kind === 'tree' ? size + 0.5 : size, turn: r() * Math.PI * 2, seed: Math.floor(r() * 9999) }); got++;
    }
  }
  return out;
}
/** Lamp posts: one by each door, and along the track. [u, v, yaw] */
export function lampSpots() {
  const out = [];
  for (const s of STATIONS) { const [x, z] = hostToWorld(REGION_HOSTS[s.id], -3.1, s.structure === 'bank-gallery' ? 13.4 : 12.1); out.push([x - R0.x, z - R0.z, Math.atan2(s.face[0], s.face[1])]); }
  for (const [u, v, side] of [[33.6, -18, 1], [21.4, -10.4, -1], [-2.8, -4.5, 1], [-22.4, -17.5, -1], [-24.2, -33, 1], [-23.6, -47, -1]]) {
    const t = trackAt(R0.x + u, R0.z + v), off = 4.6 * side, p = t.track.line.reduce((b, q) => (Math.abs(q.s - t.s) < Math.abs(b.s - t.s) ? q : b));
    const x = p.x - p.tz * off, z = p.z + p.tx * off;
    out.push([x - R0.x, z - R0.z, Math.atan2(-(p.z - z), p.x - x)]);
  }
  return out;
}

function* buildBanks(shop) {
  const ctx = shop.ctx, { M } = ctx; const solids = [];
  const nodes = [];
  for (const p of yield* layBanks()) {
    const g = new THREE.Group(); g.name = `bank-${p.kind}-${nodes.length}`;
    g.position.set(p.u, land(p.u, p.v), p.v); g.rotation.y = p.turn;
    const r = rng(p.seed);
    if (p.kind === 'tree') {
      // The swamp's own giants, still standing here, broken off high.
      const h = 24 + r() * 12, rb = 1.75 + r() * 0.35;
      tree(ctx, g, rb * 0.62, rb, h, r() < 0.5 ? M.barkV : M.barkDarkV, 0, h / 2 - 0.5, 0, { seed: p.seed, broken: 3, flare: 0.35, cols: 26, rows: 20, depth: 0.2 });
      for (let i = 0; i < 3; i++) { const a = r() * 6.28, y = h * (0.55 + r() * 0.3), L = 3 + r() * 4; g.add(limb(ctx, [Math.cos(a) * rb * 0.5, y, Math.sin(a) * rb * 0.5], [Math.cos(a) * L, y + 2 + r() * 2, Math.sin(a) * L], 0.42, 0.14, M.barkDarkV, { seed: p.seed + i, broken: 0.6, cols: 10, rows: 9 })); }
      solids.push({ x: p.u, z: p.v, radius: rb * 1.2 });
    } else if (p.kind === 'stump') {
      const h = 1.5 + r() * 1.6, rb = 1.5 + r() * 0.35;
      tree(ctx, g, rb * 0.95, rb, h + 0.5, M.barkV, 0, h / 2 - 0.25, 0, { seed: p.seed, flare: 0.32, cols: 28, rows: 8, depth: 0.15, broken: r() < 0.5 ? 0.5 : 0 });
      solids.push({ x: p.u, z: p.v, radius: rb * 1.15 });
    } else if (p.kind === 'logs') {
      // Logs stacked for the sluices, between stakes.
      for (const [x, y, k] of [[-0.62, 0.3, 0], [0.02, 0.3, 1], [0.66, 0.3, 2], [-0.3, 0.84, 3], [0.36, 0.84, 4], [0.03, 1.37, 5]]) g.add(limb(ctx, [x, y, -2 + jag(k) * 0.3], [x, y, 2 - jag(k, 2) * 0.3], 0.31, 0.28, k % 2 ? M.barkV : M.barkDarkV, { seed: p.seed + k, cols: 12, rows: 8, depth: 0.05 }));
      for (const z of [-1.4, 1.4]) for (const s of [-1, 1]) cyl(ctx, g, 0.07, 0.09, 1.9, M.timberDark, s * 1.08, 0.75, z, 10);
      for (const z of [-1.5, 0, 1.5]) solids.push({ x: p.u + Math.sin(p.turn) * z, z: p.v + Math.cos(p.turn) * z, radius: 1.05 });
    } else if (p.kind === 'barrels') {
      for (const [x, z] of [[0, 0.5], [0.48, -0.36], [-0.5, -0.34]]) barrel(ctx, g, x, 0.52, z);
      solids.push({ x: p.u, z: p.v, radius: 0.98 });
    } else if (p.kind === 'snag') {
      const h = 7 + r() * 7; const t = tree(ctx, g, 0.26, 0.62, h, M.barkDarkV, 0, h / 2 - 0.4, 0, { seed: p.seed, broken: 1.6, flare: 0.5, cols: 14, rows: 14, depth: 0.1 });
      t.rotation.set((r() - 0.5) * 0.14, 0, (r() - 0.5) * 0.14);
      solids.push({ x: p.u, z: p.v, radius: 0.75 });
    } else {
      // Pitch dug from the streams and left to set: slumped lobes, not a ball.
      const pos = [], uv = [], col = [], idx = [], n = 18, rows = 6;
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, t = j / rows, k = 0.8 + 0.3 * noise3(Math.cos(a) * 1.5 + p.seed, t * 1.4, Math.sin(a) * 1.5, 7), R = 0.86 * Math.sqrt(1 - t * t * 0.98) * k; pos.push(Math.sin(a) * R, t * 0.62 * k - 0.06, Math.cos(a) * R); uv.push(a / 7, t / 7); const c = 0.2 + 0.1 * k * t; col.push(c, c * 0.9, c * 0.78); }
      for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const m = new THREE.Mesh(ctx.own(mesh(pos, uv, idx, col)), M.bank); m.castShadow = m.receiveShadow = ctx.t4; g.add(m);
      solids.push({ x: p.u, z: p.v, radius: 0.85 });
    }
    nodes.push(g);
    yield;
  }
  lampSpots().forEach(([u, v, yaw], i) => {
    const g = buildLampPost(shop.stock, 0);
    g.position.set(u, land(u, v) - 0.05, v); g.rotation.y = yaw; g.name = `region-lamp-${i}`;
    nodes.push(g); solids.push({ x: u, z: v, radius: 0.3 });
  });
  yield;
  return { nodes, solids };
}

/* ------------------------------------------------------------------ all of it */

/**
 * Build the region in its own frame (origin at its middle, y the world's). Yields `{ node }` for each finished thing, to be merged and stood
 * up by `country.js`, and bare yields in between. Returns { hosts, solids, animate, lamps }.
 */
export function* buildChannels(shop) {
  const ctx = shop.ctx;
  const solids = [];
  yield { node: buildTarways(ctx), live: true };
  const sluices = STREAMS.flatMap(s => s.sluices);
  yield { node: yield* buildHeadSluice(ctx, sluices.find(q => q.head)) };
  const hosts = [];
  const local = shopAt => (lx, lz) => { const [x, z] = hostToWorld(shopAt, lx, lz); return [x - R0.x, z - R0.z]; };
  let gear = null;
  for (const site of STATIONS) {
    const host = yield* ROOMS[site.structure](shop, site);
    const plan = REGION_HOSTS[site.id];
    host.group.position.set(plan.pos[0] - R0.x, land(plan.pos[0] - R0.x, plan.pos[1] - R0.z), plan.pos[1] - R0.z);
    host.group.rotation.y = Math.atan2(plan.face[0], plan.face[1]);
    const at = local(plan);
    for (const c of host.colliders) {
      if (c.r !== undefined) { const [x, z] = at(c.lx, c.lz); solids.push({ x, z, radius: c.r }); continue; }
      const long = Math.max(c.hw, c.hd), short = Math.min(c.hw, c.hd), n = Math.max(1, Math.ceil(long * 2 / (short * 1.3))), step = n > 1 ? (long * 2 - short * 2) / (n - 1) : 0;
      for (let i = 0; i < n; i++) { const o = n > 1 ? -long + short + i * step : 0; const [x, z] = c.hw >= c.hd ? at(c.lx + o, c.lz) : at(c.lx, c.lz + o); solids.push({ x, z, radius: short }); }
    }
    hosts.push({ site: plan, host });
    if (site.structure === 'wheelhouse') { const [ga, gr] = MILL_GEAR; const [u, v] = at(Math.sin(ga) * gr, CZ + Math.cos(ga) * gr); gear = [u, host.group.position.y + GEAR_Y, v]; }
    yield { node: host.group, host };
  }
  const mill = yield* buildMill(ctx, gear);
  yield { node: mill };
  solids.push(...mill.userData.solids);
  for (const q of sluices) if (!q.head) yield { node: yield* buildSluice(ctx, q) };
  for (const b of BRIDGES) yield { node: yield* buildBridge(ctx, b) };
  const works = yield* buildChannelsWorks(shop);
  solids.push(...works.solids);
  const banks = yield* buildBanks(shop);
  solids.push(...banks.solids);
  yield { nodes: banks.nodes };
  const flow = shop.M.flow;
  return {
    hosts, solids,
    animate(dt) {
      mill.userData.spin.rotation.z -= dt * 0.22;
      works.spin.rotation.x += dt * 0.16;
      for (const t of flow.userData.surfaceMaps || []) t.offset.y = (t.offset.y - dt * 0.035) % 1;
    }
  };
}
