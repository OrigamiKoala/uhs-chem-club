/**
 * ember/scarps.js — the scanned rock of Ember Reach: cliff faces set into the scarps above the roads, and everything that has fallen off them.
 *
 * THE FACES. Two scans of real sea cliffs and crags (20 m and 10 m long; `tools/scans/prep_ember_props.mjs`), chained along every uphill side
 * of a road that has no gallery front in it, each stretched to the height of its scarp and sunk into the bank behind, so the ground runs on
 * from its top. They stand behind the retaining walls: nothing here is within reach, so nothing is collided.
 *
 * THE FALL. Boulders and blocks, in sizes as rockfall leaves them (many small, few large), thickest at the foot of a face and thin on the
 * benches, never on the walk, a landmark or a host.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pieceGeometry, pieceSize } from './pieces.js';
import { scanRockMaterial } from './rock-real.js';
import { fbm2, WALL_T } from './caldera-plan.js';

const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** The stretches of uphill road edge with bare rock over them: { a, b (along), at (the edge), axis, dir (toward the road), y } */
export function bareScarps(plan) {
  const rooms = plan.volumes.filter(v => v.kind === 'room'), out = [];
  for (const v of plan.openVols) {
    for (const s of plan.wallSegments(v)) {
      const alongX = s.side === 'minZ' || s.side === 'maxZ';
      const a = alongX ? Math.min(s.ax, s.bx) : Math.min(s.az, s.bz), b = alongX ? Math.max(s.ax, s.bx) : Math.max(s.az, s.bz), at = alongX ? s.az : s.ax;
      const back = -(alongX ? s.dirZ : s.dirX);
      // A gallery's front, and its stub walls, keep a hand's breadth clear of the rock.
      let spans = [[a, b]];
      for (const r of rooms) {
        const q = r.rect, m = WALL_T + 0.35, [lo, hi, n0, n1] = alongX ? [q.minX - m, q.maxX + m, q.minZ - m, q.maxZ + m] : [q.minZ - m, q.maxZ + m, q.minX - m, q.maxX + m];
        const band = [Math.min(at, at + back * 6), Math.max(at, at + back * 6)];
        if (band[1] < n0 || band[0] > n1) continue;
        spans = spans.flatMap(([p, e]) => (e <= lo || p >= hi ? [[p, e]] : [[p, Math.min(e, lo)], [Math.max(p, hi), e]].filter(([x, y]) => y - x > 0.8)));
      }
      for (const [p, e] of spans) {
        // Cut into runs of like height: a bank under two metres is the retaining wall's own business.
        let run = null;
        const n = Math.max(1, Math.round((e - p) / 1.5));
        for (let i = 0; i <= n; i++) {
          const t = p + (e - p) * (i / n), o = at + back * 5.4, x = alongX ? t : o, z = alongX ? o : t;
          const y = plan.floorOf(v, alongX ? t : at, alongX ? at : t), h = plan.landHeight(x, z) - y;
          if (h > 2.4) { run = run || { a: t, b: t, h: 0, y: Infinity, lo: Infinity }; run.b = t; run.h = Math.max(run.h, h); run.lo = Math.min(run.lo, h); run.y = Math.min(run.y, y); }
          if ((h <= 2.4 || i === n) && run) { if (run.b - run.a > 2.5) out.push({ ...run, at, back, alongX }); run = null; }
        }
      }
    }
  }
  return out;
}

/** Set a scan in place: `L` long, `H` high, `D` deep, its face `out` metres behind the edge; mirrored if `flip`. */
function setFace(name, { mid, L, H, D, s, sink, flip, yaw }) {
  const g = pieceGeometry(name), [w, h, d] = pieceSize(name);
  g.translate(0, 0, -d / 2);   // the face's foremost point on z = 0
  g.scale((flip ? -1 : 1) * L / w, H / h, D / d);
  if (flip) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } }
  const turn = s.alongX ? (s.back > 0 ? Math.PI : 0) : (s.back > 0 ? -Math.PI / 2 : Math.PI / 2);
  g.rotateY(turn + yaw);
  const o = s.at + s.back * (WALL_T + 0.12 + Math.abs(Math.sin(yaw)) * L / 2);
  g.translate(s.alongX ? mid : o, s.y - sink, s.alongX ? o : mid);
  g.deleteAttribute('uv1');
  return g;
}

export function buildScarps(ctx, plan, data, { keepOff = [] } = {}) {
  const group = new THREE.Group();
  group.name = 'ember-scarps';
  group.userData.phys = 'ground';
  group.userData.noMerge = true;
  group.userData.noWeather = true;
  const R = rng(4127), M = { cliffa: scanRockMaterial('cliffa'), cliffb: scanRockMaterial('cliffb'), boulder: scanRockMaterial('boulder'), block: scanRockMaterial(null) };
  ctx.own(...Object.values(M));
  const put = (name, geo, mat, shadow = true) => {
    const m = new THREE.Mesh(ctx.own(geo), mat);
    m.name = name; m.castShadow = ctx.t4 && shadow; m.receiveShadow = ctx.t4;
    group.add(m);
    return m;
  };

  const scarps = bareScarps(plan);
  const faces = new Map();
  let n = 0;
  for (const s of scarps) {
    const len = s.b - s.a, long = len > 11;
    const each = long ? 14.5 : Math.min(len, 8), count = Math.max(1, Math.round(len / each)), step = len / count;
    for (let i = 0; i < count; i++) {
      const name = long && (i + n) % 3 !== 2 ? 'cliffa' : 'cliffb', L = Math.min(step * 1.16, len), mid = Math.max(s.a + L / 2, Math.min(s.b - L / 2, s.a + (i + 0.5) * step));
      // No higher than the bank behind it is lowest: the ground runs on from the rock's top, and the scan has no back.
      let bank = Infinity;
      for (let k = 0; k <= 6; k++) for (const o of [2.6, 4.2]) { const t = mid - L / 2 + L * k / 6, a = s.at + s.back * (WALL_T + o); bank = Math.min(bank, (s.alongX ? plan.landHeight(t, a) : plan.landHeight(a, t)) - s.y); }
      if (bank < 3.4) continue;
      const H = Math.min(bank, 7.4) + 0.3;
      const key = `${name}|${Math.floor((s.alongX ? mid : s.at) / 60)}|${Math.floor((s.alongX ? s.at : mid) / 40)}`;
      if (!faces.has(key)) faces.set(key, []);
      faces.get(key).push(setFace(name, { mid, L, H, D: name === 'cliffa' ? 4.6 + R() : 3.6 + R() * 0.8, s, sink: 0.5, flip: R() < 0.5, yaw: 0 }));
      n++;
    }
  }

  for (const [key, geos] of faces) { put(`scarp:${key}`, mergeGeometries(geos, false), M[key.split('|')[0]]); geos.forEach(g => g.dispose()); }

  // Two pinnacles standing on the caldera's floor, all that is left of a neck: the crag, set back to back at sixty metres' height.
  const crag = [];
  for (const [x, z, H, L, turn] of [[-175, -210, 74, 40, 0.3], [-150, -203, 46, 27, 1.7]]) {
    for (let i = 0; i < 4; i++) {
      const g = pieceGeometry('crag'), [w, h, d] = pieceSize('crag');
      g.translate(0, 0, -d * 0.62).scale(L * (0.86 + R() * 0.3) / w, H * (i ? 0.72 + R() * 0.26 : 1) / h, L * 0.62 / d).rotateY(turn + i * Math.PI / 2);
      // Weather takes a stack from the top: broad in the foot, narrow and uneven in the head.
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = Math.min(1, Math.max(0, p.getY(k) / H)), a = Math.atan2(p.getZ(k), p.getX(k)), far = Math.hypot(p.getX(k), p.getZ(k)) / L;
        // (Nothing stands out further than the stack is broad there: a splinter of the scan would hang in the air.)
        const f = (1.45 - 1.12 * t ** 0.75 + 0.1 * Math.sin(a * 3 + t * 5 + turn)) * Math.min(1, (0.6 - 0.22 * t) / Math.max(far, 1e-3));
        p.setXYZ(k, p.getX(k) * f, p.getY(k) * (1 - Math.min(0.5, far * 0.75) * t * (0.75 + 0.4 * Math.sin(a * 2 + turn * 3))), p.getZ(k) * f);
      }
      g.translate(x, plan.landHeight(x, z) - 4, z);
      g.deleteAttribute('uv1');
      crag.push(g);
    }
  }
  put('pinnacles', mergeGeometries(crag, false), M.cliffb, false);
  crag.forEach(g => g.dispose());

  // The fall.
  const box = plan.openVols.concat(plan.roofedVols).map(v => v.rect);
  const clear = (x, z, r) => !box.some(q => x > q.minX - r && x < q.maxX + r && z > q.minZ - r && z < q.maxZ + r)
    && !keepOff.some(k => (k.radius !== undefined ? Math.hypot(x - k.x, z - k.z) < k.radius + r : x > k.minX - r && x < k.maxX + r && z > k.minZ - r && z < k.maxZ + r))
    && !(data.landmarks || []).some(l => Math.hypot(x - l.pos[0], z - l.pos[2]) < (l.radius || 1.5) + r + 0.3);
  const kinds = ['blocka', 'blockb', 'blockc', 'blockd', 'blocke'], cells = new Map();
  const nrm = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), mtx = new THREE.Matrix4();
  const drop = (x, z, size, kind) => {
    if (!clear(x, z, size * 0.62 + WALL_T + 0.35)) return false;
    const e = 0.5, y = plan.landHeight(x, z);
    nrm.set(plan.landHeight(x - e, z) - plan.landHeight(x + e, z), 2 * e, plan.landHeight(x, z - e) - plan.landHeight(x, z + e)).normalize();
    if (nrm.y < 0.72) return false;
    const [w, h, d] = pieceSize(kind), k = size / Math.max(w, h, d);
    q.setFromUnitVectors(up, nrm).multiply(q2.setFromEuler(new THREE.Euler((R() - 0.5) * 0.5, R() * Math.PI * 2, (R() - 0.5) * 0.5)));
    mtx.compose(new THREE.Vector3(x, y - h * k * (0.16 + R() * 0.16), z), q, new THREE.Vector3(k, k * (0.85 + R() * 0.3), k));
    const key = `${kind === 'boulder' ? 'boulder' : 'block'}|${Math.floor(x / 70)},${Math.floor(z / 70)}`;
    const g = pieceGeometry(kind); g.applyMatrix4(mtx); g.deleteAttribute('uv1');
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(g);
    return true;
  };
  const sizeOf = () => 0.22 + 1.9 * Math.pow(R(), 5.5);
  // At the foot of each scarp's upper bench and along the rails, and thin over the open ground.
  let placed = 0;
  for (let i = 0; i < 5200 && placed < 620; i++) {
    const x = -98 + R() * 196, z = -73 + R() * 168, crowd = fbm2(x * 0.05, z * 0.05, 311, 3);
    if (R() > Math.pow(crowd, 2.2) * 1.9) continue;
    const s = sizeOf();
    if (drop(x, z, s, s > 1.2 && R() < 0.25 ? 'boulder' : kinds[Math.floor(R() * kinds.length)])) placed++;
  }
  for (const [key, geos] of cells) { put(`fall:${key}`, mergeGeometries(geos, false), key.startsWith('boulder') ? M.boulder : M.block); geos.forEach(g => g.dispose()); }
  group.userData.count = { faces: n, fallen: placed };
  return group;
}
