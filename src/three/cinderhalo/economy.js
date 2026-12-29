/**
 * cinderhalo/economy.js — How the works are drawn at a fraction of what they are built from.
 *
 *   ONE COAT   A yellow post and a grey one are the same photographed paint under two tints, so they are one material here and the vertices carry the tint.
 *   SQUARES    The works are cut into squares of 40 m. Within `NEAR` a square is drawn as built, what is slight in it (rails, flanges, small stones) from `MID`
 *              and bolts, rungs and pebbles from `FINE`; past it as a plain copy: few-sided rods, square-edged boxes, nothing thinner than a hand.
 *   SIGHT      The craters stand below the plain, so most of the works is behind rock most of the time. A square is drawn when a straight line over the ground
 *              runs from the eye to the top of anything in it; worked out once for every two metres walked.
 *   SHUT IN    In a cell, away from its door, no line runs out of doors at all: only the cell is drawn.
 *   THE GROUND is one sheet to the walk and the bake, drawn in tiles, so what is behind the eye costs nothing.
 *
 * It runs once, when the world has been built for drawing (the checks read the world as it was laid out). The sun map baked for the world is drawn from the near
 * copies, whichever is showing (`bake/runtime.js`), so the plain ones cast nothing.
 */

import * as THREE from 'three';
import { Pile, spender } from '../scan/pile.js';
import { fadeTo, putAt, willFade } from '../dissolve.js';
import { CELL, HOST_PLAN, walkDistance } from './site-plan.js';

export const NEAR = 32, MID = 26, FINE = 15;
const SIZE = 40, SMALL = 20, STEP = 2;
const V = new THREE.Vector3();
const gap = (r, p) => Math.hypot(Math.max(r.minX - p.x, 0, p.x - r.maxX), Math.max(r.minZ - p.z, 0, p.z - r.maxZ));

export function economise(world) {
  const { scene, coats, lite } = world, own = g => world.own(g), squares = new Map(), small = new Map(), afar = { sets: { far: new Map() } }, gone = [], nm = new THREE.Matrix3();
  scene.updateMatrixWorld(true);
  const spend = spender(scene);
  const coatOf = (m, range) => coats[range].get(m) || (range === 'far' ? coats.near.get(m) : null) || { mat: m, c: null };
  const pileIn = (map, mat, cast, phys) => { const id = `${mat.uuid}|${cast ? 1 : 0}|${phys || ''}`; let p = map.get(id); if (!p) map.set(id, p = { mat, cast, phys, pile: new Pile() }); return p.pile; };
  const square = (map, x, z, size) => {
    const i = Math.floor(x / size), j = Math.floor(z / size), k = `${i},${j}`; let q = map.get(k);
    if (!q) map.set(k, q = { rect: { minX: i * size, maxX: (i + 1) * size, minZ: j * size, maxZ: (j + 1) * size }, sets: { near: new Map(), far: new Map(), mid: new Map(), fine: new Map() }, tops: new Map() }); return q;
  };
  const top = (q, x, y, z) => { const k = `${Math.floor(x / 5)},${Math.floor(z / 5)}`, t = q.tops.get(k); if (!t || y > t[1]) q.tops.set(k, [x, y, z]); };
  // What is hidden as one object, or moves as one, stays one and only has its coats joined.
  const joinInPlace = group => {
    const piles = new Map(), inv = group.matrixWorld.clone().invert(), took = [];
    for (const o of group.children) {
      if (!o.isMesh || !o.geometry.userData.parts || o.children.length || o.material.transparent) continue;
      const { mat, c } = coatOf(o.material, 'near'); if (!c) continue;
      const m = inv.clone().multiply(o.matrixWorld), g = o.geometry, id = `${mat.uuid}|${o.castShadow}|${o.userData.phys || ''}`; nm.getNormalMatrix(m); if (!piles.has(id)) piles.set(id, { mat, like: o, pile: new Pile() });
      piles.get(id).pile.take(g, 0, g.attributes.position.count, 0, g.index ? g.index.count : 0, m, nm, c); took.push(o);
    }
    for (const { mat, like, pile } of piles.values()) { const m = pile.mesh(mat, `${group.name}:${mat.name}`, own); m.castShadow = like.castShadow; m.receiveShadow = like.receiveShadow; if (like.userData.phys) m.userData.phys = like.userData.phys; if (like.userData.probed) m.userData.probed = true; group.add(m); }
    for (const o of took) spend(o.geometry);
    gone.push(...took);
  };
  const groups = []; scene.traverse(o => { if (o.isGroup && o.children.some(m => m.isMesh && m.geometry.userData.parts)) groups.push(o); });
  for (const group of groups) {
    let whole = false, distant = false; for (let n = group; n && n !== scene; n = n.parent) { if (n.userData.mover || n.userData.bench || n.userData.room || !n.visible) whole = true; if (n.userData.distant) distant = true; }
    if (whole) { joinInPlace(group); continue; }
    for (const o of group.children) {
      const g = o.geometry, parts = g?.userData.parts; if (!o.isMesh || !parts || o.material.transparent || o.children.length) continue;
      const rock = o.material.name.startsWith('ch:stone'), near = coatOf(o.material, 'near'), off = coatOf(o.material, 'far'), close = rock ? near : coatOf(o.material, 'fine'), m = o.matrixWorld, cast = o.castShadow, phys = o.userData.phys; nm.getNormalMatrix(m); if (m.determinant() <= 0) continue;
      let v = 0, i = 0;
      for (const p of parts) {
        const plain = to => {
          if (p.line) to.rod(p.line[0], p.line[1], p.line[2], m, nm, off.c); else if (p.grid && Math.max(p.grid[0], p.grid[1]) > 8) to.sparse(g, v, p.grid, m, nm, off.c);
          // A box with eased edges is its six faces, which are laid first.
          else if (p.v === 96 && p.i === 132) to.take(g, v, 24, i, 36, m, nm, off.c); else to.take(g, v, p.v, i, p.i, m, nm, off.c);
        };
        if (distant) { if (p.line && p.line[2] > 0.3) to(afar.sets.far, off).take(g, v, p.v, i, p.i, m, nm, off.c); else plain(to(afar.sets.far, off)); } else {
          V.fromBufferAttribute(g.attributes.position, v + (p.v >> 1)).applyMatrix4(m); const x = V.x, z = V.z, y = V.y;
          const disc = p.line && p.long < p.line[2] * 1.2, wide = disc ? p.thin : p.long, fine = p.thin < 0.035 || wide < 0.13, slight = p.thin < 0.09 || wide < 0.3 || (disc && wide < 0.55), little = slight && close.c;
          const q = square(little ? small : squares, x, z, little ? SMALL : SIZE), use = little ? close : near, into = pileIn(q.sets[little ? (fine ? 'fine' : 'mid') : 'near'], use.mat, cast && !(little && fine), phys);
          if (disc && p.i > 120) into.rod(p.line[0], p.line[1], p.line[2], m, nm, use.c, p.thin > 0.7 ? 20 : 12); else into.take(g, v, p.v, i, p.i, m, nm, use.c);
          if (!little) { top(q, x, y + (p.line ? 0 : Math.min(p.long, 6) / 2), z); if (p.line) for (const e of [0, 1]) { V.copy(p.line[e]).applyMatrix4(m); top(q, V.x, V.y, V.z); } if (!slight && p.long > (rock ? 1.0 : o.material.name === 'ch:props' ? 0.85 : 0) && (!lite || p.thin > 0.15)) plain(pileIn(q.sets.far, off.mat, false, 'ambient')); }
        }
        v += p.v; i += p.i;
      }
      spend(g); gone.push(o);
    }
  }
  function to(map, k) { return pileIn(map, k.mat, false, 'ambient'); }
  for (const q of small.values()) for (const [set, reach] of [['mid', MID], ['fine', FINE]]) if (walkDistance((q.rect.minX + q.rect.maxX) / 2, (q.rect.minZ + q.rect.maxZ) / 2).d > reach + SMALL * 0.71 + 3) q.sets[set].clear();
  for (const o of gone) o.parent.remove(o);

  const layer = (name, map, set, walkThrough) => {
    if (!map.size) return null; const g = new THREE.Group(); g.name = name; g.userData.noMerge = true; const plain = set === 'far'; if (plain) g.userData.phys = 'ambient'; else if (set !== 'fine') g.userData.baked = true; if (walkThrough) g.userData.walkThrough = true;
    for (const { mat, cast, phys, pile } of map.values()) { const m = pile.mesh(mat, `${name}:${mat.name}`, own); m.receiveShadow = Boolean(world.t4); m.castShadow = Boolean(world.t4 && cast && !plain); m.userData.cast = m.castShadow; if (plain) m.userData.phys = 'ambient'; else { if (set !== 'fine') m.userData.baked = true; if (phys) m.userData.phys = phys; if (phys === 'ground') m.userData.probed = true; } g.add(m); }
    scene.add(willFade(g)); return g;
  };
  const lay = (map, tag) => [...map].map(([k, q]) => { const e = { rect: q.rect, tops: [...q.tops.values()], seen: true }; for (const set of ['near', 'far', 'mid', 'fine']) e[set] = layer(`works-${set}@${k}`, q.sets[set], set, tag); return e; });
  world.squares = lay(squares, false); world.smallSquares = lay(small, true); world.afar = layer('works-afar', afar.sets.far, 'far', false);
  tileGround(world); world.sight = new Sight(world.field, world.squares);
}

function tileGround(world) {
  const whole = world.terrainMesh, g = whole.geometry, P = g.attributes.position, I = g.index.array, T = new Map(), at = v => (Math.abs(v) > 130 ? (v < 0 ? -9 : 9) : Math.floor((v + 130) / 52));
  for (let k = 0; k < I.length; k += 3) { const x = (P.getX(I[k]) + P.getX(I[k + 1]) + P.getX(I[k + 2])) / 3, z = (P.getZ(I[k]) + P.getZ(I[k + 1]) + P.getZ(I[k + 2])) / 3, id = `${at(x)},${at(z)}`; let t = T.get(id); if (!t) T.set(id, t = []); t.push(I[k], I[k + 1], I[k + 2]); }
  const tiles = [...T.values()].map(t => { const q = new THREE.BufferGeometry(), b = new THREE.Box3(); for (const n of Object.keys(g.attributes)) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(t), 1)); for (const k of t) b.expandByPoint(V.fromBufferAttribute(P, k)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return world.own(q); });
  whole.geometry = tiles[0]; whole.frustumCulled = true; world.groundTiles = [whole];
  for (const q of tiles.slice(1)) { const m = new THREE.Mesh(q, whole.material); m.name = whole.name; Object.assign(m.userData, whole.userData); m.receiveShadow = whole.receiveShadow; whole.add(m); world.groundTiles.push(m); }
}

/** Lines of sight over the ground, from a floor's height map a metre a cell. */
class Sight {
  constructor(field, squares) { Object.assign(this, { field, squares, h: new Float32Array(300 * 300).fill(NaN), was: new Map() }); }
  ground(x, z) { const i = Math.round(x) + 150, j = Math.round(z) + 160; if (i < 0 || j < 0 || i > 299 || j > 299) return -99; const k = j * 300 + i; let y = this.h[k]; if (Number.isNaN(y)) y = this.h[k] = this.field.height(i - 150, j - 160); return y; }
  clear(x, y, z, [a, b, c]) { const L = Math.hypot(a - x, c - z), n = Math.ceil(L); for (let i = 2; i < n - 1; i++) { const t = i / n; if (this.ground(x + (a - x) * t, z + (c - z) * t) - 0.5 > y + (b + 0.4 - y) * t) return false; } return true; }
  /** Which squares show from the two metres of floor round `p`. */
  from(p) {
    const i = Math.round(p.x / STEP), j = Math.round(p.z / STEP), k = `${i},${j}`; let bits = this.was.get(k); if (bits) return bits;
    const x = i * STEP, z = j * STEP, y = this.ground(x, z) + 3.2; bits = this.squares.map(q => gap(q.rect, { x, z }) < 14 || q.tops.some(t => this.clear(x, y, z, t))); this.was.set(k, bits); return bits;
  }
}

/** Whether an eye at `p` is in a cell where no line runs out through both of its doors. The cell's index, or -1. */
export function shutIn(world, p) {
  const i = world.roomAt(p.x, p.z); if (i < 0) return -1;
  const plan = Object.values(HOST_PLAN)[i], m = plan.mirror, right = [plan.face[1], -plan.face[0]], dx = p.x - plan.pos[0], dz = p.z - plan.pos[1], x = (dx * right[0] + dz * right[1]) * m, z = dx * plan.face[0] + dz * plan.face[1];
  if (z > CELL.inner.z1 - 0.6) return -1;
  for (let k = 0; k <= 6; k++) { const oz = CELL.vest.z0 + (CELL.vest.z1 - CELL.vest.z0) * k / 6, ox = CELL.vest.x1, at = q => x + (ox - x) * (q - z) / (oz - z); if (at(CELL.inner.z1) > CELL.door.x0 - 0.12 && at(CELL.inner.z1) < CELL.door.x1 + 0.12 && (oz <= CELL.vest.z0 + 0.01 || (at(CELL.vest.z0) > CELL.door.x0 - 0.12 && at(CELL.vest.z0) < CELL.door.x1 + 0.12))) return -1; }
  return i;
}

const show = (o, on) => { if (o && o.visible !== on) o.visible = on; };
/** What is drawn from `p`. A square already near stays so for another three metres, so standing on the line does not flicker. */
export function showSquares(world, p) {
  if (!world.squares) return;
  const reach = world.lite ? 0.4 : world.t4 ? 1 : 0.7, room = shutIn(world, p), shut = room >= 0, high = p.y > walkDistance(p.x, p.z).floor + 4.5 || walkDistance(p.x, p.z).d > 3, bits = shut || high ? null : world.sight.from(p);
  world.shutIn = shut;
  // Shut in a cell, what its own walls stand in is drawn, however long the cell: by nearness alone the far wall of the longest was put away while the player stood in it.
  const own = shut ? [world.coverBoxes[room * 2], world.coverBoxes[room * 2 + 1]] : [], mine = r => own.some(b => r.minX < b.max[0] + 1.5 && r.maxX > b.min[0] - 1.5 && r.minZ < b.max[2] + 1.5 && r.maxZ > b.min[2] - 1.5);
  world.squares.forEach((q, i) => { const d = gap(q.rect, p), seen = shut ? d < 10 || mine(q.rect) : !bits || bits[i], on = d < NEAR * reach + (q.on ? 3 : 0);
    // Near for plain is seen, and dissolves; what a line of sight opens on to was behind something the moment before, and is simply there.
    const turn = seen && q.seen ? fadeTo : putAt; q.on = on; q.seen = seen;
    if (q.near) turn(q.near, seen && (on || !q.far)); if (q.far) turn(q.far, seen && !on);
  });
  for (const q of world.smallSquares) for (const [set, r] of [['mid', MID], ['fine', FINE]]) if (q[set]) { const on = q[`${set}On`] = gap(q.rect, p) < (shut && !mine(q.rect) ? Math.min(9, r) : r * reach + (q[`${set}On`] ? 2 : 0)); (shut ? putAt : fadeTo)(q[set], on); }
  show(world.afar, !shut);
  for (const o of world.outdoors || []) show(o, !shut);
}

/** Every square at its plain copy and the ground put away, for the glass's picture; returns what puts them back. */
export function plainSquares(world) {
  const near = (world.squares || []).filter(q => q.near?.visible && q.far).map(q => [q, q.far.visible]), little = (world.smallSquares || []).flatMap(q => [q.mid, q.fine]).filter(g => g?.visible);
  for (const [q] of near) { q.near.visible = false; q.far.visible = true; } for (const g of little) g.visible = false;
  return () => { for (const [q, both] of near) { q.near.visible = true; q.far.visible = both; } for (const g of little) g.visible = true; };
}
