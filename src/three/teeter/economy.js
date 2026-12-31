/**
 * teeter/economy.js — How the terraces are drawn at a fraction of what they are built from.
 *
 *   ONE COAT   Steel, brass and red lead are the same photographed metal under different tints, so they are one material here and the vertices carry the tint
 *              (`wardrobe.js` `makeCoats`).
 *   SQUARES    The works are laid out in squares of 40 m. Within `NEAR` metres a square is drawn as built; past it as a plain copy: square-edged stones, rods with
 *              four sides, salt with a fifth of its ripples, and nothing thinner than a finger. A square nobody can come near has the plain copy only.
 *   DOORS      From inside a room the only way out for the eye is the door, so what lies outside the wedge it opens is not drawn; and a room's fittings are drawn
 *              only for an eye with a line in through its door.
 *   THE GROUND and the hill are one sheet to the walk and the bake, drawn in tiles, so what is behind the eye costs nothing.
 *
 * It runs once, when the world has been built for drawing; the checks, the light bake and the 3D Off map read the world whole. The builders hand it their parts
 * unmerged (`Assembly.done`: `userData.loose`). The sun map baked for the world is drawn from the near copies, whichever is showing (`bake/runtime.js`).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NO_FOOT } from './grime.js';
import { comesAt, standAt, hasRing, plainCopies } from '../dissolve.js';

/** Metres from the eye at which the full copy and the plain one are half and half, and how far either side of that they change over (dissolve.js). */
export const NEAR = 28, BAND = 7;
const SIZE = 40;
const gap = (r, p) => Math.hypot(Math.max(r.minX - p.x, 0, p.x - r.maxX), Math.max(r.minZ - p.z, 0, p.z - r.maxZ));
const apart = (a, b) => Math.hypot(Math.max(a.minX - b.maxX, 0, b.minX - a.maxX), Math.max(a.minZ - b.maxZ, 0, b.minZ - a.maxZ));
const empty = () => ({ minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
const grow = (r, b) => { r.minX = Math.min(r.minX, b.min.x); r.maxX = Math.max(r.maxX, b.max.x); r.minZ = Math.min(r.minZ, b.min.z); r.maxZ = Math.max(r.maxZ, b.max.z); };
const rectOf = o => { const b = new THREE.Box3().setFromObject(o), r = empty(); if (!b.isEmpty()) grow(r, b); return r; };

/** Finished geometries of one coat, merged when all are in. `coat`: the material and what its vertices carry. */
class Lot {
  constructor(coat, cast) { this.coat = coat; this.cast = cast; this.list = []; }
  add(g, m, { tint, rm, foot, mat }) {
    if (m) g.applyMatrix4(m);
    const n = g.attributes.position.count, fill = (k, size, v) => { const a = new Float32Array(n * size); for (let i = 0; i < a.length; i++) a[i] = v[i % size]; g.setAttribute(k, new THREE.BufferAttribute(a, size)); };
    const dyed = !mat.vertexColors && g.attributes.color;
    if (tint) fill('tint', 3, [tint.r, tint.g, tint.b]);
    if (dyed) { const t = g.attributes.tint; if (t) for (let i = 0; i < n * 3; i++) t.array[i] *= dyed.array[i]; g.deleteAttribute('color'); } if (rm) fill('rm', 2, rm);
    if (foot && !g.attributes.ttFoot) fill('ttFoot', 1, [NO_FOOT]);
    if (mat.vertexColors && !g.attributes.color) fill('color', 3, [1, 1, 1]);
    g.deleteAttribute('uv1'); if (!g.index) { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    this.list.push(g);
  }
  mesh(name, world, plain, still) {
    const g = mergeGeometries(this.list); for (const q of this.list) q.dispose(); if (!g) throw new Error(`${name}: ${this.coat.mat.name} would not merge`);
    if (g.attributes.uv) g.setAttribute('uv1', g.attributes.uv); g.computeBoundingSphere(); world.own(g);
    const m = new THREE.Mesh(g, this.coat.mat), clear = m.material.transparent; m.name = `${name}:${m.material.name}`; m.castShadow = Boolean(this.cast && !clear && !plain); m.receiveShadow = Boolean(world.t4 && !clear);
    Object.assign(m.userData, { noMerge: true, noWeather: true, redrawn: true }); if (clear || plain) m.userData.phys = 'ambient'; else if (still) m.userData.baked = true;
    return m;
  }
}

/** Parts sorted into lots; `id` keeps apart what must not be one mesh. */
class Lots {
  constructor(coats) { this.coats = coats; this.map = new Map(); }
  add(mat, g, m, cast) { const coat = this.coats.get(mat) || { mat }; if (coat.tint && !coat.foot) g.deleteAttribute('ttFoot'); const id = `${coat.mat.uuid}|${cast ? 1 : 0}|${coat.foot ? '' : Object.keys(g.attributes).filter(k => k !== 'uv1' && k !== 'color' && k !== 'tint').sort()}`; let l = this.map.get(id); if (!l) this.map.set(id, l = new Lot(coat, cast)); l.add(g, m, coat); }
  meshes(name, world, plain, still) { return [...this.map.values()].map(l => l.mesh(name, world, plain, still)); }
}

export function economise(world) {
  const { scene, coats, M } = world, squares = new Map();
  scene.updateMatrixWorld(true);
  const walk = world.plan.volumes.map(v => v.rect), box = new THREE.Box3();
  const lay = ({ parts, cast, phys, walkThrough }, frame) => {
    for (const { key, g, size, far } of parts) {
      if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox); if (frame) box.applyMatrix4(frame);
      const k = `${Math.floor((box.min.x + box.max.x) / 2 / SIZE)},${Math.floor((box.min.z + box.max.z) / 2 / SIZE)}`; let q = squares.get(k); if (!q) squares.set(k, q = { rect: empty(), kinds: new Map() });
      grow(q.rect, box);
      const kind = `${phys || ''}|${walkThrough ? 1 : 0}`; let s = q.kinds.get(kind); if (!s) q.kinds.set(kind, s = { phys, walkThrough, parts: [] });
      s.parts.push({ mat: M[key], g, size, far, cast, frame });
    }
  };
  const loose = []; scene.traverse(o => { if (o.userData.loose) loose.push(o); });
  for (const o of loose) {
    let room = null; for (let n = o; n; n = n.parent) if (n.userData.room) room = n;
    if (room) {
      const lots = new Lots(coats), { parts, cast, phys } = o.userData.loose; for (const { key, g } of parts) lots.add(M[key], g, null, cast && !M[key].transparent);
      for (const m of lots.meshes(o.name, world, false, false)) { if (phys) m.userData.phys = phys; delete m.userData.redrawn; o.add(m); }
    } else lay(o.userData.loose, o.matrixWorld);
    delete o.userData.loose;
  }
  if (world.looseMasonry) { lay({ parts: world.looseMasonry, cast: world.t4, phys: 'ground' }, null); world.looseMasonry = null; }

  // Squares nobody can come near are always plain, so they go in fours.
  for (const [k, q] of [...squares]) {
    q.reached = walk.some(r => apart(r, q.rect) < NEAR + BAND + 2); if (q.reached) continue; squares.delete(k);
    const wide = `far:${k.split(',').map(n => Math.floor(n / 2))}`, to = squares.get(wide); if (!to) { squares.set(wide, q); continue; }
    to.rect = { minX: Math.min(to.rect.minX, q.rect.minX), maxX: Math.max(to.rect.maxX, q.rect.maxX), minZ: Math.min(to.rect.minZ, q.rect.minZ), maxZ: Math.max(to.rect.maxZ, q.rect.maxZ) };
    for (const [kind, s] of q.kinds) { const have = to.kinds.get(kind); if (have) for (const p of s.parts) have.parts.push(p); else to.kinds.set(kind, s); }
  }
  world.squares = [...squares].map(([k, q]) => {
    const reached = q.reached, far = new Lots(world.farCoats), e = { rect: q.rect, near: [], far: [] };
    // What is only ever drawn plain casts its own shadow, and stands in the baked sun map.
    const lay = (lots, set, phys, walkThrough) => {
      const sub = new THREE.Group(), plain = set === 'far' && reached; sub.name = `works-${set}@${k}:${phys || 'works'}`; Object.assign(sub.userData, { noMerge: true, ...(phys ? { phys } : {}), ...(walkThrough ? { walkThrough } : {}), ...(plain ? {} : { baked: true }) });
      for (const m of lots.meshes(sub.name, world, plain, true)) { if (set === 'near' && phys === 'ambient') m.userData.phys = 'ambient'; sub.add(m); }
      scene.add(sub); e[set].push(sub);
    };
    for (const s of q.kinds.values()) {
      const near = new Lots(coats);
      for (const { mat, g, size, far: plain, cast, frame } of s.parts) {
        const still = cast && !mat.transparent && mat !== M.ground && mat !== M.flags;
        if (!size || (size[1] >= 0.04 && size[2] >= 0.45)) { const p = plain ? plain() : plain === null || plain === undefined ? g.clone() : null; if (p) far.add(mat, p, frame, still && !reached); }
        if (reached) near.add(mat, g, frame, still); else g.dispose();
      }
      if (near.map.size) lay(near, 'near', s.phys, s.walkThrough);
    }
    if (far.map.size) lay(far, 'far', 'ambient', false);
    return e;
  });
  world.squares.push(...world.brineSquares.map(b => ({ rect: rectOf(b.near[0]), ...b })));
  // What has only one copy never changes.
  const reach = world.lite ? 0.4 : world.t4 ? 1 : 0.7;
  for (const q of world.squares) if (q.near.length && q.far.length) for (const [set, side] of [['near', 1], ['far', -1]]) for (const o of q[set]) comesAt(o, { at: NEAR * reach, band: BAND * reach, side });
  world.tiles = [...tile(world, world.terrainMesh), ...tile(world, world.hillMesh)];
  world.doors = world.plan.coverSpec().openings.map((o, i) => { const r = world.plan.rooms[i]; return { rect: r.vol.rect, floor: r.level, top: r.level + r.top + 3, at: o.at, inner: r.vol.rect.minX, lo: o.lo[1], hi: o.hi[1] }; });
}

/** What moves out of doors, the lamps, the far country: each shown as one or not at all. Asked when all else has been merged. */
export function sortOutdoors(world) {
  const { scene } = world, apartFrom = new Set([world.sky, world.terrainMesh, world.hillMesh, world.keyLight, ...[...world.siteMarkers.values()].map(s => s.group), ...world.squares.flatMap(q => [...q.near, ...q.far])]);
  world.outdoors = scene.children.filter(o => (o.isMesh || o.isGroup) && !apartFrom.has(o) && o !== world.brine).map(o => ({ o, rect: rectOf(o) })).filter(e => e.rect.minX < Infinity);
  // Put away, they still stand between the sun and the ground (`bake/runtime.js`).
  for (const { o } of world.outdoors) if (o.isGroup && !o.userData.noMerge && !o.userData.mover) o.userData.baked = true;
}

/** One sheet drawn in tiles that share its vertices. */
function tile(world, whole) {
  const g = whole.geometry, P = g.attributes.position, I = g.index.array, T = new Map(), at = v => (Math.abs(v) > 150 ? (v < 0 ? -9 : 9) : Math.floor((v + 150) / 60)), V = new THREE.Vector3();
  for (let k = 0; k < I.length; k += 3) { const id = `${at((P.getX(I[k]) + P.getX(I[k + 1]) + P.getX(I[k + 2])) / 3)},${at((P.getZ(I[k]) + P.getZ(I[k + 1]) + P.getZ(I[k + 2])) / 3)}`; let t = T.get(id); if (!t) T.set(id, t = []); t.push(I[k], I[k + 1], I[k + 2]); }
  const made = [...T.values()].map(t => {
    const q = new THREE.BufferGeometry(), b = new THREE.Box3(), rect = empty(); for (const n of Object.keys(g.attributes)) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(t), 1));
    for (const k of t) b.expandByPoint(V.fromBufferAttribute(P, k)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); grow(rect, b); return { g: world.own(q), rect };
  });
  whole.geometry = made[0].g; whole.frustumCulled = true;
  return made.map(({ g: q, rect }, i) => { let m = whole; if (i) { m = new THREE.Mesh(q, whole.material); m.name = whole.name; Object.assign(m.userData, whole.userData); m.receiveShadow = whole.receiveShadow; whole.add(m); } return { m, rect, first: !i }; });
}

/** The room an eye at `p` is in, or -1. */
const roomOf = (world, p) => world.doors.findIndex(({ rect: r, floor, top }) => p.x > r.minX && p.x < r.maxX && p.z > r.minZ && p.z < r.maxZ && p.y > floor - 0.5 && p.y < top);
/** Whether anything in `r` lies in the wedge the door opens to an eye at `p` in its room (every door is in its room's west wall). */
function through(d, r, p) {
  if (r.minX > d.at) return false;
  const line = (z, x) => p.z + (z - p.z) * (p.x - x) / (p.x - d.at), far = r.minX, near = Math.min(r.maxX, d.at);
  return Math.min(line(d.lo, far), line(d.lo, near)) - 2 < r.maxZ && Math.max(line(d.hi, far), line(d.hi, near)) + 2 > r.minZ;
}
/** Whether an eye at `p` out of doors has a line in through both ends of the door's passage. */
function into(d, p) {
  // From a terrace below, the dike's edge hides all but the ceiling.
  if (Math.abs(p.y - 1.6 - d.floor) > 2.2) return false;
  if (p.x > d.at) return p.x < d.inner + 0.5 && p.z > d.lo - 1 && p.z < d.hi + 1;
  const D = d.at - p.x, k = D / (D + d.inner - d.at), at = z => p.z + (z - p.z) * k; if (Math.hypot(D, p.z - (d.lo + d.hi) / 2) > 45) return false;
  return Math.max(at(d.lo), d.lo) < Math.min(at(d.hi), d.hi) + 0.2;
}
const show = (o, on) => { if (o.visible !== on) o.visible = on; }, all = (list, on) => { for (const o of list) show(o, on); };

/** What is drawn from `p`. What a doorway opens on to is simply there. */
export function showSquares(world, p) {
  if (!world.squares) return;
  const room = roomOf(world, p), d = room >= 0 ? world.doors[room] : null, seen = r => !d || gap(r, p) < 1 || through(d, r, p);
  world.shutIn = Boolean(d);
  for (const q of world.squares) { const s = seen(q.rect); for (const set of ['near', 'far']) for (const o of q[set]) { if (hasRing(o)) standAt(o, p, s); else show(o, s); } }
  // (the first tile carries the others)
  for (const t of world.tiles) if (!t.first) show(t.m, seen(t.rect));
  for (const e of world.outdoors) show(e.o, seen(e.rect));
  let i = 0; for (const { group } of world.siteMarkers.values()) { const door = world.doors[i]; show(group, i === room || (!d && into(door, p))); i++; }
}

/** Every square at its plain copy, for the picture lying in the pans; returns what puts them back. */
export function plainSquares(world) {
  const back = [];
  for (const q of (world.squares || []).filter(q => q.far.length && q.near.some(o => o.visible))) {
    back.push(plainCopies(q.far.map(far => ({ near: q.near.find(o => o.visible), far }))));
    const near = q.near.filter(o => o.visible); all(near, false); back.push(() => all(near, true));
  }
  return () => { for (const f of back.reverse()) f(); };
}
