/**
 * kettle/terrain.js — The ground of the works, as one height field.
 *
 * The walk, the landing solver and every Node check stand on EXACTLY the ground that is drawn, because everything is
 * sampled from the same `height(x, z)` the game calls.
 *
 * ONE FUNCTION, TWO KINDS OF GROUND.
 *   inside a room   the room's own floor (`works-plan.js`): flat, or graded up or down a ramp. The charge bank is
 *                   3.2 m over the works floor and the sump cellar 2.4 m under it, and both are simply the height here.
 *   outside         the soda flat: a hand's depth of low swell, dead flat round the works, the pad and the spawn;
 *                   the slag tip and the ore stock rising out of it; and, past the walk, a ring of low mesas.
 * There is never a second floor: a room's roof is a body, not ground.
 *
 * THE MESH is the outside only. It is one grid to the horizon (two-metre cells across the walk, growing to a 900 m
 * disc) with the cells under every room left out, exactly, because every room stands on the 2 m grid; the rooms'
 * floors are drawn by `works.js` from the same function. Its colour (white crust, buff dust, the grey of slag, the
 * red-brown of ore, the worn way from the pad to the charge door) is painted into its vertices once.
 */

import * as THREE from 'three';
import { addPatch } from '../gpu/patch.js';
import { dot, attribute,
  Fn, If, float, vec2, vec3, vec4, texture, positionWorld, cameraPosition, cameraViewMatrix, dFdx, dFdy, abs, max, cross, normalize, length, select,
  smoothstep, mix
} from 'three/tsl';
import { weatherNoise, weatherFbm } from '../gpu/tsl-lib.js';
import { fbm2 } from '../ember/terrain.js';
import { hillDepth, hillHeight } from './works-plan.js';
import { picture } from './pictures.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const rectDist = (x, z, r) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));

export function makeKettleField(data, plan) {
  const pad = data.landmarks.find(l => l.asset === 'landing-pad');
  const PAD_TOP = 0.12;
  const PAD_R = 9.4;
  // Dead flat: round the works (and the furnace behind it), the pad, the spawn and the way between them.
  const b = plan.bounds;
  const worksFlat = { minX: b.minX - 4, maxX: b.maxX + 4, minZ: b.minZ - 30, maxZ: b.maxZ + 6 };
  const discs = [{ x: data.spawn.pos[0], z: data.spawn.pos[2], r: 8, blend: 10 }];
  discs.push({ x: 70, z: 52, r: 13, blend: 8 });   // the lime kilns' footing (`grand/ore.js`)
  if (pad) discs.push({ x: pad.pos[0], z: pad.pos[2], r: 13, blend: 8 });

  /** The flat's own swell, the heaps on it, and the mesas far off. */
  const outside = (x, z) => {
    let k = smooth(0, 12, rectDist(x, z, worksFlat));
    for (const f of discs) {
      const d = Math.hypot(x - f.x, z - f.z);
      if (d < f.r + f.blend) k = Math.min(k, smooth(f.r, f.r + f.blend, d));
    }
    let y = ((fbm2(x * 0.02, z * 0.02, 11, 3) - 0.5) * 0.5 + (fbm2(x * 0.09, z * 0.09, 23, 2) - 0.5) * 0.16) * k;
    for (const hill of plan.hills) {
      const h = hillHeight(hill, x, z);
      if (h > 0) {
        // Tipped stuff lies in rills down the slope and in humps along the crest.
        const rill = (fbm2(x * 0.16, z * 0.16, hill.kind === 'ore' ? 57 : 53, 3) - 0.5) * 1.6;
        const hump = hill.kind === 'ore' ? Math.max(0, fbm2(x * 0.045, z * 0.045, 61, 2) - 0.35) * 5 : (fbm2(x * 0.05, z * 0.05, 59, 2) - 0.5) * 1.4;
        y += h + (rill + hump) * (h / hill.H);
      }
    }
    const d = Math.hypot(x, z);
    const p = smooth(190, 330, d);
    if (p > 0) {
      // The mesas: flat-bedded rock eroded back from the flat. Their height varies along the ring and with x, z (so no
      // two bearings mirror), gullies cut down their faces, and the beds step at uneven heights with sharp risers.
      const az = Math.atan2(x, z);
      const H = 10 + 34 * fbm2(az * 1.8 + 5, 2.3, 41, 3) + 9 * (fbm2(x * 0.011, z * 0.011, 47, 3) - 0.5);
      let wall = H * Math.pow(p, 1.2);
      const rid = 1 - Math.abs(2 * fbm2(az * 15 + 3, d * 0.012, 43, 2) - 1);
      wall *= 1 - Math.pow(rid, 4) * 0.5 * smooth(0.15, 0.9, p);
      const step = 5 + 3 * fbm2(az * 6 + 1, 0.7, 49, 2);
      const f = (wall / step) % 1;
      y += wall * 0.45 + (Math.floor(wall / step) * step + smooth(0.62, 0.95, f) * step) * 0.55;
    }
    if (pad) {
      const dp = Math.hypot(x - pad.pos[0], z - pad.pos[2]);
      if (dp < PAD_R + 0.6) y = PAD_TOP * (1 - smooth(PAD_R - 0.05, PAD_R + 0.6, dp));
    }
    return y;
  };

  const height = (x, z) => {
    const f = plan.floorAt(x, z);
    return f === null ? outside(x, z) : f;
  };

  return { height, outside, PAD_TOP, PAD_R };
}

function axisLines(core = 126, step = 2, reach = 900) {
  const pos = [];
  for (let v = 0; v <= core; v += step) pos.push(v);
  let v = core, s = step;
  while (v < reach) { s *= 1.13; v = Math.min(reach, v + s); pos.push(v); }
  return [...pos.slice(1).reverse().map(p => -p), ...pos];
}

const C = {
  crust: [0.27, 0.235, 0.19], buff: [0.23, 0.19, 0.14], damp: [0.16, 0.14, 0.115], grey: [0.09, 0.078, 0.066], far: [0.25, 0.2, 0.145],
  slag: [0.05, 0.043, 0.04], slagPale: [0.1, 0.085, 0.075], ore: [0.085, 0.037, 0.024], oreDark: [0.05, 0.025, 0.018], soot: [0.1, 0.086, 0.072]
};
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** The ground's colour at a point, linear, as the pictures come out on average: what the 3D Off map and the light bake read. */
function groundTint(x, z, data, plan) {
  let c = C.crust;
  c = mix3(c, C.damp, Math.max(0, fbm2(x * 0.05, z * 0.05, 71, 3) - 0.55) * 2.2);
  // Dust and soot settle round the works, thickest against its walls.
  const b = plan.bounds;
  const near = rectDist(x, z, b);
  c = mix3(c, C.buff, Math.max(0, 1 - near / 60) * 0.5 + Math.max(0, fbm2(x * 0.03, z * 0.03, 73, 2) - 0.5) * 0.5);
  c = mix3(c, C.soot, Math.max(0, 1 - near / 14) * 0.55);
  c = mix3(c, C.far, smooth(150, 380, Math.hypot(x, z)) * 0.8);
  // The way people and wheels take: the pad to the spawn's ground, and that to the charge door.
  for (const road of data.roads || []) {
    for (let i = 0; i < road.pts.length - 1; i++) {
      const [ax, az] = road.pts[i], [bx, bz] = road.pts[i + 1];
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      const d = Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
      c = mix3(c, C.grey, Math.max(0, 1 - d / (road.width * 0.9)) * 0.6);
    }
  }
  for (const hill of plan.hills) {
    const d = hillDepth(hill, x, z);
    if (d < -6) continue;
    // The heap's own stuff, and what has rolled and washed off its foot onto the crust.
    const k = smooth(-6, 1.5, d);
    const n = fbm2(x * 0.12, z * 0.12, 81, 3);
    const body = hill.kind === 'ore' ? mix3(C.ore, C.oreDark, n) : mix3(C.slag, C.slagPale, Math.max(0, n - 0.45) * 2.2);
    c = mix3(c, body, k);
  }
  return c;
}

/** The ground from above at a point, sRGB 0 to 255: what the 3D Off map paints where no mesh stands (tools/gen-pixel-maps.mjs). */
export function mapGround(x, z, data, plan) {
  const c = new THREE.Color(...groundTint(x, z, data, plan)).convertLinearToSRGB();
  return [c.r * 255, c.g * 255, c.b * 255];
}

export function buildKettleTerrainGeometry(field, data, plan) {
  const axis = axisLines();
  const n = axis.length;
  const positions = new Float32Array(n * n * 3);
  const uvs = new Float32Array(n * n * 2);
  const colors = new Float32Array(n * n * 3);
  const TILE = 9;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = axis[i], z = axis[j], k = j * n + i;
      // A vertex on a room's own plane is the YARD's corner of that cell, so it takes the yard's height, never the floor's.
      positions.set([x, field.outside(x, z), z], k * 3);
      uvs.set([x / TILE, z / TILE], k * 2);
      colors.set(groundTint(x, z, data, plan), k * 3);
    }
  }
  const rooms = plan.volumes.map(v => v.rect);
  const index = [];
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const cx = (axis[i] + axis[i + 1]) / 2, cz = (axis[j] + axis[j + 1]) / 2;
      if (rooms.some(r => cx > r.minX && cx < r.maxX && cz > r.minZ && cz < r.maxZ)) continue;   // a room's floor is the works' own
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      // Split along the contour: a slope the sun only grazes is then lit in bands, not in steps.
      const y = q => positions[q * 3 + 1];
      if (Math.abs(y(a) - y(d)) < Math.abs(y(b) - y(c))) index.push(a, c, d, a, d, b);
      else index.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(), 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/* ------------------------------------------------------------------ the ground's surface */

/** Metres over which the ground's map lies, and how fine it is. */
const MAP_SQUARE = 256, MAP_N = 512;

/**
 * WHAT LIES WHERE, half a metre at a time over the walk: R how much the yard's cinder and soot covers the crust, G slag, B ore, A the wheel
 * ruts of the roads (0.5 untouched ground, lower a rut's floor, higher the bank thrown up beside it).
 */
function groundMap(data, plan) {
  const px = new Uint8Array(MAP_N * MAP_N * 4);
  const cell = MAP_SQUARE / MAP_N, half = MAP_SQUARE / 2;
  const segs = (data.roads || []).flatMap((r, n) => r.pts.slice(0, -1).map((a, i) => ({ a, b: r.pts[i + 1], w: r.width, n })));
  for (let j = 0; j < MAP_N; j++) {
    for (let i = 0; i < MAP_N; i++) {
      const x = -half + (i + 0.5) * cell, z = -half + (j + 0.5) * cell, k = (j * MAP_N + i) * 4;
      const near = rectDist(x, z, plan.bounds);
      const n = fbm2(x * 0.09, z * 0.09, 91, 3), n2 = fbm2(x * 0.32, z * 0.32, 93, 2);
      let cinder = Math.max(0, 1 - near / 34) * 0.95 + (n - 0.5) * 1.3 + (n2 - 0.5) * 0.35 - 0.1;
      let rut = 0;
      for (const s of segs) {
        const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L = Math.hypot(dx, dz);
        const t = Math.max(-0.06, Math.min(1.02, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (L * L)));
        const px2 = s.a[0] + dx * t, pz2 = s.a[1] + dz * t;
        const d = Math.hypot(x - px2, z - pz2);
        const side = ((x - s.a[0]) * dz - (z - s.a[1]) * dx) / L + (fbm2(t * L * 0.09, s.n * 7.7, 95, 2) - 0.5) * 1.1;
        cinder = Math.max(cinder, 1.15 - (d - s.w * 0.32 + (n2 - 0.5) * 1.6) / 1.5);
        if (t > 0 && t < 1) {
          const g = Math.abs(Math.abs(side) - 0.82);
          const wear = 0.55 + 0.45 * smooth(0.3, 0.6, fbm2(t * L * 0.3, side > 0 ? 3 : 9, 97, 2));
          if (g < 0.32) rut = Math.min(rut, -(1 - smooth(0.1, 0.32, g)) * wear);
          else if (g < 0.85 && rut >= 0) rut = Math.max(rut, smooth(0.32, 0.45, g) * (1 - smooth(0.45, 0.85, g)) * 0.5 * wear);
        }
      }
      let slag = 0, ore = 0;
      for (const hill of plan.hills) {
        const d = hillDepth(hill, x, z);
        if (d < -9) continue;
        const w = smooth(-6.5, 0.4, d + (n - 0.5) * 7 + (n2 - 0.5) * 3);
        if (hill.kind === 'ore') ore = Math.max(ore, w); else slag = Math.max(slag, w);
      }
      px[k] = 255 * Math.max(0, Math.min(1, cinder)); px[k + 1] = 255 * slag; px[k + 2] = 255 * ore; px[k + 3] = 127.5 + 127 * Math.max(-1, Math.min(1, rut));
    }
  }
  const t = new THREE.DataTexture(px, MAP_N, MAP_N, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/**
 * THE GROUND: the soda flat's own crust, photographed; the works' cinder and clinker trodden into it round the building and along the roads; the
 * two heaps in the stuff they are made of; the far mesas in bedded rock. The scans carry their height (B of each `_n`), so one gives way to the
 * next through its hollows, and rain lies in the lowest of it with the sky in it.
 */
export function createKettleGround(field, data, plan) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true });
  mat.name = 'kettle-ground';
  const map = groundMap(data, plan);
  mat.userData.groundMap = map;
  const crustC = picture('crust_c'), crustN = picture('crust_n'), cinderC = picture('cinder_c'), cinderN = picture('cinder_n');
  // WebGPU gives a shader sixteen pictures and the light, the sky and the bake take ten of them: the heaps are the cinder's own scan, tinted, so
  // there is room (verify:shaders counts).
  const rockC = picture('rock_c');
  const F = {};
  const ground = () => Fn(() => {
    const P = positionWorld.xz.toVar(), Y = positionWorld.y;
    const D = length(positionWorld.sub(cameraPosition)).toVar('ktGD');
    const dx = dFdx(P).toVar(), dy = dFdy(P).toVar();
    const m = texture(map, P.div(MAP_SQUARE).add(0.5)).level(0).toVar('ktGM');
    const slow = weatherFbm(P.mul(0.045)).toVar(), mid = weatherFbm(P.mul(0.31).add(3.1)).toVar();
    // One reading at true size and one turned and half as big again, by patches: no plate of the crust comes round twice in a row.
    const turned = p => vec2(p.x.mul(0.8).add(p.y.mul(0.6)), p.x.mul(-0.6).add(p.y.mul(0.8)));
    const w2 = smoothstep(0.42, 0.6, weatherNoise(P.mul(0.13).add(8.3))).toVar();
    const C = vec3(0.0).toVar('ktGC'), N = vec3(0.5, 0.5, 0.5).toVar('ktGN');
    const lay = (c, n, tile) => {
      const a = P.div(tile).toVar(), ax = dx.div(tile), ay = dy.div(tile);
      const cc = texture(c, a).grad(ax, ay).rgb.toVar(), nn = texture(n, a).grad(ax, ay).rgb.toVar();
      If(w2.greaterThan(0.01), () => {
        const b = turned(P).div(tile * 1.47).add(0.37).toVar(), bx = turned(dx).div(tile * 1.47), by = turned(dy).div(tile * 1.47);
        cc.assign(mix(cc, texture(c, b).grad(bx, by).rgb, w2));
        nn.assign(mix(nn, texture(n, b).grad(bx, by).rgb, w2));
      });
      return [cc, nn];
    };
    const heap = max(m.g, m.b).toVar('ktHeap');
    const far = smoothstep(150.0, 215.0, length(P)).toVar('ktFar');
    const cin = float(0.0).toVar('ktCin');
    If(heap.lessThan(0.995), () => {
      const [cc, cn] = lay(crustC, crustN, 4.0);
      // The flat is not one white: buff where dust has blown, grey where the water stood last.
      cc.mulAssign(mix(vec3(0.84, 0.8, 0.72), vec3(1.12, 1.1, 1.06), smoothstep(0.3, 0.7, slow)));
      cc.mulAssign(mid.mul(0.3).add(0.85));
      C.assign(cc); N.assign(cn);
      If(m.r.greaterThan(0.003), () => {
        const [kc, kn] = lay(cinderC, cinderN, 2.6);
        const k = smoothstep(0.38, 0.62, m.r.add(kn.b.sub(cn.b).mul(0.45)).add(mid.sub(0.5).mul(0.25))).toVar();
        cin.assign(k);
        // Trodden: finer, darker and flatter than where it was tipped.
        C.assign(mix(cc, kc.mul(slow.mul(0.4).add(0.72)), k)); N.assign(mix(cn, kn, k));
      });
    });
    If(heap.greaterThan(0.004), () => {
      const near = P.div(2.6), wide = turned(P).div(6.1).add(0.21), nx = dx.div(2.6), ny = dy.div(2.6), wx = turned(dx).div(6.1), wy = turned(dy).div(6.1);
      const n = texture(cinderN, near).grad(nx, ny).rgb.toVar(), n2 = texture(cinderN, wide).grad(wx, wy).rgb.toVar();
      const h = mix(texture(cinderC, near).grad(nx, ny).rgb, texture(cinderC, wide).grad(wx, wy).rgb, 0.45).toVar();
      If(m.g.greaterThan(m.b), () => {
        // Tipped a pot at a time: ash-grey tongues down a black slope, rust where iron went out with it.
        h.mulAssign(mix(vec3(0.42, 0.42, 0.45), vec3(1.25, 1.22, 1.18), smoothstep(0.5, 0.72, slow.mul(0.6).add(mid.mul(0.45)))));
        h.mulAssign(mix(vec3(1.0), vec3(1.5, 0.95, 0.65), smoothstep(0.6, 0.75, weatherNoise(P.mul(0.21).add(40.0))).mul(0.6)));
      }).Else(() => {
        // Ore: all one red under its own light and shade.
        h.assign(vec3(1.25, 0.52, 0.31).mul(dot(h, vec3(0.3, 0.59, 0.11))).mul(slow.mul(0.8).add(0.65)));
      });
      const k = smoothstep(0.3, 0.7, heap.add(mid.sub(0.5).mul(0.4)).add(n.b.sub(0.5).mul(0.2))).toVar();
      C.assign(mix(C, h, k));
      N.assign(mix(N, vec3(mix(n.xy, n2.xy, 0.5).sub(0.5).mul(1.7).add(0.5), 0.6), k));
    });
    If(far.greaterThan(0.002), () => {
      // Bedded rock, read across the face it stands in; scree and blown soda lie where it is flat.
      const Nw = abs(normalize(cross(dFdx(positionWorld), dFdy(positionWorld)))).toVar();
      const s = select(Nw.x.greaterThan(Nw.z), P.y, P.x);
      const bed = vec2(s.div(46.0), Y.div(21.0).add(weatherNoise(P.mul(0.012)).mul(0.25)));
      const r = texture(rockC, bed).rgb.mul(texture(rockC, vec2(s.div(11.0), Y.div(6.0))).rgb.mul(1.6).add(0.45)).toVar();
      const band = weatherNoise(vec2(Y.mul(0.55), s.mul(0.004))).mul(0.5).add(0.72);
      const wall = smoothstep(0.98, 0.86, Nw.y);
      C.assign(mix(C, mix(vec3(0.27, 0.225, 0.165), r.mul(band).mul(vec3(1.0, 0.86, 0.7)), wall), far));
      N.assign(mix(N, vec3(0.5, 0.5, 0.6), far));
    });
    // The roads' ruts: packed, darker, holding water after everything else has dried.
    const rut = float(0.5).sub(m.a).mul(2.0).max(0.0).toVar('ktRut');
    C.mulAssign(rut.mul(-0.32).add(1.0));
    const low = float(0.62).sub(N.z).add(rut.mul(0.5)).toVar();
    const pond = smoothstep(0.7, 0.8, weatherFbm(P.mul(0.083).add(vec2(31.7, 4.4))).add(mid.sub(0.5).mul(0.22)).add(low.mul(0.12)).add(rut.mul(0.07))).mul(float(1.0).sub(heap)).mul(float(1.0).sub(far)).toVar('ktDampG');
    const wet = pond.mul(smoothstep(-0.02, 0.09, low.add(pond.sub(0.75).mul(0.35)))).mul(smoothstep(120.0, 60.0, D)).toVar('ktWet');
    C.mulAssign(mix(vec3(1.0), vec3(0.56, 0.54, 0.51), pond));
    C.mulAssign(mix(1.0, 0.42, wet));
    Object.assign(F, { D, m, N, heap, far, wet, pond, cin, map: true });
    return C;
  })();
  addPatch(mat, {
    key: 'kettle-ground',
    setup() { for (const k in F) delete F[k]; },
    // The vertex colour is the map's and the bake's; it is multiplied in after this, so it is taken out here.
    color: () => vec4(ground().div(max(attribute('color', 'vec3'), 0.01)), 1.0),
    roughness: r => Fn(() => (F.map ? mix(mix(float(0.96).sub(F.N.z.mul(0.12)), 0.6, F.pond), 0.03, F.wet) : r))(),
    normal: n => Fn(() => {
      if (!F.map) return n;
      const t = F.N.xy.mul(2.0).sub(1.0).mul(mix(1.15, 1.6, F.heap)).mul(float(1.0).sub(F.far)).toVar();
      // The ruts' own walls, from the map's slope.
      const e = 0.25, q = positionWorld.xz.div(MAP_SQUARE).add(0.5), o = e / MAP_SQUARE;
      const near = smoothstep(70.0, 40.0, F.D);
      const at = (x, y) => texture(map, q.add(vec2(x, y))).level(0).a;
      t.subAssign(vec2(at(o, 0).sub(at(-o, 0)), at(0, o).sub(at(0, -o))).mul(0.55).mul(near));
      t.mulAssign(float(1.0).sub(F.wet));
      return normalize(n.add(cameraViewMatrix.mul(vec4(t.x, 0.0, t.y, 0.0)).xyz));
    })()
  });
  return mat;
}
