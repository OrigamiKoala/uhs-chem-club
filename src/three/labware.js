/**
 * labware.js — laboratory glass, metalware and joinery at their true sizes, built from the parts the real ones are made of: blown profiles with
 * their corners rounded, beaded lips, ground stoppers, pasted labels, screws and hoses. Kettle's laboratory and filter house, Mirrowen's water
 * laboratory and the measuring benches (`learn/table/kits/rig3d.js`) are all furnished from here, so a flask is the same flask in the room and on
 * the table.
 *
 *   const L = labware({ mats, emit, wood });
 *   L.at(x, y, z, { ry, s }, () => { L.bottle({ h: 0.2, kind: 'amber' }); });
 *
 * Everything put down inside one `at` comes out as one mesh a material through `emit(geometry, material, cast)`. Pure over THREE.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { vec4, float, abs, dot, normalize, mix, pow, normalViewGeometry, positionView } from 'three/tsl';
import { addPatch } from './gpu/patch.js';
import { chamferBoxGeometry } from './kettle/kit.js';

const TAU = Math.PI * 2, H = Math.PI / 2;

/* ----------------------------------------------------------------- materials */

/**
 * Glass is clear where it is looked straight through and bright at its edges, where the eye runs along the wall: `clear` is how much shows head on,
 * `edge` how much at the rim of the shape.
 */
export function glassEdges(mat, { clear = 0.1, edge = 0.72 } = {}) {
  const c0 = clear.toFixed(3), e0 = edge.toFixed(3);
  mat.userData.glassEdges = [clear, edge];   // read by tools/blender-stills.mjs
  return addPatch(mat, {
    key: `lab-glass:${c0}:${e0}`, share: '',
    color: c => vec4(c.rgb, mix(float(clear), float(edge), pow(float(1).sub(abs(dot(normalize(normalViewGeometry), normalize(positionView)))), 2.6)))
  });
}

/** What a laboratory holds that no world's own surfaces cover. The caller owns them. */
export function labMaterials() {
  const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const clear = (color, opacity, extra = {}) => std(color, 0.06, 0, { transparent: true, opacity, depthWrite: false, ...extra });
  return {
    glass: glassEdges(clear(0xe4eeec, 0.2)), amber: glassEdges(clear(0x4a2208, 0.8), { clear: 0.74, edge: 0.95 }), bottleGreen: glassEdges(clear(0x24402c, 0.7), { clear: 0.62, edge: 0.92 }),
    water: clear(0xb9ccce, 0.32), pale: clear(0x6fb0cf, 0.6), blue: clear(0x176a9e, 0.86), deep: clear(0x0c3f78, 0.94), straw: clear(0xa9822c, 0.7), chlorine: clear(0xa3ad45, 0.34),
    china: std(0xc9c2b2, 0.26), bisque: std(0xb3a896, 0.78), paper: std(0xb9ab89, 0.94), sheet: std(0xc2bca9, 0.93), ink: std(0x2b241d, 0.9),
    cork: std(0x8a6340, 0.95), gum: std(0x6e2f22, 0.72), rubber: std(0x191817, 0.82), nickel: std(0xa6a7a5, 0.26, 0.92), brass: std(0x9d7a3a, 0.36, 0.9), iron: std(0x25231f, 0.62, 0.55),
    white: std(0xe6e2d8, 0.96), rust: std(0x7d3a22, 0.96), black: std(0x191817, 0.95), blueSalt: std(0x3b78ae, 0.7), yellow: std(0xc09a34, 0.95), green: std(0x557f58, 0.92)
  };
}

/* ----------------------------------------------------------------- shapes */

/** A profile with its inner corners turned to `r` (three short facets each), so what is blown or cast has no knife edge. */
export function soft(pts, r) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const la = Math.hypot(ax - bx, ay - by), lc = Math.hypot(cx - bx, cy - by), d = Math.min(r, la * 0.45, lc * 0.45);
    if (d < 1e-5) { out.push([bx, by]); continue; }
    const p = [bx + (ax - bx) / la * d, by + (ay - by) / la * d], q = [bx + (cx - bx) / lc * d, by + (cy - by) / lc * d];
    for (const t of [0, 0.5, 1]) { const u = 1 - t; out.push([u * u * p[0] + 2 * u * t * bx + t * t * q[0], u * u * p[1] + 2 * u * t * by + t * t * q[1]]); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const turned = (pts, seg = 20, from = 0, sweep = TAU) => {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), seg, from, sweep), uv = g.attributes.uv, n = pts.length;
  let along = 0; const at = pts.map((p, i) => (i ? (along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0)), wide = Math.max(...pts.map(p => p[0]));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sweep * wide, at[i % n]);
  return g;
};
const curve = pts => (pts.length < 3 ? new THREE.LineCurve3(new THREE.Vector3(...pts[0]), new THREE.Vector3(...pts[1])) : new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'));

/** The set of labware with a frame open. A second set used inside the first one's frame would not follow it: its parts would lie at the origin. */
let holder = null;
export function labware({ mats: M, emit, wood = M.timber, woodLay = { along: 'u', planks: 13, tile: 1.8, from: 0 }, detail = 1 }) {
  const seg = n => Math.max(8, Math.round(n * detail));
  let bag = null; const stack = [new THREE.Matrix4()];
  const top = () => stack[stack.length - 1];
  const flush = () => {
    for (const [mat, geos] of bag) {
      const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) for (const q of geos) q.dispose();
      g.computeBoundingSphere();
      emit(g, mat, !mat.transparent && g.boundingSphere.radius > 0.14);
    }
    bag = null;
  };
  /** Work in a frame of its own: at (x, y, z), turned `ry` (or fully, `rot`), `s` times the size. */
  const at = (x, y, z, o, fn) => {
    if (typeof o === 'function') { fn = o; o = {}; }
    if (holder && holder !== stack) throw new Error('labware: one set of labware is used inside the frame of another; place it with its own `at`');
    const outer = !bag; if (outer) { bag = new Map(); holder = stack; }
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, o.ry || 0, 0]))), new THREE.Vector3().setScalar(o.s || 1));
    stack.push(top().clone().multiply(m)); try { fn(); } finally { stack.pop(); if (outer) holder = null; }
    if (outer) flush();
  };
  const add = (mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    if (!mat) throw new Error('labware: a part has no material');
    if (!bag) return at(0, 0, 0, () => add(mat, geo, x, y, z, rx, ry, rz));
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (rx || ry || rz) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    geo.applyMatrix4(top().clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)));
    if (!bag.has(mat)) bag.set(mat, []); bag.get(mat).push(geo);
  };

  /* ---- the plain parts */
  const lathe = (mat, pts, x = 0, y = 0, z = 0, { n = 20, r = 0, rot = [0, 0, 0] } = {}) => add(mat, turned(r ? soft(pts, r) : pts, seg(n)), x, y, z, ...rot);
  const slab = (mat, w, h, d, x, y, z, c = 0.004, rot = [0, 0, 0]) => add(mat, chamferBoxGeometry(w, h, d, Math.min(c, Math.min(w, h, d) * 0.3), [x * 1.3 + z, y * 1.7 + x]), x, y, z, ...rot);
  const rod = (mat, a, b, r, n = 8, r1 = r) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), g = new THREE.CylinderGeometry(r1, r, l, n), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * r, uv.getY(i) * l);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
    add(mat, g, ...A.add(B).multiplyScalar(0.5).toArray());
  };
  const bent = (mat, pts, r, n = 8, steps = pts.length * 6) => add(mat, new THREE.TubeGeometry(curve(pts), Math.round(steps * detail), r, n, false));
  const ring = (mat, R, r, x, y, z, rot = [H, 0, 0], arc = TAU, n = 20) => add(mat, new THREE.TorusGeometry(R, r, 6, seg(n), arc), x, y, z, ...rot);
  const ball = (mat, r, x, y, z, sy = 1) => { const g = new THREE.SphereGeometry(r, 12, 8); g.scale(1, sy, 1); add(mat, g, x, y, z); };
  const screw = (mat, r, x, y, z, rot = [H, 0, 0]) => lathe(mat, [[0, r * 0.55], [r * 0.6, r * 0.5], [r, r * 0.12], [r, 0]].reverse(), x, y, z, { n: 8, rot });

  /**
   * One board, cut out of one plank of the scanned timber with its grain along its length (`grain` 'x', 'y' or 'z'), its edges eased. Wider than a
   * plank, it is boards side by side, as the picture has them.
   */
  let cut = 0;
  const board = (w, h, d, x, y, z, { grain = w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z', c = 0.004, rot = [0, 0, 0], mat = wood } = {}) => {
    const g = chamferBoxGeometry(w, h, d, Math.min(c, Math.min(w, h, d) * 0.3)), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, plank = woodLay.tile / woodLay.planks;
    cut++; const row = (cut * 5) % woodLay.planks, slip = (cut * 0.737) % 1 * woodLay.tile, a = 'xyz'.indexOf(grain), mid = (woodLay.from + row) * plank;
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))];
      // Across the grain: the wider of the two axes left in the face's plane; an end face shows a short length of grain.
      const f = n.indexOf(Math.max(...n)), across = [0, 1, 2].find(k => k !== a && k !== f) ?? (a + 1) % 3, span = [w, h, d][across];
      const v = p[across] * (span > plank * 0.82 && span < plank * 1.6 ? plank * 0.8 / span : 1) + mid, u = (f === a ? p[(a + 2) % 3] : p[a]) + slip;
      if (woodLay.along === 'u') U.setXY(i, u, v); else U.setXY(i, v, u);
    }
    add(mat, g, x, y, z, ...rot);
  };

  /* ---- joinery */
  /** A frame-and-panel door, its front at `z`: two stiles, two rails, a sunk panel with an eased edge, butt hinges on one side and a turned knob on the other. */
  const door = (w, h, x, y, z, { hinge = -1, knob = true, metal = M.brass, mat = wood } = {}) => {
    const s = Math.min(0.075, w * 0.18);
    for (const q of [-1, 1]) { board(s, h, 0.022, x + q * (w - s) / 2, y, z - 0.011, { grain: 'y', mat }); board(w - s * 2, q > 0 ? s : s * 1.3, 0.022, x, y + q * (h - (q > 0 ? s : s * 1.3)) / 2, z - 0.011, { grain: 'x', mat }); }
    board(w - s * 2 + 0.004, h - s * 2.2, 0.01, x, y + s * 0.15, z - 0.017, { grain: 'y', c: 0.003, mat });
    board(w - s * 3.1, h - s * 3.4, 0.012, x, y + s * 0.15, z - 0.011, { grain: 'y', c: 0.0045, mat });
    for (const q of [-1, 1]) rod(metal, [x + hinge * (w / 2 + 0.002), y + q * h * 0.33 - 0.03, z + 0.002], [x + hinge * (w / 2 + 0.002), y + q * h * 0.33 + 0.03, z + 0.002], 0.005, 6);
    if (knob) lathe(metal, [[0.013, 0], [0.013, 0.002], [0.006, 0.005], [0.006, 0.012], [0.014, 0.018], [0.015, 0.024], [0.01, 0.029], [0, 0.03]], x - hinge * (w / 2 - s * 0.5), y + h * 0.16, z, { n: 12, rot: [H, 0, 0] });
  };
  /** A drawer front at `z`: one board with a deep eased edge, a cupped pull screwed on under a card in its brass holder. */
  const drawer = (w, h, x, y, z, { metal = M.brass, card = true, mat = wood } = {}) => {
    board(w, h, 0.02, x, y, z - 0.01, { grain: 'x', c: 0.006, mat });
    const g = new THREE.SphereGeometry(1, seg(12), 6, 0, Math.PI, 0, H); g.scale(Math.min(0.042, w * 0.2), 0.02, 0.02); add(metal, g, x, y - h * 0.16, z);
    slab(metal, Math.min(0.094, w * 0.44), 0.004, 0.003, x, y - h * 0.16 + 0.018, z + 0.0015, 0.001);
    if (card && h > 0.11) { slab(M.paper, 0.05, 0.02, 0.001, x, y + h * 0.24, z + 0.001, 0); for (const q of [-1, 1]) { slab(metal, 0.056, 0.0035, 0.004, x, y + h * 0.24 + q * 0.0115, z + 0.002, 0.001); slab(metal, 0.0035, 0.026, 0.004, x + q * 0.0268, y + h * 0.24, z + 0.002, 0.001); } slab(M.ink, 0.028, 0.0018, 0.0006, x - 0.004, y + h * 0.24, z + 0.0018, 0); }
  };
  /**
   * A run of laboratory cupboards from x0 to x1, back at `zb`, `d` deep: a plinth set back, a carcass, a drawer over a door in every bay with the
   * frame showing between them (`hollow`: that much left open under the top, for a sink), and a top of `stone` with its front edge eased and standing proud.
   */
  const cupboards = (x0, x1, zb, { d = 0.62, h = 0.93, bays = Math.round((x1 - x0) / 0.62), stone, plinth = M.iron, metal = M.brass, over = 0.03, open = [], hollow = 0 } = {}) => {
    const L = x1 - x0, xc = (x0 + x1) / 2, zf = zb + d, T = 0.04, step = L / bays;
    slab(plinth, L - 0.06, 0.09, d - 0.07, xc, 0.045, zb + (d - 0.07) / 2, 0.003);
    board(L, h - T - 0.09 - hollow, d - 0.03, xc, 0.09 + (h - T - 0.09 - hollow) / 2, zb + (d - 0.03) / 2, { grain: 'y' }); if (hollow) for (const q of [-1, 1]) board(0.02, hollow, d - 0.03, xc + q * (L / 2 - 0.01), h - T - hollow / 2, zb + (d - 0.03) / 2, { grain: 'z' });
    board(L, 0.045, 0.02, xc, h - T - 0.0225, zf - 0.02, { grain: 'x' }); board(L, 0.03, 0.02, xc, h - T - 0.215, zf - 0.02, { grain: 'x' }); board(L, 0.035, 0.02, xc, 0.1075, zf - 0.02, { grain: 'x' });
    for (let i = 0; i <= bays; i++) board(0.036, h - T - 0.09, 0.022, Math.min(x1 - 0.018, Math.max(x0 + 0.018, x0 + i * step)), 0.09 + (h - T - 0.09) / 2, zf - 0.019, { grain: 'y' });
    for (let i = 0; i < bays; i++) {
      const x = x0 + (i + 0.5) * step, w = step - 0.046;
      if (open.includes(i)) continue;
      drawer(w, 0.148, x, h - T - 0.1225, zf + 0.006, { metal });
      door(w, h - T - 0.36, x, 0.128 + (h - T - 0.36) / 2, zf + 0.008, { hinge: i % 2 ? 1 : -1, metal });
    }
    if (stone) slab(stone, L + over * 2, T, d + 0.045, xc, h - T / 2, zb + (d + 0.045) / 2, 0.009);
  };
  /** A shelf on two cast brackets, a lip along its front; its back edge at `zb`, its top at `y`. */
  const shelf = (x0, x1, y, zb, d = 0.22, { iron = M.iron } = {}) => {
    board(x1 - x0, 0.026, d, (x0 + x1) / 2, y - 0.013, zb + d / 2, { grain: 'x' }); board(x1 - x0, 0.03, 0.012, (x0 + x1) / 2, y + 0.002, zb + d + 0.006, { grain: 'x', c: 0.003 });
    const n = Math.max(2, Math.round((x1 - x0) / 0.9) + 1);
    for (let i = 0; i < n; i++) {
      const x = x0 + 0.12 + (x1 - x0 - 0.24) * i / (n - 1);
      slab(iron, 0.022, d * 0.95, 0.006, x, y - 0.026 - d * 0.475, zb + 0.004, 0.001); slab(iron, 0.022, 0.006, d * 0.9, x, y - 0.029, zb + d * 0.45, 0.001);
      bent(iron, [[x, y - 0.032, zb + d * 0.82], [x, y - 0.032 - d * 0.34, zb + d * 0.5], [x, y - 0.026 - d * 0.86, zb + 0.01]], 0.006, 5, 8); screw(iron, 0.007, x, y - 0.03 - d * 0.18, zb + 0.007); screw(iron, 0.007, x, y - 0.026 - d * 0.8, zb + 0.007);
    }
  };
  /** Glazed tiles set on a wall facing +z, as geometry: each its own tone, laid a hair out of true so the light breaks across them; some chipped off. */
  const tiles = (mat, x0, x1, y0, y1, z, { size = 0.15, missing = 0.012, seed = 1 } = {}) => {
    const nx = Math.round((x1 - x0) / size), ny = Math.max(1, Math.round((y1 - y0) / size)), sx = (x1 - x0) / nx, sy = (y1 - y0) / ny, pos = [], nor = [], uv = [], col = [], idx = [];
    let q = seed * 7919 % 2147483647; const rnd = () => ((q = q * 48271 % 2147483647) / 2147483647), g = 0.0016, e = 0.004, t = 0.007;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = rnd(), b = rnd(), k = rnd(); if (rnd() < missing) continue;
      const X = x0 + i * sx, Y = y0 + j * sy, tx = (a - 0.5) * 0.02, ty = (b - 0.5) * 0.02, tone = 0.74 + Math.pow(k, 0.5) * 0.26 - (j === 0 ? 0.14 : 0) - (b > 0.93 ? 0.16 : 0), warm = 1 - (a * 0.09);
      const quad = (P, n) => { const at0 = pos.length / 3; for (const [u, v, w] of P) { pos.push(X + u * sx, Y + v * sy, z + w); nor.push(...n); uv.push(X + u * sx, Y + v * sy); col.push(tone, tone * warm, tone * warm * 0.97); } idx.push(at0, at0 + 1, at0 + 2, at0, at0 + 2, at0 + 3); };
      const l = g / sx, bo = g / sy, le = (g + e) / sx, be = (g + e) / sy, nz = Math.sqrt(1 - tx * tx - ty * ty);
      quad([[le, be, t], [1 - le, be, t], [1 - le, 1 - be, t], [le, 1 - be, t]], [tx, ty, nz]);
      quad([[l, bo, 0.002], [1 - l, bo, 0.002], [1 - le, be, t], [le, be, t]], [0, -0.7, 0.7]); quad([[le, 1 - be, t], [1 - le, 1 - be, t], [1 - l, 1 - bo, 0.002], [l, 1 - bo, 0.002]], [0, 0.7, 0.7]);
      quad([[l, bo, 0.002], [le, be, t], [le, 1 - be, t], [l, 1 - bo, 0.002]], [-0.7, 0, 0.7]); quad([[1 - le, be, t], [1 - l, bo, 0.002], [1 - l, 1 - bo, 0.002], [1 - le, 1 - be, t]], [0.7, 0, 0.7]);
    }
    const geo = new THREE.BufferGeometry(); for (const [n, a, c] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, c)); geo.setIndex(idx); geo.applyMatrix4(top()); geo.computeBoundingSphere();
    emit(geo, mat, false);
  };

  /* ---- glass */
  const GLASS = { clear: M.glass, amber: M.amber, green: M.bottleGreen, white: M.china };
  /** A paper label pasted round the front of a jar of radius `r`: a ruled border and the writing on it. `ry` turns it. */
  const label = (r, y, h, { wide = 1.5, ry = 0 } = {}) => {
    const R = r + 0.0006, band = (mat, rr, hh, yy, w) => { const g = new THREE.CylinderGeometry(rr, rr, hh, 8, 1, true, ry - w / 2, w); add(mat, g, 0, yy, 0); };
    band(M.paper, R, h, y, wide); const n = Math.max(1, Math.round(h / 0.018));
    for (const q of [-1, 1]) band(M.ink, R + 0.0003, h * 0.025, y + q * h * 0.42, wide * 0.9);
    for (let i = 0; i < n; i++) band(M.ink, R + 0.0003, h * (i ? 0.045 : 0.14), y + h * (0.2 - i * 0.5 / n), wide * (0.72 - (i * 0.37) % 0.4));
  };
  /** What is in a round vessel: `pts` its inner outline from the middle of the foot, cut off level at `y`; `dome` heaps a powder up in the middle. */
  const fill = (mat, pts, y, { inset = 0.0025, n = 18, dome = 0 } = {}) => {
    const out = [[0, pts[0][1] + inset]]; let last = pts[0];
    for (const p of pts) { if (p[1] >= y) { const k = p[1] === last[1] ? 0 : (y - last[1]) / (p[1] - last[1]); out.push([Math.max(1e-3, last[0] + (p[0] - last[0]) * k - inset), y]); break; } out.push([Math.max(1e-3, p[0] - inset), p[1] + inset]); last = p; }
    if (out[out.length - 1][1] < y - 1e-6) out.push([Math.max(1e-3, last[0] - inset), y]);
    const r = out[out.length - 1][0]; if (dome) for (const [q, k] of [[0.7, 0.45], [0.35, 0.85]]) out.push([r * q, y + dome * k]);
    out.push([0, y + dome]); lathe(mat, out, 0, 0, 0, { n });
  };
  /** A stoppered reagent bottle `h` tall. `stop`: 'glass' (ground, with a flat grip), 'cork' or 'cap'. */
  const bottle = ({ h = 0.2, r = h * 0.21, kind = 'clear', full = 0.6, of = M.water, powder = false, stop = 'glass', tag = true, ry = 0, wideMouth = powder } = {}) => {
    const rn = wideMouth ? r * 0.62 : r * 0.36, y1 = h * (wideMouth ? 0.74 : 0.62), P = soft([[0, 0.004], [r * 0.82, 0.004], [r * 0.9, 0], [r, r * 0.1], [r, y1], [r * 0.86, y1 + r * 0.3], [rn, y1 + r * 0.62], [rn, h * 0.9], [rn * 1.28, h * 0.905], [rn * 1.28, h * 0.93], [rn * 0.86, h * 0.935]], r * 0.22);
    lathe(GLASS[kind], P, 0, 0, 0, { n: 18 });
    if (of && kind !== 'white' && full > 0) fill(of, [[r * 0.9, 0.006], [r, r * 0.12], [r, y1]], Math.max(0.012, y1 * full), { dome: powder ? r * 0.16 : 0, n: 14 });
    if (stop === 'glass') { lathe(kind === 'white' ? M.china : GLASS[kind], [[rn * 0.8, h * 0.86], [rn * 0.95, h * 0.935], [rn * 0.55, h * 0.945], [rn * 0.55, h * 0.95]], 0, 0, 0, { n: 12 }); const g = new THREE.SphereGeometry(rn * 1.15, 12, 8); g.scale(1, 0.62, 0.42); add(GLASS[kind], g, 0, h * 0.975, 0, 0, ry); } else if (stop === 'cork') lathe(M.cork, [[0, h * 0.88], [rn * 0.82, h * 0.88], [rn * 0.98, h * 0.985], [rn * 0.9, h], [0, h]], 0, 0, 0, { n: 12 }); else lathe(M.rubber, soft([[rn * 1.36, h * 0.895], [rn * 1.36, h * 0.985], [rn * 1.2, h], [0, h]], 0.002), 0, 0, 0, { n: 16 });
    if (tag) label(r, y1 * 0.56, Math.min(y1 * 0.56, r * 1.9), { ry });
  };
  /** Outlines of the open glass, `[radius, height]` in heights of the piece. */
  const OPEN = {
    beaker: [[0.36, 0.004], [0.4, 0], [0.43, 0.05], [0.43, 0.95], [0.455, 0.985], [0.46, 1]], conical: [[0.3, 0.004], [0.36, 0], [0.385, 0.05], [0.35, 0.2], [0.125, 0.76], [0.12, 0.95], [0.15, 0.98], [0.15, 1]],
    volumetric: [[0.17, 0.004], [0.2, 0], [0.265, 0.05], [0.3, 0.15], [0.285, 0.24], [0.21, 0.34], [0.1, 0.42], [0.058, 0.48], [0.054, 0.96], [0.072, 0.975], [0.072, 1]], round: [[0.001, 0], [0.2, 0.05], [0.32, 0.18], [0.36, 0.34], [0.32, 0.5], [0.2, 0.62], [0.1, 0.69], [0.085, 0.74], [0.085, 0.96], [0.11, 0.98], [0.11, 1]],
    filter: [[0.32, 0.004], [0.38, 0], [0.41, 0.05], [0.37, 0.2], [0.14, 0.76], [0.135, 0.94], [0.165, 0.965], [0.165, 1]]
  };
  /** A piece of open glass, `h` tall; `level` of `of` in it (0..1 of its height). A beaker has a spout, a filter flask its side arm. */
  const open = (shape, h, { of = null, level = 0, dome = 0, marks = shape === 'beaker' || shape === 'conical', stopper = false, n = 24 } = {}) => {
    const P = OPEN[shape].map(([r, y]) => [r * h, y * h]), g = turned(soft([[0, 0.004 * h], ...P], h * 0.05), seg(n));
    if (shape === 'beaker') { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = Math.max(0, 1 - Math.abs(a) / 0.42) * Math.max(0, (y / h - 0.86) / 0.14); if (k > 0) p.setXYZ(i, x + k * h * 0.075, y + k * h * 0.012, z); } g.computeVertexNormals(); }
    add(M.glass, g); const [rl, yl] = P[P.length - 1]; if (shape !== 'beaker') ring(M.glass, rl, Math.min(0.0025, h * 0.012), 0, yl, 0, [H, 0, 0], TAU, 18);
    if (of && level > 0) fill(of, P, h * level, { inset: Math.min(0.003, h * 0.012), n, dome });
    if (marks) for (let i = 1; i < 5; i++) { const y = h * (0.12 + i * 0.13), r = radius(P, y) + 0.0004; add(M.sheet, new THREE.CylinderGeometry(r, r + (shape === 'conical' ? h * 0.0016 : 0), h * 0.007, 5, 1, true, -0.18 - (i % 2 ? 0.1 : 0), 0.36), 0, y, 0); }
    if (shape === 'volumetric') ring(M.ink, 0.0555 * h, h * 0.0016, 0, h * 0.76, 0, [H, 0, 0], TAU, 18);
    if (shape === 'filter') { const y = h * 0.82; bent(M.glass, [[0.13 * h, y, 0], [0.22 * h, y + 0.02 * h, 0], [0.34 * h, y + 0.03 * h, 0]], 0.03 * h, 10, 6); for (const q of [0.27, 0.31]) ring(M.glass, 0.032 * h, 0.006 * h, q * h, y + 0.026 * h, 0, [0, H, 0], TAU, 12); }
    if (stopper) { const r = rl * 0.78; lathe(M.china, [[r * 0.7, h * 0.93], [r, h * 1.0], [r * 0.6, h * 1.01], [r * 0.6, h * 1.02], [r * 1.25, h * 1.03], [r * 1.25, h * 1.05], [0, h * 1.06]], 0, 0, 0, { n: 12 }); }
  };
  const radius = (P, y) => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return y1 === y0 ? r1 : r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return P[P.length - 1][0]; };
  /** Fine graduations round the front of a tube of radius `r` from y0 to y1: a long one every fifth. */
  const scale = (r, y0, y1, n, { mat = M.sheet, t = 0.0011, face = 0 } = {}) => { for (let i = 0; i <= n; i++) { const w = i % 5 ? 1.0 : 2.1; add(mat, new THREE.CylinderGeometry(r + 0.0004, r + 0.0004, t, 6, 1, true, face - 0.5, w), 0, y0 + (y1 - y0) * i / n, 0); } };
  /** A measuring cylinder on its hexagonal foot. */
  const cylinder = (h, { of = null, level = 0, r = h * 0.075, marks = 20 } = {}) => {
    lathe(M.glass, [[r * 2.05, 0], [r * 2.05, h * 0.018], [r * 1.5, h * 0.03], [r * 1.02, h * 0.05]], 0, 0, 0, { n: 6 / detail });
    lathe(M.glass, soft([[0, h * 0.05], [r, h * 0.05], [r, h * 0.97], [r * 1.2, h * 0.985], [r * 1.2, h]], r * 0.2), 0, 0, 0, { n: 20 }); ring(M.glass, r * 1.2, r * 0.05, 0, h, 0, [H, 0, 0], TAU, 20);
    if (of && level > 0) fill(of, [[r * 0.8, h * 0.053], [r, h * 0.06], [r, h]], h * (0.05 + 0.87 * level), { inset: r * 0.07 }); scale(r, h * 0.12, h * 0.9, marks, { t: h * 0.0028 });
  };
  /** A burette, its tip at y = 0: jet, stopcock with its key across, the graduated barrel, `level` of `of` standing in it. */
  const burette = (h = 0.72, { of = null, level = 0.7, r = h * 0.0105, marks = 50 } = {}) => {
    const b = h * 0.14; lathe(M.glass, soft([[r * 0.16, 0], [r * 0.3, h * 0.035], [r * 0.42, h * 0.07], [r * 0.42, b * 0.78], [r, b], [r, h * 0.985], [r * 1.25, h * 0.995], [r * 1.25, h]], r * 0.7), 0, 0, 0, { n: 14 });
    lathe(M.glass, soft([[r * 0.5, -r * 1.7], [r * 0.95, -r * 1.5], [r * 0.95, r * 1.5], [r * 0.5, r * 1.7]], r * 0.3), 0, h * 0.09, 0, { n: 12, rot: [0, 0, H] }); lathe(M.china, [[r * 0.6, 0], [r * 0.62, r * 2.6], [0, r * 2.7]], r * 1.6, h * 0.09, 0, { n: 10, rot: [0, 0, -H] }); { const g = new THREE.SphereGeometry(r * 1.7, 12, 8); g.scale(0.34, 1, 0.5); add(M.china, g, r * 4.6, h * 0.09, 0); } ring(M.gum, r * 0.66, r * 0.16, -r * 1.75, h * 0.09, 0, [0, H, 0], TAU, 10);
    if (of) fill(of, [[r * 0.4, b * 0.8], [r, b * 1.02], [r, h]], b + (h * 0.95 - b) * level, { inset: r * 0.14, n: 12 }); scale(r, b + h * 0.03, h * 0.95, marks, { t: h * 0.0011 });
  };
  /** A bulb pipette, tip at y = 0, one mark on its stem. */
  const pipette = (h = 0.36, { of = null, r = h * 0.045, level = 0 } = {}) => {
    const P = [[r * 0.12, 0], [r * 0.24, h * 0.05], [r * 0.26, h * 0.3], [r * 0.9, h * 0.35], [r, h * 0.38], [r, h * 0.54], [r * 0.9, h * 0.57], [r * 0.26, h * 0.62], [r * 0.26, h]]; lathe(M.glass, soft(P, r * 0.5), 0, 0, 0, { n: 14 }); ring(M.ink, r * 0.28, r * 0.05, 0, h * 0.8, 0, [H, 0, 0], TAU, 12); if (of && level > 0) fill(of, P, h * level, { inset: r * 0.07, n: 12 });
  };
  /** A test tube, foot down; and a rack of them, `n` long. */
  const tube = (h = 0.15, { of = null, level = 0, r = h * 0.055, powder = false } = {}) => { const P = [[0, 0], [r * 0.5, r * 0.13], [r * 0.87, r * 0.5], [r, r], [r, h * 0.985], [r * 1.18, h]]; lathe(M.glass, P, 0, 0, 0, { n: 14 }); if (of && level > 0) fill(of, P, h * level, { inset: r * 0.08, n: 12, dome: powder ? r * 0.3 : 0 }); };
  const tubeRack = (n, fills = [], { gap = 0.034, h = 0.15 } = {}) => { const w = n * gap + 0.02; board(w, 0.014, 0.06, 0, 0.007, 0); board(w, 0.012, 0.06, 0, 0.082, 0); for (const q of [-1, 1]) board(0.012, 0.09, 0.06, q * (w / 2 + 0.004), 0.045, 0, { grain: 'y' }); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap; ring(M.ink, 0.0105, 0.0012, x, 0.0885, 0, [H, 0, 0], TAU, 12); if (fills[i] !== null) at(x, 0.014, 0, () => tube(h, fills[i] || {})); } };
  /** A funnel, its stem's foot at y = 0; `paper` a folded filter in it, with `cake` in that. */
  const funnel = (r = 0.045, { paper = false, cake = null, long = r * 1.5 } = {}) => { const w = r * 0.13; lathe(M.glass, soft([[w * 0.7, 0], [w, long * 0.1], [w, long], [r, long + r * 0.95], [r * 1.04, long + r * 0.98]], r * 0.1), 0, 0, 0, { n: 22 }); ring(M.glass, r * 1.03, r * 0.025, 0, long + r * 0.98, 0, [H, 0, 0], TAU, 22); if (paper) lathe(M.sheet, [[0, long + w * 0.4], [r * 0.9, long + r * 0.87], [r * 0.88, long + r * 0.87], [w, long + w * 1.6]], 0, 0, 0, { n: 20 }); if (cake) lathe(cake, [[0, long + r * 0.05], [r * 0.55, long + r * 0.56], [r * 0.4, long + r * 0.53], [0, long + r * 0.44]], 0, 0, 0, { n: 18 }); };
  /** A pear-shaped wash bottle with its two bent tubes through the bung. */
  const washBottle = (h = 0.24) => { at(0, 0, 0, () => open('conical', h * 0.72, { of: M.water, level: 0.45, marks: false })); const y = h * 0.72; lathe(M.gum, [[h * 0.07, y - 0.012], [h * 0.085, y + 0.014], [0, y + 0.014]], 0, 0, 0, { n: 14 }); bent(M.glass, [[0.008, h * 0.08, 0], [0.008, y + 0.03, 0], [0.02, y + 0.062, 0], [0.07, y + 0.05, 0], [0.105, y + 0.012, 0]], 0.003, 8, 24); bent(M.glass, [[-0.008, y - 0.03, 0], [-0.008, y + 0.02, 0], [-0.025, y + 0.04, 0], [-0.07, y + 0.062, 0]], 0.003, 8, 18); };
  /** A glazed crucible, base at 0, with or without its lid; an evaporating basin; a mortar and its pestle. */
  const crucible = (h = 0.045, { of = null, level = 0.6, lid = false, dome = h * 0.12 } = {}) => { const P = [[h * 0.34, 0], [h * 0.36, h * 0.05], [h * 0.56, h * 0.55], [h * 0.64, h], [h * 0.665, h * 1.01], [h * 0.64, h * 1.02]]; lathe(M.china, soft([[0, h * 0.02], ...P, [h * 0.6, h * 0.98], [h * 0.52, h * 0.55], [h * 0.3, h * 0.08], [0, h * 0.08]], h * 0.06), 0, 0, 0, { n: 26 }); if (of) fill(of, [[h * 0.3, h * 0.08], [h * 0.52, h * 0.55], [h * 0.6, h * 0.98]], h * (0.1 + 0.82 * level), { inset: 0, n: 22, dome }); if (lid) { lathe(M.china, soft([[h * 0.6, h * 1.02], [h * 0.72, h * 1.03], [h * 0.7, h * 1.07], [h * 0.3, h * 1.14], [0, h * 1.15]], h * 0.04), 0, 0, 0, { n: 24 }); ring(M.china, h * 0.11, h * 0.035, 0, h * 1.2, 0, [0, 0, 0], TAU, 14); } };
  const basin = (r = 0.05, { of = null, level = 0.5 } = {}) => { const P = [[r * 0.35, 0], [r * 0.7, r * 0.18], [r * 0.95, r * 0.45], [r, r * 0.52]]; lathe(M.china, soft([[0, 0], ...P, [r * 0.95, r * 0.5], [r * 0.66, r * 0.23], [0, r * 0.08]], r * 0.06), 0, 0, 0, { n: 26 }); if (of) fill(of, [[r * 0.3, r * 0.1], [r * 0.66, r * 0.23], [r * 0.94, r * 0.5]], r * (0.1 + 0.4 * level), { inset: 0, n: 24, dome: r * 0.08 }); };
  const mortar = (r = 0.055, of = null) => { lathe(M.bisque, soft([[0, 0.002], [r * 0.6, 0], [r * 0.66, r * 0.14], [r * 0.6, r * 0.24], [r * 0.98, r * 0.85], [r * 1.02, r], [r * 0.88, r * 1.02], [r * 0.7, r * 0.5], [0, r * 0.32]], r * 0.07), 0, 0, 0, { n: 28 }); if (of) lathe(of, [[r * 0.66, r * 0.46], [r * 0.3, r * 0.52], [0, r * 0.54]], 0, 0, 0, { n: 20 }); at(r * 0.1, r * 0.55, 0, { rot: [0, 0.4, -0.95] }, () => lathe(M.bisque, soft([[0, 0], [r * 0.18, r * 0.04], [r * 0.22, r * 0.2], [r * 0.11, r * 0.5], [r * 0.1, r * 1.3], [r * 0.14, r * 1.7], [0, r * 1.78]], r * 0.05), 0, 0, 0, { n: 14 })); };

  /* ---- metal */
  /** A Bunsen burner: a cast foot, the gas inlet with its barbs, the air collar with its hole, the barrel and its lip. `hose` is a list of points from the inlet's end on, in the burner's own frame. */
  const bunsen = ({ h = 0.15, hose = null, foot = M.iron, barrel = M.brass, flame = null } = {}) => {
    lathe(foot, soft([[0, 0.002], [0.042, 0], [0.044, 0.005], [0.041, 0.009], [0.016, 0.017], [0.0125, 0.027], [0, 0.027]], 0.003), 0, 0, 0, { n: 22 });
    lathe(barrel, [[0.0105, 0.026], [0.0105, 0.034], [0.0125, 0.036], [0.0125, 0.066], [0.0105, 0.068], [0.0078, 0.07], [0.0078, h - 0.014], [0.0098, h - 0.008], [0.0098, h], [0.0068, h], [0.0062, h - 0.02]], 0, 0, 0, { n: 16 });
    ball(M.ink, 0.0052, 0, 0.051, 0.0092); for (const y of [0.0385, 0.0635]) ring(barrel, 0.0127, 0.0009, 0, y, 0, [H, 0, 0], TAU, 16);
    rod(barrel, [0, 0.03, -0.008], [0, 0.03, -0.052], 0.0042); for (const z of [0.032, 0.04, 0.048]) rod(barrel, [0, 0.03, -z], [0, 0.03, -z - 0.004], 0.0052, 10, 0.0038);
    if (hose) bent(M.gum, [[0, 0.03, -0.034], [0, 0.03, -0.06], ...hose], 0.0068, 8, hose.length * 9);
    if (flame) { lathe(flame, [[0.006, 0], [0.0095, 0.02], [0.008, 0.045], [0.003, 0.075], [0, 0.085]], 0, h, 0, { n: 12 }); }
  };
  /** A retort stand: a cast plate on pads, its rod at the back. A boss and a clamp ride the rod. */
  const stand = (h = 0.6, { w = 0.13, d = 0.2 } = {}) => { slab(M.iron, w, 0.012, d, 0, 0.011, 0.045, 0.003); slab(M.iron, w * 0.8, 0.005, d * 0.82, 0, 0.0185, 0.045, 0.002); for (const a of [-1, 1]) for (const b of [-1, 1]) slab(M.rubber, 0.018, 0.006, 0.018, a * w * 0.4, 0.003, 0.045 + b * d * 0.42, 0.001); rod(M.nickel, [0, 0.012, 0], [0, h, 0], 0.0055, 12); lathe(M.iron, [[0.012, 0.018], [0.012, 0.028], [0.0065, 0.034]], 0, 0, 0, { n: 12 }); ball(M.nickel, 0.0056, 0, h, 0, 0.5); };
  /** The clamp at height `y`, reaching `z` out from the rod to close on something of radius `r`. */
  const clamp = (y, z, r) => { slab(M.iron, 0.024, 0.03, 0.026, 0, y, 0.001, 0.003); rod(M.iron, [0.012, y + 0.004, 0], [0.03, y + 0.004, 0], 0.003, 6); { const g = new THREE.SphereGeometry(0.009, 8, 6); g.scale(0.35, 1, 1); add(M.iron, g, 0.033, y + 0.004, 0); } const z1 = z - r - 0.022; rod(M.nickel, [0, y, 0.012], [0, y, z1], 0.0045, 8); slab(M.iron, 0.02, 0.016, 0.018, 0, y, z1, 0.003); for (const s of [-1, 1]) { bent(M.iron, [[s * 0.007, y, z1 + 0.006], [s * (r + 0.009), y, z - r * 0.6], [s * (r + 0.007), y, z], [s * (r * 0.5 + 0.002), y, z + r + 0.005]], 0.0036, 6, 10); bent(M.gum, [[s * (r + 0.0045), y, z - r * 0.35], [s * (r + 0.0045), y, z + r * 0.4]], 0.0034, 6, 4); } rod(M.nickel, [-r - 0.02, y, z1 + 0.012], [r + 0.02, y, z1 + 0.012], 0.0022, 6); };
  /** An iron ring at `y`, `z` out from the rod. */
  const ringArm = (y, z, r) => { slab(M.iron, 0.022, 0.026, 0.024, 0, y, 0.001, 0.003); rod(M.iron, [0.011, y, 0], [0.03, y, 0], 0.003, 6); rod(M.iron, [0, y, 0.01], [0, y, z - r], 0.0042, 8); ring(M.iron, r, 0.0042, 0, y, z, [H, 0, 0], TAU, 24); };
  /** A tripod with a gauze on it, a pale round of asbestos in its middle. */
  const tripod = (h = 0.17, r = 0.065, { gauze = true } = {}) => { ring(M.iron, r, 0.0042, 0, h - 0.004, 0, [H, 0, 0], TAU, 24); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; bent(M.iron, [[Math.sin(a) * r, h - 0.005, Math.cos(a) * r], [Math.sin(a) * r * 1.13, h * 0.4, Math.cos(a) * r * 1.13], [Math.sin(a) * r * 1.3, 0.002, Math.cos(a) * r * 1.3]], 0.0038, 6, 6); } if (gauze) { slab(M.iron, r * 2.1, 0.0016, r * 2.1, 0, h + 0.001, 0, 0.0004); lathe(M.bisque, [[r * 0.72, 0], [r * 0.68, 0.0012], [0, 0.0014]], 0, h + 0.0018, 0, { n: 22 }); } };
  /** Bench gas taps: a turned column with two nozzles, their levers across or along. */
  const gasTap = ({ metal = M.brass, open: on = false } = {}) => { lathe(metal, soft([[0, 0], [0.032, 0], [0.032, 0.006], [0.014, 0.014], [0.0115, 0.05], [0.016, 0.058], [0.016, 0.092], [0.008, 0.102], [0, 0.104]], 0.003), 0, 0, 0, { n: 18 }); for (const s of [-1, 1]) { rod(metal, [s * 0.014, 0.075, 0], [s * 0.04, 0.075, 0], 0.0075, 10); rod(metal, [s * 0.04, 0.075, 0], [s * 0.075, 0.062, 0], 0.005, 8, 0.0036); for (const q of [0.05, 0.059, 0.068]) rod(metal, [s * q, 0.0713 - (q - 0.05) * 0.37, 0], [s * (q + 0.005), 0.0695 - (q - 0.05) * 0.37, 0], 0.0062, 8, 0.0042); slab(metal, on && s > 0 ? 0.04 : 0.007, 0.005, on && s > 0 ? 0.007 : 0.04, s * 0.03, 0.088, 0, 0.0015); ball(metal, 0.0055, s * 0.03, 0.084, 0); } };
  /** A swan-necked water tap standing `h` over the bench, reaching out along +z, a serrated nozzle under its end and a cross head. */
  const swanTap = (h = 0.34, { metal = M.brass, reach = 0.17 } = {}) => { lathe(metal, soft([[0, 0], [0.034, 0], [0.034, 0.008], [0.015, 0.018], [0.015, 0.075], [0.019, 0.08], [0.019, 0.1], [0.011, 0.112]], 0.003), 0, 0, 0, { n: 18 }); bent(metal, [[0, 0.1, 0], [0, h * 0.72, 0], [0, h * 0.95, reach * 0.2], [0, h, reach * 0.55], [0, h * 0.93, reach * 0.93], [0, h * 0.72, reach]], 0.0095, 10, 30); lathe(metal, [[0.0045, -0.04], [0.006, -0.036], [0.005, -0.03], [0.0075, -0.026], [0.006, -0.02], [0.009, -0.014], [0.013, -0.002], [0.013, 0.012], [0.0095, 0.016]], 0, h * 0.72, reach, { n: 14 }); rod(metal, [0.012, 0.06, 0], [0.046, 0.06, 0], 0.008, 10); for (const a of [0, H]) at(0.052, 0.06, 0, { rot: [a + 0.35, 0, 0] }, () => { rod(metal, [0, -0.028, 0], [0, 0.028, 0], 0.0042, 8); for (const s of [-1, 1]) ball(metal, 0.0062, 0, s * 0.029, 0); }); };
  /** A stoneware sink let down through the bench: its rim at y = 0, `w` by `d`, `h` deep, grating and all. */
  const sink = (w = 0.5, d = 0.38, h = 0.2, mat = M.china) => { const t = 0.026; for (const s of [-1, 1]) { slab(mat, w, h, t, 0, 0.012 - h / 2, s * (d - t) / 2, 0.008); slab(mat, t, h, d - t * 1.6, s * (w - t) / 2, 0.012 - h / 2, 0, 0.008); } slab(mat, w - t, t, d - t, 0, 0.012 - h + t / 2, 0, 0.004); lathe(M.brass, soft([[0.03, 0], [0.03, 0.004], [0.022, 0.005], [0.018, 0.002], [0, 0.002]], 0.001), 0, 0.012 - h + t, 0, { n: 18 }); };
  /** A gas cylinder standing on its foot ring: a forged shoulder, the neck ring, the valve and, `reg`, a regulator with its two gauges. */
  const gasCylinder = (paint, { h = 1.25, r = 0.105, reg = false, cap = !reg, band = null } = {}) => {
    lathe(paint, soft([[r * 0.97, 0], [r, 0.012], [r, h * 0.84], [r * 0.93, h * 0.9], [r * 0.62, h * 0.965], [r * 0.34, h * 0.985], [r * 0.34, h]], r * 0.3), 0, 0, 0, { n: 26 }); ring(M.iron, r * 0.985, 0.008, 0, 0.008, 0, [H, 0, 0], TAU, 24); if (band) lathe(band, [[r + 0.0015, h * 0.79], [r + 0.0015, h * 0.835]], 0, 0, 0, { n: 26 }); label(r, h * 0.62, 0.11, { wide: 1.1 });
    if (cap) { lathe(M.iron, soft([[r * 0.42, h * 0.975], [r * 0.46, h], [r * 0.46, h + 0.11], [r * 0.3, h + 0.145], [0, h + 0.15]], 0.02), 0, 0, 0, { n: 18 }); for (const s of [-1, 1]) ball(M.ink, 0.012, s * r * 0.43, h + 0.07, 0); return; }
    lathe(M.brass, soft([[r * 0.3, h - 0.004], [r * 0.3, h + 0.016], [0.014, h + 0.02], [0.014, h + 0.062], [0.01, h + 0.066], [0.01, h + 0.08]], 0.003), 0, 0, 0, { n: 16 }); ring(M.iron, 0.03, 0.0045, 0, h + 0.09, 0, [H, 0, 0], TAU, 18); for (const a of [0, H]) rod(M.iron, [Math.cos(a) * -0.03, h + 0.09, Math.sin(a) * -0.03], [Math.cos(a) * 0.03, h + 0.09, Math.sin(a) * 0.03], 0.0035, 6);
    rod(M.brass, [0.012, h + 0.042, 0], [0.045, h + 0.042, 0], 0.0095, 6);
    if (reg) { lathe(M.brass, soft([[0, -0.03], [0.034, -0.026], [0.036, -0.012], [0.036, 0.012], [0.026, 0.02], [0.012, 0.03], [0.012, 0.045], [0, 0.046]], 0.004), 0.075, h + 0.042, 0, { n: 20, rot: [H, 0, 0] }); for (const s of [-1, 1]) at(0.075 + s * 0.036, h + 0.105, 0.008, () => { rod(M.brass, [-s * 0.02, -0.04, -0.008], [0, -0.024, 0], 0.005, 8); dial(0.028); }); rod(M.brass, [0.075, h + 0.01, 0], [0.075, h - 0.045, 0], 0.006, 10, 0.0042); }
  };
  /** A dial, its face to +z: a turned bezel, a white card with its divisions, a needle, a glass. */
  const dial = (r, { needle = -0.6, metal = M.brass } = {}) => { lathe(metal, soft([[0, -r * 0.4], [r * 0.9, -r * 0.4], [r, -r * 0.25], [r, r * 0.12], [r * 0.9, r * 0.18], [r * 0.86, r * 0.02]], r * 0.05), 0, 0, 0, { n: 24, rot: [H, 0, 0] }); lathe(M.sheet, [[r * 0.88, 0], [0, 0.0002]], 0, 0, 0, { n: 24, rot: [H, 0, 0] }); for (let i = 0; i <= 10; i++) { const a = -2.2 + i * 0.44, l = i % 5 ? 0.1 : 0.17; slab(M.ink, r * 0.028, r * l, 0.0006, Math.sin(a) * r * (0.8 - l / 2), Math.cos(a) * r * (0.8 - l / 2), 0.0008, 0, [0, 0, -a]); } slab(M.ink, r * 0.035, r * 0.78, 0.0008, Math.sin(needle) * r * 0.26, Math.cos(needle) * r * 0.26, 0.0022, 0, [0, 0, -needle]); lathe(metal, [[r * 0.09, 0], [0, 0.002]], 0, 0, 0.002, { n: 10, rot: [H, 0, 0] }); };
  /** A U-tube hung by its bend, `h` tall: packed with `of`, corked both ends, glass wool over the grains, side arms ready for a hose. */
  const uTube = (h = 0.17, { of = M.white, r = 0.0125, gap = 0.035, level = 0.62 } = {}) => {
    const y0 = gap + r, line = y => { const p = [[-gap, y, 0]]; if (y > y0) p.push([-gap, (y + y0) / 2, 0]); for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 + i / 8); p.push([Math.cos(a) * gap, y0 + Math.sin(a) * gap, 0]); } if (y > y0) p.push([gap, (y + y0) / 2, 0]); p.push([gap, y, 0]); return p; };
    bent(M.glass, line(h), r, 14, 40); bent(of, line(y0 + (h - y0) * level), r * 0.86, 10, 34);
    for (const s of [-1, 1]) { ring(M.glass, r * 1.04, r * 0.12, s * gap, h, 0, [H, 0, 0], TAU, 14); lathe(M.sheet, [[r * 0.84, 0], [r * 0.7, 0.007], [0, 0.009]], s * gap, y0 + (h - y0) * level, 0, { n: 10 }); lathe(M.cork, [[r * 0.8, h - 0.014], [r * 1.04, h + 0.009], [0, h + 0.01]], s * gap, 0, 0, { n: 12 }); rod(M.glass, [s * (gap + r * 0.9), h * 0.82, 0], [s * (gap + 0.034), h * 0.82, 0], 0.0036, 8); ring(M.glass, 0.004, 0.0011, s * (gap + 0.03), h * 0.82, 0, [0, H, 0], TAU, 10); }
  };
  /** Crucible tongs lying open on the bench. */
  const tongs = () => { for (const s of [-1, 1]) { bent(M.iron, [[-0.11, 0.004, s * 0.014], [-0.03, 0.004, s * 0.009], [0.0, 0.0045, 0], [0.05, 0.004, -s * 0.011], [0.09, 0.004, -s * 0.004], [0.104, 0.006, -s * 0.001]], 0.0032, 6, 22); ring(M.iron, 0.0125, 0.003, -0.122, 0.004, s * 0.017, [H, 0, 0], TAU, 14); } ball(M.iron, 0.006, 0, 0.007, 0, 0.5); };
  /** A notebook lying open, writing on both leaves, a pencil across it; loose sheets under it. */
  const notebook = () => { for (const s of [-1, 1]) { slab(M.ink, 0.15, 0.004, 0.2, s * 0.075, 0.002, 0, 0.001); const g = new THREE.PlaneGeometry(0.143, 0.19, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.min(1, Math.max(0, (p.getX(i) + 0.0715) / 0.143)); p.setZ(i, 0.0055 + 0.009 * Math.sin(Math.PI * Math.pow(s > 0 ? u : 1 - u, 0.6)) * (1 - 0.35 * (s > 0 ? u : 1 - u))); } g.computeVertexNormals(); add(M.sheet, g, s * 0.0725, 0.001, 0, -H, 0, 0); for (let i = 0; i < 9; i++) slab(M.ink, 0.06 + (i * 37 % 40) / 1000, 0.0005, 0.0016, s * 0.083 - (i % 3) * 0.006, 0.0125, -0.075 + i * 0.0165, 0); } at(0.06, 0.017, 0.03, { ry: 0.7 }, () => { rod(M.yellow, [-0.06, 0, 0], [0.055, 0, 0], 0.0036, 6); rod(M.paper, [0.055, 0, 0], [0.068, 0, 0], 0.0036, 6, 0.0008); }); };
  const papers = (n = 3) => { for (let i = 0; i < n; i++) { at((i * 0.013) % 0.02, 0.0008 + i * 0.0011, (i * 0.007) % 0.015, { ry: (i * 0.61) % 0.34 - 0.15 }, () => { slab(i % 2 ? M.paper : M.sheet, 0.2, 0.0009, 0.27, 0, 0, 0, 0); if (i === n - 1) for (let j = 0; j < 11; j++) slab(M.ink, 0.1 + (j * 53 % 50) / 1000, 0.0004, 0.0018, -0.02 + (j % 4) * 0.004, 0.0007, -0.1 + j * 0.018, 0); }); } };
  const cloth = (mat = M.sheet, w = 0.2) => { const g = new THREE.PlaneGeometry(w, w * 0.8, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / w; p.setXYZ(i, p.getX(i) * (1 - 0.14 * Math.sin(y * 9)), p.getY(i) * (1 + 0.1 * Math.sin(x * 8 + 1)), 0.004 + 0.014 * Math.abs(Math.sin(x * 11 + y * 6) * Math.cos(y * 13 - x * 3)) * (1 - 1.4 * Math.max(Math.abs(x), Math.abs(y)))); } g.computeVertexNormals(); add(mat, g, 0, 0, 0, -H, 0, 0); };

  /** What has been spilt and dried on a level surface: a ragged patch and the drops that flew off it, `r` across, lying at y = 0. */
  const spill = (mat, r, seed = 1, { drops = 7, long = 1 } = {}) => {
    let q = (seed * 9301 + 49297) % 233280; const rnd = () => ((q = (q * 9301 + 49297) % 233280) / 233280);
    const patch = (x, z, R, n) => { const pos = [x, 0, z], idx = [], nor = [0, 1, 0], uv = [x, z], a0 = rnd() * 6, w = [0.22, 0.13, 0.08].map(v => v * (0.6 + rnd())); for (let i = 0; i < n; i++) { const a = i / n * TAU, k = R * (1 + w[0] * Math.sin(a * 2 + a0) + w[1] * Math.sin(a * 5 + a0 * 3) + w[2] * Math.sin(a * 11 + a0 * 7)); pos.push(x + Math.cos(a) * k * long, 0, z + Math.sin(a) * k); nor.push(0, 1, 0); uv.push(x + Math.cos(a) * k, z + Math.sin(a) * k); idx.push(0, 1 + (i + 1) % n, 1 + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); add(mat, g); };
    patch(0, 0, r, 44); for (let i = 0; i < drops; i++) { const a = rnd() * TAU, d = r * (1.15 + rnd() * 0.9); patch(Math.cos(a) * d * long, Math.sin(a) * d, r * (0.04 + rnd() * 0.12), 10); }
  };
  /** A cloth thrown over a rail along x at y = 0, `w` wide, hanging `a` down the front and `b` down the back in folds. Its material is drawn on both sides. */
  const hung = (mat, w, a, b, seed = 1) => { const N = 22, R = 16, g = new THREE.PlaneGeometry(1, 1, N, R), p = g.attributes.position, L = a + b; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, s = (p.getY(i) + 0.5) * L - b, front = s > 0, y = -Math.max(0, Math.abs(s) - 0.03), k = Math.min(1, -y / 0.35), f = Math.sin(u * 17 + seed * 2.1) * 0.6 + Math.sin(u * 31 + seed * 5 + y * 3) * 0.3; p.setXYZ(i, (u - 0.5) * w * (1 - 0.05 * k * Math.sin(y * 5 + seed)), y + (Math.abs(s) < 0.03 ? 0.016 * Math.cos(s / 0.03 * H) : 0) + (Math.abs(s) > (front ? a : b) - 0.01 ? 0.02 * Math.sin(u * 6 + seed) : 0), (front ? 1 : -1) * (0.016 * Math.min(1, Math.abs(s) / 0.03) + 0.022 * k * (f + 0.9))); } g.computeVertexNormals(); add(mat, g); };

  /**
   * An analytical balance in its glazed case, `w` wide, its front to +z: a plinth with a drawer on three brass levelling feet, a fluted column, a
   * pierced beam on its knife edge, a hanger and a pan at each end, the pointer down to an ivory scale; the sash stands a hand's breadth open.
   * `tilt` leans the beam; `left` and `right` are called at the pans.
   */
  const balance = ({ w = 0.44, tilt = 0, left = null, right = null, sash = 0.09 } = {}) => {
    const d = w * 0.55, h = w * 1.02, b = 0.074, f = 0.016;
    for (const [x, z] of [[-w * 0.42, d * 0.38], [w * 0.42, d * 0.38], [0, -d * 0.4]]) { lathe(M.brass, soft([[0, 0], [0.019, 0], [0.019, 0.005], [0.006, 0.009], [0.006, 0.02], [0.016, 0.021], [0.016, 0.028], [0, 0.028]], 0.0015), x, 0, z, { n: 16 }); }
    board(w + 0.03, 0.014, d + 0.03, 0, 0.034, 0, { grain: 'x' }); board(w, b - 0.048, d, 0, 0.041 + (b - 0.048) / 2, 0, { grain: 'x' }); board(w + 0.02, 0.012, d + 0.02, 0, b + 0.001, 0, { grain: 'x', c: 0.005 }); slab(M.china, w - f * 2.4, 0.004, d - f * 2.4, 0, b + 0.009, 0, 0.001); lathe(M.brass, [[0.005, 0], [0.005, 0.006], [0.008, 0.011], [0, 0.015]], 0, 0.054, d / 2, { n: 10, rot: [H, 0, 0] });
    for (const a of [-1, 1]) for (const c of [-1, 1]) board(f, h, f, a * (w - f) / 2, b + h / 2, c * (d - f) / 2, { grain: 'y', c: 0.002 });
    for (const y of [b + 0.014, b + h - 0.008]) { for (const c of [-1, 1]) if (c < 0 || y > b + 0.1) board(w - f * 2, f, f, 0, y, c * (d - f) / 2, { grain: 'x', c: 0.002 }); for (const a of [-1, 1]) board(f, f, d - f * 2, a * (w - f) / 2, y, 0, { grain: 'z', c: 0.002 }); }
    board(w + 0.024, 0.012, d + 0.024, 0, b + h + 0.006, 0, { grain: 'x', c: 0.005 });
    for (const a of [-1, 1]) slab(M.glass, 0.002, h - f, d - f, a * (w - f) / 2, b + h / 2, 0, 0); slab(M.glass, w - f, h - f, 0.002, 0, b + h / 2, -(d - f) / 2, 0);
    { const z = d / 2 - f * 0.2, y = b + 0.012 + sash; board(w - f * 2.1, 0.016, 0.009, 0, y + 0.008, z, { grain: 'x', c: 0.002 }); slab(M.glass, w - f * 2, h - sash - 0.04, 0.002, 0, y + 0.012 + (h - sash - 0.04) / 2, z, 0); for (const a of [-1, 1]) lathe(M.brass, [[0.003, 0], [0.003, 0.004], [0.006, 0.008], [0, 0.011]], a * w * 0.22, y + 0.008, z + 0.0045, { n: 10, rot: [H, 0, 0] }); }
    const yb = b + h * 0.8, R = w * 0.33, y0 = b + 0.011;
    lathe(M.brass, soft([[0.028, 0], [0.028, 0.006], [0.013, 0.014], [0.0085, 0.026], [0.0072, 0.06], [0.0066, h * 0.55], [0.0105, h * 0.565], [0.0105, h * 0.585], [0.0066, h * 0.6], [0.0066, h * 0.8 - 0.024], [0.011, h * 0.8 - 0.018], [0.011, h * 0.8 - 0.013]], 0.002), 0, y0, 0, { n: 18 }); slab(M.nickel, 0.022, 0.004, 0.022, 0, yb - 0.004, 0, 0.001);
    at(0, yb, 0.0, { rot: [0, 0, tilt] }, () => { for (const s of [-1, 1]) { rod(M.brass, [0, 0.021, 0], [s * R, 0.002, 0], 0.0026, 6, 0.002); rod(M.brass, [0, -0.007, 0], [s * R, 0.0, 0], 0.0026, 6, 0.002); for (const [q, t] of [[0.2, 1], [0.4, 1], [0.62, 1]]) rod(M.brass, [s * R * q, -0.007 * (1 - q), 0], [s * R * (q + 0.1), 0.021 * (1 - q - 0.1) + 0.002, 0], 0.0015, 5); slab(M.nickel, 0.004, 0.011, 0.014, s * R, 0.004, 0, 0.001); lathe(M.brass, [[0.0045, 0], [0.0045, 0.006], [0, 0.007]], s * (R + 0.004), 0.002, 0, { n: 10, rot: [0, 0, -s * H] }); } slab(M.nickel, 0.005, 0.03, 0.016, 0, 0.004, 0, 0.001); lathe(M.brass, [[0.0025, 0.02], [0.0025, 0.034], [0.006, 0.036], [0.006, 0.042], [0, 0.043]], 0, 0, 0, { n: 10 }); rod(M.nickel, [0, -0.01, 0.014], [0, -h * 0.56, 0.014], 0.0011, 5, 0.0005); });
    slab(M.sheet, 0.052, 0.014, 0.002, 0, b + h * 0.215, 0.0105, 0); for (let i = -5; i <= 5; i++) slab(M.ink, 0.0007, i % 5 ? 0.005 : 0.009, 0.0004, i * 0.0044, b + h * 0.217, 0.0118, 0);
    for (const s of [-1, 1]) { const x = s * R * Math.cos(tilt), yh = yb + s * R * Math.sin(tilt), yp = b + h * 0.2 + s * R * Math.sin(tilt), rp = w * 0.105; bent(M.brass, [[x, yh + 0.008, -0.008], [x, yh + 0.011, 0], [x, yh + 0.008, 0.008], [x, yh - 0.012, 0.009], [x, yh - 0.02, 0]], 0.0013, 5, 14); bent(M.nickel, [[x - rp, yp + 0.003, 0], [x - rp * 0.98, yp + h * 0.3, 0], [x - rp * 0.4, yp + h * 0.46, 0], [x, yh - 0.02, 0], [x + rp * 0.4, yp + h * 0.46, 0], [x + rp * 0.98, yp + h * 0.3, 0], [x + rp, yp + 0.003, 0]], 0.0014, 5, 34); lathe(M.nickel, soft([[0, 0], [rp * 0.8, 0.0006], [rp, 0.004], [rp * 1.04, 0.0045], [rp * 0.98, 0.005], [rp * 0.78, 0.002], [0, 0.0016]], 0.001), x, yp, 0, { n: 26 }); at(x, yp + 0.002, 0, () => (s < 0 ? left : right)?.()); }
  };
  /** Brass weights in their velvet-lined block, biggest first, a knob on each; `gone` are out on the pan. */
  const weight = r => lathe(M.brass, soft([[0, 0], [r, 0], [r, r * 1.5], [r * 0.4, r * 1.62], [r * 0.3, r * 1.85], [r * 0.52, r * 2.15], [r * 0.4, r * 2.4], [0, r * 2.45]], r * 0.12), 0, 0, 0, { n: 14 });
  const weights = (gone = []) => { board(0.2, 0.026, 0.07, 0, 0.013, 0, { grain: 'x' }); board(0.2, 0.012, 0.07, 0, 0.035, -0.058, { grain: 'x', rot: [1.15, 0, 0] }); [0.014, 0.0115, 0.0115, 0.009, 0.0075, 0.006, 0.005].reduce((x, r, i) => { x += r + 0.004; ring(M.ink, r * 1.05, 0.0008, x, 0.0262, 0.005, [H, 0, 0], TAU, 14); if (!gone.includes(i)) at(x, 0.0262, 0.005, () => weight(r)); return x + r; }, -0.092); };

  /** An instrument in its case: a steel box with its edges broken, a screwed front, a dial, two knobs, a louvred side, a handle, rubber feet. */
  const cased = (x, y, z) => {
    at(x, y, z, () => {
      const W = 1.2, H = 0.62, D = 0.46, f = D / 2;
      slab(M.case, W, H - 0.03, D, 0, 0.045 + (H - 0.03) / 2, 0, 0.014); slab(M.case, W - 0.07, H - 0.1, 0.014, 0, 0.045 + (H - 0.03) / 2, f + 0.006, 0.005);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { slab(M.rubber, 0.07, 0.05, 0.07, a * (W / 2 - 0.09), 0.025, b * (f - 0.07), 0.008); screw(M.steelBright, 0.008, a * (W / 2 - 0.055), 0.045 + (H - 0.03) / 2 + b * (H / 2 - 0.085), f + 0.013); }
      at(-0.27, 0.42, f + 0.014, () => dial(0.13, { needle: -1.9 }));
      for (const [q, r] of [[-0.02, 0.036], [0.11, 0.028]]) { lathe(M.caseDark, soft([[r * 1.25, 0], [r * 1.25, 0.006], [r, 0.009], [r * 0.92, 0.036], [0, 0.038]], 0.003), q, 0.3, f + 0.013, { n: 18, rot: [Math.PI / 2, 0, 0] }); slab(M.china, 0.003, r * 0.8, 0.002, q, 0.3 + r * 0.5, f + 0.051, 0); }
      slab(M.caseDark, 0.4, 0.16, 0.008, 0.33, 0.5, f + 0.016, 0.004); for (let i = 0; i < 5; i++) slab(M.ink, 0.34, 0.006, 0.002, 0.33, 0.45 + i * 0.025, f + 0.0205, 0);
      for (let i = 0; i < 7; i++) slab(M.caseDark, 0.005, 0.008, 0.26, W / 2 + 0.001, 0.2 + i * 0.045, 0, 0.002);
      bent(M.steelBright, [[-0.16, H + 0.045 - 0.032, 0], [-0.15, H + 0.075, 0], [0.15, H + 0.075, 0], [0.16, H + 0.045 - 0.032, 0]], 0.011, 8, 22);
    });
  };
  return { cased, at, add, lathe, slab, rod, bent, ring, ball, screw, board, door, drawer, cupboards, shelf, tiles, label, fill, bottle, open, cylinder, burette, pipette, tube, tubeRack, funnel, washBottle, crucible, basin, mortar, bunsen, stand, clamp, ringArm, tripod, gasTap, swanTap, sink, gasCylinder, dial, uTube, tongs, notebook, papers, cloth, spill, hung, balance, weight, weights, scale, soft };
}
