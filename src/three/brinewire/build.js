/**
 * brinewire/build.js — what the barrage's buildings share: walls with arched openings, the glazed frames that stand in them, stairs, arched
 * roofs. All of it goes into a bucketer (`bellows/parts.js`).
 */

import * as THREE from 'three';
import { bucketer as buckets, chamferBox, flush as flushParts, geometry } from '../bellows/parts.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pieceGeometry, pieceSize } from './pictures.js';
import { kit, round } from '../lib/lite.js';

export { geometry };

/** Timber is laid with its grain along it: the picture is boards side by side (13 to a tile of 1.8 m), so a member takes one board's width of it. */
const GRAIN = { timber: 'plank', timberDark: 'plankDark', pile: 'pile' }, BOARD = 1.8 / 13;
let nth = 0;
const grain = (g, dims) => {
  const L = dims.indexOf(Math.max(...dims)), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), k = nth++, run = (k * 0.731) % 1.8;
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)], m = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), f = m.indexOf(Math.max(...m));
    const a = f === L ? (L + 1) % 3 : L, b = 3 - f - a, w = dims[b], one = w < BOARD * 2.4;
    uv[i * 2] = at[a] + run; uv[i * 2 + 1] = one ? BOARD * ((k * 5 + f) % 13 + 0.5) + at[b] / w * BOARD * 0.86 : at[b] + BOARD * (k % 13);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
};
const UPY = new THREE.Vector3(0, 1, 0);

/** The same verbs with plain edges and fewer sides, for the light version (`lib/lite.js`). */
function lightly(B) {
  const { cyl, rod, pipe, turn, ring, handrail, flange, geo } = B, V = a => new THREE.Vector3(...a);
  B.box = (key, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => {
    if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) return;
    const g = new THREE.BoxGeometry(sx, sy, sz); if (rx || ry || rz) g.rotateX(rx).rotateY(ry).rotateZ(rz); geo(key, g.translate(x, y, z));
  };
  B.cyl = (key, rt, rb, h, seg, ...a) => cyl(key, rt, rb, h, round(seg, Math.max(rt, rb)), ...a);
  B.rod = (key, a, b, r, seg = 8) => rod(key, a, b, r, round(seg, r));
  B.pipe = (key, pts, r, o = {}) => pipe(key, pts, r, { ...o, seg: round(o.seg || 14, r) });
  B.turn = (key, profile, x, y, z, o = {}) => turn(key, profile, x, y, z, { ...o, seg: round(o.seg || 32, Math.max(...profile.map(p => p[0]))) });
  B.ring = (key, R, r, x, y, z, o = {}) => ring(key, R, r, x, y, z, { ...o, seg: Math.min(o.seg || 64, R > 1 ? 24 : 12), tubeSeg: 5 });
  B.handrail = (a, b, o = {}) => handrail(a, b, { ...o, seg: 3, feet: false });
  B.angle = (key, a, b, s) => { if (V(a).distanceTo(V(b)) > 0.01) B.beam(key, a, b, s, s * 0.5); };
  B.bolts = () => {};
  // A flange keeps its two rings; its bolts are left off.
  B.flange = (key, p, d, r, o = {}) => { flange(key, p, d, r, { ...o, bolts: 0 }); };
  return B;
}

/** `bellows/parts.js` `bucketer`, with timber laid along its grain. */
export function bucketer() {
  const B = kit.lite ? lightly(buckets()) : buckets(), { box, beam, cyl } = B;
  B.box = (key, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => {
    if (!GRAIN[key]) return box(key, sx, sy, sz, x, y, z, rx, ry, rz);
    const g = grain(kit.lite ? new THREE.BoxGeometry(sx, sy, sz) : chamferBox(sx, sy, sz, Math.min(0.012, Math.min(sx, sy, sz) * 0.12)), [sx, sy, sz]);
    if (rx || ry || rz) g.rotateX(rx).rotateY(ry).rotateZ(rz);
    return B.geo(GRAIN[key], g.translate(x, y, z));
  };
  B.span = (key, x0, x1, y0, y1, z0, z1) => B.box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  B.beam = (key, a, b, w, h) => {
    if (!GRAIN[key]) return beam(key, a, b, w, h);
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
    if (L < 0.01) return null;
    d.divideScalar(L);
    const x = (Math.abs(d.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : UPY).clone().cross(d).normalize(), y = d.clone().cross(x);
    const g = grain(new THREE.BoxGeometry(w, h, L), [w, h, L]);
    return B.geo(GRAIN[key], g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, d).setPosition(A.addScaledVector(d, L / 2))));
  };
  B.cyl = (key, rt, rb, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const g = cyl(key, rt, rb, h, seg, x, y, z, rx, ry, rz);
    if (!GRAIN[key]) return g;
    const list = B.buckets.get(key); list.pop(); if (!list.length) B.buckets.delete(key);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i) * h, u * Math.PI * 2 * rb); }
    return B.geo(GRAIN[key], g);
  };
  return B;
}

/** `bellows/parts.js` `flush`; a sheet of glass lets the sun through. */
export function flush(ctx, buckets, group, prefix, opts) {
  flushParts(ctx, buckets, group, prefix, opts);
  group.traverse(o => { if (o.isMesh && o.material.transparent) { o.castShadow = false; o.userData.noWeather = true; } });
}

/**
 * THE WHOLE WORKS, FEWER DRAWS. Each builder leaves one mesh per material of its own; what several of them made of one material in one square of
 * `cell` metres is drawn as one. Only for the screen: the checks measure each builder's own meshes. `works` are the top groups gathered; a group
 * under them with `userData.zone` (a room that is put away when it cannot be seen) keeps its own. Anything that moves, is glass, or is drawn in a
 * way of its own is left alone. The far country is one square: it is always all in view.
 */
export function gather(scene, works, { cell = 64, keep = new Set() } = {}) {
  scene.updateMatrixWorld(true);
  const lists = new Map(), c = new THREE.Vector3();
  for (const top of works) top.traverse(o => {
    const g = o.geometry, m = o.material;
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(m) || m.transparent || keep.has(o) || o.children.length || o.frustumCulled === false || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
    let zone = null;
    for (let n = o; n && n !== scene; n = n.parent) { if (!n.visible || n.userData.mover || n.userData.bench) return; if (n.userData.zone) zone = n; }
    if (o.matrixWorld.determinant() <= 0) return;
    if (!g.boundingBox) g.computeBoundingBox();
    g.boundingBox.getCenter(c).applyMatrix4(o.matrixWorld);
    const far = o.userData.phys === 'ambient', at = zone ? zone.uuid : far ? (o.castShadow ? `far${Math.floor(c.x / 130)},${Math.floor(c.z / 130)}` : 'far') : `${Math.floor(c.x / cell)},${Math.floor(c.z / cell)}`;
    const key = [m.uuid, at, o.castShadow ? 1 : 0, o.userData.phys || '', Object.keys(g.attributes).sort().join()].join('|');
    if (!lists.has(key)) lists.set(key, { zone, meshes: [] });
    lists.get(key).meshes.push(o);
  });
  let before = 0;
  for (const { zone, meshes } of lists.values()) {
    before += meshes.length;
    const first = meshes[0], home = zone || scene, inv = zone ? new THREE.Matrix4().copy(zone.matrixWorld).invert() : new THREE.Matrix4();
    for (const o of meshes) o.userData.fixed = true;
    if (meshes.length < 2) continue;
    const geos = meshes.map(o => { const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; });
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, first.material);
    mesh.name = `works:${first.name}`; mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow;
    Object.assign(mesh.userData, { noMerge: true, noWeather: true, fixed: true, ownGeometry: merged }, first.userData.phys ? { phys: first.userData.phys } : null);
    for (const o of meshes) { o.parent.remove(o); o.geometry.dispose(); }
    home.add(mesh);
  }
  return { before, after: lists.size };
}

/** A sheet of falling water through `rows` of points (each row the same count, side to side), its uv in metres: across, and down the fall. */
export function sheet(rows, torn = (v) => v) {
  const pos = [], nor = [], uv = [], edge = [], idx = [], n = rows[0].length, V = p => new THREE.Vector3(...p);
  let run = 0;
  rows.forEach((row, j) => {
    if (j) run += V(row[n >> 1]).distanceTo(V(rows[j - 1][n >> 1]));
    let across = 0;
    row.forEach((p, i) => {
      if (i) across += V(p).distanceTo(V(row[i - 1]));
      const du = V(row[Math.min(n - 1, i + 1)]).sub(V(row[Math.max(0, i - 1)])), dv = V(rows[Math.min(rows.length - 1, j + 1)][i]).sub(V(rows[Math.max(0, j - 1)][i])), q = dv.cross(du).normalize();
      if (q.y < 0) q.negate();
      pos.push(...p); nor.push(q.x, q.y, q.z); uv.push(across, run); edge.push(1 - Math.abs(2 * i / (n - 1) - 1), torn(j / (rows.length - 1)));
    });
  });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  // Seen from the side its normals point to: the other winding would turn them over, and the sheet black.
  const at = i => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), m = Math.floor(idx.length / 6) * 3 - (Math.floor(idx.length / 6) * 3) % 3, [i0, i1, i2] = idx.slice(m, m + 3);
  if (at(i1).sub(at(i0)).cross(at(i2).sub(at(i0))).dot(new THREE.Vector3(nor[i0 * 3], nor[i0 * 3 + 1], nor[i0 * 3 + 2])) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const g = geometry(pos, nor, uv, idx);
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 2));
  return g;
}

/** An arched opening's outline: `c` its middle, `half` its half width, from `y0` to its crown at `y1` (a half round; `flat` leaves it square). */
export const archPath = (o, inset = 0) => {
  const p = new THREE.Path(), h = o.half - inset, y0 = o.y0 + inset, top = o.y1 - inset;
  p.moveTo(o.c - h, y0); p.lineTo(o.c + h, y0);
  if (o.flat) { p.lineTo(o.c + h, top); p.lineTo(o.c - h, top); } else { p.lineTo(o.c + h, top - h); p.absarc(o.c, top - h, h, 0, Math.PI, false); }
  p.lineTo(o.c - h, y0);
  return p;
};
/** Turn a flat (u, y) shape's geometry, drawn along +z, into a wall whose thickness lies along `axis` from `at`: u runs along the other. */
const stand = (g, axis, at) => (axis === 'x' ? g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, at, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)) : g.translate(0, 0, at));
/** Turned so, a shape is seen from its back: wind it the other way. */
const rewind = g => { if (!g.index) { const p = g.attributes; for (const a of Object.values(p)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const x = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = x; } } return g; };

/** A wall `[a, b]` thick along `axis`, of outline `pts` ([u, y] anticlockwise), with `holes` (openings) through it. */
export function wall(B, key, axis, a, b, pts, holes = [], curveSegments = 14) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
  s.holes = holes.map(o => archPath(o));
  const g = new THREE.ExtrudeGeometry(s, { depth: b - a, bevelEnabled: false, curveSegments });
  stand(g, axis, a);
  if (axis === 'x') rewind(g);
  g.computeVertexNormals();
  return B.geo(key, g);
}
export const rectPts = (u0, u1, y0, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];

/**
 * A glazed frame in an opening, on the plane `at`: the frame round it, `nu` lights across and `ny` metres a pane up, one sheet of glass.
 * `sill` of a key adds a sill standing `out` from the plane.
 */
export function frame(B, axis, at, o, { key = 'darkSteel', glass = 'glazing', nu = 4, pane = 1.1, t = 0.07, d = 0.12, sill = null, out = 0.4 } = {}) {
  const span = (k, u0, u1, y0, y1, w) => (axis === 'x' ? B.span(k, at - w / 2, at + w / 2, y0, y1, u0, u1) : B.span(k, u0, u1, y0, y1, at - w / 2, at + w / 2));
  const spring = o.flat ? o.y1 : o.y1 - o.half, topAt = u => (o.flat ? o.y1 : spring + Math.sqrt(Math.max(0, o.half * o.half - (u - o.c) ** 2)));
  // Round the opening: jambs, sill, and the arch in chords.
  for (const s of [-1, 1]) span(key, s < 0 ? o.c - o.half : o.c + o.half - t * 1.4, s < 0 ? o.c - o.half + t * 1.4 : o.c + o.half, o.y0, spring, d * 1.3);
  span(key, o.c - o.half, o.c + o.half, o.y0, o.y0 + t * 1.4, d * 1.3);
  if (o.flat) span(key, o.c - o.half, o.c + o.half, o.y1 - t * 1.4, o.y1, d * 1.3);
  else {
    const n = 14, r = o.half - t * 0.7;
    for (let i = 0; i < n; i++) {
      const p = a => [o.c + Math.cos(a) * r, spring + Math.sin(a) * r], [u0, y0] = p(Math.PI * i / n), [u1, y1] = p(Math.PI * (i + 1) / n);
      B.beam(key, axis === 'x' ? [at, y0, u0] : [u0, y0, at], axis === 'x' ? [at, y1, u1] : [u1, y1, at], ...(d > t ? [t * 1.4, d * 1.3] : [d, t]));
    }
  }
  for (let i = 1; i < nu; i++) { const u = o.c - o.half + 2 * o.half * i / nu; span(key, u - t / 2, u + t / 2, o.y0, topAt(u) - 0.02, i * 2 === nu ? d * 1.2 : d); }
  for (let y = o.y0 + pane; y < o.y1 - 0.4; y += pane) { const h = y <= spring ? o.half : Math.sqrt(Math.max(0, o.half ** 2 - (y - spring) ** 2)); span(key, o.c - h, o.c + h, y - t / 2, y + t / 2, d); }
  const g = new THREE.ShapeGeometry(new THREE.Shape(archPath(o, 0.01).getPoints(14)), 14);
  if (axis === 'x') g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, at, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); else g.translate(0, 0, at);
  if (glass) B.geo(glass, g);
  if (sill) { const s = Math.sign(out), a = at, b = at + out; if (axis === 'x') B.span(sill, Math.min(a, b), Math.max(a, b), o.y0 - 0.22, o.y0, o.c - o.half - 0.2, o.c + o.half + 0.2); else B.span(sill, o.c - o.half - 0.2, o.c + o.half + 0.2, o.y0 - 0.22, o.y0, Math.min(a, b), Math.max(a, b)); void s; }
}

/** The arc a segmental roof follows: over [u0, u1], springing at `y0`, its crown at `y1`. `at(t, off)` a point on it, t 0..1. */
export function arc(u0, u1, y0, y1) {
  const h = (u1 - u0) / 2, rise = y1 - y0, R = (h * h + rise * rise) / (2 * rise), c = (u0 + u1) / 2, cy = y1 - R, a0 = Math.asin(h / R);
  return { R, a0, at: (t, off = 0) => { const a = -a0 + 2 * a0 * t; return [c + Math.sin(a) * (R + off), cy + Math.cos(a) * (R + off)]; }, height: u => cy + Math.sqrt(Math.max(0, R * R - (u - c) ** 2)), length: 2 * a0 * R };
}
/** A curved sheet `th` thick over an arc, running along z from z0 to z1; uv in metres, along the fall and along z. Both faces and the edges. */
export function vaultSheet(B, key, A, z0, z1, { off = 0, th = 0.12, seg = 40, t0 = 0, t1 = 1 } = {}) {
  const pos = [], nor = [], uv = [], idx = [];
  const quad = (p, n, w) => { const b = pos.length / 3; p.forEach((q, i) => { pos.push(...q); nor.push(...n[i]); uv.push(...w[i]); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const nrm = t => { const [x0, y0] = A.at(t, 0), [x1, y1] = A.at(t, 1); return [x1 - x0, y1 - y0, 0]; };
  for (let i = 0; i < seg; i++) {
    const a = t0 + (t1 - t0) * i / seg, b = t0 + (t1 - t0) * (i + 1) / seg, L = A.length, na = nrm(a), nb = nrm(b), neg = n => n.map(v => -v);
    const [ax, ay] = A.at(a, off + th), [bx, by] = A.at(b, off + th), [cx, cy] = A.at(a, off), [dx, dy] = A.at(b, off);
    quad([[ax, ay, z1], [bx, by, z1], [bx, by, z0], [ax, ay, z0]], [na, nb, nb, na], [[a * L, z1], [b * L, z1], [b * L, z0], [a * L, z0]]);
    quad([[cx, cy, z0], [dx, dy, z0], [dx, dy, z1], [cx, cy, z1]], [neg(na), neg(nb), neg(nb), neg(na)], [[a * L, z0], [b * L, z0], [b * L, z1], [a * L, z1]]);
    quad([[cx, cy, z1], [dx, dy, z1], [bx, by, z1], [ax, ay, z1]], Array(4).fill([0, 0, 1]), [[a * L, 0], [b * L, 0], [b * L, th], [a * L, th]]);
    quad([[dx, dy, z0], [cx, cy, z0], [ax, ay, z0], [bx, by, z0]], Array(4).fill([0, 0, -1]), [[a * L, 0], [b * L, 0], [b * L, th], [a * L, th]]);
  }
  for (const [t, s] of [[t0, -1], [t1, 1]]) { const [ax, ay] = A.at(t, off + th), [cx, cy] = A.at(t, off), n = [s * Math.cos(A.a0), -Math.sin(A.a0), 0], p = [[cx, cy, z0], [cx, cy, z1], [ax, ay, z1], [ax, ay, z0]]; quad(s < 0 ? p : p.reverse(), Array(4).fill(n), [[0, z0], [0, z1], [th, z1], [th, z0]]); }
  return B.geo(key, geometry(pos, nor, uv, idx));
}

/** A dome of revolution's profile: radius `r` at `y0`, `h` high, a little fuller than a half round when `k` > 1. */
export const dome = (r, y0, h, n = 12, k = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 * i / n; return [Math.max(0.001, r * Math.cos(a) ** (1 / k)), y0 + h * Math.sin(a)]; });

/** Scanned things stood about: `[piece, x, y, z, turn, { lean, flat, scale }]`, merged into one mesh per picture they share and per 40 m. */
export function standPieces(world, group, list, { name = 'things', shadow = true, phys = null } = {}) {
  const cells = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const cols = [];
  for (const [piece, x, y, z, turn = 0, { lean = 0, flat = false, scale = 1, low = false } = {}] of list) {
    const g = pieceGeometry(piece);
    if (flat) g.rotateX(Math.PI / 2).translate(0, pieceSize(piece)[2] / 2, 0);
    if (lean) { g.rotateX(-lean); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); }
    g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, turn, 0)), new THREE.Vector3(scale, scale, scale)));
    g.computeBoundingBox();
    const set = piece.startsWith('bellows:') ? 'propsB' : piece.startsWith('ember:') ? 'propsE' : 'props', key = `${set}|${Math.floor(x / 40)}|${Math.floor(z / 40)}`;
    if (!cells.has(key)) cells.set(key, { set, geos: [], boxes: [] });
    cells.get(key).geos.push(g); cells.get(key).boxes.push(g.boundingBox.clone());
    if (!low) cols.push({ minX: g.boundingBox.min.x, maxX: g.boundingBox.max.x, minZ: g.boundingBox.min.z, maxZ: g.boundingBox.max.z });
  }
  for (const { set, geos, boxes } of cells.values()) {
    const mesh = new THREE.Mesh(world.own(mergeGeometries(geos.map(g => (g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]))), false)), world.M[set]);
    geos.forEach(g => g.dispose());
    mesh.name = name; mesh.castShadow = world.t4 && shadow; mesh.receiveShadow = world.t4;
    mesh.userData.partBoxes = boxes; mesh.userData.noMerge = true; mesh.userData.noWeather = true;
    if (phys) mesh.userData.phys = phys;
    group.add(mesh);
  }
  return cols;
}

/** A dial with no lettering: a rim, a white face, ticks round it, a needle at `t` (0..1). It looks along `d` (an axis, signed: 'x', '-x', 'z', '-z'). */
export function dial(B, x, y, z, r, d, t = 0.5, { rim = 'brass', face = 'porcelainW', ticks = 9 } = {}) {
  const s = d[0] === '-' ? -1 : 1, ax = d.slice(-1), rot = ax === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0];
  const off = (u, v, w) => (ax === 'x' ? [x + s * w, y + v, z - s * u] : [x + s * u, y + v, z + s * w]);
  B.cyl(rim, r * 1.12, r * 1.12, 0.07, 22, ...off(0, 0, 0.035), ...rot);
  B.cyl(face, r, r, 0.012, 22, ...off(0, 0, 0.076), ...rot);
  const at = a => [Math.sin(a), Math.cos(a)];
  for (let i = 0; i < ticks; i++) { const [u, v] = at(-2 + 4 * i / (ticks - 1)); B.beam('caseDark', off(u * r * 0.76, v * r * 0.76, 0.084), off(u * r * 0.92, v * r * 0.92, 0.084), r * 0.05, 0.004); }
  const [u, v] = at(-2 + 4 * t);
  B.beam('caseDark', off(-u * r * 0.18, -v * r * 0.18, 0.09), off(u * r * 0.8, v * r * 0.8, 0.09), r * 0.045, 0.004);
  B.cyl(rim, r * 0.09, r * 0.09, 0.02, 10, ...off(0, 0, 0.09), ...rot);
}

/** A post insulator: a stack of glazed sheds round a core from (x, y, z), `h` tall, with a metal cap. Along `dir` (y up unless given). */
export function insulator(B, x, y, z, h, r = 0.11, { key = 'porcelain', seg = 14, dir = null, cap = 'machined', pitch = 0.09 } = {}) {
  const n = Math.max(2, Math.round(h / pitch / (kit.lite ? 1.8 : 1))), pts = [[0.001, 0], [r * 0.55, 0]];
  for (let i = 0; i < n; i++) { const a = h * i / n, b = h / n; pts.push([r * 0.5, a + b * 0.15], [r, a + b * 0.42], [r * 0.93, a + b * 0.55], [r * 0.5, a + b * 0.75]); }
  pts.push([r * 0.5, h], [0.001, h]);
  const g = B.turn(key, pts, 0, 0, 0, { seg });
  if (dir) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()));
  g.translate(x, y, z);
  const e = dir ? new THREE.Vector3(...dir).normalize().multiplyScalar(h) : new THREE.Vector3(0, h, 0);
  if (cap) B.cyl(cap, r * 0.5, r * 0.6, 0.06, 10, x + e.x, y + e.y, z + e.z);
  return [x + e.x, y + e.y, z + e.z];
}

/** A wire or a cable from a to b, hanging `sag` at its middle. */
export function wire(B, key, a, b, sag, r = 0.02, seg = 5, n = 12) {
  if (kit.lite) { seg = 3; n = Math.max(5, Math.round(n * 0.6)); }
  const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t); });
  return B.geo(key, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, seg, false));
}
