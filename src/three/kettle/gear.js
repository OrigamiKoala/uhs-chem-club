/**
 * kettle/gear.js — the works' machinery, one level up from the kit's verbs (`kit.js`): turned shells with their flanges and bolts, runs of flanged
 * pipe with real bends, valves, ladders, railed galleries, heaps of tipped stuff with their own lumps on them, and the scanned pieces
 * (`props.js`). Everything is built at true size with its uvs in metres, and all of it is merged with the rest of the works.
 */

import * as THREE from 'three';
import { fbm2 } from '../ember/terrain.js';
import { pieceGeometry, pieceSize } from './props.js';

const UP = new THREE.Vector3(0, 1, 0);
const randOf = seed => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WHITE = [1, 1, 1];

export function gearFor(w, k) {
  const { M, t4 } = w;
  const own = g => w.own(g);
  const mesh = (g, geo, mat, x = 0, y = 0, z = 0, shadow = true) => {
    const m = new THREE.Mesh(own(geo), mat);
    m.position.set(x, y, z);
    if (shadow) m.castShadow = m.receiveShadow = t4;
    g.add(m);
    return m;
  };

  /**
   * One scanned piece standing at (x, y, z), turned `ry`. `tint` colours its picture (linear). `tip` lays it over about x first.
   */
  const piece = (g, name, x, y, z, { ry = 0, scale = 1, tint = WHITE, tip = 0, roll = 0, mat = M.props } = {}) => {
    const geo = pieceGeometry(name);
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    if (s[0] !== 1 || s[1] !== 1 || s[2] !== 1) geo.scale(...s);
    if (tip || roll) {
      geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tip, 0, roll)));
      geo.computeBoundingBox();
      geo.translate(0, -geo.boundingBox.min.y, 0);
    }
    if (mat === M.props) {
      const n = geo.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) c.set(tint, i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    const m = mesh(g, geo, mat, x, y, z);
    m.rotation.y = ry;
    return m;
  };

  /** A turned body from a profile of [radius, height] points, bottom to top; a corner is kept crisp by its own short bevel. */
  const lathe = (g, pts, mat, x, y, z, seg = 28) => {
    const pos = [], nor = [], uv = [], idx = [];
    let along = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [r0, a] = pts[i], [r1, b] = pts[i + 1], dr = r1 - r0, dy = b - a, len = Math.hypot(dr, dy);
      if (len < 1e-5) continue;
      const nr = dy / len, ny = -dr / len, base = pos.length / 3, rm = Math.max(0.05, (r0 + r1) / 2);
      for (const [r, h, t] of [[r0, a, along], [r1, b, along + len]]) for (let s = 0; s <= seg; s++) {
        const th = (s / seg) * Math.PI * 2, sn = Math.sin(th), cs = Math.cos(th);
        pos.push(r * sn, h, r * cs); nor.push(nr * sn, ny, nr * cs); uv.push(th * rm + x, t + y);
      }
      for (let s = 0; s < seg; s++) { const p = base + s, q = p + seg + 1; idx.push(p, p + 1, q + 1, p, q + 1, q); }
      along += len;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return mesh(g, geo, mat, x, y, z);
  };

  /** A ring of bolt heads, `n` of them, lying on a level flange (or, `side`, round a shell). */
  const bolts = (g, x, y, z, r, n, mat = M.darkSteel, s = 0.022) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; k.cyl(g, [s, s, 0.02, 6], mat, [x + Math.sin(a) * r, y + 0.01, z + Math.cos(a) * r], null, false); }
  };

  /** A run of pipe through `pts` with bent corners, a pair of flanges at each end and wherever a length runs out. */
  const run = (g, pts, r, mat, { flanges = true, bend = 2.2 } = {}) => {
    const P = pts.map(p => new THREE.Vector3(...p));
    const curve = new THREE.CurvePath();
    let from = P[0].clone();
    const straights = [];
    for (let i = 1; i < P.length; i++) {
      const dir = P[i].clone().sub(P[i - 1]).normalize();
      const end = P[i].clone();
      if (i < P.length - 1) {
        const next = P[i + 1].clone().sub(P[i]).normalize();
        const cut = Math.min(r * bend, P[i].distanceTo(P[i - 1]) * 0.45, P[i + 1].distanceTo(P[i]) * 0.45);
        const a = P[i].clone().addScaledVector(dir, -cut), b = P[i].clone().addScaledVector(next, cut);
        straights.push([from.clone(), a.clone()]);
        curve.add(new THREE.QuadraticBezierCurve3(a, P[i].clone(), b));
        mesh(g, metric(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, P[i].clone(), b), 7, r * 1.02, r < 0.08 ? 8 : 14), r, cut * 1.6), mat);
        from = b;
      } else straights.push([from.clone(), end]);
    }
    for (const [a, b] of straights) {
      if (a.distanceTo(b) < 0.02) continue;
      k.strut(g, a.toArray(), b.toArray(), r, mat, r < 0.08 ? 8 : 14);
      if (!flanges || r < 0.05) continue;
      const L = a.distanceTo(b), n = Math.max(1, Math.round(L / 2.6)), dir = b.clone().sub(a).normalize();
      for (let i = 0; i <= n; i++) {
        if (n === 1 && L < r * 4 && i) break;
        const at = a.clone().addScaledVector(dir, Math.min(L - 0.03, Math.max(0.03, (L * i) / n)));
        const m = mesh(g, new THREE.CylinderGeometry(r * 1.45, r * 1.45, Math.min(0.07, r * 0.5), 14), M.darkSteel, at.x, at.y, at.z, false);
        m.quaternion.setFromUnitVectors(UP, dir);
      }
    }
  };
  const metric = (geo, r, len) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * Math.PI * 2 * r, uv.getX(i) * len); return geo; };

  /** A handwheel on its spindle: the wheel at (x, y, z), facing `dir` ('x', 'y' or 'z'). */
  const wheel = (g, x, y, z, r = 0.16, dir = 'z', mat = M.paintRed) => {
    const hub = new THREE.Group();
    hub.position.set(x, y, z);
    if (dir === 'x') hub.rotation.y = Math.PI / 2;
    if (dir === 'y') hub.rotation.x = Math.PI / 2;
    mesh(hub, new THREE.TorusGeometry(r, r * 0.1, 7, 22), mat, 0, 0, 0, false);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; k.bar(hub, [Math.cos(a) * r, Math.sin(a) * r, 0], [-Math.cos(a) * r, -Math.sin(a) * r, 0], r * 0.12, mat); }
    k.cyl(hub, [r * 0.12, r * 0.12, r * 1.6, 8], M.steel, [0, 0, -r * 0.6], [Math.PI / 2, 0, 0], false);
    g.add(hub);
  };

  /** A gauge: a brass-rimmed dial facing `dir` [dx, dz]. */
  const gauge = (g, x, y, z, [dx, dz], r = 0.09) => {
    const a = Math.atan2(dx, dz), m = new THREE.Group();
    m.position.set(x, y, z); m.rotation.y = a;
    k.cyl(m, [r, r, 0.05, 20], M.brass, [0, 0, 0], [Math.PI / 2, 0, 0], false);
    k.cyl(m, [r * 0.86, r * 0.86, 0.02, 20], M.paint2, [0, 0, 0.022], [Math.PI / 2, 0, 0], false);
    k.box(m, [r * 0.08, r * 0.9, 0.006], M.caseDark, [r * 0.2, r * 0.18, 0.036], [0, 0, -0.7], false);
    g.add(m);
  };

  /** A plain steel ladder standing against something, from y0 to y1, its climbing side facing `ry`. */
  const ladder = (g, x, z, y0, y1, ry = 0, { cage = false } = {}) => {
    const L = new THREE.Group();
    L.position.set(x, 0, z); L.rotation.y = ry;
    for (const dx of [-0.2, 0.2]) k.box(L, [0.05, y1 - y0, 0.016], M.darkSteel, [dx, (y0 + y1) / 2, 0]);
    for (let y = y0 + 0.28; y < y1; y += 0.29) k.cyl(L, [0.012, 0.012, 0.4, 6], M.steel, [0, y, 0], [0, 0, Math.PI / 2], false);
    if (cage) for (let y = y0 + 2.4; y < y1; y += 0.9) { const h = mesh(L, new THREE.TorusGeometry(0.36, 0.018, 5, 14, Math.PI), M.darkSteel, 0, y, 0.02, false); h.rotation.x = Math.PI / 2; }
    g.add(L);
  };

  /** A ring gallery round a tower: checkered plate on brackets with a two-rail guard. `gap` leaves the last part of the ring open [from, to] rad. */
  const gallery = (g, x, y, z, r0, r1, seg = 28) => {
    const ring = new THREE.RingGeometry(r0, r1, seg, 1);
    ring.rotateX(-Math.PI / 2);
    mesh(g, ring, M.deckPlate, x, y, z);
    const under = new THREE.RingGeometry(r0, r1, seg, 1);
    under.rotateX(Math.PI / 2);
    mesh(g, under, M.darkSteel, x, y - 0.05, z, false);
    for (const [h, t] of [[1.05, 0.026], [0.55, 0.02], [0.05, 0.05]]) { const m = mesh(g, new THREE.TorusGeometry(r1 - 0.04, t, 5, seg * 2), M.darkSteel, x, y + h, z, false); m.rotation.x = Math.PI / 2; }
    for (let i = 0; i < seg; i += 2) {
      const a = (i / seg) * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a);
      k.strut(g, [x + sx * (r1 - 0.04), y, z + cz * (r1 - 0.04)], [x + sx * (r1 - 0.04), y + 1.05, z + cz * (r1 - 0.04)], 0.022, M.darkSteel, 6);
      k.bar(g, [x + sx * r0, y - 0.7, z + cz * r0], [x + sx * (r1 - 0.1), y - 0.05, z + cz * (r1 - 0.1)], 0.07, M.darkSteel);
    }
  };

  /** Loose lumps of a stuff strewn round (x, z), `n` of them within `r`, their size times `s`. `at(x, z)` is what they lie on. */
  const strew = (g, mat, x, z, r, n, { s = 1, at = () => 0, seed = 1, inner = 0 } = {}) => {
    const rnd = randOf(Math.round(seed * 97 + x * 131 + z * 57));
    const geos = [];
    if (!t4) n = Math.ceil(n * 0.4);       // a phone's share
    const e = new THREE.Euler(), q = new THREE.Quaternion(), m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = inner + (r - inner) * Math.sqrt(rnd()), px = Math.cos(a) * d, pz = Math.sin(a) * d;
      const geo = lump(Math.floor(rnd() * 4)), sc = s * (0.55 + rnd() * rnd() * 1.5);
      m.compose(new THREE.Vector3(px, at(px, pz) - 0.018 * sc, pz), q.setFromEuler(e.set((rnd() - 0.5) * 1.2, rnd() * 6.3, (rnd() - 0.5) * 1.2)), new THREE.Vector3(sc, sc * (0.9 + rnd() * 0.5), sc));
      geos.push(geo.applyMatrix4(m));
    }
    const all = mergeAll(geos);
    if (all) mesh(g, all, mat, x, 0, z).castShadow = false;   // a lump's shadow is smaller than the shadow map can hold
  };

  /**
   * A HEAP of tipped stuff standing on `y`: a cone slumped to its own slope, uneven at the crest and the foot, with lumps lying on it and rolled
   * out round it. `rx`, `rz` its half widths.
   */
  const heap = (g, rx, H, mat, x, y, z, { rz = rx, lumps = 34, size = 1, spill = 0.12 } = {}) => {
    const RN = 9, SN = 30, seed = x * 3.1 + z * 7.7;
    const shape = (a, t) => {
      const wob = 0.9 + 0.2 * fbm2(Math.cos(a) * 1.3 + seed, Math.sin(a) * 1.3, 71, 2);
      const n = fbm2(Math.cos(a) * t * 2.6 + seed, Math.sin(a) * t * 2.6 - seed, 73, 3) - 0.5;
      const h = Math.max(0, H * (1 - Math.pow(t, 0.92)) * (1 - 0.25 * Math.exp(-t * 7)) + n * H * 0.34 * (1 - t * t));
      return [wob, h];
    };
    const pos = [0, shape(0, 0)[1], 0], idx = [], uv = [0, 0];
    for (let i = 1; i <= RN; i++) for (let s = 0; s < SN; s++) {
      const a = (s / SN) * Math.PI * 2, t = i / RN, [wob, h] = shape(a, t);
      const px = Math.cos(a) * rx * t * wob, pz = Math.sin(a) * rz * t * wob;
      pos.push(px, i === RN ? 0 : h, pz); uv.push(px, pz);
    }
    for (let s = 0; s < SN; s++) idx.push(0, 1 + ((s + 1) % SN), 1 + s);
    for (let i = 0; i < RN - 1; i++) for (let s = 0; s < SN; s++) { const a = 1 + i * SN + s, b = 1 + i * SN + ((s + 1) % SN); idx.push(a, b, a + SN, b, b + SN, a + SN); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mesh(g, geo, mat, x, y, z);
    if (lumps) {
      const r = Math.max(rx, rz);
      const at = (px, pz) => { const a = Math.atan2(pz / rz, px / rx), t = Math.hypot(px / rx, pz / rz), [wob, h] = shape(a, Math.min(1, t / 0.98)); return y + (t < wob ? h : 0); };
      strew(g, mat, x, z, r * (1 + spill), lumps, { s: size, at, seed: H * 10 });
    }
  };

  /** A stack of three-foot packing cases, scanned: `n` high, each set down as it was set down. */
  const crates = (g, x, y, z, n = 1, { ry = 0, seed = 1, scale = 1 } = {}) => {
    const rnd = randOf(seed * 7919 + Math.round(x * 100));
    let h = y;
    for (let i = 0; i < n; i++) {
      const name = rnd() < 0.55 ? 'box' : 'crate', s = scale * (name === 'crate' ? 1.25 : 0.95);
      piece(g, name, x + (rnd() - 0.5) * 0.08, h, z + (rnd() - 0.5) * 0.05, { ry: ry + (rnd() - 0.5) * 0.16 + (rnd() < 0.5 ? Math.PI : 0), scale: s, tint: shade(rnd) });
      h += pieceSize(name)[1] * s;
    }
    return h;
  };
  const shade = rnd => { const v = 0.72 + rnd() * 0.45; return [v, v * (0.94 + rnd() * 0.06), v * (0.86 + rnd() * 0.1)]; };

  const rand = randOf;
  return { mesh, piece, lathe, bolts, run, wheel, gauge, ladder, gallery, strew, heap, crates, shade, rand, size: pieceSize };
}

/** One of four broken lumps, 8 to 14 cm across: twenty facets, for they are strewn by the thousand and the skin's own relief does the rest. */
const LUMP = [];
function lump(i) {
  if (!LUMP[i]) {
    const rnd = randOf(i * 7717 + 3), geo = new THREE.IcosahedronGeometry(0.05, 0), p = geo.attributes.position;
    const sx = 0.9 + rnd() * 0.5, sy = 0.6 + rnd() * 0.3, sz = 0.8 + rnd() * 0.6, at = new Map();
    for (let v = 0; v < p.count; v++) {
      const key = [p.getX(v), p.getY(v), p.getZ(v)].map(c => c.toFixed(4)).join();
      if (!at.has(key)) at.set(key, 0.74 + rnd() * 0.52);
      const f = at.get(key);
      p.setXYZ(v, p.getX(v) * sx * f, p.getY(v) * sy * f + 0.03, p.getZ(v) * sz * f);
    }
    geo.computeVertexNormals();
    geo.setIndex([...Array(p.count).keys()]);
    LUMP[i] = geo;
  }
  return LUMP[i].clone();
}

/** Paints a drum or a chest has had (linear, over the neutral scan). */
export const TINT = { red: [0.62, 0.2, 0.13], ochre: [0.72, 0.42, 0.12], blue: [0.2, 0.3, 0.36], green: [0.26, 0.34, 0.2], bare: [0.8, 0.72, 0.64], rust: [0.62, 0.36, 0.22], pale: [1.05, 1.0, 0.9] };

/** Geometries of one kind (indexed, position, normal, uv) as one. */
function mergeAll(geos) {
  if (!geos.length) return null;
  const pos = [], nor = [], uv = [], idx = [];
  let base = 0;
  for (const g of geos) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i));
      uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
    }
    for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base);
    base += p.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}
