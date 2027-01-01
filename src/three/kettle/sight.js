/**
 * kettle/sight.js — what can be seen from where the player stands, worked out through the doorways.
 *
 * The works is twenty-three rooms and a yard, and brick stands between them. From the gate nobody sees the pickling line; from the pickling line nobody
 * sees the ore bridge. So what is fixed in a room is kept as that room's own meshes (`zone`), and once the player has moved the rooms are gone through
 * from the one they stand in: out of each doorway goes the wedge of view that fits through it, and whatever stands in no wedge is not drawn.
 *
 * It errs on the side of drawing: a doorway is taken a hand wider than it is, a thing's box stands for the thing. Nothing here moves a wall, a
 * collider or a light, and the fixed scenery's shadows are in a map drawn once (`bake/runtime.js`), so putting a thing away takes no shadow with it.
 */

import * as THREE from 'three';
import { consolidateStatic } from '../materials/pbr-kit.js';
import { comesAt, standAt } from '../ring.js';

const YARD = 'yard', EASE = 0.35, DEEP = 6, HIGH = 9;
/** A room's small things (`userData.near`: its bottles, bolts and cocks) come in at the edge of a circle this many metres round the player: past it a bottle is under ten pixels tall and stands in a doorway across the yard. */
const NEAR = { at: 24, band: 4 };

/** Every hole one can see through: the two places it joins and its rectangle, `axis` the way it faces. */
export function holesOf(plan, clerestory) {
  const out = [], done = new Set();
  const add = (a, b, side, lo, hi, y0, y1) => { const at = plan.byId.get(a).rect[side]; out.push({ a, b: b || YARD, axis: side.endsWith('X') ? 'x' : 'z', at, lo: lo - EASE, hi: hi + EASE, y0: y0 - EASE, y1: y1 + EASE }); };
  for (const v of plan.volumes) for (const o of v.openings) {
    const key = [v.id, o.to || YARD].sort().join('|') + `|${o.lo}|${o.hi}|${v.rect[o.side]}`;
    if (done.has(key)) continue; done.add(key);
    const u = o.to ? plan.byId.get(o.to) : null, [f0, f1] = plan.floorRange(v), g = u ? plan.floorRange(u) : [f0, f1], top = Math.min(v.top, u ? u.top : v.top);
    add(v.id, o.to, o.side, o.lo, o.hi, o.sill ? Math.min(f0, g[0]) + o.sill : Math.min(f0, g[0]) - 0.4, o.head !== undefined ? Math.max(f1, g[1]) + o.head : o.h !== undefined ? Math.max(f1, g[1]) + o.h : top);
  }
  for (const c of clerestory) add(c.room, null, c.side, c.lo, c.hi, c.y0, c.y1);
  return out;
}

const P = new THREE.Vector3(), Q = new THREE.Vector3(), N = new THREE.Vector3();
/** The four sides of the wedge from `eye` through a hole, their normals inward. */
function wedge(eye, h) {
  const c = h.axis === 'x' ? [[h.at, h.y0, h.lo], [h.at, h.y0, h.hi], [h.at, h.y1, h.hi], [h.at, h.y1, h.lo]] : [[h.lo, h.y0, h.at], [h.hi, h.y0, h.at], [h.hi, h.y1, h.at], [h.lo, h.y1, h.at]];
  const mid = [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2, (c[0][2] + c[2][2]) / 2], out = [];
  for (let i = 0; i < 4; i++) {
    P.fromArray(c[i]).sub(eye); Q.fromArray(c[(i + 1) % 4]).sub(eye); N.crossVectors(P, Q); if (N.lengthSq() < 1e-9) continue;
    N.normalize(); const p = [N.x, N.y, N.z, -N.dot(eye)]; if (p[0] * mid[0] + p[1] * mid[1] + p[2] * mid[2] + p[3] < 0) for (let k = 0; k < 4; k++) p[k] *= -1; out.push(p);
  }
  // And only what lies beyond it.
  const s = Math.sign(h.at - (h.axis === 'x' ? eye.x : eye.z)) || 1; out.push(h.axis === 'x' ? [s, 0, 0, -s * h.at + EASE] : [0, 0, s, -s * h.at + EASE]);
  return out;
}
/** Whether any of a box is on the inner side of every plane. */
function inside(planes, b) {
  for (const p of planes) if (p[0] * (p[0] > 0 ? b.max.x : b.min.x) + p[1] * (p[1] > 0 ? b.max.y : b.min.y) + p[2] * (p[2] > 0 ? b.max.z : b.min.z) + p[3] < 0) return false;
  return true;
}
const boxOf = h => (h.box ||= h.axis === 'x' ? new THREE.Box3(new THREE.Vector3(h.at, h.y0, h.lo), new THREE.Vector3(h.at, h.y1, h.hi)) : new THREE.Box3(new THREE.Vector3(h.lo, h.y0, h.at), new THREE.Vector3(h.hi, h.y1, h.at)));

export class Sight {
  constructor(world, clerestory) { this.world = world; this.plan = world.plan; this.holes = holesOf(world.plan, clerestory); this.units = []; this.loose = []; this.at = new THREE.Vector3(1e9, 0, 0); this.seen = new Map(); }

  /** The rooms a point of the works is in: a room's id, or the yard (which is also over the roofs). */
  roomAt(x, y, z) { const v = this.plan.volumeAt(x, z); return v && y < v.top + 0.3 ? v.id : YARD; }
  /** The rooms a mesh stands in, in one word. Looked at by its corners, a few hundred of them; what is let into a wall's outer face is the room's too. */
  zoneOf(mesh) {
    const p = mesh.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 400)), rooms = new Set(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); rooms.add(this.roomAt(v.x, v.y, v.z)); if (rooms.size > 3) return YARD; }
    return rooms.has(YARD) ? YARD : [...rooms].sort().join('+');
  }

  /** Keep a node in step with the player: drawn while some part of its box can be seen. `also`: a further condition of its owner's. */
  watch(node, zone, box = null) {
    const u = { node, rooms: zone === YARD ? null : zone.split('+'), box: box || new THREE.Box3().setFromObject(node), on: true };
    this.units.push(u); return u;
  }

  /**
   * Bake the fixed scenery together by the room it stands in, and the yard's by patch of ground. What no pass may touch (movers, benches, the ground,
   * anything see-through) stays as it is, exactly as `consolidateStatic` leaves it.
   */
  bake(opts) {
    const { scene } = this.world, zones = new Map(); scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.userData.ownGeometry || o.userData.ownGeometry !== o.geometry || o.children.length || Array.isArray(o.material) || o.material.transparent || o.frustumCulled === false) return;
      for (let n = o; n && n !== scene; n = n.parent) if (!n.visible || n.userData.noMerge || n.userData.mover || n.userData.bench || n.userData.fixed || n.userData.phys === 'ground' || (n !== o && n.matrixAutoUpdate === false)) return;
      const at = this.zoneOf(o), z = o.userData.near && at !== YARD ? `${at}~near` : at; if (!zones.has(z)) zones.set(z, []); zones.get(z).push(o);
    });
    let before = 0, after = 0;
    for (const [z, list] of zones) {
      const root = new THREE.Group(); root.name = `sight:${z}`; Object.assign(root.userData, { baked: true }); scene.add(root);
      for (const o of list) root.attach(o);
      const n = consolidateStatic(root, opts); before += n.before; after += n.after;
      if (z !== YARD) { const [at, near] = z.split('~'); const u = this.watch(root, at); if (near) { comesAt(root, NEAR); u.near = true; } continue; }
      // In the yard each patch goes by itself.
      for (const m of [...root.children]) { const g = new THREE.Group(); g.name = 'sight:patch'; g.userData.baked = true; g.add(m); scene.add(g); this.watch(g, YARD); }
      scene.remove(root);
    }
    return { before, after };
  }

  /** What a room keeps besides its baked meshes (its benches' cases, its glass), and any whole work built as ground: put away with the rest. */
  watchLoose(names) {
    this.world.scene.updateMatrixWorld(true);
    for (const g of [...this.world.scene.children]) {
      if (names.includes(g.name)) { this.watch(g, YARD); continue; }
      if (g.userData.baked || g.userData.mover || g.userData.phys || !g.isGroup || !g.userData.partBoxes) continue;
      const box = new THREE.Box3().setFromObject(g); if (box.isEmpty()) continue;
      const c = box.getCenter(new THREE.Vector3()), room = this.roomAt(c.x, c.y, c.z), a = this.roomAt(box.min.x + 0.3, box.min.y, box.min.z + 0.3), b = this.roomAt(box.max.x - 0.3, box.min.y, box.max.z - 0.3);
      if (room !== a || room !== b) continue;
      // The meshes only: a light keeps shining wherever it is. A bench goes as one: what it shows and hides of itself is inside it.
      g.traverse(o => { if (o.userData.bench) this.watch(o, room, box); });
      g.traverse(o => { if (!o.isMesh || o.userData.ownGeometry || !o.visible) return; for (let n = o; n !== g; n = n.parent) if (n.userData.bench || n.userData.mover || !n.visible) return; this.loose.push(o); });
      for (const o of this.loose.splice(0)) { let lit = false; o.traverse(q => { if (q.isLight) lit = true; }); if (!lit) this.watch(o, room, box); }
    }
  }

  /** Walk out from `eye` through the doorways. Leaves in `seen` each place that is, with the wedges it is seen through (`null`: it is stood in). */
  look(eye) {
    const seen = this.seen; seen.clear();
    const here = this.roomAt(eye.x, eye.y, eye.z), path = [];
    const visit = (room, planes) => {
      if (!seen.has(room)) seen.set(room, []);
      seen.get(room).push(planes); path.push(room);
      if (path.length <= DEEP) for (const h of this.holes) {
        const to = h.a === room ? h.b : h.b === room ? h.a : null;
        if (!to || path.includes(to) || (planes.length && !inside(planes, boxOf(h)))) continue;
        // Close against the hole, there is no wedge to speak of: everything beyond it may be seen.
        const off = Math.abs((h.axis === 'x' ? eye.x : eye.z) - h.at), along = h.axis === 'x' ? eye.z : eye.x, close = off < 0.8 && along > h.lo - 0.8 && along < h.hi + 0.8;
        visit(to, close ? planes : planes.concat(wedge(eye, h)));
      }
      path.pop();
    };
    visit(here, []);
    return seen;
  }
  sees(rooms, box) {
    for (const r of rooms || [YARD]) { const w = this.seen.get(r); if (w) for (const planes of w) if (!planes.length || inside(planes, box)) return true; }
    return false;
  }

  /** Once a frame. From over the roofs (the voyage flies in that way) everything is drawn. */
  update(eye) {
    if (!eye) return false;
    const high = eye.y > HIGH && !this.plan.volumeAt(eye.x, eye.z);
    if (this.high === high && this.at.distanceToSquared(eye) < 0.02) return false;
    this.at.copy(eye); this.high = high; if (!high) this.look(eye);
    for (const u of this.units) { const on = high || this.sees(u.rooms, u.box); if (u.near) u.on = standAt(u.node, eye, on); else if (on !== u.on) { u.on = on; u.node.visible = on; } }
    return true;
  }
}
