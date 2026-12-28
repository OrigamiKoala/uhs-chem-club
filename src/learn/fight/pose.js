/**
 * pose.js — From the channels of `motion.js` to where each part of a body stands. One maths for the world's bosses, Thornmere's, and the pixel
 * ones at 3D Off. Matrices only: nothing here draws.
 */
import * as THREE from 'three';

/** What each part does with the channels of `motion.js`: turns about x, y and z, in radians. `s` is the side it hangs on. */
const JOINTS = [
  [/^(arm|limb|horn|feel|warp)/, (v, s, o) => o.kids ? up(v, s) : reach(v, s)],
  [/^wing[LR]$/, (v, s) => { const a = s < 0 ? 'L' : 'R'; return [-0.25 * v[a + 'lift'], s * 0.65 * v[a + 'yaw'], s * 0.85 * v[a + 'lift']]; }],
  [/^wing.b$/, (v, s) => { const a = s < 0 ? 'L' : 'R'; return [0, s * 0.5 * v[a + 'yaw'], s * (0.55 * v[a + 'lift'] - 0.3 * v[a + 'fold'])]; }],
  [/^fore/, (v, s) => { const a = s < 0 ? 'L' : 'R'; return [-0.75 * v[a + 'fold'] - 0.40 * v[a + 'lift'], s * 0.35 * v[a + 'yaw'], 0]; }],
  [/^(fist|claw|blade)/, (v, s) => { const a = s < 0 ? 'L' : 'R'; return [-0.45 * v[a + 'fold'] - 0.10 * v[a + 'lift'], s * 0.2 * v[a + 'yaw'], 0]; }],
  [/^nip/, (v, s) => { const a = s < 0 ? 'L' : 'R'; return [0, s * -0.42 * Math.max(0, v[a + 'yaw']) + s * 0.1 * v[a + 'fold'], 0]; }],
  [/^beam$/, v => [0, 0, 0.30 * (v.Rlift - v.Llift)]],
  [/^pan/, (v, s) => { const a = s < 0 ? 'L' : 'R'; return [-0.4 * v[a + 'yaw'], 0, -0.30 * (v.Rlift - v.Llift)]; }],
  [/^neck/, v => [0.45 * v.nod - 0.25 * v.jaw * (v.nod > 0 ? 0 : 1), 0.4 * v.look, 0]],
  [/^(head|house|face)/, v => [0.62 * v.nod, v.look, 0]],
  [/^pot$/, v => [0.85 * v.nod, 0.4 * v.look, 0.25 * v.roll]],
  [/^crown$/, v => [0.2 * v.nod, 0, 0]],
  [/^jaw$/, v => [0.45 * v.jaw, 0, 0]],
  [/^(jaw|pin)[LR]/, (v, s) => [0.05 * v.jaw, s * 0.42 * v.jaw, 0]],
  [/^(lamp|hook|pail|keg|cask|tail|yoke|root|web|wires)/, v => [0.6 * v.lean + 0.25 * v.nod, 0, -0.7 * v.roll]]
];
const up = (v, s) => { const a = s < 0 ? 'L' : 'R'; return [-0.62 * v[a + 'lift'], s * 0.80 * v[a + 'yaw'], s * 0.50 * v[a + 'lift']]; };
const reach = (v, s) => { const a = s < 0 ? 'L' : 'R'; return [-0.55 * v[a + 'lift'] - 0.25 * v[a + 'fold'], s * 0.55 * v[a + 'yaw'], s * 0.30 * v[a + 'lift']]; };

const armOf = (by, side) => ['fist', 'claw', 'blade', 'pan', 'wingb', 'wing', 'jaw', 'fore', 'horn', 'head', 'feel', 'warp', 'arm', 'pin'].map(n => by.get(n === 'wingb' ? `wing${side}b` : n + side)).find(Boolean) || by.get(side === 'L' ? 'limb1' : 'limb2') || null;

/** The pose of a set of parts as matrices: the one maths for a world's boss and a Thornmere one. */
export class Pose {
  constructor(parts) {
    this.parts = parts.filter(p => p.name !== 'ground').map((p, k) => { const m = /([LR])b?$/.exec(p.name), s = m ? (m[1] === 'L' ? -1 : 1) : Math.sign(p.pivot[0]) || 1; return { ...p, k, s, fn: JOINTS.find(([re]) => re.test(p.name))?.[1] || null, leg: /^leg/.test(p.name) ? { low: /b$/.test(p.name), n: k, front: p.pivot[2] >= 0 } : null, kids: parts.some(q => q.parent === p.name), world: new THREE.Matrix4(), loose: null, spin: 0 }; });
    this.by = new Map(this.parts.map(p => [p.name, p]));
    // A body with no arm on a side strikes with the foremost leg there, the innermost if they are level.
    for (const side of ['L', 'R']) if (!armOf(this.by, side)) { const s = side === 'L' ? -1 : 1, l = this.parts.filter(p => p.leg && !p.leg.low && p.s === s).sort((a, b) => b.pivot[2] - a.pivot[2] || Math.abs(a.pivot[0]) - Math.abs(b.pivot[0]))[0]; if (l) l.strikes = side; }
    this.order = []; const seen = new Set(); const add = p => { if (seen.has(p.name)) return; const u = p.parent && this.by.get(p.parent); if (u) add(u); seen.add(p.name); this.order.push(p); }; this.parts.forEach(add);
    this.root = new THREE.Matrix4(); this.e = new THREE.Euler(); this.q = new THREE.Quaternion(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1); this.T = new THREE.Matrix4(); this.R = new THREE.Matrix4(); this.mid = 1.2;
  }
  /** From the channels to a matrix for each part, in the body's own metres. */
  set(M, dt = 0) {
    const v = M.v, j = M.shake * 0.02, w = (k) => Math.sin(M.t * (31 + k * 7)) * j;
    // The body turns about its middle, not its feet: it leans with its weight.
    this.root.makeTranslation(w(1), v.y - v.sink * 0.55 + w(2), 0).multiply(this.T.makeTranslation(0, this.mid, 0)).multiply(this.R.makeRotationFromEuler(this.e.set(v.lean, 0, v.roll))).multiply(this.T.makeTranslation(0, -this.mid, 0));
    for (const p of this.order) {
      if (p.loose) { this.fly(p, dt); continue; }
      let r = p.fn ? p.fn(v, p.s, p) : [0, 0, 0]; if (p.leg) r = this.legOf(p, M); if (p.strikes) { const l = v[p.strikes + 'lift'], y = v[p.strikes + 'yaw']; r = [r[0] - 0.95 * Math.max(-0.2, l) - 0.3 * v[p.strikes + 'fold'], r[1] + p.s * 0.45 * y, r[2] + p.s * 0.30 * Math.max(0, l)]; } if (/^gyre/.test(p.name)) { const n = +p.name[4]; p.spin += dt * (M.spin ?? 1) * [1, -1.45, 2.1][n - 1]; r = [0, 0, 0]; r[[0, 2, 1][n - 1]] = p.spin + n * 0.55; } if (p.name === 'wheel') { p.spin += dt * (0.8 + M.anger * 3 + Math.abs(v.jaw) * 3); r = [0, 0, p.spin]; }
      const [x, y, z] = p.pivot, up = p.parent && this.by.get(p.parent); p.world.copy(up ? up.world : this.root);
      // Legs hang from a body that leans and sinks, but their feet are the ground's: they take half of it back.
      if (p.leg && !p.leg.low) p.world.makeTranslation(0, v.y - v.sink * 0.20, 0);
      p.world.multiply(this.T.makeTranslation(x, y, z)).multiply(this.R.makeRotationFromEuler(this.e.set(r[0], r[1], r[2], 'YXZ'))).multiply(this.T.makeTranslation(-x, -y, -z)); this.e.order = 'XYZ';
    }
  }
  legOf(p, M) { const v = M.v, L = p.leg, ph = M.stride * Math.PI + (((p.s > 0 ? 1 : 0) + (L.front ? 0 : 1)) % 2) * Math.PI, sw = Math.sin(ph) * M.walk, st = Math.max(0, L.front || !p.leg ? (p.s < 0 ? v.stepL : v.stepR) : 0), air = Math.min(1, Math.abs(v.y)); return L.low ? [Math.max(0, sw) * 0.40 + st * 0.55 + v.sink * 0.25, 0, 0] : [-sw * 0.28 - st * 0.62 - v.sink * 0.12 + air * 0.25, 0, p.s * v.sink * 0.10]; }

  /** Every part lets go: thrown out from the middle, falling, rolling to rest. */
  burst(power = 1) { let k = 0; for (const p of this.order) { if (p.loose) continue; const m = p.mid || [0, 0, 0], c = new THREE.Vector3(p.pivot[0] + m[0], p.pivot[1] + m[1], p.pivot[2] + m[2]).applyMatrix4(p.world), n = ++k, o = f => { const q = Math.sin(n * f) * 43758.5; return q - Math.floor(q); }, a = Math.atan2(c.x, c.z) + (o(12.9) - 0.5) * 1.2, s = (1.0 + 2.0 * o(78.2)) * power; p.loose = { c, m, rot: new THREE.Quaternion().setFromRotationMatrix(p.world), v: new THREE.Vector3(Math.sin(a) * s, (1.6 + 2.6 * o(37.7)) * power, Math.cos(a) * s * 0.7), w: new THREE.Vector3(o(1.1) - 0.5, o(2.3) - 0.5, o(3.7) - 0.5).multiplyScalar(5 * power), r: p.thin || Math.min(p.reach || 0.4, 0.7) * 0.55, wait: 0.35 * o(9.1) }; } }
  drop(name, dir = 1) { const p = this.by.get(name); if (!p || p.loose) return; const m = p.mid || [0, 0, 0]; p.loose = { c: new THREE.Vector3(p.pivot[0] + m[0], p.pivot[1] + m[1], p.pivot[2] + m[2]).applyMatrix4(p.world), m, rot: new THREE.Quaternion().setFromRotationMatrix(p.world), v: new THREE.Vector3(dir * 1.4, 2.2, 1.0), w: new THREE.Vector3(1.5, 1, -dir * 2.4), r: Math.min(p.reach || 0.4, 0.7) * 0.5, wait: 0 }; for (const q of this.parts) if (q.parent === name) this.drop(q.name, dir); }
  fly(p, dt) {
    const f = p.loose; if (f.wait > 0) { f.wait -= dt; } else if (dt > 0) {
      f.v.y -= 7.5 * dt; f.c.addScaledVector(f.v, dt); if (f.c.y < f.r) { f.c.y = f.r; if (f.v.y < -0.9) { f.bounce = true; f.v.y *= -0.28; } else f.v.y = 0; f.v.x *= Math.exp(-6 * dt); f.v.z *= Math.exp(-6 * dt); f.w.multiplyScalar(Math.exp(-5 * dt)); }
      // A long piece does not stand on its end: it topples until it lies along the ground.
      if (p.long && f.c.y < f.r + 0.25) { const a = this.a.set(0, 0, 0).setComponent(p.long - 1, 1).applyQuaternion(f.rot); if (Math.abs(a.y) > 0.12) { const h = Math.hypot(a.x, a.z) || 1e-3, k = -Math.sign(a.y) * Math.min(4.5, 1 + 5 * (1 - Math.abs(a.y))); f.rot.premultiply(this.q.setFromAxisAngle(this.b.set(h > 0.02 ? a.z / h : 1, 0, h > 0.02 ? -a.x / h : 0), -k * dt)); } }
      const s = f.w.length() * dt; if (s > 1e-5) f.rot.premultiply(this.q.setFromAxisAngle(this.a.copy(f.w).normalize(), s));
    }
    p.world.compose(f.c, f.rot, this.one).multiply(this.T.makeTranslation(-p.pivot[0] - f.m[0], -p.pivot[1] - f.m[1], -p.pivot[2] - f.m[2]));
  }
  gather() { for (const p of this.parts) p.loose = null; }
}

/** How each part lies when it has come off: its longest side along the ground, resting on its thinnest. `s` is what `shapeOf` gave. */
export function measure(pose, s) {
  for (const p of pose.parts) { const lo = [9, 9, 9], hi = [-9, -9, -9], n = Math.max(1, Math.floor(p.count / 300)); for (let i = p.start; i < p.start + p.count; i += n) for (let k = 0; k < 3; k++) { const v = s.pos[s.idx[i] * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } const d = [0, 1, 2].map(k => hi[k] - lo[k]), o = [0, 1, 2].sort((a, b) => d[b] - d[a]); p.long = d[o[0]] > 1.4 * d[o[1]] ? o[0] + 1 : 0; p.thin = Math.max(0.05, d[p.long ? o[1] : o[2]] * 0.42); }
}
/** The moving end of a side of a body: what a blow is thrown from. */
export const handOf = (by, side) => armOf(by, side) || [...by.values()].find(p => p.strikes === side) || null;
