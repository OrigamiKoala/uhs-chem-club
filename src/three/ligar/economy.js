/**
 * ligar/economy.js — How the quarry is drawn at a fraction of what it is built from.
 *
 *   ONE COAT   A yellow boom and a grey stanchion are the same photographed paint under two tints, so they are one material here and the vertices carry the tint.
 *   SQUARES    The plant is cut into squares. Near, a square is drawn as it was built, its rails and flanges from `AT.mid` and its bolts and rungs from `AT.fine`; round
 *              `AT.near` it gives way to a plain copy, pixel by pixel (ring.js): few-sided rods, square-edged boxes, nothing thinner than a hand.
 *   STONE      Columns likewise: jointed and round-edged within `STONE_AT`, one square-edged drum each beyond it.
 *   BENCHES    A bench, the case on it and the lamps over it are some fifteen things; they come in round `AFAR`.
 *   PLATES     So is what is left over and small: name plates, a lamp's housing, a gauge's face.
 *   SIGHT      The mine is drawn when it can be seen into, and the quarry when it can be seen out of. Which working sees which is worked out once, by lines of
 *              sight through its openings.
 *
 * It runs once, when the world has been built for drawing (the checks read the world as it was laid out). The sun map baked for the world is drawn from the
 * near copies, whichever is showing (`bake/runtime.js`), so the plain ones cast nothing.
 */

import { comesAt, standAt, hasRing, ringSquare, standSquare } from '../ring.js';
import * as THREE from 'three';
import { Pile } from '../scan/pile.js';
import { ROCKS } from './basalt.js';

// Metres from the eye by which a full copy is wanted, and how much sooner it stands: the edge between it and the plain one is at the two together (ring.js).
const AT = { near: 26, far: 26, mid: 24, fine: 17 }, BAND = { near: 7, far: 7, mid: 6, fine: 5 };
const STONE_AT = { near: 23, far: 23 }, STONE_BAND = { near: 7, far: 7 }, reachOf = world => (world.t4 ? 1 : 0.6);
const CELL = 32, SMALL = 20, ROCK = 32, AFAR = 48, GRASS = 62, AFAR_BAND = 10;

const V = new THREE.Vector3(), N = new THREE.Vector3();

/** Everything a drawn square of the plant must not be made of: what moves, what is worked, what is put away as one thing, and the far country. */
function staysWhole(o, scene, own) {
  if (own.has(o)) return true;
  for (let n = o; n && n !== scene; n = n.parent) {
    const u = n.userData;
    if (u.bench || u.moving || u.mover || u.noBake || !n.visible || own.has(n) || (u.phys === 'ambient' && u.noMerge)) return true;
  }
  return false;
}

/** Which workings (and `out`, the open quarry, and `by:<cutting>`, the portal it is seen by) can be seen from each working, along straight lines through the openings. */
export function sightLines(volumes) {
  const by = new Map(volumes.map(v => [v.id, v])), sees = new Map();
  for (const v of volumes) {
    const seen = new Set([v.id]), r = v.rect; sees.set(v.id, seen);
    for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) for (let k = 0; k < 180; k++) {
      const t = (k + 0.5) / 180 * Math.PI * 2, dx = Math.cos(t), dz = Math.sin(t); let x = r.minX + (r.maxX - r.minX) * (0.06 + a * 0.22), z = r.minZ + (r.maxZ - r.minZ) * (0.06 + b * 0.22), at = v;
      for (let hop = 0; hop < 12 && at; hop++) {
        const q = at.rect, tx = dx > 0 ? (q.maxX - x) / dx : (q.minX - x) / dx, tz = dz > 0 ? (q.maxZ - z) / dz : (q.minZ - z) / dz, onX = tx < tz, d = Math.min(tx, tz);
        x += dx * d; z += dz * d; const side = onX ? (dx > 0 ? 'maxX' : 'minX') : (dz > 0 ? 'maxZ' : 'minZ'), c = onX ? z : x;
        const o = at.openings.find(p => p.side === side && c >= p.lo && c <= p.hi); if (!o) break;
        if (!o.to) { seen.add('out'); break; }
        seen.add(o.to); if (by.get(o.to).kind === 'cutting' && at.kind !== 'cutting') seen.add(`by:${o.to}`); at = by.get(o.to);
      }
    }
  }
  return sees;
}

/**
 * From where outside each working can be seen in through a portal: lines cast inward across its opening, kept as where they cross it against how steeply.
 * `(id, d, c)`: does a line from `d` metres before the portal, `c` along it, reach the working? Past 80 m only the first two in from the daylight count.
 */
function inward(volumes, v, o) {
  const by = new Map(volumes.map(q => [q.id, q])), onX = o.side === 'minX' || o.side === 'maxX', out = o.side.startsWith('min') ? 1 : -1, plane = v.rect[o.side], seen = new Map(), N = 48, steep = k => 3 * Math.sign(k) * (k / N) ** 2;   // finest straight ahead, where the looker may be far off
  for (let k = -N; k <= N; k++) for (let j = 0; j <= 32; j++) {
    const m = steep(k), c0 = o.lo + (o.hi - o.lo) * (0.002 + 0.996 * j / 32), dx = onX ? -out : -m, dz = onX ? -m : -out; let at = by.get(o.to), x = onX ? plane - out * 1e-4 : c0, z = onX ? c0 : plane - out * 1e-4;
    for (let hop = 0; hop < 12 && at; hop++) {
      if (!seen.has(at.id)) seen.set(at.id, Object.assign(new Map(), { deep: hop })); const s = seen.get(at.id), was = s.get(k); if (was) { was[0] = Math.min(was[0], c0); was[1] = Math.max(was[1], c0); } else s.set(k, [c0, c0]);
      const q = at.rect, tx = dx > 0 ? (q.maxX - x) / dx : dx < 0 ? (q.minX - x) / dx : Infinity, tz = dz > 0 ? (q.maxZ - z) / dz : dz < 0 ? (q.minZ - z) / dz : Infinity, hitX = tx < tz, d = Math.min(tx, tz);
      x += dx * d; z += dz * d; const side = hitX ? (dx > 0 ? 'maxX' : 'minX') : (dz > 0 ? 'maxZ' : 'minZ'), c = hitX ? z : x, next = at.openings.find(p => p.side === side && c >= p.lo && c <= p.hi);
      at = next?.to ? by.get(next.to) : null;
    }
  }
  return (id, d, c) => { const s = seen.get(id); if (!s || (d > 80 && s.deep > 1)) return false; for (const [k, [a, b]] of s) { const e = c - steep(k) * d, slack = 0.6 + d * 2 * (2 * Math.abs(k) + 1) / (N * N); if (e > a - slack && e < b + slack) return true; } return false; };
}

/** The portals: where each cutting meets its adit, and how to tell that a point stands where it can look in. A cutting's walls hold the look to `width / length` either side. */
export function portals(volumes) {
  return volumes.filter(v => v.kind === 'cutting').flatMap(v => v.openings.filter(o => o.to).map(o => {
    const r = v.rect, onX = o.side === 'minX' || o.side === 'maxX', out = o.side.startsWith('min') ? 1 : -1, plane = r[o.side], slope = (o.hi - o.lo) / (onX ? r.maxX - r.minX : r.maxZ - r.minZ) * 1.25;
    const into = inward(volumes, v, o); return { id: `by:${v.id}`, into: (id, p) => { const d = ((onX ? p.x : p.z) - plane) * out; return d < 1.5 || into(id, d, onX ? p.z : p.x); }, 
      /** From inside, what of the quarry shows through the opening: of a square of ground `r`, whether any of it does. */
      frames: (p, r) => {
        const D = (plane - (onX ? p.x : p.z)) * out; if (D < 2) return true; const c = onX ? p.z : p.x, [a, b] = onX ? [r.minX, r.maxX] : [r.minZ, r.maxZ], [c0, c1] = onX ? [r.minZ, r.maxZ] : [r.minX, r.maxX], e = [(a - plane) * out, (b - plane) * out], d0 = Math.max(0, Math.min(...e)), d1 = Math.max(...e); if (d1 < 0) return false;
        const at = (edge, d) => c + (edge - c) * (D + d) / D; return Math.min(at(o.lo - 1, d0), at(o.lo - 1, d1)) < c1 && Math.max(at(o.hi + 1, d0), at(o.hi + 1, d1)) > c0;
      },
      looks: p => { const d = ((onX ? p.x : p.z) - plane) * out, c = onX ? p.z : p.x; return d > -1.5 && Math.max(o.lo - c, c - o.hi, 0) < Math.max(d, 0) * slope + 1.5; } };
  }));
}

/** One group a square and a range, `baked` when it is the copy the sun map is drawn from. */
function layer(world, name, meshes, { plain = false } = {}) {
  const g = new THREE.Group(); g.name = name; g.userData.noMerge = true;
  if (plain) g.userData.phys = 'ambient'; else g.userData.baked = true;
  for (const m of meshes) {
    m.userData.noMerge = true; m.receiveShadow = Boolean(world.t4); m.castShadow = Boolean(world.t4 && m.userData.cast && !plain);
    if (plain) m.userData.phys = 'ambient'; else m.userData.baked = true;
    g.add(m);
  }
  world.scene.add(g); return g;
}

/* ------------------------------------------------------------ the plant */

/** The separate pieces of a mesh that was merged without a record of them: runs of triangles that touch no other run. */
function piecesOf(g) {
  const P = g.attributes.position, I = g.index?.array, n = (I ? I.length : P.count) / 3, up = new Int32Array(n), at = new Map();
  const root = k => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; };
  for (let t = 0; t < n; t++) { up[t] = t; for (let c = 0; c < 3; c++) {
    const v = I ? I[t * 3 + c] : t * 3 + c, key = (Math.round(P.getX(v) * 500) * 73856093 + Math.round(P.getY(v) * 500) * 19349663 + Math.round(P.getZ(v) * 500) * 83492791), was = at.get(key);
    if (was === undefined) at.set(key, t); else { const a = root(was), b = root(t); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); }
  } }
  const last = new Map(); for (let t = 0; t < n; t++) last.set(root(t), t);
  const runs = []; for (const [a, b] of [...last].sort((p, q) => p[0] - q[0])) { const r = runs.at(-1); if (r && a <= r[1]) r[1] = Math.max(r[1], b); else runs.push([a, b]); }
  const box = new THREE.Box3();
  return runs.map(([a, b]) => {
    let v0 = Infinity, v1 = -1; box.makeEmpty(); for (let k = a * 3; k < (b + 1) * 3; k++) { const v = I ? I[k] : k; if (v < v0) v0 = v; if (v > v1) v1 = v; box.expandByPoint(V.fromBufferAttribute(P, v)); }
    const s = box.getSize(N).toArray().sort((p, q) => p - q); return { at: [v0, v1 - v0 + 1, a * 3, (b + 1 - a) * 3], thin: s[1], long: s[2], mid: box.getCenter(new THREE.Vector3()) };
  });
}

function cutPlant(world, coats, roomOf, own) {
  const { scene } = world, squares = new Map(), small = new Map(), rooms = new Map(), roomsFar = new Map(), gone = [], nm = new THREE.Matrix3();
  const coatOf = (m, range) => coats[range].get(m) || coats.near.get(m) || (world.squareMats.has(m) ? { mat: m, c: null } : null);
  const into = (map, x, z, size, set, { mat }, cast, air) => {
    const i = Math.floor(x / size), j = Math.floor(z / size), k = `${i},${j}`; let q = map.get(k); if (!q) map.set(k, q = { rect: { minX: i * size, maxX: (i + 1) * size, minZ: j * size, maxZ: (j + 1) * size }, sets: {} });
    return pileIn(q.sets[set] ||= new Map(), mat, cast, air);
  };
  const pileIn = (map, mat, cast, air) => { const id = `${mat.uuid}|${cast ? 1 : 0}|${air ? 1 : 0}`; let p = map.get(id); if (!p) map.set(id, p = { mat, cast, air, pile: new Pile() }); return p.pile; };
  scene.traverse(o => {
    const g = o.geometry; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.children.length || !g?.attributes.uv || !g.attributes.normal || g.attributes.aMask || g.attributes.color) return;
    const near = coatOf(o.material, 'near'); if (!near || staysWhole(o, scene, own)) return;
    const off = coatOf(o.material, 'far'), close = coatOf(o.material, 'fine'), m = o.matrixWorld, cast = o.castShadow; if (m.determinant() <= 0) return; nm.getNormalMatrix(m);
    // What the walk passes through stays so (`walk-grid.js`).
    let air = false; for (let n = o; n && n !== scene; n = n.parent) if (n.userData.walkThrough || n.userData.phys === 'ambient') air = true;
    let v = 0, i = 0;
    for (const p of g.userData.parts || piecesOf(g)) {
      if (p.at) { [v, p.v, i, p.i] = p.at; V.copy(p.mid); } else V.fromBufferAttribute(g.attributes.position, v + (p.v >> 1));
      V.applyMatrix4(m); const x = V.x, z = V.z, room = roomOf(V);
      const disc = p.line && p.long < p.line[2] * 1.2, wide = disc ? p.thin : p.long, fine = p.thin < 0.035 || wide < 0.13, slight = p.thin < 0.09 || wide < 0.3 || (disc && wide < 0.55);
      const little = !room && slight && close.c, use = little ? close : near;
      const to = room ? pileIn(rooms.get(room) || rooms.set(room, new Map()).get(room), near.mat, cast, air) : little ? into(small, x, z, SMALL, fine ? 'fine' : 'mid', close, cast && !fine, air) : into(squares, x, z, CELL, 'near', near, cast, air);
      to.take(g, v, p.v, i, p.i, m, nm, use.c);
      if (!slight && p.thin > 0.11) {
        const f = room ? pileIn(roomsFar.get(room) || roomsFar.set(room, new Map()).get(room), off.mat, false) : into(squares, x, z, CELL, 'far', off, false);
        if (p.line) f.rod(p.line[0], p.line[1], p.line[2], m, nm, off.c); else if (p.grid && Math.max(p.grid[0], p.grid[1]) > 8) f.sparse(g, v, p.grid, m, nm, off.c);
        // A box with eased edges is its six faces, which are laid first.
        else if (p.v === 96 && p.i === 132) f.take(g, v, 24, i, 36, m, nm, off.c); else f.take(g, v, p.v, i, p.i, m, nm, off.c);
      }
      v += p.v; i += p.i;
    }
    gone.push(o);
  });
  for (const o of gone) o.parent.remove(o);
  const meshes = (map, name) => [...map.values()].map(({ mat, cast, air, pile }) => { const m = pile.mesh(mat, `${name}:${mat.name}`, g => world.own(g)); m.userData.noWeather = false; m.userData.cast = cast; if (air) m.userData.walkThrough = true; return m; });
  const lay = (map) => [...map].map(([k, q]) => { const e = { rect: q.rect }; for (const set of Object.keys(q.sets)) e[set] = layer(world, `works-${set}@${k}`, meshes(q.sets[set], `${set}@${k}`), { plain: set === 'far' }); if (e.far) e.far.visible = false; ringSquare(e, AT, BAND, reachOf(world)); return e; });
  world.squares = lay(squares); world.smallSquares = lay(small);
  for (const [id, map] of rooms) { const g = layer(world, `works-room@${id}`, meshes(map, id)); g.userData.fitted = true; world.rooms.get(id).push(g); }
  for (const [id, map] of roomsFar) { const g = layer(world, `works-room-far@${id}`, meshes(map, `far:${id}`), { plain: true }); g.userData.afar = true; g.visible = false; world.rooms.get(id).push(g); }
}

/* ------------------------------------------------------------ the stone */

/** Growing arrays of columns, copied a part at a time. */
class Stone {
  constructor() { this.parts = [[], []]; this.n = [0, 0]; }
  add(rb, g, a, b, m) { if (b > a) { this.parts[g].push([rb, a, b, m]); this.n[g] += b - a; } }
  geometry() {
    const n = this.n[0] + this.n[1], pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), geo = new THREE.BufferGeometry(); let at = 0;
    for (let g = 0; g < 2; g++) { const from = at; for (const [rb, a, b, m] of this.parts[g]) {
      const P = rb.pos[g], U = rb.uv[g], C = rb.col[g];
      for (let k = a; k < b; k++, at++) { V.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]).applyMatrix4(m); pos[at * 3] = V.x; pos[at * 3 + 1] = V.y; pos[at * 3 + 2] = V.z; uv[at * 2] = U[k * 2]; uv[at * 2 + 1] = U[k * 2 + 1]; col[at * 3] = C[k * 3]; col[at * 3 + 1] = C[k * 3 + 1]; col[at * 3 + 2] = C[k * 3 + 2]; }
    } if (at > from) geo.addGroup(from, at - from, g); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('uv1', geo.attributes.uv); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals(); geo.computeBoundingSphere(); return geo;
  }
}

function cutStone(world, roomOf, own) {
  const { scene } = world, squares = new Map(), rooms = new Map(), gone = [];
  const mesh = (s, mats, name) => { const geo = world.own(s.geometry()), m = new THREE.Mesh(geo, mats); m.name = name; m.userData.ownGeometry = geo; m.userData.cast = true; return m; };
  scene.traverse(o => {
    const rb = ROCKS.get(o); if (!rb || !rb.cuts.length || staysWhole(o, scene, own) || o.parent?.userData.keepRock) return;
    const flat = rb.plain(), m = o.matrixWorld.clone();
    rb.cuts.forEach((c, i) => {
      rb.boxes[i].getCenter(V).applyMatrix4(m); const room = o.material === world.innerRock ? roomOf(V, true) : null;
      if (room) { let s = rooms.get(room); if (!s) rooms.set(room, s = new Stone()); s.add(rb, 0, c[0], c[1], m); s.add(rb, 1, c[2], c[3], m); return; }
      const a = Math.floor(V.x / ROCK), b = Math.floor(V.z / ROCK), k = `${a},${b}`; let q = squares.get(k); if (!q) squares.set(k, q = { rect: { minX: a * ROCK, maxX: (a + 1) * ROCK, minZ: b * ROCK, maxZ: (b + 1) * ROCK }, near: new Stone(), far: new Stone() });
      q.near.add(rb, 0, c[0], c[1], m); q.near.add(rb, 1, c[2], c[3], m); const f = flat.cuts[i]; if (f) { q.far.add(flat, 0, f[0], f[1], m); q.far.add(flat, 1, f[2], f[3], m); }
    });
    gone.push(o);
  });
  for (const o of gone) { o.parent.remove(o); ROCKS.delete(o); }
  world.stoneSquares = [...squares].map(([k, q]) => { const e = { rect: q.rect, near: layer(world, `stone-near@${k}`, [mesh(q.near, world.rockMats, `stone@${k}`)]), far: layer(world, `stone-far@${k}`, [mesh(q.far, world.rockMats, `stone-far@${k}`)], { plain: true }) }; e.far.visible = false; ringSquare(e, STONE_AT, STONE_BAND, reachOf(world)); return e; });
  for (const [id, s] of rooms) world.rooms.get(id).push(layer(world, `stone-room@${id}`, [mesh(s, world.innerRock, `stone@${id}`)]));
}

/** The ground is one sheet to the walk and the bake; it is drawn in tiles, so what is behind the eye costs nothing. */
function tileGround(world) {
  const whole = world.terrainMesh, g = whole.geometry, P = g.attributes.position, I = g.index.array, T = new Map(), size = 90;
  const cell = v => Math.max(-2, Math.min(1, Math.floor(v / size)));
  for (let k = 0; k < I.length; k += 3) { const x = (P.getX(I[k]) + P.getX(I[k + 1]) + P.getX(I[k + 2])) / 3, z = (P.getZ(I[k]) + P.getZ(I[k + 1]) + P.getZ(I[k + 2])) / 3, id = `${cell(x)},${cell(z)}`; let t = T.get(id); if (!t) T.set(id, t = []); t.push(I[k], I[k + 1], I[k + 2]); }
  const tiles = [...T.values()].map(t => { const q = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(t), 1)); const b = new THREE.Box3(); for (const i of t) b.expandByPoint(V.fromBufferAttribute(P, i)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return world.own(q); });
  whole.geometry = tiles[0];
  for (const q of tiles.slice(1)) { const m = new THREE.Mesh(q, whole.material); m.name = whole.name; Object.assign(m.userData, whole.userData, { terrainTile: true }); m.receiveShadow = whole.receiveShadow; whole.add(m); }
}

/** Join the coats, cut the quarry into squares and sort the mine by working. Leaves what `showSquares` reads. */
export function economise(world, coats) {
  const { scene, mine } = world; scene.updateMatrixWorld(true);
  world.squareMats = new Set(Object.values(world.M)); for (const m of [world.M.lantern, world.M.pane, world.M.props]) if (m) world.squareMats.delete(m);
  world.squareMats.add(world.M.props);
  world.rooms = new Map(mine.volumes.filter(v => v.kind !== 'cutting').map(v => [v.id, []]));
  const own = new Set(); for (const a of world.benchAnchors.values()) if (a.dormant) own.add(a.dormant); for (const n of ['avalon-exterior', 'mystery-site', 'crew', 'ligar-ground']) { const o = scene.getObjectByName(n); if (o) own.add(o); }
  // In a working: inside its rectangle grown by its wall, and under the hill.
  const roomOf = (p, wall = false) => { for (const v of mine.volumes) { if (v.kind === 'cutting') continue; const r = v.rect, e = wall ? 1.4 : 0.9; if (p.x > r.minX - e && p.x < r.maxX + e && p.z > r.minZ - e && p.z < r.maxZ + e && p.y < mine.floorOf(v, p.x, p.z) + 6) { const at = mine.volumeAt(p.x, p.z); return at && at.kind !== 'cutting' ? at.id : at ? null : v.id; } } return null; };
  cutStone(world, roomOf, own); cutPlant(world, coats, roomOf, own); tileGround(world);
  mine.byId ||= new Map(mine.volumes.map(q => [q.id, q])); world.sees = sightLines(mine.volumes); world.portals = portals(mine.volumes);
  world.outside = []; world.showing = {};
  world.benchesAfar = [];
  for (const a of world.benchAnchors.values()) { const b = a.group || a.bench?.group || a.dormant?.parent; if (b && !roomOf(b.getWorldPosition(new THREE.Vector3()))) world.benchesAfar.push({ o: b, p: b.getWorldPosition(new THREE.Vector3()) }); }
}

/** After the last things are in: what is left of the open quarry, put away as a whole while nothing of it can be seen. */
export function sortOutside(world) {
  const mineOf = new THREE.Box3(), keep = new Set(['crew', 'mystery-site', 'ligar-sky', 'ligar-air', 'mine-rock', 'mine-sets']), laid = new Set([...world.squares, ...world.smallSquares, ...world.stoneSquares].flatMap(q => [q.near, q.far, q.mid, q.fine]).concat(...world.rooms.values()));
  // Small things with a material of their own. A lit lamp is seen from anywhere, and what moves or belongs to a bench is left alone.
  world.plates = [];
  for (const root of world.scene.children) {
    if (laid.has(root) || keep.has(root.name) || root.name === 'avalon-exterior' || root.name === 'plateau-scrub') continue;
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.children.length || o.userData.moving || !o.visible || [].concat(o.material).some(m => m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0)) return;
      for (let n = o; n && n !== world.scene; n = n.parent) if (n.userData.bench || world.benchesAfar.some(b => b.o === n)) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere, k = o.matrixWorld.getMaxScaleOnAxis(); if (s.radius * k > 1) return;
      const c = s.center.clone().applyMatrix4(o.matrixWorld); world.plates.push({ o, p: c });
    });
  }
  for (const b of [...world.benchesAfar, ...world.plates]) comesAt(b.o, { at: AFAR, band: AFAR_BAND });
  for (const { mesh } of world.grass || []) comesAt(mesh, { at: GRASS, band: AFAR_BAND });
  for (const o of world.scene.children) {
    if (laid.has(o) || o.name === 'plateau-scrub' || keep.has(o.name) || o.isLight || o.isCamera || !o.visible) continue;
    let drawn = false, light = false; o.traverse(n => { if (n.isMesh || n.isPoints || n.isLine || n.isSprite) drawn = true; if (n.isLight) light = true; }); if (!drawn || light) continue;
    mineOf.setFromObject(o).getCenter(V); if (mineOf.isEmpty()) continue;
    const v = world.mine.volumeAt(V.x, V.z), size = mineOf.getSize(N);
    if (v && v.kind !== 'cutting' && size.x < 30 && size.z < 30) world.rooms.get(v.id).push(o); else world.outside.push(o);
  }
  // A working seen down its portal: its furniture near by, a plain copy of it from across the quarry, the rock always.
  // The assay level's laboratories are glass and small things on shelves, five of them down one drift: those come in nearer.
  for (const [id, groups] of world.rooms) for (const g of groups) if (g.userData.afar || !g.userData.baked || g.userData.fitted) { const shown = g.visible; g.visible = true; comesAt(g, { at: world.mine.byId.get(id).hill === 'hill-c' ? 24 : AFAR, band: AFAR_BAND, side: g.userData.afar ? -1 : 1 }); g.visible = shown; }
}

/** What is drawn from `p`: by distance over a band (ring.js), and what is put away behind rock at once. */
export function showSquares(world, p) {
  const at = world.mine.volumeAt(p.x, p.z), v = at && at.kind !== 'cutting' ? at : null, sees = v ? world.sees.get(v.id) : null, out = !v || sees.has('out');
  // The sun map round the player is not redrawn from where no sun comes and the quarry is put away.
  world.shutIn = !out;
  const by = v ? null : world.portals.filter(q => q.looks(p));
  for (const [id, groups] of world.rooms) {
    const on = v ? sees.has(id) : by.some(q => q.into(id, p));
    for (const g of groups) { if (hasRing(g)) standAt(g, p, on); else if (g.visible !== on) g.visible = on; }
  }
  if (world.showing.out !== out) { world.showing.out = out; for (const o of world.outside) o.visible = out; }
  for (const { mesh } of world.grass || []) standAt(mesh, p, out);
  for (const b of world.benchesAfar) standAt(b.o, p, out);
  for (const b of world.plates) standAt(b.o, p);
  const through = v && out ? world.portals.filter(q => sees.has(q.id)) : null;
  for (const list of [world.squares, world.stoneSquares, world.smallSquares]) for (const q of list) standSquare(q, p, out && (!through || through.some(w => w.frames(p, q.rect))));
}
