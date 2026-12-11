/**
 * kits/gas-3d.js — The gas kit's glass, and the crowd of particles inside it, at `3D On`.
 *
 * The flat picture (`gas-draw.js`) is the table's own and what `3D Off` shows; this stands the same fact up in space. A cylinder, a
 * sealed box, a pair of pinhole chambers and the common tank are glass with a moving crowd in them: one body per dot the picture
 * draws (`dotsFor`), each going at a speed taken from the gas's own distribution at its temperature, in the room the planner
 * gives. So the player can WATCH the idea: the piston squeezes the crowd, the heater speeds it up, the lighter gas is the faster
 * crowd, a hole lets some out, two kinds of particle share a tank. Nothing is graded from the 3D: the fields are told what the
 * planners read (`rigRead`, `boxRead`, `pinholeRead`, `commonRead`), and the flat picture beneath says the same in numbers.
 *
 * Each particle is the gas's own molecule (helium a lone atom, nitrogen two balls on a triple bond, carbon dioxide a straight O=C=O), from
 * the 3D reaction kit's shapes (`ParticleField` `species`).
 *
 * `dress3d(f, state, c)` returns a Group whose `userData.sync(f, state)` re-sets the crowd whenever the table changes (a dial, a
 * piece moved into a place) and whose `userData.tick(dt, still)` moves it each frame (`still` holds it for reduced motion).
 */

import { ParticleField, speedQuantiles } from '../../engine/gas-particles.js';
import { buildBarrel, buildLid } from '../../engine/gas-props.js';
import { rigGeometry, boxGeometry, SHAPES, hitsLayout, closeUpRect, closeUpCrowd, barrelFill } from './gas-draw.js';
import { rigRead, boxRead, pinholeRead, commonRead, vapourDots, tubeRead, gaugeMax } from './gas-read.js';
import { dressTubeLens } from './gas-tube-lens.js';
import { isRevealed, isCommitted } from './commit-gate.js';
import { fixtureLayout } from '../layout.js';

const BONE = 0xd6cfb8;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** The radius a particle is drawn at, so the share of the room the particles fill is the planner's `crowd` (a real gas, squeezed). */
function trueRadius(crowd, count, volume, floor) {
  if (!(count > 0) || !(crowd > 0)) return floor;
  return Math.max(floor, Math.cbrt((3 * crowd * volume) / (4 * Math.PI * count)));
}

/** A mesh with the shadows a table prop has. */
function mesh(c, geo, mat, { cast = true } = {}) {
  const m = new c.THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

/* ------------------------------------------------------------------
   THE CYLINDER: glass, a piston, and the crowd between the wall and the piston
   ------------------------------------------------------------------ */

function dressRig(f, state, c) {
  const { THREE, scale: s, toPlate, box } = c;
  const group = new THREE.Group();
  group.name = 'gas-rig';
  const lay = fixtureLayout(f);
  const g = rigGeometry(f, lay);
  const vmax = f.props.vmax || 40;
  const items = g.cyls.map((cj, j) => {
    const b = cj.barrel;
    const len = (b.x1 - b.x0) * s;
    const dia = (b.y1 - b.y0) * s * 1.05;
    const r = dia / 2;
    const at = toPlate({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
    const cyl = new THREE.Group();
    cyl.position.set(at.x, c.ground + 0.002, at.z);
    cyl.add(buildBarrel(len, dia, { mats: c.mats }));
    const wet = Boolean(f.props.overWater);
    const field = new ParticleField({ own: c.own, kinds: wet ? [{ shape: 'circle', color: BONE }, { shape: 'circle', color: 0x8fb3cf }] : [{ shape: 'circle', color: BONE }], cap: 72, markUnit: c.scale });
    cyl.add(field.group);
    // Over water: a layer of water along the barrel's floor, the gas (and the vapour leaving the water) in the room above it.
    let water = null;
    if (wet) {
      water = mesh(c, new THREE.BoxGeometry(len * 0.97, dia * 0.22, dia * 0.6), c.own(new THREE.MeshStandardMaterial({ color: 0x4a6f8c, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false })), { cast: false });
      water.position.y = r - dia * 0.31 + dia * 0.11;
      cyl.add(water);
    }
    // The piston: a steel plate across the bore, on a rod that leaves by the right-hand end.
    const plate = mesh(c, new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.012, 28), c.mats.labSteel);
    plate.rotation.z = Math.PI / 2;
    plate.position.y = r;
    cyl.add(plate);
    const rod = mesh(c, new THREE.CylinderGeometry(0.004, 0.004, 1, 8), c.mats.labSteel);
    rod.rotation.z = Math.PI / 2;
    rod.position.y = r;
    cyl.add(rod);
    let weight = null;
    if (cj.c.hold === 'P') {
      weight = mesh(c, new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.028, 18), c.mats.labCast);
      weight.rotation.z = Math.PI / 2;
      weight.position.y = r;
      cyl.add(weight);
    }
    if (cj.c.hold === 'V') { plate.visible = false; rod.visible = false; }
    const gauge = gaugeHead(c, r * 0.45);
    gauge.position.set(-len / 2 + 0.015, dia + 0.012, 0);
    cyl.add(gauge);
    group.add(cyl);
    return { j, cj, len, dia, r, field, plate, rod, weight, gauge, water };
  });
  // The close-up (`closeUp`): a small glass box right of the barrel holding that many litres of the gas, enlarged, particles to size.
  let close = null;
  if (f.props.closeUp != null) {
    const R = closeUpRect(f, g, lay);
    const side = (R.x1 - R.x0) * s;
    const ht = side * 0.5;
    const at = toPlate({ x: (R.x0 + R.x1) / 2, y: (R.y0 + R.y1) / 2 });
    const cube = new THREE.Group();
    cube.position.set(at.x, c.ground + 0.002, at.z);
    const glass = mesh(c, new THREE.BoxGeometry(side, ht, side), c.mats.labGlass, { cast: false });
    glass.position.y = ht / 2;
    glass.receiveShadow = false;
    cube.add(glass);
    const field = new ParticleField({ own: c.own, kinds: [{ shape: 'circle', color: BONE }], cap: 72, markUnit: c.scale });
    cube.add(field.group);
    group.add(cube);
    close = { field, side, ht };
  }
  const syncClose = (live, q) => {
    if (!close) return;
    const { count, share } = closeUpCrowd(live, q);
    const h = close.side / 2 - 0.004;
    const box3 = { x0: -h, x1: h, y0: 0.004, y1: close.ht - 0.004, z0: -h, z1: h };
    const vol = (2 * h) * (2 * h) * (close.ht - 0.008);
    // The share of the box the particles fill is the planner's crowd at this volume (as on the flat plate).
    const radius = Math.cbrt((3 * share * vol * (q.V / live.props.closeUp)) / (4 * Math.PI * Math.max(1, q.dots)));
    close.field.set({ box: box3, radius: Math.max(radius, 0.0015), groups: [{ count, speeds: speedQuantiles(q.gasKey, q.T, Math.max(1, count)), species: q.gasKey }] });
  };
  // Where the piston stands for a room `V`, and the room the gas has there.
  const place = (it, live, V, P) => {
    const frac = barrelFill(it.cj.c, V, live.props.vmax || vmax);
    const px = -it.len / 2 + frac * it.len;
    const inner = it.dia * 0.31;
    const box3 = { x0: -it.len / 2 + 0.012, x1: Math.max(-it.len / 2 + 0.03, px - 0.007), y0: it.water ? it.r - inner + it.dia * 0.22 : it.r - inner, y1: it.r + inner, z0: -inner, z1: inner };
    it.plate.position.x = px;
    const rodLen = Math.max(0.01, it.len / 2 + 0.03 - px);
    it.rod.scale.set(1, rodLen, 1);
    it.rod.position.x = px + rodLen / 2;
    if (it.weight) it.weight.position.x = Math.min(it.len / 2 - 0.02, px + 0.06);
    if (it.gauge?.userData?.needle) {
      const pFrac = clamp(P / (it.pmax || live.props.pmax || 1000), 0, 1);
      it.gauge.userData.needle.rotation.y = -Math.PI * 0.75 + pFrac * Math.PI * 1.5;
    }
    return box3;
  };
  group.userData.sync = (live, st) => {
    const reads = rigRead(st, live.id);
    items.forEach(it => {
      const q = reads[it.j];
      if (!q) return;
      it.live = live; it.q = q; it.pmax = gaugeMax(st, live);
      // A free piston catches up with the heater (`tick`): until it does, the gas has the room it had, and pushes harder than the weight.
      const V = it.cj.c.hold === 'P' && Number.isFinite(it.shownV) ? it.shownV : q.V;
      it.shownV = V;
      const box3 = place(it, live, V, q.P * (q.V / V));
      const vol = (box3.x1 - box3.x0) * (box3.y1 - box3.y0) * (box3.z1 - box3.z0);
      const base = it.dia * 0.045;
      const radius = live.props.trueSize ? trueRadius(q.crowd, q.dots, vol, base * 0.8) : base;
      const { all, vap } = vapourDots(live, q);
      const groups = [{ count: all - vap, speeds: speedQuantiles(q.gasKey, q.T, all - vap), species: q.gasKey }];
      if (it.water) groups.push({ count: vap, speeds: speedQuantiles('H2O', q.T, vap), species: 'H2O', reenter: true });
      it.field.set({ box: box3, radius, groups, pull: live.props.attractions ? q.pullShare : 0 });
      if (it.j === 0) syncClose(live, q);
    });
  };
  group.userData.tick = (dt, still) => items.forEach(it => {
    if (it.q && it.cj.c.hold === 'P' && Math.abs(it.shownV - it.q.V) > 1e-4) {
      it.shownV = still ? it.q.V : it.shownV + (it.q.V - it.shownV) * (1 - Math.exp(-Math.max(0, dt) / 0.45));
      it.field.reshape(place(it, it.live, it.shownV, it.q.P * (it.q.V / it.shownV)));
    }
    it.field.tick(dt, still);
    if (it.j === 0 && close) close.field.tick(dt, still);
  });
  group.userData.sync(f, state);
  return group;
}

/* ------------------------------------------------------------------
   THE SEALED BOX: a glass cube of gas with a gauge head on its roof, its side wall and its floor
   ------------------------------------------------------------------ */

/** A gauge head facing +y: a brass bezel, a dark face, and a needle that turns about the face's axis. */
function gaugeHead(c, r) {
  const { THREE } = c;
  const head = new THREE.Group();
  head.add(mesh(c, new THREE.CylinderGeometry(r, r * 1.08, 0.016, 24), c.mats.labBrass));
  const face = mesh(c, new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.004, 24), c.own(new THREE.MeshStandardMaterial({ color: 0x14130f, roughness: 0.7, metalness: 0.1 })), { cast: false });
  face.position.y = 0.009;
  head.add(face);
  const needle = new THREE.Group();
  const bar = mesh(c, new THREE.BoxGeometry(0.003, 0.003, r * 0.8), c.own(new THREE.MeshStandardMaterial({ color: 0xd99423, roughness: 0.5, metalness: 0.2 })), { cast: false });
  bar.position.set(0, 0.012, -r * 0.4);
  needle.add(bar);
  head.add(needle);
  head.userData.needle = needle;
  return head;
}

function dressBox(f, state, c) {
  const { THREE, scale: s, toPlate, box } = c;
  const group = new THREE.Group();
  group.name = 'gas-box';
  const lay = fixtureLayout(f);
  const g = boxGeometry(f, lay);
  const v = g.vessel;
  const w = (v.x1 - v.x0) * s;
  const d = (v.y1 - v.y0) * s;
  const h = w * 0.72;
  const at = toPlate({ x: (v.x0 + v.x1) / 2, y: (v.y0 + v.y1) / 2 });
  const body = new THREE.Group();
  body.position.set(at.x, c.ground + 0.002, at.z);
  group.add(body);
  // The stand and the glass.
  body.add(mesh(c, new THREE.BoxGeometry(w * 1.06, 0.014, d * 1.06), c.mats.labCast));
  const glass = mesh(c, new THREE.BoxGeometry(w, h, d), c.mats.labGlass, { cast: false });
  glass.position.y = 0.014 + h / 2;
  glass.receiveShadow = false;
  body.add(glass);
  // The twelve edges of the cube: thin steel bars, so it reads as a vessel and not as a block.
  const bar = 0.006;
  for (const sy of [0, 1]) for (const sz of [-1, 1]) {
    const e = mesh(c, new THREE.BoxGeometry(w + bar, bar, bar), c.mats.labSteel);
    e.position.set(0, 0.014 + sy * h, sz * d / 2);
    body.add(e);
  }
  for (const sy of [0, 1]) for (const sx of [-1, 1]) {
    const e = mesh(c, new THREE.BoxGeometry(bar, bar, d + bar), c.mats.labSteel);
    e.position.set(sx * w / 2, 0.014 + sy * h, 0);
    body.add(e);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const e = mesh(c, new THREE.BoxGeometry(bar, h, bar), c.mats.labSteel);
    e.position.set(sx * w / 2, 0.014 + h / 2, sz * d / 2);
    body.add(e);
  }
  const gr = Math.min(w, d) * 0.15;
  const roof = gaugeHead(c, gr);
  roof.position.set(0, 0.014 + h + 0.008, 0);
  body.add(roof);
  const sideHead = gaugeHead(c, gr);
  const sideMount = new THREE.Group();
  sideMount.position.set(w / 2 + 0.008, 0.014 + h / 2, 0);
  sideMount.rotation.z = -Math.PI / 2;
  sideMount.add(sideHead);
  body.add(sideMount);
  // The floor's gauge hangs from a stub pipe that leaves the base toward the player, because a gauge under the box could not be seen.
  const floorHead = gaugeHead(c, gr);
  const floorMount = new THREE.Group();
  floorMount.position.set(0, 0.03, d / 2 + gr * 1.6);
  floorMount.add(floorHead);
  body.add(floorMount);
  const stub = mesh(c, new THREE.CylinderGeometry(0.006, 0.006, gr * 1.7, 8), c.mats.labBrass);
  stub.rotation.x = Math.PI / 2;
  stub.position.set(0, 0.02, d / 2 + gr * 0.8);
  body.add(stub);
  const field = new ParticleField({ own: c.own, kinds: [{ shape: 'circle', color: BONE }], cap: 72, markUnit: c.scale });
  body.add(field.group);
  const needleAngle = (P, max) => -2.2 + 4.4 * clamp(P / max, 0, 1);
  group.userData.sync = (live, st) => {
    const q = boxRead(st, live.id);
    const box3 = { x0: -w / 2 + 0.012, x1: w / 2 - 0.012, y0: 0.014 + 0.012, y1: 0.014 + h - 0.012, z0: -d / 2 + 0.012, z1: d / 2 - 0.012 };
    field.set({ box: box3, radius: Math.min(w, d) * 0.04, groups: [{ count: q.dots, speeds: speedQuantiles(q.gasKey, q.T, q.dots), species: q.gasKey }] });
    const a = needleAngle(q.P, live.props.gaugeMax || 600);
    roof.userData.needle.rotation.y = a;
    sideHead.userData.needle.rotation.y = a;
    floorHead.userData.needle.rotation.y = a;
  };
  group.userData.tick = (dt, still) => field.tick(dt, still);
  group.userData.sync(f, state);
  return group;
}

/* ------------------------------------------------------------------
   THE PINHOLE: low glass chambers, each full of the gas that is still in it
   ------------------------------------------------------------------ */

function dressPinhole(f, state, c) {
  const { THREE, scale: s, toPlate, box } = c;
  const group = new THREE.Group();
  group.name = 'gas-pinhole';
  const n = (f.props.chambers || []).length;
  const lay = fixtureLayout(f);
  const lastDial = lay.dials.length ? Math.max(...lay.dials.map(d => d.y)) : box.y0 + 8;
  const cw = (f.size.w - 4) / n;
  const hu = f.props.chamberH ?? 12;
  const lidH = 0.05;
  const items = [];
  for (let i = 0; i < n; i++) {
    const ux = box.x0 + 2 + i * cw + (cw - 2) / 2;
    const uy = (f.props?.dialsBelow ? box.y0 + 8.5 : lastDial + 7) + hu / 2;
    const p = toPlate({ x: ux, y: uy });
    const cyl = new THREE.Group();
    cyl.position.set(p.x, c.ground + 0.002, p.z);
    cyl.add(buildLid((cw - 2) * s, hu * s, lidH, { mats: c.mats }));
    const field = new ParticleField({ own: c.own, kinds: [{ shape: 'circle', color: BONE }], cap: 72, markUnit: c.scale });
    cyl.add(field.group);
    // The hole: a dark ring in the right-hand wall, half-way along it, where the particles the stopwatch lets out leave.
    const hw = (cw - 2) * s;
    const holeRing = mesh(c, new THREE.TorusGeometry(hu * s * 0.07, 0.0012, 6, 18), c.mats.labSteel, { cast: false });
    holeRing.rotation.y = Math.PI / 2;
    holeRing.position.set(hw / 2 - 0.012, lidH / 2, 0);
    cyl.add(holeRing);
    const holeDisc = mesh(c, new THREE.CircleGeometry(hu * s * 0.07, 18), c.own(new THREE.MeshBasicMaterial({ color: 0x050504 })), { cast: false });
    holeDisc.rotation.y = Math.PI / 2;
    holeDisc.position.set(hw / 2 - 0.0125, lidH / 2, 0);
    cyl.add(holeDisc);
    group.add(cyl);
    items.push({ i, field, w: (cw - 2) * s, d: hu * s });
  }
  group.userData.sync = (live, st) => {
    const r = pinholeRead(st, live.id);
    items.forEach(it => {
      const ch = r.chambers[it.i];
      if (!ch) return;
      const count = Math.round(24 * ch.left);
      const box3 = { x0: -it.w / 2 + 0.014, x1: it.w / 2 - 0.014, y0: 0.006, y1: lidH - 0.006, z0: -it.d / 2 + 0.014, z1: it.d / 2 - 0.014 };
      it.field.set({ box: box3, radius: 0.0045, groups: [{ count, speeds: speedQuantiles(ch.gas, live.props.T ?? 300, Math.max(count, 1)), species: ch.gas }], hole: { x: box3.x1, y: (box3.y0 + box3.y1) / 2, z: 0 } });
    });
  };
  group.userData.tick = (dt, still) => items.forEach(it => it.field.tick(dt, still));
  group.userData.sync(f, state);
  return group;
}

/* ------------------------------------------------------------------
   THE COMMON TANK: every tank opened into it, each gas its own shape of particle
   ------------------------------------------------------------------ */

function dressCommon(f, state, c) {
  const { THREE, scale: s, toPlate, box } = c;
  const group = new THREE.Group();
  group.name = 'gas-common';
  const top = f.props.top ?? 8.5;
  const tankH = f.props.tankH ?? 30;
  const wu = f.size.w * 0.46;
  const lidH = 0.08;
  const p = toPlate({ x: box.x0 + f.size.w * 0.50 + wu / 2, y: box.y0 + top + tankH / 2 });
  const cyl = new THREE.Group();
  cyl.position.set(p.x, c.ground + 0.002, p.z);
  cyl.add(buildLid(wu * s, tankH * s, lidH, { mats: c.mats }));
  const field = new ParticleField({ own: c.own, kinds: SHAPES.map(shape => ({ shape, color: BONE })), cap: 72, markUnit: c.scale });
  cyl.add(field.group);
  group.add(cyl);
  const W = wu * s;
  const D = tankH * s;
  group.userData.sync = (live, st) => {
    const rd = commonRead(st, live.id);
    const box3 = { x0: -W / 2 + 0.016, x1: W / 2 - 0.016, y0: 0.008, y1: lidH - 0.008, z0: -D / 2 + 0.016, z1: D / 2 - 0.016 };
    field.set({
      box: box3, radius: 0.0042,
      groups: rd.parts.slice(0, SHAPES.length).map(part => {
        const count = Math.max(1, Math.round(part.n * 12));
        return { count, speeds: speedQuantiles(part.gas, rd.T, count), species: part.gas };
      })
    });
  };
  group.userData.tick = (dt, still) => field.tick(dt, still);
  group.userData.sync(f, state);
  return group;
}

/**
 * The glass and the crowd of one fixture, or null when the fixture has none of its own (a scale, a plaque, a marker). The tube keeps
 * its lid and its flat picture of the fronts, because a front is a profile along a line and not a crowd.
 */
export function gasDress(f, state, c) {
  const { THREE, scale: s, toPlate, box } = c;
  if (f.kind === 'rig') return dressRig(f, state, c);
  if (f.kind === 'box') return dressBox(f, state, c);
  if (f.kind === 'pinhole') return dressPinhole(f, state, c);
  if (f.kind === 'common') return dressCommon(f, state, c);
  if (f.kind === 'hits') return dressHits(f, state, c);
  if (f.kind === 'tube') {
    const group = new THREE.Group();
    const lay = fixtureLayout(f);
    const lastDial = lay.dials.length ? Math.max(...lay.dials.map(d => d.y)) : box.y0 + 8;
    const lid = buildLid((f.size.w - 8) * s, 5.6 * s, 0.026, { mats: c.mats });
    const ty = f.props?.dialsBelow ? box.y0 + 9.5 : lastDial + 5;
    const p = toPlate({ x: box.x0 + f.size.w / 2, y: ty + 2.7 });
    lid.position.set(p.x, c.ground + 0.002, p.z);
    group.add(lid);
    if (f.props.lens) {
      const read = st => { const r = tubeRead(st, f.id); const shut = Boolean(f.props.gate) && !isRevealed(st, f.id) && !isCommitted(st, f.props.gate, f); const gated = shut || ((f.props.hideUntilCommit || []).includes('ring') && !isRevealed(st, f.id) && !(f.props.gate && isCommitted(st, f.props.gate, f))); return { ends: r.ends, fa: r.fronts[0], fb: r.fronts[1], L: r.length, ring: r.ringFromLeft, met: r.met, gated }; };
      const lens = dressTubeLens(f, state, c, read);
      group.add(lens);
      group.userData.sync = (live, st) => lens.userData.sync(live, st);
      group.userData.tick = (dt, still) => lens.userData.tick(dt, still);
    }
    return group;
  }
  return null;
}


/**
 * The wall-hit chambers at 3D On: each a glass box (its edges in steel) with its particles as balls flying the same paths as the flat
 * picture's, light ones fast and small, heavy ones slow and large; a ball flashes brighter for a moment as it meets a wall.
 */
function dressHits(f, state, c) {
  const { THREE, scale: s, toPlate, ground, box, own } = c;
  const group = new THREE.Group();
  group.name = 'gas-hits-3d';
  const cols = hitsLayout(f);
  const edgeMat = own(new THREE.LineBasicMaterial({ color: 0x8d8a84 }));
  const ball = own(new THREE.SphereGeometry(1, 12, 8));
  const tints = [0xe8e1d2, 0xb7ae9c];
  const at = (x, y) => toPlate({ x: box.x0 + x, y: box.y0 + y });
  const crowds = cols.map((col, i) => {
    const H = col.ch.h * s * 0.6;
    const a = at(col.ch.x0, col.ch.y0); const b = at(col.ch.x0 + col.ch.w, col.ch.y0 + col.ch.h);
    const glass = new THREE.LineSegments(own(new THREE.EdgesGeometry(new THREE.BoxGeometry(Math.abs(b.x - a.x), H, Math.abs(b.z - a.z)))), edgeMat);
    glass.position.set((a.x + b.x) / 2, ground + H / 2 + 0.002, (a.z + b.z) / 2);
    group.add(glass);
    const mat = own(new THREE.MeshStandardMaterial({ color: tints[i % 2], roughness: 0.35, metalness: 0.1 }));
    const meshes = col.parts.map(() => { const m = new THREE.Mesh(ball, mat); m.scale.setScalar(col.r * s); m.castShadow = true; group.add(m); return m; });
    return { col, meshes, H };
  });
  let t = 0;
  const place = () => {
    for (const cr of crowds) {
      const pts = cr.col.at(t);
      pts.forEach((q, k) => {
        const p = at(q.x, q.y);
        // Height rides its own wave in the box, so the crowd fills the glass rather than sliding on its floor.
        const h = cr.col.r * s + (cr.H - 2 * cr.col.r * s) * Math.abs(Math.sin((q.x + q.y) * 0.7 + k));
        cr.meshes[k].position.set(p.x, ground + 0.002 + h, p.z);
      });
    }
  };
  place();
  group.userData.tick = (dt, still) => {
    if (still) return;
    t += Math.min(0.05, Math.max(0, dt));
    place();
  };
  return group;
}
