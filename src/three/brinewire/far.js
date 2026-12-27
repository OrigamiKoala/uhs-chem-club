/**
 * brinewire/far.js — THE COUNTRY'S OWN WORKS, seen from the walk and never reached. On the north headland a surge tower and three penstocks coming
 * down to the valve house over the foot, and out of it down the wall; on the south headland the old copper works, roofless, its stack still
 * standing and its slag run down the hill; the intake tower and its bridge off the north shore; the cells in the lagoon; the town the grid feeds.
 * And the rock itself: scanned faces and fallen blocks where the headlands are too steep to hold turf.
 *
 * Everything stands on the drawn land (`landAt`).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAGOON, BASIN, YARD_N, WALL } from './barrage-plan.js';
import { landAt } from './land.js';
import { bucketer, flush, wall, rectPts, frame, arc, vaultSheet } from './build.js';
import { pieceGeometry, pieceSize } from './pictures.js';
import { rng } from '../ember/kit.js';
import { kit } from '../lib/lite.js';

/* ================================================================== the rock */

/** Scanned cliffs set into the steep ground, turned to face down it, and blocks lying below them. */
function rock(w, group) {
  const R = rng(0x5c1f), G = (x, z) => landAt(w.plan, x, z), cells = new Map(), faces = [];
  const put = (mat, g, x, z) => { const k = `${mat}|${Math.floor(x / 90)}|${Math.floor(z / 90)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g); };
  const slope = (x, z, e = 3) => { const dx = (G(x + e, z) - G(x - e, z)) / (2 * e), dz = (G(x, z + e) - G(x, z - e)) / (2 * e); return [dx, dz, Math.hypot(dx, dz)]; };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const clear = (x, z) => !(x > 14 && x < 44 && z < -95 && z > -196) && !(x > -62 && x < 20 && z > 140 && z < 196);
  const face = (x, z, L) => {
    const [dx, dz, s] = slope(x, z); if (s < 0.42 || !clear(x, z)) return;
    if (faces.some(f => Math.hypot(f[0] - x, f[1] - z) < (f[2] + L) * 0.36)) return;
    faces.push([x, z, L]);
    // Near the walk the scans whole; farther off, the lighter cut of the same cliff.
    const near = z > -122 && z < 106, one = near && R() < 0.62, name = !near || kit.lite ? 'crag' : one ? 'cliffa' : 'cliffb', g = pieceGeometry(`ember:${name}`), [pw, ph, pd] = pieceSize(`ember:${name}`), H = L * (name === 'cliffa' ? 0.42 : 0.62) * (0.8 + R() * 0.45), D = L * 0.42;
    g.translate(0, 0, -pd * 0.42).scale(L / pw, H / ph, D / pd);
    // Its back is lost in the hill, its foot in the scree; it leans with the ground.
    e.set(-Math.min(0.4, Math.atan(s) * 0.3), Math.atan2(-dx, -dz) + (R() - 0.5) * 0.5, (R() - 0.5) * 0.12, 'YXZ');
    g.applyMatrix4(m.compose(new THREE.Vector3(x, G(x, z) - H * 0.16, z), q.setFromEuler(e), new THREE.Vector3(1, 1, 1)));
    g.deleteAttribute('uv1'); put(name === 'crag' ? 'cliffb' : name, g, x, z);
  };
  const block = (x, z, size) => {
    const y = G(x, z), kind = size > 1.5 && Math.hypot(x + 10, z - 80) < 60 && R() < 0.3 ? 'boulder' : ['blocka', 'blockb', 'blockc', 'blockd', 'blocke'][Math.floor(R() * 5)], g = pieceGeometry(`ember:${kind}`), k = size / Math.max(...pieceSize(`ember:${kind}`));
    if (!clear(x, z) || w.plan.onWalk(x, z) || w.plan.edgeVolume?.(x, z)) return;
    e.set((R() - 0.5) * 0.7, R() * 6.28, (R() - 0.5) * 0.7);
    g.applyMatrix4(m.compose(new THREE.Vector3(x, y - size * 0.1, z), q.setFromEuler(e), new THREE.Vector3(k, k * (0.8 + R() * 0.4), k))); g.deleteAttribute('uv1');
    put(kind === 'boulder' ? 'boulder' : 'rocks', g, x, z);
  };
  // The headlands over the walk first, then their seaward and lagoon ends, larger as they go back.
  for (let i = 0; i < 420 && faces.length < 74; i++) {
    const north = R() < 0.5, back = R() ** 1.6, x = -112 + R() * 200, z = north ? -100 - back * 120 : 84 + back * 130;
    face(x, z, 11 + back * 15 + R() * 5);
  }
  for (let i = 0; i < 260; i++) { const f = faces[Math.floor(R() * faces.length)], [dx, dz] = slope(f[0], f[1]), t = f[2] * (0.35 + R() * 1.1), a = Math.atan2(-dz, -dx) + (R() - 0.5) * 1.3; block(f[0] + Math.cos(a) * t, f[1] + Math.sin(a) * t, 0.5 + R() ** 3 * 2.6); }
  // Along the waters' edges.
  for (let i = 0; i < 1500; i++) { const x = -190 + R() * 330, z = R() < 0.5 ? -215 + R() * 125 : 77 + R() * 110, y = G(x, z), l = x < WALL.west ? LAGOON.water : BASIN.water; if (y > l - 1.4 && y < l + 1.6) block(x, z, 0.5 + R() ** 2 * 2.4); }
  // On the lip over the north yard's retaining wall.
  for (let i = 0; i < 40; i++) block(YARD_N.minX - 12 + R() * 110, -98 - R() * 8, 0.5 + R() ** 2 * 1.6);
  for (const [k, geos] of cells) {
    const key = k.split('|')[0], mesh = new THREE.Mesh(w.own(mergeGeometries(geos.map(g => (g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]))), false)), w.M[key]);
    geos.forEach(g => g.dispose()); mesh.name = `rock:${k}`; mesh.castShadow = mesh.receiveShadow = w.t4;
    Object.assign(mesh.userData, { phys: 'ambient', noMerge: true, noWeather: true }); group.add(mesh);
  }
}

/* ================================================================== north: the penstocks */

function penstocks(B, G, cols) {
  const xs = [21, 26, 31], R = 1.25, hz0 = -104.5, hz1 = -96.8, floor = 24.6;
  // THE VALVE HOUSE on the lip of the wall: brick, arched windows, a copper vault.
  const x0 = 15.5, x1 = 36.5, top = floor + 7.2, wins = xs.map(c => ({ c, half: 1.35, y0: floor + 1.6, y1: floor + 6 }));
  for (const [a, b, h] of [[hz1 - 0.5, hz1, wins], [hz0, hz0 + 0.5, xs.map(c => ({ c, half: 1.5, y0: floor + 0.9, y1: floor + 3.9 }))]]) wall(B, 'block', 'z', a, b, rectPts(x0, x1, floor - 5, top), h);
  const A = arc(hz0 - 0.6, hz1 + 0.6, top, top + 2.3), end = []; for (let i = 0; i <= 12; i++) end.push(A.at(1 - i / 12, -0.02));
  for (const [a, b] of [[x0, x0 + 0.5], [x1 - 0.5, x1]]) wall(B, 'block', 'x', a, b, [[hz0, floor - 5], [hz1, floor - 5], ...end.map(([u, y]) => [Math.min(hz1, Math.max(hz0, u)), y])], [{ c: (hz0 + hz1) / 2, half: 1.5, y0: floor + 1.6, y1: floor + 6 }]);
  for (const o of wins) { frame(B, 'z', hz1 - 0.25, o, { nu: 4, pane: 0.9, sill: 'coping', out: 0.4, glass: 'glassDark' }); for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9, r = o.half + 0.2; B.box('coping', Math.PI * r / 9 * 0.96, 0.42, 0.2, o.c + Math.cos(a) * r, o.y1 - o.half + Math.sin(a) * r, hz1 + 0.06, 0, 0, a - Math.PI / 2); } }
  for (const x of [x0, x0 + 8, x1 - 8, x1]) B.span('ashlar', x - 0.5, x + 0.5, floor - 5, top, hz1 - 0.3, hz1 + 0.24);
  B.span('coping', x0 - 0.4, x1 + 0.4, top - 0.15, top + 0.25, hz1 - 0.2, hz1 + 0.5); B.span('coping', x0 - 0.4, x1 + 0.4, top - 0.15, top + 0.25, hz0 - 0.5, hz0 + 0.2);
  // The vault runs along x: laid along z about the house's middle and turned a quarter round.
  const C = bucketer(), cx = (x0 + x1) / 2, cz = (hz0 + hz1) / 2, V = arc(-(hz1 - hz0) / 2 - 0.6, (hz1 - hz0) / 2 + 0.6, top, top + 2.3);
  vaultSheet(C, 'copperRoof', V, -(x1 - x0) / 2 - 0.5, (x1 - x0) / 2 + 0.5, { th: 0.12, seg: 16 }); for (let u = -(x1 - x0) / 2; u <= (x1 - x0) / 2; u += 1.0) for (let i = 0; i < 8; i++) C.beam('copperBox', [...V.at(i / 8, 0.15), u], [...V.at((i + 1) / 8, 0.15), u], 0.05, 0.08);
  for (const [k, l] of C.buckets) for (const g of l) B.geo(k, g.rotateY(Math.PI / 2).translate(cx, 0, cz));
  // THE PIPES: riveted steel in strakes, ringed, on concrete saddles down the hill; each anchored in a block where the slope turns.
  for (const x of xs) {
    const path = []; for (let z = -186; z < hz0 - 1; z += 13.5) path.push([x, G(x, z) + 2.5, z]); path.push([x, floor + 2.4, hz0 - 0.3], [x, floor + 2.4, hz0 + 1]);
    const v = path.map(p => new THREE.Vector3(...p)), curve = new THREE.CatmullRomCurve3(v, false, 'catmullrom', 0.12), n = 60, tube = new THREE.TubeGeometry(curve, n, R, 22, false);
    const uv = tube.attributes.uv, L = curve.getLength(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * 2 * Math.PI * R); B.geo('rivet', tube);
    const N = Math.round(L / 3.4), up = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i <= N; i++) {
      const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N), g = new THREE.CylinderGeometry(R + 0.09, R + 0.09, 0.16, 24, 1).rotateX(Math.PI / 2); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, t)).translate(p.x, p.y, p.z); B.geo('darkSteel', g);
      if (i % 2 === 1 && i < N - 1) { const y = G(x, p.z); B.box('concrete', 2.9, p.y - R * 0.35 - y + 2.4, 0.9, x, (p.y - R * 0.35 + y - 2.4) / 2, p.z); }
    }
    // Out of the valve house and down the wall to the foot, bracketed, into the floor.
    B.pipe('rivet', [[x, floor + 0.8, hz1 - 1], [x, floor + 0.8, -91.15], [x, 0.5, -91.15]], 0.52, { seg: 20, bend: 1.4 });
    for (let y = 2.4; y < 23; y += 3.4) { B.flange('darkSteel', [x, y, -91.15], [0, 1, 0], 0.52, { t: 0.06 }); B.box('darkSteel', 1.5, 0.16, 0.12, x, y + 1.6, -91.72); for (const s of [-1, 1]) B.box('darkSteel', 0.1, 0.16, 0.7, x + s * 0.62, y + 1.6, -91.45); }
    B.box('concrete', 1.9, 0.7, 1.7, x, 0.35, -91.15); B.box('coping', 2.0, 0.12, 1.8, x, 0.74, -91.15);
    cols.push({ minX: x - 1, maxX: x + 1, minZ: -92.1, maxZ: -90.25 });
  }
  // The surge tower at their head: a riveted tank, ringed, a gallery round its rim, a domed cap.
  const sx = 26, sz = -196, sy = G(sx, sz) - 2, r = 7, h = 27;
  B.cyl('concrete', r + 1.4, r + 2, 5, 32, sx, sy + 1.4, sz); B.turn('rivet', [[r, 3], [r, 3 + h]], sx, sy, sz, { seg: 44 });
  for (let i = 0; i <= 6; i++) B.turn('darkSteel', [[r, 0], [r + 0.22, 0.02], [r + 0.22, 0.26], [r, 0.28]], sx, sy + 3.2 + i * h / 6.4, sz, { seg: 44 });
  B.turn('copperRoof', [[r + 1.0, 0], [r * 0.7, 1.7], [r * 0.3, 2.6], [0.7, 2.9], [0.7, 4.2], [0.001, 4.8]], sx, sy + 3 + h, sz, { seg: 44 }); B.ladder([sx, sy + 3, sz + r + 0.2], h, 'x', 1, {});
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, b = (i + 1) / 28 * 6.2832, p = (t, y) => [sx + Math.sin(t) * (r + 1.2), sy + y, sz + Math.cos(t) * (r + 1.2)]; B.rod('rail', p(a, 1.2 + h), p(a, 2.3 + h), 0.04, 5); B.rod('rail', p(a, 2.3 + h), p(b, 2.3 + h), 0.04, 5); } B.turn('tread', [[r, h + 1.1], [r + 1.35, h + 1.1], [r + 1.35, h + 1.2], [r, h + 1.2]], sx, sy, sz, { seg: 28 });
}

/* ================================================================== south: the copper works */

function copperWorks(B, G) {
  const lo = (x0, x1, z0, z1) => Math.min(G(x0, z0), G(x1, z0), G(x0, z1), G(x1, z1)), hi = (x0, x1, z0, z1) => Math.max(G(x0, z0), G(x1, z0), G(x0, z1), G(x1, z1));
  // THE STACK: a panelled plinth, a battered shaft in bands, an oversailing head, iron hoops; a second one broken off short.
  const stack = (x, z, h, r, whole) => {
    const y = G(x, z) - 1.5; B.box('brick', r * 2.9, 8, r * 2.9, x, y + 4, z); B.box('coping', r * 3.1, 0.5, r * 3.1, x, y + 8.2, z); for (const s of [-1, 1]) B.box('void', 0.05, 3.2, 1.8, x + s * r * 1.452, y + 2.8, z);
    const pr = [[r * 1.2, 8.4], [r * 1.15, 9.2]]; for (let i = 0; i <= 10; i++) pr.push([r * (1.1 - 0.42 * i / 10), 9.2 + (h - 9.2) * i / 10]);
    if (whole) pr.push([r * 0.72, h + 0.1], [r * 0.9, h + 0.9], [r * 0.9, h + 2.2], [r * 0.78, h + 2.3], [r * 0.78, h + 3], [r * 0.55, h + 3], [r * 0.5, h - 1]);
    else pr.push([r * 0.5, h - 0.5], [r * 0.45, h - 4]);
    B.turn('brick', pr, x, y, z, { seg: 20, tile: 1 }); for (let i = 1; i < 9; i++) { const t = i / 9, rr = r * (1.1 - 0.42 * t); B.turn('rusted', [[rr, 0], [rr + 0.07, 0], [rr + 0.07, 0.18], [rr, 0.18]], x, y + 9.2 + (h - 9.2) * t, z, { seg: 20 }); }
    if (!whole) for (let i = 0; i < 12; i++) { const a = i * 0.52; B.box('brick', 0.9, 0.6 + (i * 7 % 5) * 0.5, 0.6, x + Math.sin(a) * r * 0.62, y + h + 0.2, z + Math.cos(a) * r * 0.62, 0, a, 0); }
  };
  stack(-24, 172, 56, 3.4, true); stack(8, 178, 25, 2.5, false);
  // THE ENGINE HOUSES: roofless, their arched windows open to the sky, gables standing, the trusses gone to rust.
  const house = (x0, x1, z0, z1, H, nx, nz, gable) => {
    const y0 = lo(x0, x1, z0, z1) - 2, f = hi(x0, x1, z0, z1) + 0.4, top = f + H, hx = (i) => x0 + (x1 - x0) * (i + 0.5) / nx, hz = i => z0 + (z1 - z0) * (i + 0.5) / nz;
    const holes = (n, at, w) => Array.from({ length: n }, (_, i) => ({ c: at(i), half: w, y0: f + 1.4, y1: f + H * 0.72 }));
    const ragged = (a, b, seed) => { const p = [[a, y0], [b, y0]]; for (let i = 0; i <= 14; i++) { const t = 1 - i / 14, d = Math.abs(Math.sin(i * 2.3 + seed) * Math.sin(i * 0.7 + seed * 2)); p.push([a + (b - a) * t, top - d * d * H * 0.2]); } return p; };
    for (const [a, b, s] of [[z0, z0 + 0.8, 1], [z1 - 0.8, z1, 4]]) { wall(B, 'brick', 'z', a, b, ragged(x0, x1, s), holes(nx, hx, 1.3), 10); for (const o of holes(nx, hx, 1.3)) B.span('coping', o.c - 1.6, o.c + 1.6, o.y0 - 0.3, o.y0, a - 0.12, b + 0.12); }
    const m = (z0 + z1) / 2; for (const [a, b] of [[x0, x0 + 0.8], [x1 - 0.8, x1]]) wall(B, 'brick', 'x', a, b, [[z0, y0], [z1, y0], [z1, top], ...(gable ? [[m + 0.8, top + (z1 - z0) * 0.36], [m - 0.8, top + (z1 - z0) * 0.36]] : []), [z0, top]], [...holes(nz, hz, 1.3), ...(gable ? [{ c: m, half: 1.2, y0: top - 0.4, y1: top + 2 }] : [])], 10);
    for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx; for (const [z, s] of [[z0, -1], [z1, 1]]) B.span('brick', x - 0.6, x + 0.6, y0, top - 1.4, Math.min(z, z + s * 0.4), Math.max(z, z + s * 0.4)); if (gable && i && i < nx && i % 3) { for (const s of [-1, 1]) B.beam('rusted', [x, top - 0.6, m + s * (z1 - z0) / 2], [x, top + (z1 - z0) * 0.33, m], 0.22, 0.3); B.beam('rusted', [x, top - 0.6, z0], [x, top - 0.6, z1], 0.16, 0.24); } }
  };
  house(-56, -30, 156, 169, 11, 6, 2, true); house(-14, 14, 158, 171, 9, 6, 2, false); house(-52, -36, 180, 192, 7.5, 3, 2, true);
  // The flue up to the stack, arched brick half sunk in the ground; a headframe leaning over its shaft.
  for (let i = 0; i < 9; i++) { const a = [-33 + i, 168 + i * 0.45], y = G(...a); B.cyl('brick', 1.5, 1.5, 1.25, 14, a[0] + 0.1, y + 0.4, a[1], 0, 0, Math.PI / 2); }
  const hx = 24, hz = 160, hy = G(hx, hz); for (const [dx, dz] of [[-3, -2.4], [3, -2.4], [3, 2.4], [-3, 2.4]]) B.beam('timberDark', [hx + dx, hy - 1, hz + dz], [hx + dx * 0.3, hy + 15, hz + dz * 0.4], 0.45, 0.45); for (const t of [0.3, 0.6, 0.85]) for (const s of [-1, 1]) { const q = 1 - 0.7 * t, y = hy + 15 * t; B.beam('timberDark', [hx - 3 * q, y, hz + s * 2.4 * q], [hx + 3 * q, y, hz + s * 2.4 * q], 0.28, 0.32); }
  for (const s of [-0.6, 0.6]) B.ring('rusted', 1.5, 0.09, hx + s, hy + 15.6, hz, { axis: 'x', seg: 26 }); for (const s of [-1, 1]) B.beam('timberDark', [hx + s, hy + 14.6, hz + 0.8], [hx + s * 2, hy - 1, hz + 13], 0.4, 0.4);
  // The slag, black-green, tipped down the hill in tongues.
  for (const [x, z, r, h] of [[34, 138, 11, 6], [46, 128, 9, 5], [40, 118, 7.5, 4]]) { const g = new THREE.ConeGeometry(r, h * 2, 26, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 1.3 + z) * Math.cos(p.getZ(i) * 1.1) * 0.7; p.setXYZ(i, p.getX(i) + n, p.getY(i) + n * 0.6, p.getZ(i) + n * 0.5); } g.computeVertexNormals(); B.geo('slag', g.translate(x, G(x, z) + h * 0.25, z)); }
}

/* ================================================================== the lagoon */

function lagoon(B, G) {
  // THE INTAKE TOWER: a stone drum with arched lights, a machicolated head, a conical copper roof; its bridge on two iron spans.
  const x = -132, z = -98, y0 = 1, y = 27, r = 5.6;
  B.turn('concrete', [[r + 1.8, 0], [r + 1.4, 7], [r + 0.6, 9.4]], x, y0, z, { seg: 32 }); B.turn('ashlar', [[r + 0.3, 9.4], [r, 10], [r - 0.2, y - 3], [r + 0.2, y - 2.2], [r + 0.9, y - 1.4], [r + 0.9, y]], x, y0, z, { seg: 32 });
  B.turn('coping', [[r + 1.1, y], [r + 1.1, y + 0.4], [r + 0.7, y + 0.5], [r + 0.7, y + 1.5], [r + 0.9, y + 1.6], [r + 0.9, y + 1.8], [r + 0.4, y + 1.85], [r + 0.4, y + 0.4]], x, y0, z, { seg: 32 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; B.box('coping', 0.5, 1.2, 0.8, x + Math.sin(a) * (r + 0.55), y0 + y - 1.6, z + Math.cos(a) * (r + 0.55), 0, a, 0); if (i % 4 === 1) for (const h of [13, 18.5]) { B.box('glassDark', 0.9, 2.4, 0.1, x + Math.sin(a) * (r - 0.02), y0 + h, z + Math.cos(a) * (r - 0.02), 0, a, 0); B.box('coping', 1.5, 0.3, 0.3, x + Math.sin(a) * r, y0 + h - 1.35, z + Math.cos(a) * r, 0, a, 0); } }
  B.turn('ashlar', [[3.6, y + 0.4], [3.6, y + 4.2]], x, y0, z, { seg: 24 }); B.turn('copperRoof', [[4.4, 0], [4.3, 0.12], [2.2, 2.3], [0.5, 4.6], [0.16, 5.0], [0.16, 6.4], [0.001, 6.6]], x, y0 + y + 4.1, z, { seg: 32 });
  const bx = -104, bz = -114, by = Math.max(G(bx, bz) + 0.6, 24), ty = y0 + y + 0.4, D = Math.hypot(bx - x, bz - z), ux = (bx - x) / D, uz = (bz - z) / D, P = (t, h, s) => [x + ux * (r + t * (D - r)) - uz * s, ty + (by - ty) * t + h, z + uz * (r + t * (D - r)) + ux * s], n = 12;
  for (const s of [-1.1, 1.1]) for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, h = t => 0.4 + 2.6 * Math.sin(Math.PI * ((t * 2) % 1.00001)); B.beam('steel', P(a, 0, s), P(b, 0, s), 0.18, 0.22); B.beam('steel', P(a, h(a), s), P(b, h(b) < 0.45 ? 0.4 : h(b), s), 0.16, 0.18); B.beam('steel', P(b, 0, s), P(b, Math.max(0.4, h(b)), s), 0.1, 0.1); B.beam('steel', P(a, 0, s), P(b, Math.max(0.4, h(b)), s), 0.07, 0.07); }
  B.beam('concreteDark', P(0, -0.02, 0), P(1, -0.02, 0), 2.1, 0.14); { const p = P(0.5, 0, 0); B.box('ashlar', 1.6, p[1] - 2, 3, p[0], (p[1] + 1.8) / 2, p[2], 0, Math.atan2(ux, uz), 0); }
  // THE CELLS: trestles in the brine strung with plates, a plank walk along each, the main bars from one to the next.
  const cells = [[-84, -40, 0.12, 9], [-101, -17, -0.08, 11], [-108, 42, 0.05, 10], [-92, 56, -0.16, 8], [-132, -58, 0.2, 9], [-146, 2, 0, 12], [-128, 74, 0.1, 10], [-60, 52, 0.05, 7], [-58, -14, -0.05, 6]];
  for (const [cx, cz, a, k] of cells) {
    const c = Math.cos(a), s = Math.sin(a), at = (u, yy, v) => [cx + u * c + v * s, LAGOON.water + yy, cz - u * s + v * c], len = k * 1.6;
    for (let i = 0; i <= k / 2; i++) { const u = -len / 2 + len * i / Math.floor(k / 2 + 0.001) * (Math.floor(k / 2) / (k / 2)); for (const v of [-1.1, 1.1]) B.cyl('pile', 0.14, 0.17, 10.6, 9, ...at(u, -3.2, v)); B.beam('pile', at(u, 1.95, -1.5), at(u, 1.95, 1.5), 0.2, 0.24); B.beam('pile', at(u, 0.3, -1.1), at(u, 1.7, 1.1), 0.07, 0.16); }
    for (const v of [-1.1, 1.1]) { B.beam('pile', at(-len / 2 - 0.4, 2.15, v), at(len / 2 + 0.4, 2.15, v), 0.18, 0.2); B.beam('copper', at(-len / 2 - 0.3, 2.31, v), at(len / 2 + 0.3, 2.31, v), 0.1, 0.07); }
    B.beam('timber', at(-len / 2, 2.12, 1.62), at(len / 2, 2.12, 1.62), 0.62, 0.06); for (let i = 0; i <= 6; i++) { const u = -len / 2 + len * i / 6; B.beam('timberDark', at(u, 2.1, 1.92), at(u, 3.1, 1.92), 0.07, 0.07); } B.beam('timberDark', at(-len / 2, 3.1, 1.92), at(len / 2, 3.1, 1.92), 0.06, 0.09);
    const n2 = Math.round(len / 0.62); for (let i = 0; i < n2; i++) { const u = -len / 2 + 0.3 + i * (len - 0.6) / (n2 - 1), z2 = i % 2; B.box(z2 ? 'cathode' : (i % 4 ? 'zincSpent' : 'patina'), z2 ? 0.1 : 0.05, 1.7, 1.7, ...at(u, 1.15, 0), 0, a, 0); B.beam('copper', at(u, 2.05, -1.2), at(u, 2.05, 1.2), 0.05, 0.05); }
  }
}

/** The town over the flats: terraces, a mill, a gasholder, stacks. A kilometre off, it is an outline. */
function town(B, G) {
  const R = rng(77), cx = 760, cz = -230;
  for (let i = 0; i < 46; i++) { const x = cx + (R() - 0.5) * 190, z = cz + (R() - 0.5) * 230, y = G(x, z), w = 9 + R() * 16, d = 8 + R() * 7, h = 5 + R() * 9, a = R() * 0.5; B.box(i % 3 ? 'brickDark' : 'concreteDark', w, h + 3, d, x, y + h / 2 - 1.5, z, 0, a, 0); const g = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(Math.PI / 4).scale(w * 0.74, 3 + R() * 2, d * 0.74); B.geo('concreteDark', g.rotateY(a).translate(x, y + h + 1.4, z)); }
  for (const [dx, dz, h] of [[-50, 10, 52], [-36, 30, 44], [40, -10, 58], [12, -70, 40]]) B.cyl('brick', 1.5, 2.6, h, 12, cx + dx, G(cx + dx, cz + dz) + h / 2 - 1, cz + dz);
  const gy = G(cx - 80, cz + 60); B.cyl('rusted', 17, 17, 16, 28, cx - 80, gy + 7, cz + 60); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; B.box('steel', 0.7, 27, 0.7, cx - 80 + Math.sin(a) * 18.4, gy + 13, cz + 60 + Math.cos(a) * 18.4); } for (const y of [14, 26]) B.ring('steel', 18.4, 0.4, cx - 80, gy + y, cz + 60, { seg: 28, tubeSeg: 4 });
}

export function buildFar(w) {
  const g = new THREE.Group(); g.name = 'far-country'; g.userData.noMerge = true;
  const G = (x, z) => landAt(w.plan, x, z), N = bucketer(), S = bucketer(), L = bucketer(), T = bucketer(), cols = [];
  penstocks(N, G, cols); copperWorks(S, G); lagoon(L, G); town(T, G); rock(w, g);
  for (const [B, name, shadow] of [[N, 'penstocks', true], [S, 'copper-works', true], [L, 'lagoon-works', true], [T, 'town', false]]) flush(w.ctx, B.buckets, g, name, { cell: 400, shadow });
  // The pipes down the wall come to the foot, where the player walks; the rest is country.
  g.traverse(o => { if (o.isMesh && !o.name.startsWith('penstocks')) o.userData.phys = 'ambient'; });
  g.userData.colliders = cols;
  return g;
}
