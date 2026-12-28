/**
 * arena3d.js — An assault at 3D On, seen from inside the rig. It turns what the rules say (`sim.js`) into a body that moves, things in the
 * air and marks on the ground, works out what the sight is on, and holds the camera while the assault lasts. It decides nothing.
 *
 * THE GROUND. `origin` is the boss's own spot and `dir` points from it to the player's line, `dist` metres off. The rules' `x` runs along that
 * line, to the player's right. A danger that lands on the line is marked by a lane running to it from the boss, because the ground at the
 * player's own feet is under the glass.
 */
import * as THREE from 'three';
import { Fx, MARK } from './fx3d.js';
import { sweepAt } from './sim.js';

const EYE = 1.68, FOV = 68; const rnd = (a, b) => a + (b - a) * Math.random(); const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** How far through its warning a thing leaves the boss; the rest is its flight. */
export const LEAVES = { bolt: 0.42, wave: 0.45, seeker: 0.12, zone: 1, wall: 1, charge: 1, sweep: 1, beam: 1 };
const FIRE = new Set(['fire', 'slag', 'flame', 'ember', 'pour']);
const BEAMS = { fire: [1.0, 0.42, 0.10], steam: [0.82, 0.84, 0.84], water: [0.55, 0.66, 0.70], acid: [0.55, 0.78, 0.26], arc: [1.0, 0.86, 0.58] };
const WAVES = { dust: [0.95, 0.78, 0.55], fire: [1.0, 0.44, 0.12], steam: [0.9, 0.9, 0.88], water: [0.66, 0.76, 0.78], acid: [0.60, 0.82, 0.32], arc: [1.0, 0.86, 0.56] };

export class Arena3D {
  /**
   * @param {{ root: THREE.Object3D, camera: THREE.PerspectiveCamera, body, motion, boss, origin: THREE.Vector3, dir: THREE.Vector3, dist: number, half: number,
   *   groundAt: (x, z) => number, pool?, light?: number, phone?: boolean, orb?: { object: THREE.Object3D, heart: THREE.Vector3, turn: (dt: number, rate: number, glow: number) => void } }} o
   */
  constructor(o) {
    Object.assign(this, o); this.f = o.dir.clone().negate().setY(0).normalize(); this.right = new THREE.Vector3().crossVectors(this.f, new THREE.Vector3(0, 1, 0)).normalize(); this.line = o.origin.clone().addScaledVector(o.dir, o.dist);
    this.fx = new Fx(o.root, { light: o.light ?? 0.6, ground: o.origin.y, air: o.boss.air, pool: o.pool, phone: o.phone }); this.rig = new THREE.Group(); this.rig.name = 'fight-orb'; if (o.orb) this.rig.add(o.orb.object); this.rig.visible = false; o.camera.add(this.rig);
    this.sight = { x: 0, y: 0 }; this.yaw = 0; this.pitch = 0; this.roll = 0; this.kick = 0; this.bob = 0; this.trauma = 0; this.fov = FOV; this.fovKick = 0; this.sag = 0; this.held = new Map(); this.in = 0; this.out = null; this.t = 0; this.pose = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 60 };
    this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.c = new THREE.Vector3(); this.ray = new THREE.Ray(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.ripple = 0; this.color = new THREE.Color(o.boss.shot); this.burnT = 0;
  }

  /** A place on the ground in the world: `x` along the player's line, `z` metres from it toward the boss. */
  spot(x, z = 0, y = 0, out = new THREE.Vector3()) { out.copy(this.line).addScaledVector(this.right, x).addScaledVector(this.f, z); const g = this.groundAt(out.x, out.z); out.y = (Number.isFinite(g) ? g : this.origin.y) + y; return out; }

  /** The camera is taken from wherever it is; `leave` gives it back there. */
  enter() { const c = this.camera; this.pose.p.copy(c.position); this.pose.q.copy(c.quaternion); this.pose.fov = c.fov; this.in = 0; this.out = null; this.rig.visible = false; }
  leave(sec = 0.9) { this.out = { t: 0, sec, p: this.camera.position.clone(), q: this.camera.quaternion.clone(), fov: this.camera.fov }; this.clear(); }
  get left() { return Boolean(this.out && this.out.t >= this.out.sec); }
  clear() { for (const [, v] of this.held) this.dropView(v); this.held.clear(); for (const l of this.fx.lanes) { l.mesh.visible = false; l.on = false; } for (const r of this.fx.rings) r.mesh.visible = false; for (const b of this.fx.beams) b.outer.visible = b.inner.visible = false; for (const p of this.fx.pools) p.mesh.visible = false; }

  /* ------------------------------------------------------------ the sight */

  /** What the sight is on. `auto`: the sight finds its own target (touch, and a player on keys alone). */
  aim(s, inp) {
    const cam = this.camera; cam.updateMatrixWorld(); const weak = Object.keys(s.open), seekers = s.haz.filter(h => h.kind === 'seeker' && !h.gone && h.t > h.at * 0.12);
    if (inp.auto) { let to = null; const near = seekers.sort((p, q) => (p.at - p.t) - (q.at - q.t))[0]; if (near && near.at - near.t < 2.0) to = this.held.get(near.id)?.m?.position; if (!to && weak.length) to = this.body.at(weak[0], this.a); if (!to) to = this.body.at('weak1', this.a); if (to) { this.b.copy(to).project(cam); if (this.b.z < 1) { const k = 1 - Math.exp(-14 * (inp.dt || 0.016)); this.sight.x += (clamp(this.b.x, -0.95, 0.95) - this.sight.x) * k; this.sight.y += (clamp(this.b.y, -0.95, 0.95) - this.sight.y) * k; } } }
    else { this.sight.x = inp.sx; this.sight.y = inp.sy; }
    this.ray.origin.setFromMatrixPosition(cam.matrixWorld); this.ray.direction.set(this.sight.x, this.sight.y, 0.5).unproject(cam).sub(this.ray.origin).normalize();
    const on = (p, r) => this.ray.distanceSqToPoint(p) < r * r; let best = null, bd = 1e9; this.target = null;
    for (const h of seekers) { const m = this.held.get(h.id)?.m; if (!m) continue; const d = m.position.distanceTo(this.ray.origin); if (on(m.position, 0.42 + d * 0.035) && d < bd) { bd = d; best = { seeker: h.id }; this.target = m.position; } }
    if (best) return best;
    for (const w of weak) { const p = this.body.at(w, this.c); if (on(p, this.body.size(w) * 1.15 + 0.16)) { this.target = p; return { weak: w }; } }
    for (const m of this.body.meshes) { const g = m.geometry.boundingSphere; this.b.copy(g.center).applyMatrix4(m.matrixWorld); if (on(this.b, g.radius * this.body.scale * 0.72)) { const d = Math.max(1, this.ray.direction.dot(this.b.clone().sub(this.ray.origin)) - g.radius * this.body.scale * 0.3); this.target = this.ray.at(d, this.c); return { body: true }; } }
    this.target = this.ray.at(30, this.c); return {};
  }

  heart(out) { if (this.orb) { this.orb.object.updateWorldMatrix(true, false); return this.orb.object.localToWorld(out.copy(this.orb.heart)); } return this.camera.localToWorld(out.set(0.34, -0.26, -0.8)); }

  /* ------------------------------------------------------------ what happens */

  shake(n) { this.trauma = Math.min(1, this.trauma + n); }
  event(e, s) {
    const { fx, motion: M, body } = this, h = e.h;
    switch (e.type) {
      case 'tell': this.show(h); break;
      case 'shot': {
        const from = this.heart(new THREE.Vector3()), to = (this.target || this.ray.at(30, new THREE.Vector3())).clone(); if (e.on !== 'seeker') to.add(this.c.set(rnd(-0.12, 0.12), rnd(-0.12, 0.12), rnd(-0.12, 0.12))); fx.shot(from, to); fx.bloom(from, [1, 0.72, 0.36], this.orb ? 0.16 : 0.10, 0.05, 0.8); if (fx.shotI % 3 === 0) fx.flash(from, 0xffb060, 3, 0.07); this.kick = Math.min(1, this.kick + 0.45);
        if (e.on) { const back = this.c.copy(from).sub(to).normalize(); fx.spray(to, e.on === 'weak' ? 7 : 3, { speed: e.on === 'weak' ? 7 : 4.5, dir: back, spread: 0.7, size: e.on === 'weak' ? 0.13 : 0.08, life: 0.35 }); fx.bloom(to, e.on === 'weak' ? [1, 0.86, 0.6] : [1, 0.6, 0.26], e.on === 'weak' ? 1.0 : 0.5, 0.09); if (e.on === 'weak') { M.hit(0.10); if (fx.shotI % 2) fx.flash(to, 0xffb060, 8, 0.1); } else if (e.on === 'body') M.flash = Math.max(M.flash, 0.10); }
        break;
      }
      case 'land_blow': this.land(h); break;
      case 'land_shot': { const v = this.held.get(h.id); if (v?.m && !h.hit) { fx.puff(v.m.position, 3, { size: 0.7, grow: 1.4, life: 0.7 }); } break; }
      case 'hurt': this.shake(0.75); this.sag = 1; this.fovKick -= 4; { const p = this.camera.localToWorld(this.a.set(0, -0.1, -1.2)); fx.spray(p, 18, { speed: 5, color: [1, 0.4, 0.2], size: 0.09 }); fx.flash(p, 0xff4a20, 14, 0.25); } break;
      case 'parry': { const p = this.camera.localToWorld(this.a.set(0, -0.05, -1.4)).clone(); fx.spray(p, 46, { speed: 13, dir: this.f, spread: 0.8, size: 0.13, life: 0.6, g: 6 }); fx.bloom(p, [1, 0.88, 0.62], 2.6, 0.16); fx.flash(p, 0xffc070, 34, 0.25); this.shake(0.35); this.fovKick += 5; const v = this.held.get(h.id); if (v?.m) { const m = v.m; v.m = null; this.returned = (this.returned || []); this.returned.push({ m, a: m.position.clone(), t: 0 }); } if (h.kind === 'charge') { M.cancel(); M.hit(1); fx.slam(this.spot(h.x, 2.4, 0, this.b), 1.6); } else M.hit(0.5); break; }
      case 'perfect': this.fovKick += 9; break;
      case 'popped': { const v = this.held.get(h.id); if (v?.m) { fx.spray(v.m.position, 26, { speed: 7, size: 0.12 }); fx.bloom(v.m.position, [1, 0.6, 0.25], 1.8, 0.16); fx.puff(v.m.position, 5, { size: 0.6, grow: 1.6 }); fx.flash(v.m.position, 0xffa040, 12, 0.2); } break; }
      case 'dash': this.roll += e.dir * -0.10; this.fovKick += 5; { const p = this.spot(s.you.x, 0.6, 0.05, this.a); fx.puff(p, 4, { r: 0.4, size: 0.7, grow: 1.4, life: 0.6, out: 1.5, rise: 0.4, alpha: 0.4 }); } break;
      case 'land': this.sag = Math.max(this.sag, 0.35); break;
      case 'crack': this.boom(body.at(e.weak, this.a), 1.3); M.cancel(); M.hit(1); this.shake(0.4); break;
      case 'down': M.setMode('down'); M.hit(1); this.boom(body.at('weak1', this.a), 1.6); this.shake(0.6); break;
      case 'up': M.setMode('fight'); M.roar(0.8); break;
      case 'rage': M.anger = 1; M.roar(1.0); this.shake(0.5); fx.slam(this.at0(), 2.4, { fire: false }); break;
      case 'burst': { const from = this.heart(new THREE.Vector3()), to = body.at('weak1', new THREE.Vector3()); this.lance = { t: 0, from, to }; this.shake(0.55); this.fovKick += 10; this.kick = 1.6; fx.flash(to, 0xffc070, 60, 0.5); this.boom(to, 2); M.hit(0.9); break; }
      case 'broken': M.setMode('broken'); M.hit(1); this.shake(0.8); for (const k of ['weak1', 'weak2']) this.boom(body.at(k, this.a), 1.4); break;
      case 'finisher': { const from = this.heart(new THREE.Vector3()), to = body.at('weak1', new THREE.Vector3()); this.lance = { t: 0, from, to, big: true }; this.shake(1); this.fovKick += 14; fx.flash(to, 0xffd090, 110, 0.8); this.boom(to, 3); M.hit(1.6); break; }
      case 'floored': this.sag = 2.2; this.shake(1); break;
      default:
    }
  }
  at0() { return this.a.copy(this.body.group.position); }
  boom(at, k = 1) { const p = at.clone(), fx = this.fx; fx.bloom(p, [1, 0.86, 0.6], 1.9 * k, 0.12); fx.bloom(p, [1, 0.5, 0.18], 3.2 * k, 0.24, 0.8); fx.spray(p, Math.round(34 * k), { speed: 11, size: 0.15, life: 0.8, g: 9 }); fx.puff(p, Math.round(7 * k), { r: 0.6 * k, size: 1.0 * k, grow: 2.6 * k, life: 1.3, rise: 1.6, color: [0.30, 0.27, 0.25] }); fx.chunks(p, Math.round(7 * k), { speed: 6, size: 0.09, floor: this.groundAt(p.x, p.z) || this.origin.y }); fx.flash(p, 0xff9040, 22 * k, 0.3); }

  /* ------------------------------------------------------------ what is coming */

  show(h) {
    const v = { h, lanes: [], m: null, ring: null, beam: null, pool: null }; this.held.set(h.id, v); const lead = LEAVES[h.kind] ?? 1; const hold = h.kind === 'beam' ? h.stay : h.kind === 'sweep' ? h.span * 0.7 : 0.05;
    this.motion.strike(h.kind === 'charge' ? 'charge' : h.kind, h.limb, Math.max(0.16, h.at * lead), hold, h.kind === 'zone' && (h.look === 'slam') ? h.x : null);
    const lane = (x0, x1, col = MARK[h.kind], z0 = -1.0, z1 = this.dist - 3.0) => { const l = this.fx.lanes.find(q => !q.on); if (!l) return; l.on = true; l.x0 = x0; l.x1 = x1; l.z0 = z0; l.z1 = z1; this.lay(l); l.u.color.value.set(...col); l.u.fill.value = 0; l.u.on.value = 0; l.u.hit.value = 0; l.mesh.visible = true; v.lanes.push(l); };
    const W = this.half + 0.9;
    if (h.kind === 'zone' || h.kind === 'bolt' || h.kind === 'charge') lane(h.x - h.r, h.x + h.r);
    if (h.kind === 'wall') { if (h.x - h.r > -W) lane(-W, h.x - h.r); if (h.x + h.r < W) lane(h.x + h.r, W); }
    if (h.kind === 'sweep') lane(-W, W, MARK.sweep, 1.7, 3.0);
    if (h.kind === 'wave') lane(-W, W, MARK.wave, 0.9, 2.0);
  }
  /** Lay a lane on the ground, rise and fall with it. */
  lay(l) { const p = l.g.attributes.position; for (let i = 0; i < p.count; i++) { const row = Math.floor(i / 2) / 10, z = l.z1 + (l.z0 - l.z1) * row; this.spot(i % 2 ? l.x1 : l.x0, z, 0.035, this.a); p.setXYZ(i, this.a.x, this.a.y, this.a.z); l.g.attributes.uv.setXY(i, i % 2, row); } p.needsUpdate = true; l.g.attributes.uv.needsUpdate = true; l.u.size.value.set(Math.abs(l.x1 - l.x0), Math.abs(l.z1 - l.z0)); }
  dropView(v) { for (const l of v.lanes) { l.on = false; l.mesh.visible = false; } if (v.m) this.fx.free(v.m); v.m = null; if (v.ring) { v.ring.mesh.visible = false; v.ring.busy = false; } if (v.beam) { v.beam.outer.visible = v.beam.inner.visible = false; v.beam.busy = false; } if (v.pool) { v.pool.mesh.visible = false; v.pool.busy = false; } }

  land(h) {
    const fx = this.fx, fire = FIRE.has(h.look); const p = this.spot(h.x, 2.5, 0.05, this.b).clone();
    if (h.kind === 'zone') {
      if (h.look === 'erupt') { for (let i = 0; i < 7; i++) fx.spike(this.spot(h.x + rnd(-h.r, h.r) * 0.8, 0.8 + i * 0.75, 0, this.a), rnd(0.8, 1.5)); fx.puff(p, 9, { r: h.r, size: 1, grow: 2.2, rise: 2.4 }); fx.chunks(p, 14, { speed: 6, r: h.r }); this.shake(0.3); }
      else if (h.look === 'arc') { this.bolt(p); this.shake(0.3); }
      else if (h.look === 'pool') { fx.slam(p, 0.7, { fire: this.boss.shot === 0xff6b2b }); }
      else { fx.slam(p, h.r, { fire }); this.shake(h.look === 'slam' ? 0.55 : 0.32); if (h.look === 'slam') this.ripple = 0.5; }
      if (h.look === 'scrap' || h.look === 'salt' || h.look === 'slag') fx.chunks(p, 10, { speed: 7, size: 0.16, r: 0.5 });
    } else if (h.kind === 'wall') { for (const l of this.held.get(h.id)?.lanes || []) for (let k = 0; k < 3; k++) { const q = this.spot(l.x0 + (l.x1 - l.x0) * (k + 0.5) / 3, 2.4, 0.05, this.a).clone(); if (h.look === 'erupt') { fx.spike(q, rnd(1, 1.7)); fx.spike(this.spot(l.x0 + (l.x1 - l.x0) * Math.random(), rnd(1, 5), 0, this.a), rnd(1, 1.8)); } fx.slam(q, 1.0, { fire: h.look === 'fire' }); } this.shake(0.65); }
    else if (h.kind === 'charge') { fx.slam(this.spot(h.x, 1.6, 0.05, this.a).clone(), h.r); this.shake(0.8); }
    else if (h.kind === 'wave') { fx.puff(this.spot(h.x, 0.5, 0, this.a), 5, { r: 2, size: 0.8, grow: 1.4 }); this.shake(0.2); }
  }
  /** A stroke of current from the body to the ground. */
  bolt(p, from = null) { const a = from || this.body.at(this.body.marks.spark1 ? (Math.random() < 0.5 ? 'spark1' : 'spark2') : 'weak2', new THREE.Vector3()), n = 34, side = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const u = i / n; side.set(rnd(-1, 1), rnd(-0.6, 0.6), rnd(-1, 1)).multiplyScalar(0.30 * Math.sin(u * Math.PI)); this.c.lerpVectors(a, p, u).add(side); this.fx.sparks.put(this.c.x, this.c.y, this.c.z, 0, 0, 0, { life: rnd(0.10, 0.22), size: 0.42, color: [1, 0.88, 0.62], cool: 0.4 }); } this.fx.spray(p, 20, { speed: 8, size: 0.10, color: [1, 0.86, 0.6] }); this.fx.bloom(p, [1, 0.9, 0.7], 2.0, 0.12); this.fx.flash(p, 0xffe0b0, 26, 0.16); this.fx.puff(p, 4, { r: 0.3, size: 0.6, grow: 1.2 }); }

  flight(s, dt) {
    const fx = this.fx, M = this.motion, seen = new Set();
    for (const h of s.haz) {
      const v = this.held.get(h.id); if (!v) continue; seen.add(h.id); const u = clamp(h.t / h.at, 0, 1), past = Math.max(0, h.t - h.at), lead = (LEAVES[h.kind] ?? 1) * h.at;
      for (const l of v.lanes) { l.u.fill.value = u; l.u.on.value = Math.min(1, h.t * 7) * (past > 0 ? Math.max(0, 1 - past / 0.25) : 0.75 + 0.25 * Math.sin(this.t * (8 + 22 * u))); l.u.hit.value = past > 0 ? Math.max(0, 1 - past / 0.12) : 0; }
      if (h.kind === 'charge' && h.t < h.at) { for (const l of v.lanes) { l.x0 = h.x - h.r; l.x1 = h.x + h.r; this.lay(l); } }
      if (h.kind === 'bolt') this.fly(h, v, s, dt, lead);
      if (h.kind === 'seeker') this.hunt(h, v, s, dt);
      if (h.kind === 'zone' && past === 0 && ['drop', 'slag', 'salt', 'scrap', 'pool'].includes(h.look)) this.fall(h, v, u, dt);
      if (h.kind === 'zone' && h.look === 'pool') this.lie(h, v, past);
      if (h.kind === 'wave' && h.t > lead) this.roll_(h, v, (h.t - lead) / (h.at - lead), dt);
      if (h.kind === 'sweep') this.swing(h, s, dt);
      if (h.kind === 'beam') this.burn(h, v, s, dt, past);
      if (h.kind === 'zone' && h.look === 'erupt' && u > 0.35 && Math.random() < dt * 40) { const p = this.spot(h.x + rnd(-h.r, h.r), rnd(0.5, 5), 0.02, this.a); fx.chunks(p, 1, { speed: 2, size: 0.06, r: 0.1 }); fx.puff(p, 1, { size: 0.4, grow: 0.8, life: 0.5, out: 0.4 }); }
      if (h.kind === 'charge' && u > 0.72 && Math.random() < dt * 50) fx.puff(this.a.copy(this.body.group.position), 2, { r: 1.2, size: 1, grow: 1.8, out: 2 });
    }
    for (const [id, v] of this.held) if (!seen.has(id)) { this.dropView(v); this.held.delete(id); }
    if (this.returned) { for (const r of this.returned) { r.t += dt / 0.24; const to = this.body.at('weak1', this.a); r.m.position.lerpVectors(r.a, to, Math.min(1, r.t)); fx.trail(r.m.userData.stuff?.trail, r.m.position); if (r.t >= 1) { this.boom(to, 0.9); fx.free(r.m); M.hit(0.4); r.done = true; } } this.returned = this.returned.filter(r => !r.done); }
  }
  from(h, out) { return h.limb === 'head' || h.limb === 'body' ? this.body.at('muzzle', out) : this.body.limb(h.limb === 'both' ? (h.id % 2 ? 'armL' : 'armR') : h.limb, out); }
  fly(h, v, s, dt, lead) {
    if (!v.m) { v.m = this.fx.thing(h.look || 'slag'); if (!v.m) return; v.k = v.m.scale.x; } const m = v.m, S = m.userData.stuff;
    if (h.t < lead) { this.from(h, m.position); m.scale.setScalar(v.k * smooth(h.t / lead)); if (Math.random() < dt * 40) this.fx.trail(S.trail, m.position, 0.7); v.a = m.position.clone(); return; }
    if (!v.a) v.a = this.from(h, new THREE.Vector3()); if (!v.gone) { v.gone = true; this.fx.spray(v.a, 10, { speed: 5 }); this.fx.bloom(v.a, S.burn, 1.4, 0.1, 0.7); }
    const u = clamp((h.t - lead) / (h.at - lead), 0, 1.4), to = this.spot(h.x, 0.35, 1.5 + (S.shape === 'lump' ? -0.1 : 0), this.a); m.position.lerpVectors(v.a, to, u); m.position.y += Math.sin(Math.min(1, u) * Math.PI) * 0.7; m.scale.setScalar(v.k * (h.r > 0.85 ? 1.35 : 1)); if (S.shape === 'rod') m.lookAt(to); else { m.rotation.x += dt * 9; m.rotation.y += dt * 6; } for (let i = 0; i < 2; i++) if (Math.random() < dt * 55) this.fx.trail(S.trail, m.position);
  }
  hunt(h, v, s, dt) {
    if (!v.m) { v.m = this.fx.thing(h.look || 'ember'); if (!v.m) return; v.a = this.from(h, new THREE.Vector3()).clone(); v.k = v.m.scale.x; } const u = clamp(h.t / h.at, 0, 1), m = v.m, w = Math.sin(h.t * 5 + h.id); const to = this.spot(h.x, 0.4 + (1 - u) * 4.2, 1.65 + 0.45 * w * (1 - u) + (1 - u) * 1.1, this.a);
    m.position.lerpVectors(v.a, to, smooth(Math.min(1, u * 1.7))); m.scale.setScalar(v.k * Math.min(1, h.t * 4) * (1 + 0.12 * Math.sin(h.t * 16))); m.rotation.y += dt * 4; if (Math.random() < dt * 45) this.fx.trail(m.userData.stuff.trail, m.position, 0.8);
  }
  fall(h, v, u, dt) { const pool = h.look === 'pool'; if (u < (pool ? 0.45 : 0.55)) return; if (!v.m) { v.m = this.fx.thing(pool ? (this.boss.shot === 0xff6b2b ? 'slag' : 'acid') : h.look === 'drop' ? 'boulder' : h.look); if (!v.m) return; v.k = v.m.scale.x * (pool ? 1 : 1.3); v.a = pool ? this.from(h, new THREE.Vector3()).clone() : this.spot(h.x + rnd(-2, 2), 4.5, 13).clone(); v.b = this.spot(h.x, 2.5, 0.2).clone(); } const k = (u - (pool ? 0.45 : 0.55)) / (pool ? 0.55 : 0.45); v.m.position.lerpVectors(v.a, v.b, pool ? k : k * k); if (pool) v.m.position.y += Math.sin(k * Math.PI) * 1.6; v.m.scale.setScalar(v.k); v.m.rotation.x += dt * 6; if (Math.random() < dt * 50) this.fx.trail(v.m.userData.stuff.trail, v.m.position); }
  lie(h, v, past) { if (past <= 0) return; if (v.m) { this.fx.free(v.m); v.m = null; } if (!v.pool) { v.pool = this.fx.pools.find(p => !p.busy); if (!v.pool) return; v.pool.busy = true; const hot = this.boss.shot === 0xff6b2b; v.pool.u.color.value.set(...(hot ? [1.0, 0.34, 0.06] : [0.36, 0.52, 0.14])); v.pool.u.hot.value = hot ? 1.8 : 0.35; this.spot(h.x, 1.9, 0.05, v.pool.mesh.position); v.pool.mesh.scale.set(h.r * 1.05, 1, 2.9); v.pool.mesh.rotation.y = Math.atan2(-this.f.x, -this.f.z); v.pool.mesh.visible = true; } v.pool.u.on.value = Math.min(1, past * 6) * Math.min(1, Math.max(0, (h.stay - past) * 3)); for (const l of v.lanes) l.u.on.value = 0.6 * v.pool.u.on.value; if (Math.random() < 0.25) this.fx.puff(this.spot(h.x + rnd(-h.r, h.r), rnd(0.5, 3.6), 0.1, this.a), 1, { size: 0.5, grow: 1.2, life: 0.9, rise: 1.2, out: 0.2, alpha: 0.3 }); }
  roll_(h, v, u, dt) {
    if (!v.ring) { v.ring = this.fx.rings.find(r => !r.busy); if (!v.ring) return; v.ring.busy = true; v.ring.mesh.visible = true; v.ring.u.color.value.set(...(WAVES[h.look] || WAVES.dust)); this.fx.slam(this.a.copy(this.body.group.position).clone(), 1.6, { fire: h.look === 'fire' }); this.shake(0.5); }
    const c = this.body.group.position, R = 1.4 + (this.dist - 1.4) * Math.max(0, u) * 1.0; v.ring.mesh.position.set(c.x, this.origin.y - 0.05, c.z); v.ring.mesh.scale.set(R, 0.62 + 0.12 * Math.sin(u * 20), R); v.ring.u.on.value = Math.min(1, u * 6) * (u > 1 ? Math.max(0, 1 - (u - 1) * 6) : 1);
    const T = h.look === 'fire' ? 'fire' : h.look === 'water' ? 'water' : h.look === 'acid' ? 'acid' : h.look === 'arc' ? 'spark' : 'dust'; for (let i = 0; i < 5; i++) if (Math.random() < dt * 60) { const a = rnd(-0.75, 0.75), d = this.c.copy(this.f).negate().applyAxisAngle(this.a.set(0, 1, 0), a); const p = this.b.copy(c).addScaledVector(d, R); p.y = this.origin.y + rnd(0.05, 0.5); if (T === 'dust') { this.fx.puff(p, 1, { size: 0.7, grow: 1.3, life: 0.6, out: 0.6, rise: 0.8 }); if (Math.random() < 0.3) this.fx.chunks(p, 1, { speed: 3, size: 0.09, r: 0.1 }); } else this.fx.trail(T, p, 1.3); }
  }
  swing(h, s, dt) { if (h.t < h.at - 0.06) return; const x = sweepAt(s, h); for (let i = 0; i < 6; i++) { const p = this.spot(x + rnd(-0.4, 0.4), rnd(1.0, 2.8), rnd(0.2, 0.65), this.a); this.fx.puff(p, 1, { size: 0.5, grow: 1.2, life: 0.4, out: 0.4, rise: 0.3, alpha: 0.5 }); } this.fx.spray(this.spot(x, 1.8, 0.3, this.a), 5, { speed: 6, size: 0.09, life: 0.3 }); this.shake(dt * 2.4); }
  burn(h, v, s, dt, past) {
    if (!v.beam) { v.beam = this.fx.beams.find(b => !b.busy); if (!v.beam) return; v.beam.busy = true; const c = BEAMS[h.look] || BEAMS.fire; v.beam.uo.color.value.set(...c); v.beam.ui.color.value.set(...c); v.beam.outer.visible = v.beam.inner.visible = true; }
    const B = v.beam, from = this.from(h, this.a), to = this.spot(h.x, 0.9, 0.5, this.b), d = this.c.copy(to).sub(from), L = d.length() * 1.05, live = past > 0, u = h.t / h.at, r = live ? 0.30 + 0.05 * Math.sin(this.t * 47) : 0.025 + 0.03 * u, end = live ? clamp((h.stay - past) * 6, 0, 1) : 1;
    for (const [m, k] of [[B.outer, 1], [B.inner, 0.42]]) { m.position.copy(from); m.lookAt(to); m.scale.set(r * k * end, r * k * end, L); } B.uo.on.value = live ? 0.95 : 0.45 + 0.3 * Math.sin(this.t * 40); B.ui.on.value = live ? 1 : 0.5;
    const T = h.look === 'fire' ? 'fire' : h.look === 'arc' ? 'spark' : h.look; if (live) { this.shake(dt * 1.3); for (let i = 0; i < 4; i++) if (Math.random() < dt * 60) { this.fx.trail(T, to, 1.5); this.fx.trail(T, this.c.lerpVectors(from, to, Math.random()), 0.8); } if (Math.random() < dt * 40) this.fx.spray(to, 3, { speed: 5, color: BEAMS[h.look] || BEAMS.fire }); if (Math.random() < dt * 14) this.fx.flash(to, new THREE.Color(...(BEAMS[h.look] || BEAMS.fire)), 14, 0.12); } else if (Math.random() < dt * 40) this.fx.trail(T, from, 0.8);
  }

  /* ------------------------------------------------------------ a frame */

  update(s, dt, inp, still = false) {
    this.t += dt; const M = this.motion, you = s.you, fx = this.fx, cam = this.camera, slow = s.scale ?? 1;
    M.dist = this.dist; M.eyeX = you.x; M.step(dt * slow);
    this.stand(dt * slow);
    for (const e of M.steps) this.footfall(e);
    if (!still) this.flight(s, dt * slow);
    if (this.lance) this.fire(dt);
    fx.update(dt * (slow < 0.5 ? 0.45 : 1)); this.look(s, dt, cam, you);
    // It smokes and sheds sparks as it is worn down.
    const worn = 1 - s.hp / s.max; if (worn > 0.15 && Math.random() < dt * 9 * worn) { const p = this.body.at(Math.random() < 0.5 ? 'weak1' : 'weak2', this.a); fx.puff(p, 1, { r: 1.0, size: 0.8, grow: 2.0, life: 1.6, rise: 1.6, out: 0.4, color: [0.22, 0.20, 0.19], alpha: 0.45 }); if (Math.random() < worn * 0.6) fx.spray(p, 5, { speed: 4, size: 0.08 }); }
    this.body.u.hurt.value = clamp((s.index + worn) / s.total, 0, 1) * 0.9;
  }
  /** Put the body where the motion has carried it. */
  stand(dt) { const M = this.motion, g = this.body.group; g.position.copy(this.origin).addScaledVector(this.right, M.v.x).addScaledVector(this.f, -M.v.z); const y = this.groundAt(g.position.x, g.position.z); if (Number.isFinite(y) && !this.hovers) g.position.y = y; g.position.y += this.hovers || 0; g.rotation.set(0, Math.atan2(this.dir.x, this.dir.z) + M.v.turn, 0); this.body.update(M, dt); g.updateMatrixWorld(true); }
  footfall(e) { const p = this.a.copy(this.body.group.position).clone(); if (e === 'land') { this.fx.slam(p, 3); this.shake(0.9); } else { this.fx.puff(p, 5, { r: 1.6, size: 0.8, grow: 1.6, out: 2 }); this.shake(0.16); } this.onStep?.(e); }
  fire(dt) { const l = this.lance; l.t += dt; const n = l.big ? 16 : 10; this.heart(l.from); for (let i = 0; i < n; i++) { this.c.lerpVectors(l.from, l.to, Math.random()); this.fx.sparks.put(this.c.x + rnd(-0.08, 0.08), this.c.y + rnd(-0.08, 0.08), this.c.z, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), { life: rnd(0.12, 0.3), size: l.big ? 0.9 : 0.6, color: [1, 0.74, 0.38], cool: 0.6 }); } const B = this.fx.beams[2]; if (!B.busy || l.own) { l.own = B.busy = true; const u = l.t / (l.big ? 0.55 : 0.32), r = (l.big ? 0.34 : 0.20) * Math.max(0, 1 - u); B.uo.color.value.set(1, 0.66, 0.28); B.ui.color.value.set(1, 0.8, 0.5); B.uo.on.value = B.ui.on.value = 1; for (const [m, k] of [[B.outer, 1], [B.inner, 0.45]]) { m.visible = true; m.position.copy(l.from); m.lookAt(l.to); m.scale.set(r * k, r * k, l.from.distanceTo(l.to)); } } if (l.t > (l.big ? 0.55 : 0.32)) { if (l.own) { B.busy = false; B.outer.visible = B.inner.visible = false; } this.lance = null; } }

  look(s, dt, cam, you) {
    const k = r => 1 - Math.exp(-r * dt); this.trauma = Math.max(0, this.trauma - dt * 1.7); this.kick = Math.max(0, this.kick - dt * 7); this.sag += (0 - this.sag) * k(s.state === 'floored' ? 0.2 : 6); this.fovKick += (0 - this.fovKick) * k(5); this.bob += Math.abs(you.vx) * dt * 1.5;
    const eye = this.spot(you.x, 0, EYE + you.y * 0.85 - this.sag * 0.35 - (s.state === 'floored' ? smooth(s.st / 0.5) * 0.8 : 0) + Math.sin(this.bob * 2) * 0.03 * Math.min(1, Math.abs(you.vx) / 5), this.a);
    // It looks at the boss; the sight leads it a little.
    const to = this.b.copy(this.body.group.position); to.y = eye.y + (this.body.group.position.y - eye.y) * 0.5 + this.body.height * 0.40; const dx = to.x - eye.x, dz = to.z - eye.z, yaw = Math.atan2(-dx, -dz), flat = Math.hypot(dx, dz), pitch = clamp(Math.atan2(to.y - eye.y, flat), -0.2, 0.30); let dy = yaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const first = this.in === 0; if (first) { this.yaw = yaw; this.pitch = pitch; } this.yaw += dy * k(9); this.pitch += (pitch - this.pitch) * k(7); this.roll += (-you.vx * 0.0052 - this.roll) * k(8);
    const n = this.trauma ** 2, w = (a, b) => Math.sin(this.t * a + b) * 0.6 + Math.sin(this.t * a * 1.9 + b * 3) * 0.4; this.e.set(this.pitch + this.sight.y * 0.10 + n * 0.045 * w(41, 1) + this.kick * 0.004, this.yaw - this.sight.x * 0.16 + n * 0.05 * w(37, 2), this.roll + n * 0.055 * w(33, 4) + (s.state === 'floored' ? smooth(s.st / 0.6) * 0.32 : 0)); this.q.setFromEuler(this.e);
    eye.addScaledVector(this.right, n * 0.10 * w(45, 5)).y += n * 0.09 * w(51, 6); this.in = Math.min(1, this.in + dt / 0.85);
    const aspect = cam.aspect || 1.6, wide = aspect < 1 ? 1.14 : 1, fov = clamp(FOV * wide + this.fovKick + (s.slow > 0 ? -7 : 0) + s.flow * 4, 40, 96); this.fov += (fov - this.fov) * k(12);
    if (this.out) { this.out.t += dt; const u = smooth(this.out.t / this.out.sec); cam.position.lerpVectors(this.out.p, this.pose.p, u); cam.quaternion.slerpQuaternions(this.out.q, this.pose.q, u); cam.fov = this.out.fov + (this.pose.fov - this.out.fov) * u; this.rig.visible = false; }
    else { const u = smooth(this.in); cam.position.lerpVectors(this.pose.p, eye, u); cam.position.y += Math.sin(u * Math.PI) * 0.7; cam.quaternion.slerpQuaternions(this.pose.q, this.q, u); cam.fov = this.pose.fov + (this.fov - this.pose.fov) * u; this.rig.visible = Boolean(this.orb) && u > 0.55 && s.state !== 'floored'; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    if (this.orb) { const p = this.rig.position, b = Math.sin(this.bob) * 0.012, sway = this.sight.x, narrow = aspect < 1 ? 0.55 : 1; p.set(0.34 * narrow + sway * 0.03 - this.roll * 0.4, -0.235 + Math.abs(Math.cos(this.bob)) * 0.010 + b * 0.4 - (1 - smooth((this.in - 0.55) / 0.45)) * 0.5 - this.sag * 0.05 + this.sight.y * 0.015, -0.62); this.rig.rotation.set(this.sight.y * 0.20, -sway * 0.30, -this.roll * 1.5 - sway * 0.10); this.orb.turn(dt, 0.7 + you.heat * 5 + this.kick * 9 + (you.charge >= 100 ? 3 : 0), 0.35 + you.heat * 0.8 + this.kick * 0.55 + (you.charge >= 100 ? 0.6 + 0.3 * Math.sin(this.t * 9) : 0)); }
  }
  /** Where a mark or danger is on the glass, in shares of it (0..1), or null behind the eye. */
  onGlass(p) { this.c.copy(p).project(this.camera); return this.c.z > 1 ? null : { x: this.c.x * 0.5 + 0.5, y: 0.5 - this.c.y * 0.5 }; }
  weakSpots(s) { return s.state === 'over' ? [] : Object.keys(s.open).map(w => { const p = this.onGlass(this.body.at(w, new THREE.Vector3())); return p && { ...p, id: w }; }).filter(Boolean); }
  spotOf(h) { const m = this.held.get(h.id)?.m; if (m) return this.onGlass(m.position); return this.onGlass(this.spot(h.x, 3.2, 0.8, new THREE.Vector3())); }
  /** The assault is over: the view stays for the next one. */
  release() { this.clear(); this.rig.visible = false; this.lance = null; }
  /** Put the camera back at once. */
  restore() { const c = this.camera; c.position.copy(this.pose.p); c.quaternion.copy(this.pose.q); c.fov = this.pose.fov; c.updateProjectionMatrix(); }
  again() { this.sag = 0; this.trauma = 0; }
  dispose() { this.clear(); this.fx.dispose(); this.rig.removeFromParent(); }
}
