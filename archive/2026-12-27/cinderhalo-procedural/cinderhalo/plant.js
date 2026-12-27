/**
 * cinderhalo/plant.js — What stands on Cinder Halo outside its six cells: the landing pad, a lamp at each cutting's mouth and each cell's
 * vestibule, the Transmutation Core on the great crater's floor, and the far country that nobody walks to. Each builder takes `ctx`
 * ({ M, own, lamps, t4, field }) and returns a Group with its origin on the ground and `userData.colliders = [{ x, z, r }]` in its own frame.
 *
 * NOTHING IS SCATTERED. A thing is here because the place needs it: a lamp where the way turns, the reactor the works were built round.
 */

import * as THREE from 'three';
import { part, between, rng, rockGeometry, roughLathe } from '../ember/kit.js';
import { chamferBoxGeometry, turnedGeometry } from '../kettle/kit.js';
import { boltRing } from '../materials/pbr-kit.js';
import { PLAIN } from './site-plan.js';

export { buildLampPost, buildLandingPad } from '../ember/plant.js';


/* ---------------------------------------------------------------- built shapes (realism pass) */

const seedOf = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return v - Math.floor(v); };
/** A chamfered box laid in metres (`kettle/kit.js`), on the metric material when the world has one. */
const cbox = (ctx, g, w, h, d, mat, x, y, z, cast = true) => {
  const s = seedOf(x, y, z);
  const c = Math.min(w, h, d) < 0.035 ? 0 : Math.min(0.05, Math.min(w, h, d) * 0.16);
  const m = part(ctx, chamferBoxGeometry(w, h, d, c, [s * 7.3, s * 3.1]), ctx.metric?.(mat) || mat, x, y, z, { cast });
  g.add(m);
  return m;
};
/** A turned cylinder with bevelled rims, laid in metres. */
const tcyl = (ctx, g, rt, rb, h, mat, x, y, z, seg = 18, cast = true) => {
  const s = seedOf(x, y, z);
  const bevel = Math.max(rt, rb) < 0.06 ? 0 : Math.min(0.06, Math.max(rt, rb) * 0.08, h * 0.2);
  const m = part(ctx, turnedGeometry(rt, rb, h, seg, { bevel, off: [s * 5.7, s * 2.3] }), ctx.metric?.(mat) || mat, x, y, z, { cast });
  g.add(m);
  return m;
};

/**
 * A thick spherical shell over a dome, broken open toward +z: an outer skin, an inner skin and the broken edge
 * between them, built cell by cell so the edge is ragged where the concrete spalled. `keep(phi, theta)` says whether a
 * cell of the shell is still there (phi round from +x toward +z, theta down from the crown). Flat-faced, uvs by world box
 * projection on the material.
 */
function brokenShell(R, t, keep, { nPhi = 128, nTheta = 30 } = {}) {
  const pos = []; const nor = [];
  const P = (r, ph, th) => [r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph)];
  const quad = (a, b, c, d, n) => {
    for (const v of [a, b, c, a, c, d]) pos.push(...v);
    for (let i = 0; i < 6; i++) nor.push(...n);
  };
  const skin = ([a, b, c, d], sign) => {
    for (const v of [a, b, c, a, c, d]) { pos.push(...v); const L = Math.hypot(...v) || 1; nor.push((sign * v[0]) / L, (sign * v[1]) / L, (sign * v[2]) / L); }
  };
  const faceN = (a, b, c) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const L = Math.hypot(...n) || 1;
    return n.map(q => q / L);
  };
  const has = (i, j) => j >= 0 && j < nTheta && keep(((((i % nPhi) + nPhi) % nPhi) + 0.5) / nPhi * Math.PI * 2, (j + 0.5) / nTheta * Math.PI / 2);
  const Ri = R - t;
  const orient = (a, b, c, d, want) => { const n = faceN(a, b, c); return n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0 ? [a, b, c, d, n] : [d, c, b, a, n.map(q => -q)]; };
  for (let i = 0; i < nPhi; i++) {
    for (let j = 0; j < nTheta; j++) {
      if (!has(i, j)) continue;
      const p0 = (i / nPhi) * Math.PI * 2; const p1 = ((i + 1) / nPhi) * Math.PI * 2;
      const t0 = (j / nTheta) * Math.PI / 2; const t1 = ((j + 1) / nTheta) * Math.PI / 2;
      const mid = P(1, (p0 + p1) / 2, (t0 + t1) / 2);
      // Outer skin and inner skin, shaded smooth (each vertex's normal along its radius, out or in).
      skin(orient(P(R, p0, t0), P(R, p1, t0), P(R, p1, t1), P(R, p0, t1), mid), 1);
      skin(orient(P(Ri, p0, t0), P(Ri, p1, t0), P(Ri, p1, t1), P(Ri, p0, t1), mid.map(q => -q)), -1);
      // The broken edge wherever a neighbour is gone (the bottom rests on the wall and is not drawn).
      const edge = (pa, ta, pb, tb, out) => quad(...orient(P(R, pa, ta), P(R, pb, tb), P(Ri, pb, tb), P(Ri, pa, ta), out));
      if (!has(i - 1, j)) edge(p0, t0, p0, t1, P(1, p0 - 0.3, (t0 + t1) / 2).map((q, k) => q - mid[k]));
      if (!has(i + 1, j)) edge(p1, t0, p1, t1, P(1, p1 + 0.3, (t0 + t1) / 2).map((q, k) => q - mid[k]));
      if (!has(i, j - 1)) edge(p0, t0, p1, t0, P(1, (p0 + p1) / 2, t0 - 0.3).map((q, k) => q - mid[k]));
      if (j + 1 < nTheta && !has(i, j + 1)) edge(p0, t1, p1, t1, P(1, (p0 + p1) / 2, t1 + 0.3).map((q, k) => q - mid[k]));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * The Transmutation Core: a containment dome of ribbed concrete split open down one side, the steel reactor vessel standing in it with its
 * head lifted off and lying on the floor, and a ring of fallen roof plates. Origin at the dome's centre on the floor; the split faces +z.
 *
 * Realism pass: the staves are chamfered and their tops broken in steps where the wall tore, with reinforcing bars standing out of
 * the break; the dome is a thick shell with a ragged edge round the split; the vessel is turned, open, flanged and bolted; the head
 * is a dished cap; spalled concrete lies at the foot of the break and inside, never outside the Core's collider.
 */
export function buildCore(ctx) {
  const { M } = ctx;
  const g = new THREE.Group();
  const R = 8;
  const r = rng(0x5eed);
  const bar = (a, b) => g.add(between(ctx, a, b, 0.018, M.rusted, 4));
  // The dome's cylinder wall, in staves, with a gap of four staves toward +z where it split.
  const N = 24;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const k = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2);
    if (Math.abs(Math.sin(a) - 1) < 0.12) continue;
    const h = 7 + (k < 0.6 ? -3.5 + k * 4 : 0) + ((i * 7) % 5) * 0.2;
    const w = (2 * Math.PI * R) / N + 0.08;
    const mat = i % 3 ? M.concrete : M.concreteDark;
    const st = new THREE.Group();
    st.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    st.rotation.y = -a + Math.PI / 2;
    if (k < 0.6) {
      // Torn: the stave's top broken in two steps, its bars bent out of the break.
      const h2 = h - 0.6 - r() * 0.8;
      cbox(ctx, st, w, h2, 1.1, mat, 0, h2 / 2, 0);
      const side = a < Math.PI / 2 ? -1 : 1;
      cbox(ctx, st, w * 0.55, h - h2, 1.1 - r() * 0.3, mat, side * w * 0.22, h2 + (h - h2) / 2, 0);
      for (let b = 0; b < 4; b++) {
        const bx = -w / 2 + 0.25 + (b / 3) * (w - 0.5); const bz = (b % 2 ? 0.32 : -0.32);
        bar([bx, h2 - 0.1, bz], [bx + (r() - 0.5) * 0.5, h2 + 0.5 + r() * 0.7, bz + (r() - 0.5) * 0.6]);
      }
    } else {
      cbox(ctx, st, w, h, 1.1, mat, 0, h / 2, 0);
    }
    g.add(st);
  }
  // The dome itself: a 0.5 m shell over the back and sides, broken open over the split with a ragged edge.
  const n3 = (u, v) => { const q = Math.sin(u * 91.7 + v * 47.3) * 43758.5; return q - Math.floor(q); };
  const keep = (phi, theta) => {
    const off = Math.abs(Math.atan2(Math.sin(phi - Math.PI / 2), Math.cos(phi - Math.PI / 2)));
    const ragged = 0.16 * Math.sin(phi * 23 + theta * 7) + 0.1 * Math.sin(phi * 51 - theta * 19) + (n3(phi, theta) - 0.5) * 0.14;
    // The gap is widest at the bottom (over the torn staves) and narrows toward the crown, where a hole is punched through.
    return off > 0.62 + theta * 0.5 + ragged && !(theta < 0.32 && off < 1.4 + ragged);
  };
  const shellGeo = brokenShell(R + 0.4, 0.5, keep);
  const shell = part(ctx, shellGeo, M.concreteShell, 0, 6.8, 0, { cast: true });
  g.add(shell);
  // The reactor vessel, open at the top, with its flange and studs, and its lifted head lying on the floor.
  /** A lathe's uvs in metres: round by arc length at radius `rm`, along by profile length `len`. */
  const metresUV = (geo, rm, len) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * rm, uv.getY(i) * len); return geo; };
  const vessel = new THREE.LatheGeometry([[0.01, 0.0], [2.45, 0.0], [2.6, 0.15], [2.6, 8.55], [2.95, 8.6], [2.95, 9.0], [2.25, 9.0], [2.25, 8.4], [0.01, 8.4]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  g.add(part(ctx, metresUV(vessel, 2.6, 20), ctx.metric?.(M.darkSteel) || M.darkSteel, 0, 0, -1.5, { cast: true }));
  for (let y = 1; y < 8; y += 2) tcyl(ctx, g, 2.72, 2.72, 0.3, M.steel, 0, y, -1.5, 36);
  const studs = boltRing(2.7, 28, M.steel, { size: 0.07 });
  studs.position.set(0, 9.05, -1.5);
  g.add(studs);
  const headGeo = new THREE.LatheGeometry([[0.01, -0.2], [2.5, -0.2], [2.95, -0.2], [2.95, 0.12], [2.7, 0.35], [2.1, 0.75], [1.2, 1.05], [0.01, 1.15]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  const head = part(ctx, metresUV(headGeo, 2.4, 4.2), ctx.metric?.(M.darkSteel) || M.darkSteel, 3.6, 0.9, 3.2, { cast: true });
  head.rotation.set(0.35, 0, 0.6);
  g.add(head);
  // Control-rod drives sticking up out of the open vessel, some bent.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.add(between(ctx, [Math.cos(a) * 1.4, 8.3, -1.5 + Math.sin(a) * 1.4], [Math.cos(a) * (1.6 + (i % 3) * 0.6), 11 + (i % 2), -1.5 + Math.sin(a) * (1.6 + (i % 3) * 0.6)], 0.12, M.brass, 8));
  }
  // Spalled concrete: lumps at the foot of the torn staves and on the floor inside, all within the Core's collider.
  for (let i = 0; i < 16; i++) {
    const a = Math.PI / 2 + (r() - 0.5) * 1.5;
    const rr = i < 10 ? R - 0.9 + r() * 1.7 : 3.2 + r() * 3.5;
    const s = 0.25 + r() * 0.45;
    const lump = part(ctx, rockGeometry(s, 40 + i, { squash: 0.6, rough: 0.35 }), i % 3 ? M.concrete : M.concreteDark, Math.cos(a) * rr, 0, Math.sin(a) * rr, { cast: true });
    lump.rotation.y = r() * 6.28;
    g.add(lump);
  }
  // Fallen roof plates, thrown out to either side of the split (the floor ends close behind the dome): each bent once.
  const PLATES = [0.25, 0.65, 1.05, Math.PI - 1.05, Math.PI - 0.65, Math.PI - 0.25];
  PLATES.forEach((a, i) => {
    const rr = R + 3.4 + (i % 2) * 0.8;
    const p = new THREE.Group();
    p.position.set(Math.cos(a) * rr, 0.5, Math.sin(a) * rr);
    p.rotation.set(0.2 * ((i % 3) - 1), a, 0.12 * ((i % 2) * 2 - 1));
    const mat = i === 1 || i === 4 ? M.rusted : M.darkSteel;
    const a1 = cbox(ctx, p, 1.9, 0.4, 2.2, mat, -0.75, 0, 0);
    const a2 = cbox(ctx, p, 1.6, 0.4, 2.2, mat, 0.85, 0.12, 0);
    a1.rotation.z = -0.05; a2.rotation.z = 0.16;
    for (const z of [-0.8, 0, 0.8]) cbox(ctx, p, 1.7, 0.16, 0.12, M.darkSteel, -0.7, -0.27, z, false);
    g.add(p);
  });
  g.userData.colliders = [{ x: 0, z: 0, r: R + 1.4 }];
  PLATES.forEach((a, i) => { const rr = R + 3.4 + (i % 2) * 0.8; g.userData.colliders.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, r: 1.9 }); });
  return g;
}

/**
 * The far country, one landmark to each quarter, all beyond the walk and none of it solid (`phys: 'ambient'`):
 *   north  the broken shell of a cooling tower on the plain
 *   east   a line of transmission pylons, two of them fallen, one loose cable swinging
 *   south  the reactor's tall stack beyond the great crater
 *   west   a field of small craters, a Fifth hull grounded in one
 * Returns the group and the things that move.
 */
export function buildVista(ctx) {
  const { M } = ctx;
  const g = new THREE.Group();
  g.name = 'cinderhalo-vista';
  g.userData.phys = 'ambient';
  const r = rng(0x1404);
  const movers = [];
  const y0 = PLAIN - 1;

  // North: a cooling tower's shell, broken at its lip (realism pass: one hyperbolic shell of concrete, 0.8 m thick, on a ring of
  // raking leg pairs, its lip torn down over a sixth of its round, in place of three rings of boxes).
  {
    const cx = -40; const cz = 230; const H = 90; const B = 8;
    // A hyperboloid of one sheet, as such towers are built: throat 24 m at 78 % of the height, 40 m at the leg ring.
    const y0t = 0.78 * H; const bt = (y0t - B) / Math.sqrt((40 / 24) ** 2 - 1);
    const radius = t => 24 * Math.sqrt(1 + ((t * H - y0t) / bt) ** 2);
    const top = a => {
      const d = Math.abs(Math.atan2(Math.sin(a + 1.9), Math.cos(a + 1.9)));
      const torn = 1 - Math.min(1, d / 0.55);
      return H - torn * (16 + 10 * Math.abs(Math.sin(a * 37))) - (torn > 0 ? 2 * Math.abs(Math.sin(a * 113)) : 0);
    };
    const shell = part(ctx, towerShell(radius, top, H, B, 0.8), M.concrete, cx, y0, cz);
    g.add(shell);
    const NL = 40;
    for (let i = 0; i < NL; i++) {
      const a = (i / NL) * Math.PI * 2; const a2 = ((i + 1) / NL) * Math.PI * 2; const rb = radius(B / H);
      const foot = [cx + Math.cos(a) * rb, y0 - 0.5, cz + Math.sin(a) * rb];
      g.add(between(ctx, foot, [cx + Math.cos(a2) * rb, y0 + B + 0.3, cz + Math.sin(a2) * rb], 0.45, M.concreteDark, 6));
      g.add(between(ctx, foot, [cx + Math.cos(a - (a2 - a)) * rb, y0 + B + 0.3, cz + Math.sin(a - (a2 - a)) * rb], 0.45, M.concreteDark, 6));
    }
  }
  // East: pylons in a line, two lying on their sides.
  for (let i = 0; i < 7; i++) {
    const x = 170 + (i % 2) * 6; const z = -160 + i * 52;
    const fallen = i === 2 || i === 5;
    const p = new THREE.Group();
    for (const [sx, sz] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) p.add(between(ctx, [sx, 0, sz], [sx * 0.25, 30, sz * 0.25], 0.25, M.darkSteel, 4));
    p.add(between(ctx, [-8, 24, 0], [8, 24, 0], 0.3, M.darkSteel, 4));
    p.add(between(ctx, [-5, 29, 0], [5, 29, 0], 0.25, M.darkSteel, 4));
    p.position.set(x, y0, z);
    if (fallen) { p.rotation.set(0, 0.4, Math.PI / 2 - 0.12); p.position.y = y0 + 3; }
    g.add(p);
    if (i === 4) {
      const cable = new THREE.Group();
      cable.position.set(x - 8, y0 + 24, z);
      cable.add(between(ctx, [0, 0, 0], [0, -16, 0], 0.12, M.darkSteel, 4));
      cable.userData.noMerge = true;
      cable.userData.phase = 0.7;
      g.add(cable);
      movers.push(cable);
    }
  }
  // South: the reactor's stack, banded, beyond the great crater.
  tcyl(ctx, g, 4.5, 7, 120, M.concrete, 30, y0 + 60, -230, 28, false);
  for (let y = 20; y < 120; y += 25) tcyl(ctx, g, 6.85 - y * 0.0208 + 0.35, 6.85 - y * 0.0208 + 0.35, 1.2, M.concreteDark, 30, y0 + y, -230, 28, false);
  tcyl(ctx, g, 6.2, 6.2, 0.4, M.darkSteel, 30, y0 + 112, -230, 28, false);
  // West: small craters' raised rims, and a grounded hull in one.
  for (let i = 0; i < 9; i++) {
    const x = -170 - r() * 120; const z = -140 + r() * 300; const rr = 12 + r() * 16;
    // A raised rim, steep inside and long outside, uneven round its circuit (was a torus).
    const hgt = 1.6 + r() * 1.6;
    const prof = [[rr + 12, -1.5], [rr + 5, 0.4 * hgt], [rr + 1.5, 0.9 * hgt], [rr, hgt], [rr - 1.5, 0.7 * hgt], [rr - 4, -0.6], [rr - 6, -1.8]];
    g.add(part(ctx, roughLathe(prof, 40, i * 7.3 + 3, 0.06), M.cinderRock, x, y0, z));
  }
  {
    const hull = new THREE.Group();
    hull.add(part(ctx, new THREE.CylinderGeometry(9, 12, 70, 10), M.darkSteel, 0, 0, 0));
    hull.add(part(ctx, new THREE.ConeGeometry(9, 22, 10), M.rusted, 0, 46, 0));
    for (const s of [-1, 1]) hull.add(part(ctx, new THREE.BoxGeometry(30, 1.6, 14), M.darkSteel, s * 18, -20, 0));
    hull.rotation.set(Math.PI / 2 - 0.25, 0.8, 0.3);
    hull.position.set(-210, y0 + 4, 40);
    g.add(hull);
  }
  return { group: g, movers };
}

/**
 * A cooling tower's shell: a surface of revolution, radius `radius(t)` at height t·H, from `base` up to `top(angle)`
 * (lower where the lip has torn), `t` thick, with its torn lip closed by a strip. Smooth round, flat-topped; uvs by the
 * material's world projection.
 */
function towerShell(radius, top, H, base, thick, nA = 96, nY = 30) {
  const pos = []; const nor = []; const idx = [];
  const ring = (r0, sign) => {
    const start = pos.length / 3;
    for (let j = 0; j <= nY; j++) {
      for (let i = 0; i <= nA; i++) {
        const a = (i / nA) * Math.PI * 2;
        const yTop = top(a);
        const y = base + ((yTop - base) * j) / nY;
        const t = y / H;
        const rr = radius(t) + r0;
        const dt = 0.002; const slope = (radius(t + dt) - radius(t - dt)) / (2 * dt * H);
        pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
        const L = Math.hypot(1, slope);
        nor.push((sign * Math.cos(a)) / L, (sign * -slope) / L, (sign * Math.sin(a)) / L);
      }
    }
    for (let j = 0; j < nY; j++) for (let i = 0; i < nA; i++) {
      const p0 = start + j * (nA + 1) + i; const p1 = p0 + 1; const p2 = p0 + nA + 1; const p3 = p2 + 1;
      if (sign > 0) idx.push(p0, p2, p1, p1, p2, p3); else idx.push(p0, p1, p2, p1, p3, p2);
    }
    return start;
  };
  const o = ring(thick / 2, 1);
  const n = ring(-thick / 2, -1);
  // The lip: a strip between the two top rows, facing up.
  const lip = pos.length / 3;
  for (let i = 0; i <= nA; i++) {
    for (const s of [o, n]) {
      const k = (s + nY * (nA + 1) + i) * 3;
      pos.push(pos[k], pos[k + 1], pos[k + 2]);
      nor.push(0, 1, 0);
    }
  }
  for (let i = 0; i < nA; i++) { const a0 = lip + i * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  geo.setIndex(idx);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
