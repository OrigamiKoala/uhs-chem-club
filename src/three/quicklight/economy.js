/**
 * quicklight/economy.js — How a refinery of three million triangles is drawn at the cost of one.
 *
 *   ONE COAT  A pipe's green and a stanchion's grey are the same photographed paint under two tints, so they are one material here, the tint carried by the
 *             vertices. What was a draw for every colour in a square is a draw for every skin.
 *   NEAR      Within `NEAR` metres a square is drawn as it was built, but for what is slight: handrails, flanges and valves come in at `MID`, bolts, rungs and
 *             gauge pins at `FINE`, each where it has grown to a pixel or two. They are drawn in one plain coat, a draw a square.
 *   FAR       Past it the square changes to a plainer copy of itself: every rod and pipe few-sided, vessels at half their facets, boxes square-edged, and what is
 *             thinner than a hand left out.
 *
 * It runs once, when the world has been built, over what `structure()` made (`forge.js` keeps each part's cut in its merged mesh when `ctx.keepParts` is set).
 * What is hidden as one object (a room's fittings) or lies past the plant stays one object and only has its coats joined.
 */

import * as THREE from 'three';

export const NEAR = 40, MID = 31, FINE = 21;
const SMALL = 20;

const V = new THREE.Vector3(), N = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/** Growing arrays for one merged mesh. */
class Pile {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.rm = []; this.idx = []; this.n = 0; }
  /** Vertices [v0, v0 + vn) and indices [i0, i0 + in) of `g`, moved by `m`, in coat `c`. */
  take(g, v0, vn, i0, inn, m, nm, c) {
    const P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv, at = this.n - v0;
    for (let k = v0; k < v0 + vn; k++) {
      V.fromBufferAttribute(P, k).applyMatrix4(m); N.fromBufferAttribute(Q, k).applyMatrix3(nm).normalize();
      this.pos.push(V.x, V.y, V.z); this.nor.push(N.x, N.y, N.z); this.uv.push(U.getX(k), U.getY(k));
      if (c) { this.col.push(c.r, c.g, c.b); if (c.rm) this.rm.push(c.rm[0], c.rm[1]); }
    }
    if (g.index) { const I = g.index.array; for (let k = i0; k < i0 + inn; k++) this.idx.push(I[k] + at); } else for (let k = 0; k < vn; k++) this.idx.push(this.n + k);
    this.n += vn;
  }
  /** A rod from a to b, plain: few sides, and closed only when it is a disc. */
  rod(a, b, r, m, nm, c, sides = r > 0.24 ? 10 : r > 0.11 ? 7 : 5) {
    const A = a.clone().applyMatrix4(m), D = b.clone().applyMatrix4(m).sub(A), l = D.length(), s = sides, base = this.n; if (l < 1e-5) return; D.divideScalar(l);
    const X = new THREE.Vector3().crossVectors(D, Math.abs(D.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize(), Y = new THREE.Vector3().crossVectors(D, X), put = (p, n, u, v) => { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, v); if (c) { this.col.push(c.r, c.g, c.b); if (c.rm) this.rm.push(c.rm[0], c.rm[1]); } this.n++; };
    for (let e = 0; e < 2; e++) for (let i = 0; i <= s; i++) { const t = i / s * Math.PI * 2; N.copy(X).multiplyScalar(Math.cos(t)).addScaledVector(Y, Math.sin(t)); V.copy(A).addScaledVector(D, e * l).addScaledVector(N, r); put(V, N, t * r, e * l); }
    for (let i = 0; i < s; i++) { const k = base + i, q = k + s + 1; this.idx.push(k, k + 1, q, k + 1, q + 1, q); }
    if (l < r * 5) for (let e = 0; e < 2; e++) { const at = this.n, d = D.clone().multiplyScalar(e ? 1 : -1); for (let i = 0; i < s; i++) { const t = i / s * Math.PI * 2; V.copy(A).addScaledVector(D, e * l).addScaledVector(X, Math.cos(t) * r).addScaledVector(Y, Math.sin(t) * r); put(V, d, Math.cos(t) * r, Math.sin(t) * r); } for (let i = 1; i < s - 1; i++) e ? this.idx.push(at, at + i, at + i + 1) : this.idx.push(at, at + i + 1, at + i); }
  }
  /** A turned or bent part laid out as rows of a grid, at every second facet round it. `around` is the axis (0 rows, 1 columns) its facets run along. */
  sparse(g, v0, [rows, cols, around], m, nm, c) {
    const n = around ? cols : rows, keep = []; for (let k = 0; k < n; k += 2) keep.push(k); if (keep.at(-1) !== n - 1) keep.push(n - 1);
    const R = around ? Array.from({ length: rows }, (_, i) => i) : keep, C = around ? keep : Array.from({ length: cols }, (_, i) => i), base = this.n;
    for (const i of R) for (const j of C) this.take(g, v0 + i * cols + j, 1, 0, 0, m, nm, c);
    this.idx.length -= g.index ? 0 : R.length * C.length;
    const w = C.length, at = (k, a) => V.fromArray(a, k * 3).clone(); let turn = 0;
    for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < w; j++) {
      const a = base + i * w + j, b = a + 1, d = a + w, e = d + 1;
      if (!turn) { const A = at(a, this.pos), f = at(b, this.pos).sub(A).cross(at(d, this.pos).sub(A)); if (f.length() > 1e-6) turn = Math.sign(f.dot(at(a, this.nor))) || 0; }
      if (turn < 0) this.idx.push(a, d, b, b, d, e); else this.idx.push(a, b, d, b, e, d);
    }
  }
  mesh(mat, name, own) {
    const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('uv', this.uv, 2); g.setAttribute('uv1', g.attributes.uv); if (this.col.length) f('color', this.col, 3); if (this.rm.length) f('rm', this.rm, 2);
    g.setIndex(new THREE.BufferAttribute(this.n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); own(g);
    const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.userData.noWeather = true; m.userData.noMerge = true; m.userData.redrawn = true; m.userData.ownGeometry = g;
    return m;
  }
}

const apart = (a, b) => Math.hypot(Math.max(a.minX - b.maxX, 0, b.minX - a.maxX), Math.max(a.minZ - b.maxZ, 0, b.minZ - a.maxZ));

/** Join the coats and cut the plant into squares. Leaves `world.squares` for `showSquares`. */
export function economise(world) {
  const { scene, coats, t4, lite } = world, CELL = lite ? 60 : 40, own = g => world.own(g), squares = new Map(), small = new Map(), gone = [], nm = new THREE.Matrix3();
  const coatOf = (m, range = 'near') => coats[range].get(m) || coats.near.get(m) || { mat: m, c: null };
  scene.updateMatrixWorld(true);
  const pile = (map, x, z, size, set, mat, cast) => {
    const i = Math.floor(x / size), j = Math.floor(z / size), k = `${i},${j}`; let q = map.get(k); if (!q) map.set(k, q = { rect: { minX: i * size, maxX: (i + 1) * size, minZ: j * size, maxZ: (j + 1) * size }, sets: { near: new Map(), far: new Map(), mid: new Map(), fine: new Map() }, box: new THREE.Box3() });
    const id = `${mat.uuid}|${cast ? 1 : 0}`; let p = q.sets[set].get(id); if (!p) q.sets[set].set(id, p = { mat, cast, pile: new Pile() }); return p.pile;
  };
  const joinInPlace = group => {
    const piles = new Map(), inv = group.matrixWorld.clone().invert(), took = [];
    for (const o of group.children) {
      if (!o.isMesh || !o.geometry.userData.parts || o.userData.moves || o.children.length) continue;
      const { mat, c } = coatOf(o.material); if (!c) continue;
      const m = inv.clone().multiply(o.matrixWorld), g = o.geometry, id = `${mat.uuid}|${o.castShadow}|${o.receiveShadow}`; nm.getNormalMatrix(m); if (!piles.has(id)) piles.set(id, { mat, like: o, pile: new Pile() });
      piles.get(id).pile.take(g, 0, g.attributes.position.count, 0, g.index ? g.index.count : 0, m, nm, c); took.push(o);
    }
    for (const { mat, like, pile: p } of piles.values()) { const m = p.mesh(mat, `${group.name}:${mat.name}`, own); m.castShadow = like.castShadow; m.receiveShadow = like.receiveShadow; if (like.userData.phys) m.userData.phys = like.userData.phys; if (like.userData.probed) m.userData.probed = true; group.add(m); }
    gone.push(...took);
  };

  const groups = []; scene.traverse(o => { if (o.isGroup && o.children.some(m => m.isMesh && m.geometry.userData.parts)) groups.push(o); });
  for (const group of groups) {
    let whole = false; for (let n = group; n && n !== scene; n = n.parent) if (n.userData.noMerge || n.userData.phys) whole = true;
    if (whole) { joinInPlace(group); continue; }
    for (const o of group.children) {
      const g = o.geometry, parts = g?.userData.parts; if (!o.isMesh || !parts || o.material.transparent || o.userData.moves) continue;
      const near = coatOf(o.material), off = coatOf(o.material, 'far'), close = coatOf(o.material, 'fine'), m = o.matrixWorld, cast = o.castShadow || Boolean(near.c); nm.getNormalMatrix(m); let v = 0, i = 0;
      for (const p of parts) {
        const disc = p.line && p.long < p.line[2] * 1.2, wide = disc ? p.thin : p.long;
        const fine = p.thin < 0.035 || wide < 0.13, slight = p.thin < 0.09 || wide < 0.3 || (disc && wide < 0.55), k = v + (p.v >> 1);
        V.fromBufferAttribute(g.attributes.position, k).applyMatrix4(m); const x = V.x, z = V.z;
        const little = slight && close.c, to = little ? pile(small, x, z, SMALL, fine ? 'fine' : 'mid', close.mat, cast && !fine) : pile(squares, x, z, CELL, 'near', near.mat, cast), c = little ? close.c : near.c;
        // A flange or a jacket's lap is a disc: its edge is what is seen, and a dozen sides are enough for it.
        if (disc && p.i > 120) to.rod(p.line[0], p.line[1], p.line[2], m, nm, c, p.thin > 0.7 ? 20 : 12); else to.take(g, v, p.v, i, p.i, m, nm, c);
        if (!slight && (!lite || p.thin > 0.15)) { const f = pile(squares, x, z, CELL, 'far', off.mat, cast); if (p.line) f.rod(p.line[0], p.line[1], p.line[2], m, nm, off.c, !lite ? undefined : p.line[2] > 0.24 ? 7 : p.line[2] > 0.11 ? 5 : 4); else if (p.grid && Math.max(p.grid[0], p.grid[1]) > 8) f.sparse(g, v, p.grid, m, nm, off.c);
          // A box with eased edges is its six faces, which are laid first.
          else if (p.v === 96 && p.i === 132) f.take(g, v, 24, i, 36, m, nm, off.c); else f.take(g, v, p.v, i, p.i, m, nm, off.c); }
        v += p.v; i += p.i;
      }
      gone.push(o);
    }
  }
  // The kerbs' rails and the steel of the refinery's own shells, laid a square at a time already.
  for (const o of [...(scene.getObjectByName('refinery')?.children || [])]) {
    const near = coats.near.get(o.material), g = o.geometry; if (!near || !g.attributes.uv || o.children.length) continue;
    g.computeBoundingBox(); g.boundingBox.getCenter(V).applyMatrix4(o.matrixWorld); const x = V.x, z = V.z; nm.getNormalMatrix(o.matrixWorld);
    for (const [set, k] of [['near', near], ['far', coatOf(o.material, 'far')]]) pile(squares, x, z, CELL, set, k.mat, true).take(g, 0, g.attributes.position.count, 0, g.index ? g.index.count : 0, o.matrixWorld, nm, k.c);
    gone.push(o);
  }
  // What is too small to see past its range is never drawn where nobody comes that close.
  for (const [k, q] of small) for (const [set, reach] of [['mid', MID], ['fine', FINE]]) if (!world.plan.openVols.some(v => apart(v.rect, q.rect) < reach + 2)) q.sets[set].clear();
  for (const o of gone) { o.parent.remove(o); o.geometry.dispose(); }

  const lay = (map, out, small = false) => { for (const [k, q] of map) { const e = { rect: q.rect }; for (const set of ['near', 'far', 'mid', 'fine']) { if (!q.sets[set].size) continue; const g = new THREE.Group(); g.name = `works-${set}@${k}`; g.userData.noMerge = true; if (set === 'far') g.userData.phys = 'ambient'; else if (set !== 'fine') g.userData.baked = true; if (small) g.userData.walkThrough = true; for (const { mat, cast, pile: p } of q.sets[set].values()) { const m = p.mesh(mat, `${set}@${k}:${mat.name}`, own); m.castShadow = m.userData.cast = Boolean(t4 && cast); m.receiveShadow = Boolean(t4); if (set === 'far') m.userData.phys = 'ambient'; else if (set !== 'fine') m.userData.baked = true; g.add(m); } g.visible = set !== 'far'; scene.add(g); e[set] = g; } out.push(e); } return out; };
  world.squares = lay(squares, []); world.smallSquares = lay(small, [], true);
}

const gap = (r, p) => Math.hypot(Math.max(r.minX - p.x, 0, p.x - r.maxX), Math.max(r.minZ - p.z, 0, p.z - r.maxZ));

/** Which copy of each square is drawn from `p`. A square already near stays so for another three metres, so standing on the line does not flicker. */
export function showSquares(world, p) {
  const reach = world.lite ? 0.35 : world.t4 ? 1 : 0.7;
  // Once the still scenery's shadow is in the baked sun map, the plain copies must not cast it a second time.
  if (world.bake && !world.squaresQuiet && world.squares?.some(q => q.near?.children.some(m => m.userData.cast && !m.castShadow))) { world.squaresQuiet = true; for (const q of world.squares) for (const m of q.far?.children || []) m.castShadow = false; }
  for (const q of world.squares || []) { const on = gap(q.rect, p) < NEAR * reach + (q.near?.visible ? 3 : 0); if (q.near) q.near.visible = on || !q.far; if (q.far) q.far.visible = !on; }
  for (const q of world.smallSquares || []) for (const [set, r] of [['mid', MID], ['fine', FINE]]) if (q[set]) q[set].visible = !world.under && gap(q.rect, p) < r * reach + (q[set].visible ? 2 : 0);
}

/** Every square at its plain copy, for the puddles' picture; returns what puts them back. */
export function plainSquares(world) {
  const swapped = (world.squares || []).filter(q => q.near?.visible && q.far);
  for (const q of swapped) { q.near.visible = false; q.far.visible = true; }
  return () => { for (const q of swapped) { q.near.visible = true; q.far.visible = false; } };
}
