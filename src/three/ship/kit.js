/**
 * ship/kit.js — The parts the Avalon is assembled from.
 *
 * A starship interior is convincing for one reason: it looks like it was
 * BUILT, out of a few standard parts repeated with discipline, and then lived
 * in. So the ship is not modelled room by room out of whatever boxes each room
 * happened to want. Every compartment is lined with the same section —
 *
 *        ceiling:  coffered plate, beams on the frame spacing, light troughs
 *       chamfer:   an angled plate from 2.45 m up to the deckhead
 *        cornice   ───────────────────────────────────────────────
 *        wall:     three courses of pressed panel between structural ribs,
 *                  broken by vents, conduit runs, equipment boxes, light slots
 *        kick:     an angled plate from the deck up to 0.3 m
 *        deck:     treadplate tiles, or grating over a lit channel
 *
 * — and `dressRoomShell` is the one function that lays it. What a room does
 * (bunks, racks, a reactor) is built on top of it by the room.
 *
 * EVERYTHING HERE IS PART OF THE STRUCTURE. The lining is added to the hull
 * group, so it is one object with the plating it is fastened to and the
 * overlap check treats it the way it treats a gusset on a frame. It is held
 * to a budget instead: nothing on a wall stands more than `DRESS.maxD` off
 * its face, nothing on the upper chamfer comes below `DRESS.chamferStart`, so
 * a room can stand furniture `DRESS.propClear` off a wall and know it is
 * clear of the lining.
 */

import * as THREE from "three";
import { makeRng, boltLine, boltRing } from "../materials/pbr-kit.js";
import {
  HULL, ROOMS, WALLS, WALL_T, DOOR_H,
  BRIDGE_OUTLINE, CANOPY, HULL_WINDOWS, FLOOR_HATCH, SHOULDER_PORTS, outlineSpan
} from "../ship-rooms.js";

export const DRESS = {
  kickH: 0.3,            // top of the kick plate
  kickIn: 0.09,          // how far the kick plate's foot stands off the wall
  chamferStart: 2.45,    // where the upper chamfer leaves the wall
  chamferIn: 0.34,       // how far into the room the chamfer reaches at the deckhead
  ribW: 0.16,
  ribD: 0.075,
  maxD: 0.1,             // nothing on a wall stands further off its face than this
  portalW: 0.2,          // width of a door portal's frame round the opening
  portalD: 0.1,          // how far a portal stands proud of each wall face
  portalChamfer: 0.24,   // the cut-off upper corners of every opening
  doorSkip: 0.38,        // wall left plain beside a portal, for its control box
  propClear: 0.05,       // free-standing furniture keeps this far off a wall face
  ceilDrop: 0.12         // the ceiling lining hangs this far below the deckhead
};

/* =========================================================================
   PRIMITIVES
   ========================================================================= */

const geoCache = new Map();
function cached(key, make) {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}
const k3 = v => Math.round(v * 1000);

/**
 * EVERY BOX IS CHAMFERED. A mathematically sharp edge has no width, so it
 * never catches light, and a room built of them reads as a render rather than
 * as pressed and machined metal, which always has a broken edge. Each box gets
 * a small 45° chamfer whose normals roll from one face to the next, so every
 * edge carries a thin soft highlight. Parts too small to show it stay plain.
 */
export function boxGeo(w, h, d) {
  return cached(`b${k3(w)}_${k3(h)}_${k3(d)}`, () => {
    const r = Math.min(0.012, Math.min(w, h, d) * 0.18);
    return Math.min(w, h, d) < 0.03 ? new THREE.BoxGeometry(w, h, d) : chamferBoxGeometry(w, h, d, r);
  });
}

/*
 * Faces in BoxGeometry's order (+x, -x, +y, -y, +z, -z), each with the same
 * texture orientation BoxGeometry gives it, so a screen or a stencil mapped
 * onto a face lands the way it did on a plain box.
 */
const BOX_FACES = [
  { k: 0, s: 1, u: [2, -1], v: [1, 1] },
  { k: 0, s: -1, u: [2, 1], v: [1, 1] },
  { k: 1, s: 1, u: [0, 1], v: [2, -1] },
  { k: 1, s: -1, u: [0, 1], v: [2, 1] },
  { k: 2, s: 1, u: [0, 1], v: [1, 1] },
  { k: 2, s: -1, u: [0, -1], v: [1, 1] }
];
const faceIndex = (k, s) => k * 2 + (s > 0 ? 0 : 1);

function chamferBoxGeometry(w, h, d, r) {
  const a = [w / 2, h / 2, d / 2];
  const pos = [], nor = [], uv = [], edge = [];
  let broken = 0;   // 1 while the vertices laid belong to a chamfer
  const groups = BOX_FACES.map(() => []);
  let nv = 0;

  /** One vertex on face `f` at point `p`, carrying that face's normal and UV. */
  const vert = (f, p) => {
    const F = BOX_FACES[f];
    pos.push(p[0], p[1], p[2]);
    const n = [0, 0, 0]; n[F.k] = F.s;
    nor.push(n[0], n[1], n[2]);
    uv.push(
      0.5 + (p[F.u[0]] * F.u[1]) / (2 * a[F.u[0]]),
      0.5 + (p[F.v[0]] * F.v[1]) / (2 * a[F.v[0]])
    );
    edge.push(broken);
    return nv++;
  };
  /** A triangle, wound outward whatever order its corners arrive in. */
  const tri = (g, i0, i1, i2) => {
    const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const p0 = P(i0), p1 = P(i1), p2 = P(i2);
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const c = [p0[0] + p1[0] + p2[0], p0[1] + p1[1] + p2[1], p0[2] + p1[2] + p2[2]];
    if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) groups[g].push(i0, i2, i1);
    else groups[g].push(i0, i1, i2);
  };
  const quad = (g, q) => { tri(g, q[0], q[1], q[2]); tri(g, q[0], q[2], q[3]); };
  const inner = i => a[i] - r;

  // The six flat faces, each inset by the chamfer.
  BOX_FACES.forEach((F, f) => {
    const [i, j] = [0, 1, 2].filter(x => x !== F.k);
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([si, sj]) => {
      const p = [0, 0, 0];
      p[F.k] = F.s * a[F.k]; p[i] = si * inner(i); p[j] = sj * inner(j);
      return vert(f, p);
    });
    quad(f, q);
  });

  // The twelve chamfer strips, each owned by the first of its two faces.
  broken = 1;
  for (let k1 = 0; k1 < 3; k1++) for (let k2 = k1 + 1; k2 < 3; k2++) {
    const m = 3 - k1 - k2;
    for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
      const f1 = faceIndex(k1, s1), f2 = faceIndex(k2, s2);
      const at = (onFirst, sm) => {
        const p = [0, 0, 0];
        p[k1] = s1 * (onFirst ? a[k1] : inner(k1));
        p[k2] = s2 * (onFirst ? inner(k2) : a[k2]);
        p[m] = sm * inner(m);
        return vert(onFirst ? f1 : f2, p);
      };
      quad(Math.min(f1, f2), [at(true, -1), at(true, 1), at(false, 1), at(false, -1)]);
    }
  }

  // The eight corner triangles.
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
    const S = [sx, sy, sz];
    const ids = [0, 1, 2].map(k => {
      const p = [sx * inner(0), sy * inner(1), sz * inner(2)];
      p[k] = S[k] * a[k];
      return vert(faceIndex(k, S[k]), p);
    });
    tri(Math.min(faceIndex(0, sx), faceIndex(1, sy), faceIndex(2, sz)), ids[0], ids[1], ids[2]);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  const index = [];
  groups.forEach((list, f) => { g.addGroup(index.length, list.length, f); index.push(...list); });
  g.setIndex(index);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
/**
 * Round parts get enough sides for their size: a 12-sided drum half a metre
 * across shows its facets in every highlight, a 12-sided bolt does not.
 */
function roundSegs(r, seg) {
  return Math.max(seg, r >= 0.25 ? 40 : r >= 0.1 ? 28 : r >= 0.04 ? 18 : seg);
}

export function cylGeo(rt, rb, h, seg = 12) {
  seg = roundSegs(Math.max(rt, rb), seg);
  return cached(`c${k3(rt)}_${k3(rb)}_${k3(h)}_${seg}`, () => {
    const b = Math.min(0.008, Math.min(rt, rb) * 0.16, h * 0.2);
    return Math.min(rt, rb) < 0.014 || b < 0.0012 ? new THREE.CylinderGeometry(rt, rb, h, seg) : turnedGeometry(rt, rb, h, seg, b);
  });
}

/**
 * A drum with both rims turned off by `b`, as a lathe leaves them: `CylinderGeometry`'s groups (side, top, bottom) and its uvs, with a
 * band at each rim whose normals roll from the side to the end, marked as a broken edge.
 */
function turnedGeometry(rt, rb, h, seg, b) {
  const pos = [], nor = [], uv = [], edge = [], index = [];
  const slope = (rb - rt) / h, k = 1 / Math.hypot(1, slope), hh = h / 2;
  const rAt = y => rt + (rb - rt) * (hh - y) / h;
  const ring = (r, y, ny, e, cap) => {
    const start = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      pos.push(r * s, y, r * c);
      if (ny) nor.push(0, ny, 0); else nor.push(s * k, slope * k, c * k);
      if (cap) uv.push(c * (r / cap) * 0.5 + 0.5, s * (r / cap) * 0.5 * ny + 0.5); else uv.push(i / seg, 0.5 + y / h);
      edge.push(e);
    }
    return start;
  };
  const band = (a, c) => { for (let i = 0; i < seg; i++) index.push(a + i, c + i, a + i + 1, c + i, c + i + 1, a + i + 1); };
  const yT = hh - b, yB = -hh + b;
  band(ring(rAt(yT), yT, 0, 0), ring(rAt(yB), yB, 0, 0));
  band(ring(rt - b, hh, 1, 1), ring(rAt(yT), yT, 0, 1));
  band(ring(rAt(yB), yB, 0, 1), ring(rb - b, -hh, -1, 1));
  const side = index.length;
  const cap = (r, y, ny, full) => {
    const start = ring(r, y, ny, 0, full), mid = pos.length / 3;
    pos.push(0, y, 0); nor.push(0, ny, 0); uv.push(0.5, 0.5); edge.push(0);
    for (let i = 0; i < seg; i++) { if (ny > 0) index.push(start + i, start + i + 1, mid); else index.push(start + i + 1, start + i, mid); }
  };
  cap(rt - b, hh, 1, rt);
  const top = index.length;
  cap(rb - b, -hh, -1, rb);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(index);
  g.addGroup(0, side, 0); g.addGroup(side, top - side, 1); g.addGroup(top, index.length - top, 2);
  return g;
}

/** A box, placed. Rotations are Euler XYZ in radians. */
export function box(parent, mat, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(boxGeo(w, h, d), mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

/** A cylinder along `axis` ('x' | 'y' | 'z'). */
export function cyl(parent, mat, r, len, x = 0, y = 0, z = 0, axis = 'y', seg = 12, r2 = r) {
  const m = new THREE.Mesh(cylGeo(r, r2, len, seg), mat);
  m.position.set(x, y, z);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  else if (axis === 'z') m.rotation.x = Math.PI / 2;
  parent.add(m);
  return m;
}

/**
 * A plate spanning from (y0, z0) to (y1, z1) in its parent's y-z plane,
 * `len` wide along x and centred on `u`. The chamfers and kick plates are
 * this, which is why they meet the wall and the deckhead exactly.
 */
export function slab(parent, mat, len, u, y0, z0, y1, z1, thick = 0.02) {
  const dy = y1 - y0, dz = z1 - z0;
  const L = Math.hypot(dy, dz);
  const m = new THREE.Mesh(boxGeo(len, L, thick), mat);
  m.rotation.x = Math.atan2(dz, dy);
  m.position.set(u, (y0 + y1) / 2, (z0 + z1) / 2);
  parent.add(m);
  return m;
}

/** A tube through world-space points (pipes, looms, cables). */
export function tube(parent, mat, points, r = 0.03, seg = 8, tension = 0.2) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', tension);
  const g = new THREE.TubeGeometry(curve, Math.max(12, points.length * 10), r, roundSegs(r, seg), false);
  const m = new THREE.Mesh(g, mat);
  parent.add(m);
  return m;
}

/*
 * STUFFED THINGS. A cushion is a box only in the catalogue: it is round at every edge, it stands proud in the middle of each face where the
 * stuffing is, and it is dented where it has been sat on. The surface is one skin with smooth normals over a subdivided box.
 */
const lump = (x, y, z) => Math.sin(x * 9.1 + Math.sin(z * 7.3)) * Math.sin(y * 8.3 + 1.7) * Math.sin(z * 9.7 + Math.sin(x * 6.1 + 0.6));
export function softGeo(w, h, d, r = 0.04, { crown = 0.35, rumple = 0.004, sag = 0, seams = 0, cell = 0.045 } = {}) {
  return cached(`s${k3(w)}_${k3(h)}_${k3(d)}_${k3(r)}_${crown}_${k3(rumple)}_${k3(sag)}_${seams}`, () => {
    const S = [w, h, d], rr = Math.min(r, Math.min(w, h, d) * 0.49);
    const pos = [], index = [];
    // Lines across a face: close together through the rounding, `cell` apart between.
    const lines = L => {
      const a = L / 2, inner = a - rr, out = [];
      for (const k of [0, 0.35, 0.7]) out.push(-a + rr * k);
      const n = Math.max(1, Math.round((inner * 2) / cell));
      for (let i = 0; i <= n; i++) out.push(-inner + (inner * 2 * i) / n);
      for (const k of [0.7, 0.35, 0]) out.push(a - rr * k);
      return out;
    };
    BOX_FACES.forEach(F => {
      const [i, j] = [F.u[0], F.v[0]], U = lines(S[i]), V = lines(S[j]), start = pos.length / 3;
      for (const v of V) for (const u of U) {
        const p = [0, 0, 0]; p[F.k] = F.s * S[F.k] / 2; p[i] = u; p[j] = v;
        const c = p.map((q, k) => Math.max(-(S[k] / 2 - rr), Math.min(S[k] / 2 - rr, q)));
        const o = p.map((q, k) => q - c[k]), l = Math.hypot(...o) || 1;
        const q = c.map((q0, k) => q0 + (o[k] / l) * rr);
        const cu = 1 - (2 * u / S[i]) ** 2, cv = 1 - (2 * v / S[j]) ** 2;
        const full = Math.max(0, cu) ** 0.6 * Math.max(0, cv) ** 0.6;
        // Still at its edges, where it is sewn to the next face; a thin thing's two faces move together, or they would cross.
        const sheet = S[F.k] < 0.07 && S[F.k] === Math.min(...S);
        let push = full * crown * Math.min(rr, 0.05) + lump(...q.map((v, k) => (sheet && k === F.k ? 0 : v * 2.4) + S[k])) * rumple * (sheet ? F.s : 1) * Math.min(1, Math.max(0, cu) * 3) * Math.min(1, Math.max(0, cv) * 3);
        if (F.k === 1 && F.s > 0) push -= sag * full;
        if (seams) { const t = ((u / S[i] + 0.5) * seams) % 1; push -= Math.exp(-(((Math.min(t, 1 - t) * S[i]) / seams / 0.012) ** 2)) * 0.012 * Math.min(1, cv * 6); }
        q[F.k] += F.s * push;
        pos.push(...q);
      }
      const nu = U.length, turn = ((j - i + 3) % 3 === 1 ? 1 : -1) * F.s > 0;   // which way round looks out of this face
      for (let y = 0; y < V.length - 1; y++) for (let x = 0; x < nu - 1; x++) {
        const a = start + y * nu + x, b = a + 1, c = a + nu, e = c + 1;
        if (turn) index.push(a, b, e, a, e, c); else index.push(a, e, b, a, c, e);
      }
    });
    // Weld the faces along the rounding, so the normals run on.
    const seen = new Map(), to = [], P = [];
    for (let v = 0; v < pos.length / 3; v++) {
      const key = [0, 1, 2].map(k => Math.round(pos[v * 3 + k] * 2000)).join();
      if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); }
      to.push(seen.get(key));
    }
    const I = [];
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [to[index[t]], to[index[t + 1]], to[index[t + 2]]];
      if (a === b || b === c || a === c) continue;
      I.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  });
}

/** A cushion, a mattress, a folded blanket: placed like a `box`. */
export function soft(parent, mat, w, h, d, x = 0, y = 0, z = 0, { r = 0.04, rx = 0, ry = 0, rz = 0, ...shape } = {}) {
  const m = new THREE.Mesh(softGeo(w, h, d, r, shape), mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

/**
 * A sleeve of cloth from `a` to `b`, `ra` thick at one end and `rb` at the other, lying in the folds cloth takes on a hung limb: rings that
 * bunch toward `bunch` (0 at `a`, 1 at `b`), each a little out of true.
 */
export function sleeve(parent, mat, a, b, ra, rb, { folds = 7, depth = 0.09, bunch = 1, seg = 18 } = {}) {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), rows = folds * 5, pos = [], index = [];
  D.normalize();
  const U = new THREE.Vector3(Math.abs(D.y) > 0.9 ? 1 : 0, Math.abs(D.y) > 0.9 ? 0 : 1, 0).cross(D).normalize(), W = D.clone().cross(U), p = new THREE.Vector3();
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, near = 1 - Math.abs(t - bunch), end = Math.min(1, Math.min(t, 1 - t) * 9);
    for (let j = 0; j <= seg; j++) {
      const th = ((j % seg) / seg) * Math.PI * 2, c = Math.cos(th), s0 = Math.sin(th);
      const wave = Math.sin(t * folds * Math.PI * 2 + 1.5 * lump(c * 1.3 + a[0] * 9, t * 2, s0 * 1.3 + a[2] * 9) + Math.sin(th * 2 + a[0] * 20) * 0.9);
      const r = (ra + (rb - ra) * t) * (0.86 + 0.14 * end) * (1 + depth * (0.35 + 0.65 * near) * wave * end + 0.05 * lump(c * 2 + a[0], t * 4, s0 * 2 + a[2]));
      p.copy(A).addScaledVector(D, t * L).addScaledVector(U, c * r).addScaledVector(W, s0 * r);
      pos.push(p.x, p.y, p.z);
      if (i && j) { const q = i * (seg + 1) + j; index.push(q - seg - 2, q - seg - 1, q - 1, q - seg - 1, q, q - 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // The seam's two edges are one line of cloth.
  const n = g.attributes.normal, u = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= rows; i++) {
    const e = i * (seg + 1);
    u.fromBufferAttribute(n, e).add(v.fromBufferAttribute(n, e + seg)).normalize();
    n.setXYZ(e, u.x, u.y, u.z); n.setXYZ(e + seg, u.x, u.y, u.z);
  }
  const m = new THREE.Mesh(g, mat);
  parent.add(m);
  return m;
}

/** A 2D outline with its listed corners cut off by `c` (tl, tr, bl, br). */
export function chamferedRect(w, h, c, corners = ['tl', 'tr'], cx = 0, cy = 0) {
  const has = k => corners.includes(k);
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  const s = new THREE.Shape();
  s.moveTo(has('bl') ? x0 + c : x0, y0);
  s.lineTo(has('br') ? x1 - c : x1, y0);
  if (has('br')) s.lineTo(x1, y0 + c);
  s.lineTo(x1, has('tr') ? y1 - c : y1);
  if (has('tr')) s.lineTo(x1 - c, y1);
  s.lineTo(has('tl') ? x0 + c : x0, y1);
  if (has('tl')) s.lineTo(x0, y1 - c);
  s.lineTo(x0, has('bl') ? y0 + c : y0);
  if (has('bl')) s.lineTo(x0 + c, y0);
  return s;
}

/** A path version of `chamferedRect`, for cutting a hole. */
export function chamferedHole(w, h, c, corners = ['tl', 'tr'], cx = 0, cy = 0) {
  const s = chamferedRect(w, h, c, corners, cx, cy);
  const p = new THREE.Path();
  p.setFromPoints(s.getPoints().reverse());
  return p;
}

/**
 * An arch: a frame round an opening that runs down to the deck, as ONE outline
 * (up the outside, over, down, in along the sill line, up the inside, over,
 * down). A hole whose foot lies on or past the outer shape's bottom edge is
 * not a hole to the triangulator, and the door portals were built that way:
 * each came out a solid plate filling its doorway, with the leaves sliding
 * open unseen behind it. Both tops have their upper corners cut by `oc`/`ic`.
 */
export function archShape(outerW, outerH, oc, innerW, innerH, ic, cx = 0) {
  const ox = outerW / 2, ix = innerW / 2;
  const s = new THREE.Shape();
  s.moveTo(cx - ox, 0);
  s.lineTo(cx - ix, 0);
  s.lineTo(cx - ix, innerH - ic);
  s.lineTo(cx - ix + ic, innerH);
  s.lineTo(cx + ix - ic, innerH);
  s.lineTo(cx + ix, innerH - ic);
  s.lineTo(cx + ix, 0);
  s.lineTo(cx + ox, 0);
  s.lineTo(cx + ox, outerH - oc);
  s.lineTo(cx + ox - oc, outerH);
  s.lineTo(cx - ox + oc, outerH);
  s.lineTo(cx - ox, outerH - oc);
  s.lineTo(cx - ox, 0);
  return s;
}

/** A rounded-end slot (a stadium), as a Path. */
export function slotPath(w, h, cx = 0, cy = 0) {
  const r = h / 2;
  const p = new THREE.Path();
  p.moveTo(cx - w / 2 + r, cy - r);
  p.lineTo(cx + w / 2 - r, cy - r);
  p.absarc(cx + w / 2 - r, cy, r, -Math.PI / 2, Math.PI / 2, false);
  p.lineTo(cx - w / 2 + r, cy + r);
  p.absarc(cx - w / 2 + r, cy, r, Math.PI / 2, Math.PI * 1.5, false);
  return p;
}

/**
 * A plate cut to a shape, `depth` thick from z = 0, with its edges broken like every other part's: the bevel is taken out of the plate and
 * not added to it, so the outline and the thickness are the ones asked for.
 */
export function plateGeo(shape, depth, { bevel = Math.min(0.005, depth * 0.22), curveSegments = 16 } = {}) {
  if (bevel < 0.001) return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments });
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments
  });
  g.translate(0, 0, bevel);
  // The bevel's faces are the ones that look neither along the plate nor square out of it.
  const n = g.attributes.normal, edge = new Float32Array(n.count);
  for (let i = 0; i < n.count; i++) { const z = Math.abs(n.getZ(i)); edge[i] = z > 0.08 && z < 0.97 ? 1 : 0; }
  g.setAttribute('edge', new THREE.BufferAttribute(edge, 1));
  return g;
}

/** Extrude a shape `depth` along +z (from z = 0). */
export function extrude(parent, mat, shape, depth, opts) {
  const m = new THREE.Mesh(plateGeo(shape, depth, opts), mat);
  parent.add(m);
  return m;
}

const ALL_CORNERS = ['tl', 'tr', 'bl', 'br'];
/**
 * A box with the edges that run along `axis` cut off by `c`: 'y' chamfers the uprights of a crate, 'z' the rim of a face plate, 'x' the
 * length of a rail. A small cut is an edge that wears like one; a wide one is a face of its own.
 */
export function chamferGeo(w, h, d, c, axis) {
  return cached(`h${axis}${k3(w)}_${k3(h)}_${k3(d)}_${k3(c)}`, () => {
    const [a, b, len] = axis === 'y' ? [w, d, h] : axis === 'z' ? [w, h, d] : [d, h, w];
    const g = plateGeo(chamferedRect(a, b, c, ALL_CORNERS), len, { curveSegments: 1, bevel: Math.min(0.004, len * 0.2, Math.min(a, b) * 0.12) });
    if (c <= 0.03 && g.attributes.edge) {
      const n = g.attributes.normal, e = g.attributes.edge;
      for (let i = 0; i < n.count; i++) if (Math.abs(n.getX(i)) > 0.2 && Math.abs(n.getY(i)) > 0.2) e.setX(i, 1);
    }
    if (axis === 'y') { g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0); }
    else if (axis === 'z') g.translate(0, 0, -d / 2);
    else { g.rotateY(Math.PI / 2); g.translate(-w / 2, 0, 0); }
    return g;
  });
}

/** A small status lamp in a bezel, facing +z. */
export function lamp(parent, M, x, y, z, mat = M.amberLampMat, r = 0.012) {
  cyl(parent, M.gunmetalMat, r * 1.8, 0.012, x, y, z + 0.006, 'z', 10);
  cyl(parent, mat, r, 0.008, x, y, z + 0.016, 'z', 10);
}

/* =========================================================================
   WORLD-SPACE UVs
   ========================================================================= */

/**
 * Re-map every mesh whose material carries `userData.worldUV` so its texture
 * is laid at a fixed size in the world, box-projected on the dominant axis of
 * each TRIANGLE's normal. Runs once, before the bake, on geometry it clones.
 *
 * The axis is chosen per triangle, not per vertex: round a drum or a pipe the
 * vertex normals of one triangle fall either side of a 45 degree line, and a
 * triangle whose corners are projected on different axes smears the texture
 * across itself. Such a geometry is un-indexed so each triangle owns its UVs.
 *
 * u and v follow the faces of a `BoxGeometry` (u to the viewer's right, v up),
 * so lettering in a plate reads the right way round on every wall.
 */
export function applyWorldUVs(root) {
  root.updateMatrixWorld(true);
  const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  const axisOf = v => {
    const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z);
    return ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2;
  };
  let part = 0;
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material?.userData?.partFacts) { o.geometry = withFacts(o.geometry, part++); return; }
    const s = o.material?.userData?.worldUV;
    if (!s || !o.geometry?.attributes?.position || !o.geometry.attributes.normal) return;
    let g = o.geometry.clone();
    nm.getNormalMatrix(o.matrixWorld);

    // Keep the index when every triangle's corners already agree on an axis
    // (boxes, plates, extrusions); only curved parts pay for their own corners.
    if (g.index) {
      const idx = g.index, nor = g.attributes.normal;
      let split = false;
      for (let t = 0; t < idx.count && !split; t += 3) {
        const a = axisOf(n.fromBufferAttribute(nor, idx.getX(t)).applyMatrix3(nm));
        for (let k = 1; k < 3; k++) {
          if (axisOf(n.fromBufferAttribute(nor, idx.getX(t + k)).applyMatrix3(nm)) !== a) split = true;
        }
      }
      if (split) { const flat = g.toNonIndexed(); g.dispose(); g = flat; }
    }

    const pos = g.attributes.position, nor = g.attributes.normal, idx = g.index;
    const uv = new Float32Array(pos.count * 2);
    const count = idx ? idx.count : pos.count;
    for (let t = 0; t < count; t += 3) {
      const ids = [0, 1, 2].map(k => (idx ? idx.getX(t + k) : t + k));
      ids.forEach((id, k) => P[k].fromBufferAttribute(pos, id).applyMatrix4(o.matrixWorld));
      fn.crossVectors(e1.subVectors(P[1], P[0]), e2.subVectors(P[2], P[0]));
      // A sliver has no normal of its own: fall back on its first corner's.
      n.fromBufferAttribute(nor, ids[0]).applyMatrix3(nm);
      // Corners shared through an index must get one answer from every
      // triangle that uses them, and their own normals are what agreed above.
      // A sliver has no normal of its own either.
      if (idx || fn.lengthSq() < 1e-14) fn.copy(n);
      // Face the way the shading does, so a back-wound triangle is not mirrored.
      else if (fn.dot(n) < 0) fn.negate();
      const axis = axisOf(fn);
      ids.forEach((id, k) => {
        const p = P[k];
        let u, v;
        if (axis === 0) { u = -p.z * Math.sign(fn.x || 1); v = p.y; }
        else if (axis === 1) { u = p.x; v = -p.z * Math.sign(fn.y || 1); }
        else { u = p.x * Math.sign(fn.z || 1); v = p.y; }
        uv[id * 2] = u / s;
        uv[id * 2 + 1] = v / s;
      });
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    o.geometry = g;
  });
}

/**
 * A coat (skins.js) lays its picture by itself, so the uv of a part that wears one says two things about the part instead: x how far this
 * vertex is on a broken edge, y a number of the part's own.
 */
function withFacts(geometry, part) {
  const g = geometry.clone(), n = g.attributes.position.count, e = g.attributes.edge;
  const uv = new Float32Array(n * 2), own = (part * 0.6180339887) % 1;
  for (let i = 0; i < n; i++) { uv[i * 2] = e ? e.getX(i) : 0; uv[i * 2 + 1] = own; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.deleteAttribute('edge');
  return g;
}

/* =========================================================================
   FACES — a wall, seen from the room it lines
   ========================================================================= */

/**
 * A face is a straight run of wall seen from inside a room: world points
 * `a` → `b` on the plane of its surface, and `n`, the unit normal pointing
 * into the room. `faceFrame` returns a group whose local x runs along the
 * face (u, 0 → L), y is up and +z points into the room — so everything a
 * wall carries is written once, in wall coordinates, whichever way it faces.
 */
export function faceFrame(face) {
  const theta = Math.atan2(face.n[0], face.n[1]);
  const ex = [Math.cos(theta), -Math.sin(theta)];
  let a = face.a, b = face.b;
  const d = (b[0] - a[0]) * ex[0] + (b[1] - a[1]) * ex[1];
  if (d < 0) [a, b] = [b, a];
  const g = new THREE.Group();
  g.position.set(a[0], 0, a[1]);
  g.rotation.y = theta;
  const L = Math.abs(d);
  const toU = ([x, z]) => (x - a[0]) * ex[0] + (z - a[1]) * ex[1];
  return { group: g, L, toU, a, b, ex };
}

/** Which rooms have a bulkhead (rather than hull plating) on a given side. */
function sideIsHull(axis, at) {
  if (axis === 'x') return Math.abs(Math.abs(at) - HULL.maxX) < 1e-6;
  return Math.abs(at - HULL.minZ) < 1e-6 || Math.abs(at - HULL.maxZ) < 1e-6;
}

/**
 * The faces lining a room, each with the doorways and viewports in it. A
 * rectangular room has four; the bridge has one per edge of its outline that
 * is not glass.
 */
export function roomFaces(roomId) {
  const r = ROOMS[roomId];
  const half = WALL_T / 2;
  const faces = [];

  if (roomId === 'bridge') {
    const canopyEdges = new Set(CANOPY.facets.map(([i, j]) => `${Math.min(i, j)}-${Math.max(i, j)}`));
    const names = ['S', 'E', 'SHOULDER_E', 'NOSE_E', 'NOSE_EF', 'NOSE_F', 'NOSE_WF', 'NOSE_W', 'SHOULDER_W', 'W'];
    for (let i = 0; i < BRIDGE_OUTLINE.length; i++) {
      const j = (i + 1) % BRIDGE_OUTLINE.length;
      if (canopyEdges.has(`${Math.min(i, j)}-${Math.max(i, j)}`)) continue;
      let a = BRIDGE_OUTLINE[i], b = BRIDGE_OUTLINE[j];
      // Outline is counter-clockwise seen from +y... with +z forward and +x
      // starboard, "inward" is the left of a→b rotated into x/z.
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      let n = [-dz / len, dx / len];
      // Make sure it points at the middle of the room.
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if ((2.5 - mid[1]) * n[1] + (0 - mid[0]) * n[0] < 0) n = [-n[0], -n[1]];
      if (i === 0) {
        // The aft bulkhead: its face is half a wall forward of its centre line.
        a = [a[0], a[1] + half]; b = [b[0], b[1] + half];
      }
      faces.push({ id: names[i], a, b, n, ceil: r.ceil, hull: i !== 0, axis: i === 0 ? 'z' : (Math.abs(dx) < 1e-6 ? 'x' : null) });
    }
  } else {
    const inset = (axis, at, dir) => sideIsHull(axis, at) ? at : at + dir * half;
    const x0 = inset('x', r.minX, 1), x1 = inset('x', r.maxX, -1);
    const z0 = inset('z', r.minZ, 1), z1 = inset('z', r.maxZ, -1);
    faces.push({ id: 'W', a: [x0, z0], b: [x0, z1], n: [1, 0], ceil: r.ceil, hull: sideIsHull('x', r.minX), axis: 'x', at: r.minX });
    faces.push({ id: 'E', a: [x1, z0], b: [x1, z1], n: [-1, 0], ceil: r.ceil, hull: sideIsHull('x', r.maxX), axis: 'x', at: r.maxX });
    faces.push({ id: 'S', a: [x0, z0], b: [x1, z0], n: [0, 1], ceil: r.ceil, hull: sideIsHull('z', r.minZ), axis: 'z', at: r.minZ });
    faces.push({ id: 'N', a: [x0, z1], b: [x1, z1], n: [0, -1], ceil: r.ceil, hull: sideIsHull('z', r.maxZ), axis: 'z', at: r.maxZ });
  }

  // Doorways, from the bulkheads this face is the surface of.
  for (const f of faces) {
    f.doors = [];
    f.windows = [];
    const fr = faceFrame(f);
    const wallAt = f.axis === 'x' ? (f.at ?? f.a[0]) : f.axis === 'z' ? (f.at ?? (f.a[1] - half)) : null;
    for (const w of WALLS) {
      if (f.axis == null || w.axis !== f.axis) continue;
      if (Math.abs(w.at - wallAt) > 1e-6) continue;
      for (const [s0, s1] of w.openings || []) {
        const p0 = f.axis === 'x' ? [f.a[0], s0] : [s0, f.a[1]];
        const p1 = f.axis === 'x' ? [f.a[0], s1] : [s1, f.a[1]];
        const u0 = fr.toU(p0), u1 = fr.toU(p1);
        const lo = Math.min(u0, u1), hi = Math.max(u0, u1);
        if (hi <= 0 || lo >= fr.L) continue;
        f.doors.push([lo, hi]);
      }
    }
    if (f.id === 'SHOULDER_E' || f.id === 'SHOULDER_W') {
      // The shoulder runs from the straight side (x ±5.6) to the nose.
      const sx = Math.sign(f.a[0] + f.b[0]);
      const side = [sx * 5.6, 3.2], nose = [sx * 2.6, 5.2];
      for (const p of SHOULDER_PORTS) {
        const u = fr.toU([side[0] + (nose[0] - side[0]) * p.t, side[1] + (nose[1] - side[1]) * p.t]);
        f.windows.push({ u, y: p.y, w: p.w, h: p.h, round: false });
      }
    }
    for (const win of HULL_WINDOWS) {
      if (win.room !== roomId || !f.hull || f.axis !== 'x') continue;
      if (Math.sign(f.a[0]) !== win.side) continue;
      const u = fr.toU([f.a[0], win.z]);
      const w = win.r ? win.r * 2 : win.w, h = win.r ? win.r * 2 : win.h;
      f.windows.push({ u, y: win.y, w, h, round: Boolean(win.r) });
    }
  }
  return faces;
}

/* =========================================================================
   BAY FILLS — what goes on the wall between two ribs
   ========================================================================= */

const COURSES = [
  [DRESS.kickH + 0.03, 0.98],
  [1.02, 1.98],
  [2.02, DRESS.chamferStart - 0.04]
];

/** A pressed panel: a plate with a raised, darker centre and a bolted rim. */
function pressedPanel(g, M, u0, u1, y0, y1, dark = false) {
  const w = u1 - u0, h = y1 - y0;
  if (w < 0.08 || h < 0.08) return;
  box(g, dark ? M.panelDarkMat : M.panelMat, w, h, 0.022, (u0 + u1) / 2, (y0 + y1) / 2, 0.011);
  if (w > 0.34 && h > 0.3) {
    box(g, dark ? M.panelMat : M.panelDarkMat, w - 0.14, h - 0.14, 0.012, (u0 + u1) / 2, (y0 + y1) / 2, 0.028);
    // The rim's fasteners are parts, one at each corner of this panel, so they
    // sit where the panel is and not where a texture tile happens to fall.
    for (const su of [u0 + 0.035, u1 - 0.035]) {
      for (const sy of [y0 + 0.035, y1 - 0.035]) cyl(g, M.steelMat, 0.008, 0.005, su, sy, 0.0245, 'z', 6);
    }
  }
}

/** An access hatch: a pressed panel on two hinges, with a pull handle and a warning plate. */
function hatchPanel(g, M, u0, u1, y0, y1) {
  pressedPanel(g, M, u0, u1, y0, y1);
  const h = y1 - y0, cy = (y0 + y1) / 2;
  for (const y of [y0 + h * 0.22, y1 - h * 0.22]) {
    box(g, M.gunmetalMat, 0.03, 0.09, 0.018, u0 + 0.02, y, 0.031);
    cyl(g, M.steelMat, 0.007, 0.1, u0 + 0.008, y, 0.04, 'y', 8);
  }
  // Pull handle: two stand-offs and a bar.
  for (const s of [-1, 1]) box(g, M.gunmetalMat, 0.016, 0.016, 0.03, u1 - 0.06, cy + s * 0.06, 0.049);
  cyl(g, M.steelMat, 0.008, 0.15, u1 - 0.06, cy, 0.064, 'y', 8);
  if (u1 - u0 > 0.3) box(g, M.hazardMat, 0.14, 0.035, 0.004, (u0 + u1) / 2, y1 - 0.06, 0.036);
}

/** Two pressed panels where one would do, a dark seam between, and a label plate. */
function splitPanel(g, M, u0, u1, y0, y1, rng) {
  const mid = y0 + (y1 - y0) * (0.35 + rng() * 0.3);
  pressedPanel(g, M, u0, u1, y0, mid - 0.012, rng() < 0.5);
  pressedPanel(g, M, u0, u1, mid + 0.012, y1, rng() < 0.3);
  box(g, M.ventMat, u1 - u0, 0.02, 0.01, (u0 + u1) / 2, mid, 0.005);
  if (u1 - u0 > 0.3) box(g, M.paintWhiteMat, 0.1, 0.04, 0.004, u0 + 0.12, mid + 0.06, 0.036);
}

function fillPanels(g, M, u0, u1, rng) {
  COURSES.forEach(([y0, y1], i) => {
    const r = rng();
    if (i === 1 && r < 0.25 && u1 - u0 > 0.3) hatchPanel(g, M, u0 + 0.012, u1 - 0.012, y0, y1);
    else if (r < 0.42) splitPanel(g, M, u0 + 0.012, u1 - 0.012, y0, y1, rng);
    else pressedPanel(g, M, u0 + 0.012, u1 - 0.012, y0, y1, i === 0 || rng() < 0.18);
  });
  if (u1 - u0 > 0.5) {
    g.add(boltLine([u0 + 0.06, 1.94, 0.026], [u1 - 0.06, 1.94, 0.026], Math.max(3, Math.round((u1 - u0) / 0.22)), M.steelMat, { size: 0.011 }));
  }
}

function fillVent(g, M, u0, u1, rng) {
  const [ly0, ly1] = COURSES[0];
  pressedPanel(g, M, u0 + 0.012, u1 - 0.012, ly0, ly1, true);
  pressedPanel(g, M, u0 + 0.012, u1 - 0.012, COURSES[2][0], COURSES[2][1]);
  // The grille: a recessed dark box behind angled louvres in a heavy frame.
  const cu = (u0 + u1) / 2, w = Math.min(0.9, u1 - u0 - 0.1), y0 = 1.06, y1 = 1.94, cy = (y0 + y1) / 2;
  box(g, M.ventMat, w, y1 - y0, 0.01, cu, cy, 0.005);
  for (const s of [-1, 1]) {
    box(g, M.trimMat, 0.05, y1 - y0 + 0.05, 0.05, cu + s * (w / 2), cy, 0.025);
  }
  box(g, M.trimMat, w + 0.05, 0.05, 0.05, cu, y1, 0.025);
  box(g, M.trimMat, w + 0.05, 0.05, 0.05, cu, y0, 0.025);
  const n = Math.round((y1 - y0) / 0.07);
  for (let i = 0; i < n; i++) {
    box(g, M.greebleMat, w - 0.03, 0.05, 0.006, cu, y0 + 0.05 + i * ((y1 - y0 - 0.1) / (n - 1)), 0.03, -0.7);
  }
  if (rng() < 0.5) lamp(g, M, u1 - 0.1, y1 + 0.06, 0.02, M.stripDimMat, 0.01);
}

function fillConduit(g, M, u0, u1, rng) {
  // Flush plating behind, and three runs across the bay.
  COURSES.forEach(([y0, y1], i) => pressedPanel(g, M, u0 + 0.012, u1 - 0.012, y0, y1, i !== 1));
  const len = u1 - u0;
  const runs = [
    { y: 1.72, r: 0.042, mat: M.gunmetalMat },
    { y: 1.83, r: 0.026, mat: M.liveryMat },
    { y: 0.6, r: 0.034, mat: M.greebleMat }
  ];
  for (const run of runs) {
    cyl(g, run.mat, run.r, len, (u0 + u1) / 2, run.y, 0.052, 'x', 10);
    const clamps = Math.max(1, Math.floor(len / 0.55));
    for (let i = 0; i < clamps; i++) {
      const cu = u0 + (i + 0.5) * (len / clamps);
      box(g, M.trimMat, 0.04, run.r * 2 + 0.02, 0.072, cu, run.y, 0.036);
    }
  }
  // A junction box the lower run passes through.
  if (len > 0.6) {
    const cu = u0 + len * (0.3 + rng() * 0.4);
    box(g, M.panelDarkMat, 0.22, 0.26, 0.08, cu, 0.6, 0.04);
    lamp(g, M, cu + 0.06, 0.66, 0.08, rng() < 0.5 ? M.amberLampMat : M.stripDimMat);
  }
}

function fillMachinery(g, M, u0, u1, rng) {
  COURSES.forEach(([y0, y1], i) => pressedPanel(g, M, u0 + 0.012, u1 - 0.012, y0, y1, i === 0));
  const len = u1 - u0;
  const w = Math.min(0.62, len - 0.14), cu = (u0 + u1) / 2, cy = 1.36, h = 0.72;
  // The housing, stood off the plate on a mounting frame.
  box(g, M.gunmetalMat, w + 0.04, h + 0.04, 0.02, cu, cy, 0.04);
  box(g, M.greebleMat, w, h, 0.05, cu, cy, 0.075);
  // Readout window, switch row, a dial.
  box(g, M.screenGlassMat, w * 0.55, 0.16, 0.006, cu - w * 0.12, cy + 0.18, 0.1);
  for (let i = 0; i < 5; i++) {
    box(g, i % 2 ? M.steelMat : M.rubberMat, 0.022, 0.05, 0.016, cu - w * 0.35 + i * 0.06, cy - 0.06, 0.09);
  }
  cyl(g, M.dialGaugePsiMat, 0.05, 0.012, cu + w * 0.28, cy + 0.16, 0.1, 'z', 16);
  lamp(g, M, cu + w * 0.28, cy - 0.06, 0.08, rng() < 0.6 ? M.greenLampMat : M.amberLampMat);
  lamp(g, M, cu + w * 0.36, cy - 0.06, 0.08, M.stripDimMat);
  box(g, M.ventMat, w * 0.8, 0.012, 0.004, cu, cy - 0.24, 0.1);
  box(g, M.ventMat, w * 0.8, 0.012, 0.004, cu, cy - 0.28, 0.1);
  // Its feed, climbing to the conduit behind the chamfer.
  cyl(g, M.cableMat, 0.022, DRESS.chamferStart - (cy + h / 2), cu + w * 0.32, (DRESS.chamferStart + cy + h / 2) / 2, 0.05, 'y', 8);
}

function fillLightSlot(g, M, u0, u1) {
  const cu = (u0 + u1) / 2;
  pressedPanel(g, M, u0 + 0.012, cu - 0.09, COURSES[0][0], COURSES[2][1]);
  pressedPanel(g, M, cu + 0.09, u1 - 0.012, COURSES[0][0], COURSES[2][1]);
  box(g, M.gunmetalMat, 0.16, 1.5, 0.04, cu, 1.3, 0.02);
  box(g, M.troughMat, 0.04, 1.36, 0.006, cu, 1.3, 0.043);
}

export function torusGeo(R, r, seg = 24, arc = Math.PI * 2) {
  return cached(`t${k3(R)}_${k3(r)}_${seg}_${k3(arc)}`, () => new THREE.TorusGeometry(R, r, 8, seg, arc));
}

/**
 * A pipe bundle: two or three risers on stand-off brackets, flanged where the
 * runs were joined, one entering the wall through a gland, and now and then a
 * valve with a handwheel and a gauge on its line.
 */
function fillPipes(g, M, u0, u1, rng) {
  COURSES.forEach(([y0, y1]) => pressedPanel(g, M, u0 + 0.012, u1 - 0.012, y0, y1, true));
  const len = u1 - u0;
  const n = len > 0.75 ? 3 : 2;
  const top = DRESS.chamferStart - 0.02, z = 0.055;
  const kinds = [
    { r: 0.034, mat: M.gunmetalMat }, { r: 0.024, mat: M.steelMat }, { r: 0.03, mat: M.liveryMat }
  ];
  for (let i = 0; i < n; i++) {
    const { r, mat } = kinds[(i + Math.floor(rng() * 3)) % 3];
    const x = u0 + (len * (i + 1)) / (n + 1);
    const gland = rng() < 0.45;
    const bot = gland ? 0.55 + rng() * 0.4 : DRESS.kickH + 0.03;
    cyl(g, mat, r, top - bot, x, (top + bot) / 2, z, 'y', 12);
    if (gland) {
      // The riser turns into the wall through a collar.
      cyl(g, mat, r, z, x, bot, z / 2, 'z', 12);
      box(g, M.gunmetalMat, r * 2 + 0.05, r * 2 + 0.05, 0.02, x, bot, 0.03);
      cyl(g, M.steelMat, r + 0.002, 0.001, x, bot, z, 'z', 12);
    }
    // Flanges where two lengths were joined.
    for (const y of [bot + (top - bot) * 0.3, bot + (top - bot) * 0.78]) {
      cyl(g, M.trimMat, r + 0.011, 0.028, x, y, z, 'y', 12);
    }
    // Stand-off brackets back to the plate.
    for (const y of [bot + 0.18, (top + bot) / 2 + 0.05, top - 0.2]) {
      box(g, M.trimMat, r * 2 + 0.02, 0.03, z - 0.022, x, y, 0.022 + (z - 0.022) / 2);
    }
    if (i === 0 && rng() < 0.55) {
      // A valve: body, stem, handwheel with two spokes.
      const vy = 1.2 + rng() * 0.3;
      box(g, M.gunmetalMat, r * 2 + 0.03, 0.12, r * 2, x, vy, z);
      cyl(g, M.steelMat, 0.007, 0.03, x, vy, z + r + 0.02, 'z', 8);
      const wheel = new THREE.Mesh(torusGeo(0.055, 0.007), M.liveryMat);
      wheel.position.set(x, vy, Math.min(z + r + 0.03, DRESS.maxD - 0.008));
      g.add(wheel);
      box(g, M.liveryMat, 0.11, 0.01, 0.008, x, vy, wheel.position.z);
      box(g, M.liveryMat, 0.01, 0.11, 0.008, x, vy, wheel.position.z);
    } else if (i === n - 1 && rng() < 0.5) {
      // A gauge teed off the line.
      const gy = 1.45 + rng() * 0.25, gx = x - r - 0.05;
      cyl(g, mat, 0.008, 0.05, x - r - 0.022, gy, z, 'x', 8);
      cyl(g, M.dialGaugeBarMat, 0.035, 0.018, gx, gy, z + 0.012, 'z', 16);
    }
  }
}

/**
 * A breaker bank: small boxes in a row, each with a toggle, a lamp and a label
 * plate, fed from above and joined below by looms that sag between them.
 */
function fillBreakers(g, M, u0, u1, rng) {
  COURSES.forEach(([y0, y1], i) => pressedPanel(g, M, u0 + 0.012, u1 - 0.012, y0, y1, i === 1));
  const len = u1 - u0;
  const n = Math.max(2, Math.min(4, Math.floor((len - 0.1) / 0.2)));
  const y = 1.5, w = 0.14, h = 0.22, d = 0.055, zc = 0.022 + d / 2;
  const xs = [];
  for (let i = 0; i < n; i++) {
    const x = u0 + (len * (i + 0.5)) / n;
    const yy = y + (i % 2 ? -0.05 : 0.03);
    xs.push([x, yy]);
    box(g, M.greebleMat, w, h, d, x, yy, zc);
    box(g, M.gunmetalMat, w - 0.03, h - 0.03, 0.006, x, yy, zc + d / 2 + 0.002);
    box(g, M.steelMat, 0.016, 0.032, 0.014, x - 0.025, yy + 0.02, zc + d / 2 + 0.01, rng() < 0.5 ? 0.5 : -0.5);
    lamp(g, M, x + 0.035, yy + 0.05, zc + d / 2 + 0.004, rng() < 0.7 ? M.greenLampMat : (rng() < 0.5 ? M.amberLampMat : M.redLampMat), 0.009);
    box(g, M.paintWhiteMat, 0.08, 0.025, 0.004, x, yy - 0.07, zc + d / 2 + 0.004);
    // Feed from the conduit behind the chamfer.
    const topY = yy + h / 2;
    cyl(g, M.cableMat, 0.012, DRESS.chamferStart - topY, x + 0.03, (DRESS.chamferStart + topY) / 2, 0.045, 'y', 8);
  }
  // Looms sagging between neighbours, and one long one under the whole bank.
  for (let i = 0; i + 1 < xs.length; i++) {
    const [xa, ya] = xs[i], [xb, yb] = xs[i + 1];
    const sag = 0.16 + rng() * 0.12;
    tube(g, M.cableMat, [[xa, ya - h / 2, 0.05], [(xa + xb) / 2, Math.min(ya, yb) - h / 2 - sag, 0.068], [xb, yb - h / 2, 0.05]], 0.011, 8, 0.5);
  }
  const [x0, y0] = xs[0], [x1, y1] = xs[xs.length - 1];
  tube(g, M.rubberMat, [[x0 - 0.04, y0 - h / 2, 0.045], [(x0 + x1) / 2, 0.82, 0.07], [x1 + 0.04, y1 - h / 2, 0.045]], 0.016, 8, 0.5);
}

const FILLS = {
  panels: fillPanels, vent: fillVent, conduit: fillConduit, machinery: fillMachinery, light: fillLightSlot,
  pipes: fillPipes, breakers: fillBreakers
};

/* =========================================================================
   THE LINING
   ========================================================================= */

function mergeSpans(spans) {
  const s = spans.filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]);
  const out = [];
  for (const sp of s) {
    if (out.length && sp[0] <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], sp[1]);
    else out.push([...sp]);
  }
  return out;
}

/** The parts of [0, L] not covered by `blocked`. */
function freeRuns(L, blocked) {
  const out = [];
  let c = 0;
  for (const [a, b] of mergeSpans(blocked)) {
    if (a > c) out.push([c, Math.min(a, L)]);
    c = Math.max(c, b);
  }
  if (c < L) out.push([c, L]);
  return out.filter(([a, b]) => b - a > 0.02);
}

/** A porthole or slot viewport's inner trim, on a hull face. */
function windowTrim(g, M, win) {
  if (win.round) {
    const r = win.w / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.045, 10, 36), M.trimMat);
    ring.position.set(win.u, win.y, 0.045);
    g.add(ring);
    const bolts = boltRing(r + 0.05, 12, M.steelMat, { size: 0.014 });
    bolts.rotation.x = Math.PI / 2;
    bolts.position.set(win.u, win.y, 0.09);
    g.add(bolts);
    // Dogging lugs at four points, the way a pressure port is held shut.
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      box(g, M.gunmetalMat, 0.06, 0.035, 0.05, win.u + Math.cos(a) * (r + 0.12), win.y + Math.sin(a) * (r + 0.12), 0.03, 0, 0, a);
    }
  } else {
    const s = chamferedRect(win.w + 0.2, win.h + 0.2, 0.08, ['tl', 'tr', 'bl', 'br'], win.u, win.y);
    s.holes.push(slotPath(win.w, win.h, win.u, win.y));
    extrude(g, M.trimMat, s, 0.06);
    g.add(boltLine([win.u - win.w / 2, win.y + win.h / 2 + 0.06, 0.065], [win.u + win.w / 2, win.y + win.h / 2 + 0.06, 0.065], 7, M.steelMat, { size: 0.012 }));
    g.add(boltLine([win.u - win.w / 2, win.y - win.h / 2 - 0.06, 0.065], [win.u + win.w / 2, win.y - win.h / 2 - 0.06, 0.065], 7, M.steelMat, { size: 0.012 }));
  }
}

/**
 * Line one face of a room.
 *
 * `keep` is a list of [u0, u1, top] spans the room wants plain (equipment
 * stands there): no ribs, no kick, no fill below `top` — just a flat bay plate
 * the room can mount against. Above `top` the lining resumes; a `top` above
 * the chamfer line removes the chamfer over that span as well.
 */
function dressFace(parent, M, face, opts, rng) {
  const fr = faceFrame(face);
  const g = fr.group;
  parent.add(g);
  const L = fr.L;
  const ceil = face.ceil;
  const cs = DRESS.chamferStart;

  const doorBlock = face.doors.map(([a, b]) => [a - DRESS.portalW - DRESS.doorSkip, b + DRESS.portalW + DRESS.doorSkip]);
  const winBlock = face.windows.map(w => [w.u - w.w / 2 - 0.22, w.u + w.w / 2 + 0.22]);
  const keep = (opts.keep || []).map(([a, b, top, bare]) => [Math.max(0, a), Math.min(L, b), top ?? cs, bare]);
  const keepBlock = keep.map(([a, b]) => [a, b]);
  const lowBlocked = [...doorBlock, ...keepBlock];

  // --- Ribs, evenly on the face, dropped where an opening or a bay is ---
  const spacing = opts.ribSpacing || 1.3;
  const nr = Math.max(1, Math.round(L / spacing));
  const ribs = [];
  if (opts.ribs !== false) {
    for (let i = 1; i < nr; i++) {
      const u = (L * i) / nr;
      const hw = DRESS.ribW / 2 + 0.03;
      if ([...lowBlocked, ...winBlock].some(([a, b]) => u + hw > a && u - hw < b)) continue;
      ribs.push(u);
    }
  }
  for (const u of ribs) {
    box(g, M.ribMat, DRESS.ribW, cs, DRESS.ribD, u, cs / 2, DRESS.ribD / 2);
    box(g, M.gunmetalMat, DRESS.ribW + 0.05, 0.12, DRESS.ribD + 0.02, u, 0.06, (DRESS.ribD + 0.02) / 2);
    box(g, M.gunmetalMat, DRESS.ribW + 0.02, 0.05, DRESS.ribD + 0.01, u, cs - 0.025, (DRESS.ribD + 0.01) / 2);
    // The frame continues up the chamfer.
    slab(g, M.ribMat, DRESS.ribW, u, cs, DRESS.ribD / 2 + 0.01, ceil, DRESS.chamferIn + DRESS.ribD / 2 - 0.01, DRESS.ribD);
    // A doubler plate down the rib's face, and a lightening slot through its web.
    box(g, M.trimMat, DRESS.ribW - 0.05, cs - 0.5, 0.01, u, cs / 2 + 0.05, DRESS.ribD + 0.004);
    box(g, M.ventMat, 0.05, 0.32, 0.004, u, 0.62, DRESS.ribD + 0.01);
    if (rng() < 0.6) {
      g.add(boltLine([u - 0.04, 0.4, DRESS.ribD + 0.011], [u - 0.04, cs - 0.12, DRESS.ribD + 0.011], 9, M.steelMat, { size: 0.012 }));
    }
  }

  // --- Kick plate and its top trim, wherever the deck meets plain wall ---
  for (const [a, b] of freeRuns(L, lowBlocked)) {
    slab(g, M.panelDarkMat, b - a, (a + b) / 2, 0.0, DRESS.kickIn, DRESS.kickH, 0.0, 0.02);
    box(g, M.gunmetalMat, b - a, 0.025, 0.035, (a + b) / 2, DRESS.kickH, 0.017);
  }

  // --- Bays between ribs, filled ---
  const breaks = mergeSpans([...lowBlocked, ...winBlock, ...ribs.map(u => [u - DRESS.ribW / 2, u + DRESS.ribW / 2])]);
  const bays = freeRuns(L, breaks);
  const weights = opts.fill || { panels: 5, vent: 1.3, conduit: 1.6, machinery: 1.1, light: 0.8, pipes: 1.0, breakers: 0.8 };
  const pick = w => {
    const entries = Object.entries(weights).filter(([k]) => (k === 'machinery' ? w > 0.55 : k === 'vent' || k === 'light' ? w > 0.5 : k === 'pipes' ? w > 0.4 : k === 'breakers' ? w > 0.5 : true));
    const total = entries.reduce((s, [, v]) => s + v, 0);
    let r = rng() * total;
    for (const [k, v] of entries) { r -= v; if (r <= 0) return k; }
    return 'panels';
  };
  for (const [a, b] of bays) {
    if (b - a < 0.12) continue;
    FILLS[pick(b - a)](g, M, a, b, rng);
  }

  // --- Round the viewports: plain plate, and the trim ring ---
  for (const w of face.windows) {
    const a = w.u - w.w / 2 - 0.22, b = w.u + w.w / 2 + 0.22;
    pressedPanel(g, M, a + 0.012, b - 0.012, COURSES[0][0], w.y - w.h / 2 - 0.2, true);
    pressedPanel(g, M, a + 0.012, b - 0.012, w.y + w.h / 2 + 0.2, COURSES[2][1]);
    windowTrim(g, M, w);
  }

  // --- The plain bays the room asked for ---
  // A `bare` bay gets no backing sheet: the hull shows there, because the
  // hull has an opening in it (the airlock's outer hatch).
  for (const [a, b, top, bare] of keep) {
    if (bare) continue;
    box(g, M.panelDarkMat, b - a, Math.min(top, cs), 0.012, (a + b) / 2, Math.min(top, cs) / 2, 0.006);
  }

  // --- Cornice and upper chamfer, the whole length (above every door) ---
  const chamferRuns = freeRuns(L, keep.filter(([, , top]) => top > cs).map(([a, b]) => [a, b]));
  for (const [a, b] of chamferRuns) {
    box(g, M.gunmetalMat, b - a, 0.05, 0.055, (a + b) / 2, cs, 0.027);
    if (opts.chamferStrip) box(g, M.troughMat, b - a, 0.012, 0.004, (a + b) / 2, cs - 0.032, 0.05);
    // The chamfer is laid in plates with a dark seam every 1.2 m.
    const n = Math.max(1, Math.round((b - a) / 1.2));
    for (let i = 0; i < n; i++) {
      const p0 = a + ((b - a) * i) / n + 0.006, p1 = a + ((b - a) * (i + 1)) / n - 0.006;
      slab(g, i % 3 === 1 ? M.panelDarkMat : M.panelMat, p1 - p0, (p0 + p1) / 2, cs + 0.025, 0.0, ceil, DRESS.chamferIn, 0.025);
    }
    slab(g, M.bulkheadMat, b - a, (a + b) / 2, cs + 0.02, -0.02, ceil, DRESS.chamferIn - 0.03, 0.01);
    // A conduit bundle rides in the corner behind the chamfer's foot.
    if (opts.chamferConduit !== false && b - a > 0.6) {
      const y = cs + 0.2, z = 0.075;
      cyl(g, M.cableMat, 0.018, b - a, (a + b) / 2, y, z + 0.035, 'x', 6);
    }
  }

  // --- Handrail ---
  if (opts.handrail) {
    for (const [a, b] of freeRuns(L, [...lowBlocked, ...winBlock])) {
      if (b - a < 0.5) continue;
      cyl(g, M.steelMat, 0.02, b - a - 0.1, (a + b) / 2, 1.0, 0.075, 'x', 10);
      const n = Math.max(2, Math.round((b - a) / 1.1) + 1);
      for (let i = 0; i < n; i++) {
        const u = a + 0.12 + (i * (b - a - 0.24)) / (n - 1);
        box(g, M.gunmetalMat, 0.03, 0.03, 0.07, u, 1.0, 0.035);
      }
    }
  }

  return { face, frame: fr, ribs };
}

/**
 * Every overhead run laid, as a world-space footprint and the height of its
 * underside, so `verify:ship` can prove no furniture reaches up into one.
 */
export const CEILING_RUNS = [];
function recordRun([cx, cz], alongZ, len, width, bottomY) {
  const [hx, hz] = alongZ ? [width / 2, len / 2] : [len / 2, width / 2];
  CEILING_RUNS.push({ minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, bottomY });
}

/**
 * The deckhead lining over a rectangle: a grid of plates hung `ceilDrop`
 * below the structure, beams on the frame spacing and light troughs along
 * the long axis. `clip(x, z)` may veto a plate (the bridge uses its outline).
 */
function dressCeiling(parent, M, rect, ceil, opts, rng) {
  const g = new THREE.Group();
  parent.add(g);
  const { x0, x1, z0, z1 } = rect;
  const w = x1 - x0, d = z1 - z0;
  if (w <= 0.2 || d <= 0.2) return g;
  const alongZ = opts.axis ? opts.axis === 'z' : d >= w;
  const y = ceil - 0.015;
  const clip = opts.clip || (() => true);

  // Plates.
  const pw = alongZ ? w / Math.max(1, Math.round(w / 0.9)) : 1.1;
  const pd = alongZ ? 1.1 : d / Math.max(1, Math.round(d / 0.9));
  for (let x = x0; x < x1 - 0.05; x += pw) {
    for (let z = z0; z < z1 - 0.05; z += pd) {
      const cx = x + Math.min(pw, x1 - x) / 2, cz = z + Math.min(pd, z1 - z) / 2;
      if (!clip(cx, cz)) continue;
      const mat = rng() < 0.15 ? M.panelDarkMat : M.ceilingMat;
      box(g, mat, Math.min(pw, x1 - x) - 0.02, 0.03, Math.min(pd, z1 - z) - 0.02, cx, y, cz);
    }
  }

  // Beams across the short direction, on the rib spacing.
  const spacing = opts.ribSpacing || 1.3;
  const long0 = alongZ ? z0 : x0, long1 = alongZ ? z1 : x1;
  const nb = Math.max(1, Math.round((long1 - long0) / spacing));
  for (let i = 1; i < nb; i++) {
    const s = long0 + ((long1 - long0) * i) / nb;
    const cx = alongZ ? (x0 + x1) / 2 : s, cz = alongZ ? s : (z0 + z1) / 2;
    if (!clip(cx, cz)) continue;
    box(g, M.ribMat, alongZ ? w : 0.14, 0.1, alongZ ? 0.14 : d, cx, ceil - 0.08, cz);
  }

  // Troughs: one down the middle, two when the room is wide.
  const across = alongZ ? w : d;
  const troughs = opts.troughs ?? (across > 2.6 ? 2 : 1);
  for (let t = 0; t < troughs; t++) {
    const off = troughs === 1 ? 0 : (t === 0 ? -1 : 1) * across * 0.22;
    const len = (alongZ ? d : w) - 0.5;
    const cx = alongZ ? (x0 + x1) / 2 + off : (x0 + x1) / 2;
    const cz = alongZ ? (z0 + z1) / 2 : (z0 + z1) / 2 + off;
    if (!clip(cx, cz)) continue;
    // Housing, then a lens recessed into it, then a diffuser grid over it.
    box(g, M.gunmetalMat, alongZ ? 0.3 : len, 0.07, alongZ ? len : 0.3, cx, ceil - 0.065, cz);
    box(g, M.troughMat, alongZ ? 0.16 : len - 0.06, 0.006, alongZ ? len - 0.06 : 0.16, cx, ceil - 0.102, cz);
    const bars = Math.round(len / 0.22);
    for (let i = 0; i <= bars; i++) {
      const s = -len / 2 + 0.03 + (i * (len - 0.06)) / bars;
      box(g, M.trimMat, alongZ ? 0.2 : 0.012, 0.012, alongZ ? 0.012 : 0.2, cx + (alongZ ? 0 : s), ceil - 0.108, cz + (alongZ ? s : 0));
    }
  }

  /*
   * Services overhead: a pipe on one side of the lights and a cable tray on
   * the other, slung from the beams on hangers, running the room's length.
   * Skipped where the room's outline would cut a run short.
   */
  if (opts.ceilingRuns !== false && across > 1.4) {
    const len = (long1 - long0) - 0.3;
    const mid = (long0 + long1) / 2;
    const at = (off, s) => alongZ ? [(x0 + x1) / 2 + off, (z0 + z1) / 2 + s] : [(x0 + x1) / 2 + s, (z0 + z1) / 2 + off];
    const fits = off => [-0.5, -0.25, 0, 0.25, 0.5].every(f => clip(...at(off, f * len)));
    const beamY = ceil - 0.13;
    const hangers = (off, y) => {
      for (let i = 1; i < nb; i++) {
        const sAt = long0 + ((long1 - long0) * i) / nb - mid;
        const [hx, hz] = at(off, sAt + 0.1);
        box(g, M.trimMat, 0.02, beamY - y, 0.02, hx, (beamY + y) / 2, hz);
      }
    };
    // Beside the light: one trough leaves room either side of it, two leave
    // the centre-line between them.
    const pipeOff = troughs === 1 ? across * 0.22 : 0;
    const trayOff = troughs === 1 ? -across * 0.22 : null;
    if (fits(pipeOff)) {
      const r = 0.04, y = beamY - r - 0.012;
      const [px, pz] = at(pipeOff, 0);
      cyl(g, M.gunmetalMat, r, len, px, y, pz, alongZ ? 'z' : 'x', 12);
      for (const f of [-0.3, 0.12, 0.38]) {
        const [fx, fz] = at(pipeOff, f * len);
        cyl(g, M.trimMat, r + 0.012, 0.03, fx, y, fz, alongZ ? 'z' : 'x', 12);
      }
      const [sx, sz] = at(pipeOff + (pipeOff > 0 ? -1 : 1) * 0.11, 0);
      cyl(g, M.liveryMat, 0.022, len, sx, y + 0.01, sz, alongZ ? 'z' : 'x', 10);
      hangers(pipeOff, y + r);
      recordRun(at(pipeOff + (pipeOff > 0 ? -0.06 : 0.06), 0), alongZ, len, 0.24, y - r);
    }
    if (trayOff !== null && fits(trayOff)) {
      const tw = 0.22, y = beamY - 0.05;
      const [tx, tz] = at(trayOff, 0);
      const W = alongZ ? tw : len, D = alongZ ? len : tw;
      box(g, M.gunmetalMat, W, 0.008, D, tx, y - 0.03, tz);
      for (const s of [-1, 1]) {
        const [lx, lz] = at(trayOff + s * (tw / 2), 0);
        box(g, M.trimMat, alongZ ? 0.008 : len, 0.06, alongZ ? len : 0.008, lx, y, lz);
      }
      // Cables laid loose in it.
      [-0.06, -0.01, 0.045].forEach((o, i) => {
        const [cx2, cz2] = at(trayOff + o, 0);
        cyl(g, i === 1 ? M.rubberMat : M.cableMat, 0.016 + (i % 2) * 0.006, len - 0.05, cx2, y - 0.008, cz2, alongZ ? 'z' : 'x', 8);
      });
      hangers(trayOff, y + 0.03);
      recordRun(at(trayOff, 0), alongZ, len, 0.24, y - 0.035);
    }
  }
  return g;
}

/**
 * The deck: tiles in a running grid with a hairline gap, or (for `grate`) a
 * lit service channel down the long axis under grating with tiles either side.
 */
function dressFloor(parent, M, rect, opts, rng = null) {
  const g = new THREE.Group();
  parent.add(g);
  const { x0, x1, z0, z1 } = rect;
  const alongZ = opts.axis ? opts.axis === 'z' : (z1 - z0) >= (x1 - x0);
  const clip = opts.clip || (() => true);
  const hole = opts.hole;
  const inHole = (xa, xb, za, zb) => hole && xb > hole.minX - 0.02 && xa < hole.maxX + 0.02 && zb > hole.minZ - 0.02 && za < hole.maxZ + 0.02;

  let channel = null;
  if (opts.floor === 'grate') {
    const cw = opts.channelWidth || 0.56;
    const c = alongZ ? (x0 + x1) / 2 : (z0 + z1) / 2;
    channel = [c - cw / 2, c + cw / 2];
    const len = alongZ ? z1 - z0 : x1 - x0;
    const mid = alongZ ? (z0 + z1) / 2 : (x0 + x1) / 2;
    const at = (a, s) => alongZ ? [a, s] : [s, a];
    // Underglow, the channel floor, its lips and the bars across it.
    const [ux, uz] = at(c, mid);
    box(g, M.ventMat, alongZ ? cw : len, 0.01, alongZ ? len : cw, ux, -0.19, uz);
    box(g, M.underglowMat, alongZ ? 0.08 : len - 0.1, 0.004, alongZ ? len - 0.1 : 0.08, ux, -0.18, uz);
    for (const s of [-1, 1]) {
      const [lx, lz] = at(c + s * (cw / 2 - 0.015), mid);
      box(g, M.trimMat, alongZ ? 0.03 : len, 0.19, alongZ ? len : 0.03, lx, -0.095, lz);
    }
    const bars = Math.round(len / 0.05);
    for (let i = 0; i < bars; i++) {
      const s = (alongZ ? z0 : x0) + 0.025 + i * (len - 0.05) / (bars - 1);
      const [bx, bz] = at(c, s);
      box(g, M.grateMat, alongZ ? cw - 0.06 : 0.012, 0.03, alongZ ? 0.012 : cw - 0.06, bx, -0.015, bz);
    }
    const [r1x, r1z] = at(c, mid);
    for (const s of [-1, 1]) {
      box(g, M.grateMat, alongZ ? 0.02 : len, 0.03, alongZ ? len : 0.02, r1x + (alongZ ? s * (cw / 4) : 0), -0.018, r1z + (alongZ ? 0 : s * (cw / 4)));
    }
  }

  const tw = alongZ ? 0.6 : 1.2, td = alongZ ? 1.2 : 0.6;
  let row = 0;
  for (let x = x0; x < x1 - 0.02; x += tw, row++) {
    // Running bond: every other column starts half a tile on.
    const off = (row % 2) * (td / 2);
    for (let z = z0 - (off ? td - off : 0); z < z1 - 0.02; z += td) {
      const xa = x, xb = Math.min(x + tw, x1), za = Math.max(z, z0), zb = Math.min(z + td, z1);
      if (xb - xa < 0.05 || zb - za < 0.05) continue;
      if (channel) {
        const a = alongZ ? xa : za, b = alongZ ? xb : zb;
        if (b > channel[0] && a < channel[1]) {
          // Split the tile round the channel.
          const parts = [[a, Math.min(b, channel[0])], [Math.max(a, channel[1]), b]].filter(([p, q]) => q - p > 0.04);
          for (const [p, q] of parts) {
            const [cxa, cxb, cza, czb] = alongZ ? [p, q, za, zb] : [xa, xb, p, q];
            if (!clip((cxa + cxb) / 2, (cza + czb) / 2) || inHole(cxa, cxb, cza, czb)) continue;
            box(g, M.deckTileMat, cxb - cxa - 0.012, 0.02, czb - cza - 0.012, (cxa + cxb) / 2, -0.01, (cza + czb) / 2);
          }
          continue;
        }
      }
      if (!clip((xa + xb) / 2, (za + zb) / 2) || inHole(xa, xb, za, zb)) continue;
      box(g, M.deckTileMat, xb - xa - 0.012, 0.02, zb - za - 0.012, (xa + xb) / 2, -0.01, (za + zb) / 2);
      // Now and then a tile is an access plate: corner bolts and two lift slots.
      if (rng && rng() < 0.14 && xb - xa > 0.4 && zb - za > 0.4) {
        const cx = (xa + xb) / 2, cz = (za + zb) / 2;
        for (const bx of [xa + 0.04, xb - 0.04]) for (const bz of [za + 0.04, zb - 0.04]) {
          cyl(g, M.steelMat, 0.011, 0.004, bx, 0.001, bz, 'y', 8);
        }
        for (const s of [-1, 1]) {
          const [ox, oz] = alongZ ? [0, s * (zb - za) * 0.28] : [s * (xb - xa) * 0.28, 0];
          box(g, M.ventMat, alongZ ? 0.1 : 0.022, 0.003, alongZ ? 0.022 : 0.1, cx + ox, 0.0005, cz + oz);
        }
      }
    }
  }
  return g;
}

/**
 * LINE A ROOM.
 *
 * @param ship    the ShipInterior (for `ship.hull`, the materials, the seed)
 * @param roomId  a key of ROOMS
 * @param opts
 *   keepClear  [{ side, from, to, top, bare }] — `side` is a face id ('N', 'S', 'E',
 *              'W', or on the bridge 'SHOULDER_E' / 'SHOULDER_W'); `from`/`to`
 *              are WORLD coordinates along that face (x for N/S, z for E/W,
 *              x for the shoulders); `top` defaults to the chamfer line.
 *   ribs, ribSpacing, fill (weights), handrail, chamferStrip, chamferConduit
 *   ceiling    'coffer' (default) | 'none'
 *   floor      'tiles' (default) | 'grate' | 'none'
 *   troughs    number of ceiling light troughs (default by width)
 *   seed
 * @returns {{ faces }} each face with its `frame` (for mounting to it)
 */
export function dressRoomShell(ship, roomId, opts = {}) {
  const M = ship;
  const rng = makeRng(opts.seed ?? (roomId.length * 7919 + roomId.charCodeAt(0)));
  const group = new THREE.Group();
  group.name = `lining-${roomId}`;
  ship.hull.add(group);

  const faces = roomFaces(roomId);
  const out = [];
  for (const face of faces) {
    if ((opts.skipFaces || []).includes(face.id)) continue;
    const fr = faceFrame(face);
    const keep = (opts.keepClear || [])
      .filter(k => k.side === face.id)
      .map(k => {
        const along = p => (face.axis === 'x' ? [face.a[0], p] : face.axis === 'z' ? [p, face.a[1]] : [p, face.a[1] + (p - face.a[0]) * ((face.b[1] - face.a[1]) / (face.b[0] - face.a[0]))]);
        const u0 = fr.toU(along(k.from)), u1 = fr.toU(along(k.to));
        return [Math.min(u0, u1), Math.max(u0, u1), k.top, Boolean(k.bare)];
      });
    out.push(dressFace(group, M, face, { ...opts, keep }, rng));
  }

  const r = ROOMS[roomId];
  const half = WALL_T / 2;
  const inner = {
    x0: sideIsHull('x', r.minX) ? r.minX : r.minX + half,
    x1: sideIsHull('x', r.maxX) ? r.maxX : r.maxX - half,
    z0: sideIsHull('z', r.minZ) ? r.minZ : r.minZ + half,
    z1: sideIsHull('z', r.maxZ) ? r.maxZ : r.maxZ - half
  };
  const bridgeClip = roomId === 'bridge'
    ? (x, z) => { const s = outlineSpan(BRIDGE_OUTLINE, z); return !!s && x > s[0] + 0.3 && x < s[1] - 0.3; }
    : null;

  if (opts.ceiling !== 'none') {
    const ci = DRESS.chamferIn;
    const rect = { x0: inner.x0 + ci, x1: inner.x1 - ci, z0: inner.z0 + ci, z1: inner.z1 - ci };
    if (roomId === 'bridge') rect.z1 = opts.ceilingTo ?? 4.3;
    dressCeiling(group, M, rect, r.ceil, { ...opts, clip: bridgeClip || undefined }, rng);
  }
  if (opts.floor !== 'none') {
    const hole = FLOOR_HATCH.room === roomId ? FLOOR_HATCH : null;
    const rect = { ...inner };
    dressFloor(group, M, rect, { ...opts, floor: opts.floor || 'tiles', clip: bridgeClip ? ((x, z) => { const s = outlineSpan(BRIDGE_OUTLINE, z); return !!s && x > s[0] + 0.62 && x < s[1] - 0.62; }) : undefined, hole }, rng);
  }
  return { faces: out, group };
}

/* =========================================================================
   SMALL STANDARD PARTS, for the rooms
   ========================================================================= */

/**
 * A wall-mounted equipment cabinet: a steel box with a hinged face, vents,
 * a readout and a status lamp. `w`×`h`×`d`, built facing +z from z = 0.
 */
export function cabinet(parent, M, w, h, d, { screen = null, seed = 1 } = {}) {
  const g = new THREE.Group();
  parent.add(g);
  const rng = makeRng(seed);
  box(g, M.gunmetalMat, w, h, d - 0.02, 0, h / 2, (d - 0.02) / 2);
  box(g, M.panelMat, w - 0.04, h - 0.04, 0.02, 0, h / 2, d - 0.01);
  box(g, M.panelDarkMat, w - 0.16, h - 0.16, 0.01, 0, h / 2, d + 0.005);
  for (const s of [-1, 1]) box(g, M.steelMat, 0.02, 0.08, 0.02, s * (w / 2 - 0.05), h * 0.55, d + 0.01);
  if (screen) box(g, screen, w * 0.5, Math.min(0.24, h * 0.22), 0.008, 0, h * 0.72, d + 0.012);
  for (let i = 0; i < 4; i++) box(g, M.ventMat, w * 0.6, 0.012, 0.004, 0, h * 0.18 + i * 0.03, d + 0.011);
  lamp(g, M, w / 2 - 0.08, h - 0.08, d, rng() < 0.5 ? M.greenLampMat : M.amberLampMat);
  return g;
}

/** A padded crash seat with a headrest and harness, facing +z, seat at 0.48. */
export function crashSeat(parent, M, { w = 0.56 } = {}) {
  const g = new THREE.Group();
  parent.add(g);
  cyl(g, M.gunmetalMat, 0.06, 0.4, 0, 0.2, -0.05, 'y', 10);
  box(g, M.gunmetalMat, 0.5, 0.04, 0.4, 0, 0.02, -0.05);
  box(g, M.trimMat, w, 0.06, 0.52, 0, 0.42, 0.0);
  soft(g, M.leatherMat, w - 0.04, 0.1, 0.5, 0, 0.495, 0.01, { r: 0.04, seams: 5, sag: 0.01 });
  box(g, M.trimMat, w, 0.72, 0.07, 0, 0.84, -0.27, -0.12);
  soft(g, M.leatherMat, w - 0.06, 0.66, 0.085, 0, 0.85, -0.212, { r: 0.036, rx: -0.12, seams: 5 });
  soft(g, M.leatherMat, w * 0.6, 0.2, 0.1, 0, 1.3, -0.32, { r: 0.045, rx: -0.12 });
  for (const s of [-1, 1]) {
    box(g, M.trimMat, 0.06, 0.05, 0.4, s * (w / 2 + 0.02), 0.68, -0.02);
    box(g, M.gunmetalMat, 0.03, 0.22, 0.03, s * (w / 2 + 0.02), 0.56, 0.1);
    box(g, M.rubberMat, 0.04, 0.5, 0.012, s * 0.12, 0.92, -0.18, -0.12);
  }
  box(g, M.steelMat, 0.07, 0.07, 0.02, 0, 0.7, -0.16, -0.12);
  return g;
}

export { makeRng };
