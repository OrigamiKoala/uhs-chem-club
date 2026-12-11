/**
 * gas-particles.js — The gas itself, standing up in space: particles moving in a vessel, bouncing off its walls.
 *
 * WHY THIS FILE EXISTS (the 2026-10-23 Bellows pass, audit U1 and C10). Where shape or position is the idea, the 3D object is the
 * instrument. A gas is the clearest case on the bench: its pressure is particles knocking on a wall, its temperature is how fast they
 * go, its volume is the room they roam in, a mixture is two kinds of them in one vessel, and a leak is some of them finding a hole. A
 * flat picture of a few dots with streaks said all that without letting anyone watch it. So the glass over a cylinder, a chamber or a
 * box is now full of real moving particles, and the numbers they move by are the planners':
 *
 *   - ONE BODY PER DOT. The flat picture draws one dot per twelfth of a mole (`dotsFor`); the field draws the same number, so twice
 *     the gas is twice the particles in both.
 *   - THE SPEEDS ARE THE SPEED SCREEN'S. Each particle takes a speed from the gas's own Maxwell-Boltzmann distribution at its
 *     temperature (`speedBins`, stratified so every picture of one gas at one temperature is the same crowd). Heating speeds each
 *     one up; a lighter gas is faster at one temperature.
 *   - THE ROOM IS THE VOLUME. The vessel's length is the room the planner gives, so squeezing the piston squeezes the crowd.
 *   - THE SIZE IS THE SIZE (stage 'real gases'): `trueSize` draws each particle at the share of the room the planner says it takes.
 *
 * Particles do not collide with one another here (that is the ideal gas, and the picture says so); they knock the walls. Nothing is
 * random at runtime: every position and direction is a hash of the particle's index, so the same gas is the same crowd on every
 * machine. Reduced motion holds the crowd still. Nothing in it is lit. A kind that names its gas (`species`, a `GASES` key) is drawn as
 * that gas's molecule, balls and sticks in element colours (the 3D reaction kit's shapes, `molecules3d.js`), sized so its outermost ball
 * reaches the particle radius and turning as it flies; a kind with no species is a bead of the kit's shape.
 *
 * Pure over THREE (no DOM), so `verify:bench` builds it in Node.
 */

import * as THREE from 'three';
import { speedBins, GASES } from './gasdata.js';
import { molecule } from './molecules3d.js';

/** The strike marks' life and length: the flat plate's own (`gas-flat.js`, `kits/gas-crowd.js`), so both settings draw one hit alike. */
const STRIKE_LIFE = 0.5;
const PUSH_UNIT = 4600;
const markLength = push => Math.min(4.6, 1.0 + push / PUSH_UNIT);
const MARK_CAP = 96;
const PULL_CAP = 48;
const PULL_ZONE = 2.4;

/** The kit's own shapes for the gases of a mixture, in the order the gases first appear (circle, square, triangle, diamond). */
const GEOMETRY = {
  circle: () => new THREE.SphereGeometry(1, 10, 8),
  square: () => new THREE.BoxGeometry(1.5, 1.5, 1.5),
  triangle: () => new THREE.TetrahedronGeometry(1.35),
  diamond: () => new THREE.OctahedronGeometry(1.3)
};

function h32(a) {
  a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
  a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
}
/** The same number for the same (particle, purpose) on every machine. */
export const hashUnit = (i, k = 0) => h32((i + 1) * 7919 + (k + 1) * 104729);

/** How fast a picture lets a particle go: metres per second of the gas, as table-plate metres per second. */
export const VISUAL_SPEED = 0.0011;

/**
 * `n` speeds (m/s) of a gas at `T` kelvin, one from each equal slice of its Maxwell-Boltzmann distribution, slowest first. A crowd of
 * these has the shape the speed screen draws, so the picture and the screen are one fact.
 */
export function speedQuantiles(gasKey, T, n, bins = 96) {
  if (n <= 0) return [];
  const vmax = Math.max(900, Math.sqrt((8.314 * T * 2) / (GASES[gasKey].M / 1000)) * 3.4);
  const mass = speedBins(gasKey, T, bins, vmax);
  const total = mass.reduce((a, b) => a + b, 0) || 1;
  const out = [];
  let acc = 0;
  let bin = 0;
  const dv = vmax / bins;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * total;
    while (bin < bins - 1 && acc + mass[bin] < u) { acc += mass[bin]; bin++; }
    const frac = mass[bin] > 0 ? (u - acc) / mass[bin] : 0.5;
    out.push((bin + Math.min(1, Math.max(0, frac))) * dv);
  }
  return out;
}

/** Which particle takes which rank: a fixed shuffle, so one particle stays the fast one (or the slow one) as the gas is heated. */
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export function rankOf(i, n) {
  if (n <= 1) return 0;
  // A step of about 0.618 n that shares no factor with n visits every rank exactly once.
  let step = Math.max(1, Math.round(n * 0.6180339887));
  while (gcd(step, n) !== 1) step++;
  return (i * step) % n;
}

/**
 * A field of particles in a box. Make one with `ParticleField.make(THREE-less opts)`, add `field.group` to the scene, call
 * `set(...)` whenever the gas changes and `tick(dt, still)` every frame.
 */
export class ParticleField {
  /**
   * @param {{own: (m: THREE.Material) => THREE.Material, kinds?: {shape: string, color: number}[], cap?: number}} o
   *   `kinds` is one entry per gas in the vessel; `cap` the most particles one kind can hold.
   */
  constructor({ own, kinds = [{ shape: 'circle', color: 0xd6cfb8 }], cap = 72, markUnit = 0 }) {
    this.group = new THREE.Group();
    this.group.name = 'gas-particles';
    this.cap = cap;
    this.own = own;
    // Strike marks (Bellows why-audit W): each bounce off a wall leaves a short amber bar on that wall, as long as the hit's push
    // (`markUnit` metres per table unit of `markLength`; 0 turns them off), fading over `STRIKE_LIFE`.
    this.markUnit = markUnit;
    this.marks = [];
    this.pull = 0;
    this.hole = null;
    if (markUnit > 0) {
      this.markMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), own(new THREE.MeshBasicMaterial({ color: 0xe59b24 })), MARK_CAP);
      this.markMesh.count = 0; this.markMesh.frustumCulled = false; this.markMesh.name = 'gas-strikes';
      this.group.add(this.markMesh);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PULL_CAP * 6), 3));
      this.pullLines = new THREE.LineSegments(geo, own(new THREE.LineBasicMaterial({ color: 0xe59b24, transparent: true, opacity: 0.7 })));
      this.pullLines.frustumCulled = false; this.pullLines.name = 'gas-pull';
      geo.setDrawRange(0, 0);
      this.group.add(this.pullLines);
    }
    this.kinds = kinds.map((k, ki) => {
      const mat = own(new THREE.MeshStandardMaterial({ color: k.color, roughness: 0.38, metalness: 0.2 }));
      const mesh = new THREE.InstancedMesh(GEOMETRY[k.shape || 'circle'](), mat, cap);
      mesh.castShadow = false;
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.name = `gas-kind-${ki}`;
      this.group.add(mesh);
      const kind = {
        mesh, count: 0, shown: 0, gone: new Uint8Array(cap), M: 1, species: null, balls: null, sticks: null, ki,
        pos: new Float32Array(cap * 3), vel: new Float32Array(cap * 3), speed: new Float32Array(cap), dir: new Float32Array(cap * 3)
      };
      if (k.species) this.setSpecies(kind, k.species);
      return kind;
    });
    this.clock = 0;
    this.box = { x0: -0.1, x1: 0.1, y0: 0, y1: 0.1, z0: -0.05, z1: 0.05 };
    this.radius = 0.006;
    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.s = new THREE.Vector3();
    this.p = new THREE.Vector3();
    this.seeded = this.kinds.map(() => 0);
    // Directions are fixed per particle: only the speed changes when a gas is heated.
    this.kinds.forEach((k, ki) => {
      for (let i = 0; i < cap; i++) {
        const u = hashUnit(i, 11 + ki * 5) * 2 - 1;
        const a = hashUnit(i, 12 + ki * 5) * Math.PI * 2;
        const r = Math.sqrt(Math.max(0, 1 - u * u));
        k.dir[i * 3] = r * Math.cos(a);
        k.dir[i * 3 + 1] = u;
        k.dir[i * 3 + 2] = r * Math.sin(a);
      }
    });
  }

  /**
   * Set the gas.
   * @param {{box: {x0,x1,y0,y1,z0,z1}, radius: number, groups: {count: number, speeds: number[]}[]}} o
   *   `speeds` are the particles' speeds in m/s, one per particle in rank order (`speedQuantiles`); the field shuffles them with `rankOf`.
   */
  set({ box, radius, groups, pull = 0, hole = null }) {
    this.box = { ...box };
    this.radius = radius;
    this.pull = Math.max(0, Math.min(0.95, pull || 0));
    this.hole = hole;
    if (this.pullLines) this.pullLines.material.opacity = Math.min(0.9, this.pull * 4);
    groups.forEach((g, ki) => {
      const k = this.kinds[ki];
      if (!k) return;
      if (g.species !== undefined) this.setSpecies(k, g.species);
      k.M = g.M || (k.species && GASES[k.species]?.M) || 1;
      k.reenter = Boolean(g.reenter);
      const n = Math.max(0, Math.min(this.cap, Math.round(g.count)));
      // The ones the planner no longer counts leave through the hole; with no hole they simply go. Ones that come back are whole again.
      if (hole && n < k.count) {
        for (let i = n; i < k.count; i++) {
          const dx = hole.x + 0.02 - k.pos[i * 3]; const dy = hole.y - k.pos[i * 3 + 1]; const dz = hole.z - k.pos[i * 3 + 2];
          const L = Math.hypot(dx, dy, dz) || 1; const sp = Math.max(k.speed[i], 0.25);
          k.vel[i * 3] = (dx / L) * sp; k.vel[i * 3 + 1] = (dy / L) * sp; k.vel[i * 3 + 2] = (dz / L) * sp;
          // It turns for the hole at once: a first short step along its way out.
          for (let a = 0; a < 3; a++) k.pos[i * 3 + a] += k.vel[i * 3 + a] * 0.02;
          k.gone[i] = 0;
        }
        k.shown = Math.max(k.shown, k.count);
      } else if (!hole || n > k.count) k.shown = n;
      for (let i = 0; i < n; i++) k.gone[i] = 0;
      for (let i = 0; i < n; i++) {
        const sp = (g.speeds[rankOf(i, n)] ?? g.speeds[g.speeds.length - 1] ?? 0) * VISUAL_SPEED;
        k.speed[i] = sp;
        // The first time a particle appears it starts at its own place in the box.
        if (i >= this.seeded[ki] || k.pos[i * 3] > box.x1) {
          k.pos[i * 3] = box.x0 + radius + hashUnit(i, 1 + ki * 7) * Math.max(1e-6, box.x1 - box.x0 - 2 * radius);
          k.pos[i * 3 + 1] = box.y0 + radius + hashUnit(i, 2 + ki * 7) * Math.max(1e-6, box.y1 - box.y0 - 2 * radius);
          k.pos[i * 3 + 2] = box.z0 + radius + hashUnit(i, 3 + ki * 7) * Math.max(1e-6, box.z1 - box.z0 - 2 * radius);
        }
        for (let a = 0; a < 3; a++) k.vel[i * 3 + a] = Math.sign(k.vel[i * 3 + a] || k.dir[i * 3 + a]) * Math.abs(k.dir[i * 3 + a]) * sp;
      }
      this.seeded[ki] = Math.max(this.seeded[ki], n);
      k.count = n;
      k.shown = Math.max(n, k.shown);
      k.mesh.count = k.shown;
    });
    this.kinds.forEach((k, ki) => { if (ki >= groups.length) { k.count = 0; k.shown = 0; k.mesh.count = 0; if (k.balls) { k.balls.count = 0; k.sticks.count = 0; } } });
    this.constrain();
    this.write();
  }

  /** Draw kind `k` as the molecule of `species` (a formula), or as its bead when `species` is null. */
  setSpecies(k, species) {
    if (k.species === species) return;
    if (k.balls) { this.group.remove(k.balls, k.sticks); k.balls = null; k.sticks = null; }
    k.species = species || null;
    k.mesh.visible = !k.species;
    if (!k.species) return;
    const mol = molecule(k.species);
    k.mol = mol;
    const ballMat = this.own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.08 }));
    const stickMat = this.own(new THREE.MeshStandardMaterial({ color: 0xa49c8c, roughness: 0.5, metalness: 0.15 }));
    const nb = Math.max(1, mol.atoms.length) * this.cap;
    const ns = Math.max(1, mol.bonds.reduce((a, b) => a + b[2], 0)) * this.cap;
    k.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), ballMat, nb);
    k.sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7, 1, true), stickMat, ns);
    for (const m of [k.balls, k.sticks]) { m.frustumCulled = false; m.castShadow = false; m.count = 0; this.group.add(m); }
    const col = new THREE.Color();
    for (let i = 0; i < this.cap; i++) mol.atoms.forEach((a, j) => k.balls.setColorAt(i * mol.atoms.length + j, col.set(a.colour)));
  }

  /** Move the box's walls (a piston catching up) without touching the gas. */
  reshape(box) {
    this.box = { ...box };
    this.constrain();
  }

  /** Pull every particle back inside the (possibly smaller) box. */
  constrain() {
    const { x0, x1, y0, y1, z0, z1 } = this.box;
    const r = this.radius;
    const lo = [x0 + r, y0 + r, z0 + r];
    const hi = [x1 - r, y1 - r, z1 - r];
    for (const k of this.kinds) {
      for (let i = 0; i < k.count; i++) {
        for (let a = 0; a < 3; a++) {
          const j = i * 3 + a;
          if (hi[a] < lo[a]) { k.pos[j] = (lo[a] + hi[a]) / 2; continue; }
          if (k.pos[j] < lo[a]) k.pos[j] = lo[a];
          else if (k.pos[j] > hi[a]) k.pos[j] = hi[a];
        }
      }
    }
  }

  /** Advance every particle by `dt` seconds; reduced motion holds them still. */
  tick(dt, still = false) {
    // Reduced motion: the ones on their way out are simply gone.
    if (still) {
      let dropped = false;
      for (const k of this.kinds) if (k.shown > k.count) { k.shown = k.count; dropped = true; }
      if (dropped) this.write();
      return;
    }
    if (!(dt > 0)) return;
    const step = Math.min(dt, 0.05);
    this.clock += step;
    const { x0, x1, y0, y1, z0, z1 } = this.box;
    const r = this.radius;
    const lo = [x0 + r, y0 + r, z0 + r];
    const hi = [x1 - r, y1 - r, z1 - r];
    const zone = Math.max(r * PULL_ZONE, (x1 - x0) * 0.06);
    const marking = this.markUnit > 0;
    for (const m of this.marks) m.age += step;
    if (marking) this.marks = this.marks.filter(m => m.age < STRIKE_LIFE).slice(-MARK_CAP);
    this.pulled = [];
    for (const k of this.kinds) {
      for (let i = 0; i < k.count; i++) {
        let pulled = -1;
        for (let a = 0; a < 3; a++) {
          const j = i * 3 + a;
          if (hi[a] <= lo[a]) { k.pos[j] = (lo[a] + hi[a]) / 2; continue; }
          let v = k.vel[j];
          // Closing on a wall, the neighbours behind pull the particle back: its speed into that wall is cut by the pull's share.
          let f = 1;
          if (this.pull > 0 && ((v > 0 && hi[a] - k.pos[j] < zone) || (v < 0 && k.pos[j] - lo[a] < zone))) { f = 1 - this.pull; pulled = a * 2 + (v > 0 ? 1 : 0); }
          let p = k.pos[j] + v * f * step;
          let wall = 0;
          if (p < lo[a]) { p = lo[a] + (lo[a] - p); v = Math.abs(v); wall = -1; }
          else if (p > hi[a]) { p = hi[a] - (p - hi[a]); v = -Math.abs(v); wall = 1; }
          k.pos[j] = Math.min(hi[a], Math.max(lo[a], p));
          k.vel[j] = v;
          if (wall < 0 && a === 1 && k.reenter) {
            // A water molecule meets the water and goes back in; another leaves the surface somewhere else.
            const u = Math.floor(this.clock * 97) + i * 31;
            k.pos[i * 3] = lo[0] + hashUnit(u, 77) * Math.max(0, hi[0] - lo[0]);
            k.pos[i * 3 + 2] = lo[2] + hashUnit(u, 78) * Math.max(0, hi[2] - lo[2]);
            continue;
          }
          if (wall && marking) {
            const at = [k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2]];
            at[a] = wall < 0 ? (a === 0 ? x0 : a === 1 ? y0 : z0) : (a === 0 ? x1 : a === 1 ? y1 : z1);
            this.marks.push({ a, at, push: k.M * Math.abs(v * f) / VISUAL_SPEED, age: 0 });
          }
        }
        if (pulled >= 0 && this.pull > 0.005) this.pulled.push([k, i, pulled]);
      }
      // The ones leaving fly straight out through the hole and are gone once past it.
      for (let i = k.count; i < k.shown; i++) {
        if (k.gone[i]) continue;
        for (let a = 0; a < 3; a++) k.pos[i * 3 + a] += k.vel[i * 3 + a] * step;
        if (!this.hole || k.pos[i * 3] > this.hole.x + 0.02) k.gone[i] = 1;
      }
      while (k.shown > k.count && k.gone[k.shown - 1]) k.shown--;
    }
    this.write();
    if (marking) this.writeMarks();
  }

  /** The strike marks and the pull lines into their meshes. */
  writeMarks() {
    const m = this.m; const p = this.p; const s = this.s; const q = this.q.identity();
    let n = 0;
    for (const mk of this.marks) {
      const fade = 1 - mk.age / STRIKE_LIFE;
      if (fade <= 0) continue;
      const len = markLength(mk.push) * this.markUnit * Math.max(0.3, fade);
      const thin = Math.max(this.radius * 0.35, 0.0009);
      p.set(mk.at[0], mk.at[1], mk.at[2]);
      // A bar lying along the wall: thin across the wall, `len` along it.
      if (mk.a === 0) s.set(thin, len, thin * 1.4); else if (mk.a === 1) s.set(len, thin, thin * 1.4); else s.set(len, thin * 1.4, thin);
      m.compose(p, q, s);
      this.markMesh.setMatrixAt(n++, m);
      if (n >= MARK_CAP) break;
    }
    this.markMesh.count = n;
    this.markMesh.instanceMatrix.needsUpdate = true;
    const pos = this.pullLines.geometry.attributes.position;
    let L = 0;
    const all = [];
    for (const k of this.kinds) for (let i = 0; i < k.count; i++) all.push([k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2]]);
    for (const [k, i, w] of this.pulled || []) {
      const a = w >> 1; const sgn = w & 1 ? 1 : -1;
      const me = [k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2]];
      const near = all.filter(o => (o[a] - me[a]) * sgn < -1e-6).map(o => [o, Math.hypot(o[0] - me[0], o[1] - me[1], o[2] - me[2])]).sort((u, v) => u[1] - v[1]).slice(0, 2);
      for (const [o] of near) {
        if (L >= PULL_CAP) break;
        pos.setXYZ(L * 2, me[0], me[1], me[2]); pos.setXYZ(L * 2 + 1, o[0], o[1], o[2]); L++;
      }
    }
    this.pullLines.geometry.setDrawRange(0, L * 2);
    pos.needsUpdate = true;
  }

  /** Write the particles' places into their instanced bodies. */
  write() {
    for (const k of this.kinds) {
      if (k.species) { this.writeMolecules(k); continue; }
      for (let i = 0; i < k.shown; i++) {
        this.p.set(k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2]);
        this.s.setScalar(k.gone[i] ? 0 : this.radius);
        this.m.compose(this.p, this.q, this.s);
        k.mesh.setMatrixAt(i, this.m);
      }
      k.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** Write kind `k`'s molecules: each turns about its own axis, faster as it flies faster. */
  writeMolecules(k) {
    const mol = k.mol;
    const u = this.radius / Math.max(0.3, mol.radius);
    const q = this.q; const p = this.p; const s = this.s; const m = this.m;
    const a = new THREE.Vector3(); const b = new THREE.Vector3(); const d = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0);
    const off = new THREE.Vector3(); const ref = new THREE.Vector3(); const qs = new THREE.Quaternion();
    const world = mol.atoms.map(() => new THREE.Vector3());
    let bi = 0; let si = 0;
    for (let i = 0; i < k.shown; i++) {
      const spin = (0.6 + 2.2 * hashUnit(i, 41 + k.ki)) * (1 + k.speed[i] * 3);
      q.setFromAxisAngle(ref.set(k.dir[i * 3 + 2], k.dir[i * 3], k.dir[i * 3 + 1]).normalize(), hashUnit(i, 43 + k.ki) * 6.283 + this.clock * spin);
      const cx = k.pos[i * 3]; const cy = k.pos[i * 3 + 1]; const cz = k.pos[i * 3 + 2];
      mol.atoms.forEach((at, j) => {
        world[j].set(at.x * u, at.y * u, at.z * u).applyQuaternion(q).add(p.set(cx, cy, cz));
        s.setScalar(k.gone[i] ? 0 : at.r * u * (mol.single ? 1 : 0.92));
        m.compose(world[j], qs.identity(), s);
        k.balls.setMatrixAt(bi++, m);
      });
      ref.set(0, 0, 1).applyQuaternion(q);
      for (const [x, y, order] of mol.bonds) {
        a.copy(world[x]); b.copy(world[y]); d.subVectors(b, a);
        const L = d.length(); if (L < 1e-9) continue; d.divideScalar(L);
        const rr = 0.11 * u * (order > 1 ? 0.72 : 1);
        off.crossVectors(d, ref); if (off.lengthSq() < 1e-9) off.crossVectors(d, up); off.normalize().multiplyScalar(rr * 2.1);
        qs.setFromUnitVectors(up, d);
        for (let n = 0; n < order; n++) {
          const sh = order === 1 ? 0 : n - (order - 1) / 2;
          p.addVectors(a, b).multiplyScalar(0.5).addScaledVector(off, sh);
          s.set(k.gone[i] ? 0 : rr, k.gone[i] ? 0 : L, k.gone[i] ? 0 : rr); m.compose(p, qs, s);
          k.sticks.setMatrixAt(si++, m);
        }
      }
    }
    k.balls.count = bi; k.sticks.count = si;
    k.balls.instanceMatrix.needsUpdate = true; k.sticks.instanceMatrix.needsUpdate = true;
    if (k.balls.instanceColor) k.balls.instanceColor.needsUpdate = true;
    k.mesh.count = k.shown;
  }

  /** A reading for tests: the number of particles standing, per kind. */
  counts() { return this.kinds.map(k => k.count); }
}
