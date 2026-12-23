/**
 * ember/land.js — Ember Reach's ground: one mesh from the player's boots to the caldera's far rim, and what the ground shader must know of it.
 *
 * The mesh is a grid whose lines lie where the shape needs them: every wall and kerb exactly, the flows' faces every 40 cm, the benches every
 * metre and a half, the far walls every 8 m. Its height is the plan's (`caldera-plan.js`), and beyond the walk the weathered one
 * (`land-grid.js`). Per vertex it carries two attributes the shader (`ground-real.js`) lays its layers by:
 *   aLand  x fallen rock at the foot of a face, y road (packed cinder), z salts round a vent, w how much sky reaches here (walls, corners)
 *   aLane  x metres from the middle of the road, y how rutted, z how much of the salt is sulphur
 */

import * as THREE from 'three';
import { fbm2, WALL_T } from './caldera-plan.js';
import { farHeight } from './land-grid.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Grid lines along one axis: `bands` [from, to, step] inside, then steps growing to `hold` out to `held`, then growing on to `reach`. */
function axis(bands, core, { step = 1.6, grow = 1.14, hold = 8, held = [430, 430], reach = 900 }, snaps) {
  const lines = [];
  for (let v = -core[0]; v < core[1]; v += step) if (!bands.some(b => v > b[0] && v < b[1])) lines.push(v);
  for (const [a, b, s] of bands) for (let v = a; v <= b + 1e-6; v += s) lines.push(v);
  for (const [sign, from] of [[-1, core[0]], [1, core[1]]]) {
    const out = sign < 0 ? held[0] : held[1];
    let v = from, s = step;
    while (v < reach) { s = Math.min(s * grow, v < out ? hold : 90); v = Math.min(reach, v + s); lines.push(sign * v); }
  }
  // A snapped line keeps its place; one of the others too near it gives way.
  const keep = [...new Set(snaps.map(v => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  const near = v => keep.some(k => Math.abs(k - v) < 0.16);
  const all = [...keep, ...lines.filter(v => !near(v))].sort((a, b) => a - b), out = [];
  for (const v of all) if (!out.length || v - out[out.length - 1] > 0.012) out.push(v);
  return out;
}

const VENTS = { fumarole: [4.6, 1, 0.95], 'sulfur-mound': [4.0, 1, 1], geyser: [8.5, 1, 0.12], 'sinter-terrace': [7, 0.95, 0.05], 'mud-pot': [6, 0.8, 0.25] };

export function buildEmberLand(plan, data) {
  const holes = plan.roomHoles();
  const snapX = [], snapZ = [];
  for (const v of plan.volumes) {
    const r = v.rect;
    for (const [a, b, out] of [[r.minX, r.maxX, snapX], [r.minZ, r.maxZ, snapZ]]) out.push(a, b, a - 0.36, b + 0.36, a - 0.74, b + 0.74, a + 0.55, b - 0.55, a + 1.5, b - 1.5);
  }
  for (const h of holes) { snapX.push(h.minX, h.maxX); snapZ.push(h.minZ, h.maxZ); }
  const xs = axis([[-73, -68.4, 0.5], [-35, -30.4, 0.5], [76.4, 80, 0.6], [88.4, 93, 0.5]], [104, 104], {}, snapX);
  const zs = axis([[42.4, 48, 0.4], [18.4, 24, 0.4], [-5.6, 0, 0.4], [-29.6, -23, 0.4], [-86, -73, 0.55], [92.4, 96, 0.6]], [100, 100], { held: [700, 380] }, snapZ);
  const nx = xs.length, nz = zs.length, count = nx * nz;

  // A gallery buried in the cliff is not cut out: the ground runs on over its roof. Only the cell over its doorway stays open.
  const buried = plan.buriedRooms();
  const within = (r, x, z, m) => x >= r.minX - m && x <= r.maxX + m && z >= r.minZ - m && z <= r.maxZ + m;
  const inBuried = (x, z) => buried.some(g => within(g.rect, x, z, 0.2));
  const inHole = (x, z) => holes.some(h => x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ) && !inBuried(x, z);
  const onRim = (x, z) => holes.some(h => within(h, x, z, 0.15)) && !inHole(x, z);

  const pos = new Float32Array(count * 3), H = new Float32Array(count), land = new Float32Array(count * 4), lane = new Float32Array(count * 3);
  for (let j = 0, k = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, k++) {
      const x = xs[i], z = zs[j];
      const y = farHeight(x, z, inBuried(x, z) || (onRim(x, z) && !plan.volumeAt(x, z)) ? plan.landHeight(x, z) : plan.height(x, z));
      H[k] = y; pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    }
  }

  // Walls and fronts that keep the sky off the ground at their feet.
  const walls = [];
  for (const v of plan.openVols) for (const s of plan.wallSegments(v)) walls.push([Math.min(s.ax, s.bx), Math.min(s.az, s.bz), Math.max(s.ax, s.bx), Math.max(s.az, s.bz)]);
  for (const v of plan.volumes) if (v.kind === 'room') { const r = v.rect; walls.push([r.minX - WALL_T, r.minZ - WALL_T, r.maxX + WALL_T, r.maxZ + WALL_T]); }
  const vents = (data.landmarks || []).filter(l => VENTS[l.asset]).map(l => { const [r, w, s] = VENTS[l.asset], k = l.scale || 1; return { x: l.pos[0], z: l.pos[2], r: r * k, w, s }; });

  const rise = (k, dk, n, coord, at, from, c0) => {
    // The steepest thing standing over this vertex along one grid direction, within 3.4 m.
    let best = 0;
    for (let s = 1; s <= n; s++) {
      const c = at + s * from;
      if (c < 0 || c >= coord.length) break;
      const d = Math.abs(coord[c] - c0);
      if (d > 3.4) break;
      best = Math.max(best, (H[k + s * dk] - H[k]) / (d + 0.5));
    }
    return best;
  };
  for (let j = 0, k = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, k++) {
      const x = xs[i], z = zs[j], close = Math.abs(x) < 112 && z > -98 && z < 108;
      let foot = 0, road = 0, salt = 0, sulph = 0, open = 1, off = 0, rut = 0;
      if (close) {
        foot = Math.max(rise(k, 1, 9, xs, i, 1, x), rise(k, -1, 9, xs, i, -1, x), rise(k, nx, 9, zs, j, 1, z), rise(k, -nx, 9, zs, j, -1, z));
        open = 1 - 0.55 * smooth(0.3, 2.2, foot);
        foot = smooth(0.35, 1.5, foot);
        const v = plan.volumeAt(x, z);
        if (v) {
          road = 1;
          const r = v.rect, w = r.maxX - r.minX, d = r.maxZ - r.minZ;
          if (v.kind === 'road' || v.kind === 'ramp') { off = d < w ? z - (r.minZ + r.maxZ) / 2 : x - (r.minX + r.maxX) / 2; rut = 1; }
          // In the open yards the trucks swing about: their tracks wander and cross no wall.
          else if (v.kind === 'yard') { const t = z + 7 * Math.sin(x * 0.045 + 1) + 40; off = ((t % 13) + 13) % 13 - 6.5; rut = 0.75 * smooth(2.5, 5, Math.min(x - r.minX, r.maxX - x, z - r.minZ, r.maxZ - z)); }
          let near = 9;
          for (const b of walls) near = Math.min(near, Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])));
          open = Math.min(open, 0.5 + 0.5 * smooth(-0.1, 1.7, near));
          foot = Math.max(foot * 0.6, 0.75 * (1 - smooth(0.2, 1.5, near)));
        } else if (Math.min(...plan.openVols.map(o => Math.max(o.rect.minX - x, x - o.rect.maxX, o.rect.minZ - z, z - o.rect.maxZ))) < 0.6) road = 0.6;
        for (const m of vents) {
          const dd = Math.hypot(x - m.x, z - m.z) + (fbm2(x * 0.7, z * 0.7, 211, 2) - 0.5) * 2.2;
          if (dd < m.r) { const t = (1 - smooth(m.r * 0.35, m.r, dd)) * m.w; if (t > salt) { salt = t; sulph = m.s; } }
        }
      }
      land.set([foot, road, salt, open], k * 4); lane.set([off, rut, sulph], k * 3);
    }
  }

  const idx = [];
  for (let j = 0; j < nz - 1; j++) {
    const zc = (zs[j] + zs[j + 1]) / 2;
    for (let i = 0; i < nx - 1; i++) {
      if (inHole((xs[i] + xs[i + 1]) / 2, zc)) continue;
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      // The diagonal that bends least, so a face's ledges do not saw-tooth.
      if (Math.abs(H[a] - H[d]) < Math.abs(H[b] - H[c])) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aLand', new THREE.BufferAttribute(land, 4));
  geo.setAttribute('aLane', new THREE.BufferAttribute(lane, 3));
  geo.setIndex(count > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : idx);
  geo.computeVertexNormals();
  return geo;
}
