/**
 * ship-exterior.js — The Avalon seen from outside, and where it sets down.
 *
 * Aboard, the Avalon is its interior (`ship.js`): plating with rooms inside it
 * and nothing drawn on the outside, because nobody has ever stood out there.
 * The voyage changes that. The ship flies to a world, lands on it, and the
 * player walks out of the airlock onto the ground — at which point they can
 * turn round and look at what they arrived in. This file builds that.
 *
 * WHAT IT IS. A long, low, forty-year-old freighter, sand-scoured and rusting:
 *   - a chiselled wedge NOSE, lofted from a handful of faceted cross-sections,
 *     with a channel run down each flank, armour plates bolted to its facets
 *     and a pair of chin guns poking forward under the blunt tip;
 *   - a raised faceted COCKPIT where the nose meets the body, with slit ports;
 *   - a boxy MID-BODY of panelled plate, strakes, vents and pipe runs, a dorsal
 *     spine, a turret hump aft with its mast, and deck cargo lashed on the
 *     roof — two tarped crates and a rack of canisters;
 *   - FOUR ENGINE NACELLES, two stacked on each flank at the stern, banded
 *     cowlings streaked with rust, dark intakes and nozzle bells past the hull;
 *   - three splayed LANDING LEGS a side on hydraulic rams, standing on skids,
 *     and the grated STAIR down from the airlock hatch.
 *
 * THE SAME SHIP, WHERE IT MATTERS. The flank plate is the interior's plate
 * (`OUT_X`), the hatch is `AIRLOCK_HATCH` cut through it, the portholes are
 * `HULL_WINDOWS`. The shell is longer than the rooms — a nose forward of the
 * bridge, engines aft of the engine room — because a freighter is, and because
 * it is never drawn while the player is inside it.
 *
 * SHIP-LOCAL COORDINATES, as aboard: +z is the bow, +x starboard, the deck at
 * y = 0. `landingMatrix` places the whole thing in a world.
 *
 * ONE MESH PER MATERIAL. Everything that never moves is built from shared
 * primitives and lofts, UV'd in metres, and baked with `mergeStatic`. The legs
 * and the stair are rebuilt by `fitToGround` for the ground under them, merged
 * the same way, into two more meshes.
 *
 * NO LIGHTS. `hatchLamp` is a description the voyage hands to the world's own
 * lamp pool; a PointLight appearing in a world recompiles every material in
 * view. Everything that glows here is an unlit material, and dim.
 */

import * as THREE from "three";
import * as BufferGeometryUtils from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { AIRLOCK_HATCH } from "./ship-rooms.js";
import { OUT_X, BARREL_TIP_Z, STERN_Z, NAC, KEYS, F, hullRing, paramsAt, bottomAt, quadInto, avalonParts } from "../shared/avalon-shape.js";
import { platedMetal, buildMaterial, texSize, mergeStatic, canvas2d, makeRng } from "./materials/pbr-kit.js";
import { addDustCover } from "./erebus/surfaces.js";

/** Where the ramp meets the hull: the hatch sill, on the starboard plate. */
export const HATCH_SILL = {
  x: OUT_X,
  y: AIRLOCK_HATCH.y - AIRLOCK_HATCH.h / 2,
  z: AIRLOCK_HATCH.z
};

/** How far the ramp reaches out from the plate, and how wide it is. */
const RAMP_RUN = 4.2;
const RAMP_W = 1.6;

/**
 * The deck stands this far above the highest ground under the ship: the belly
 * rides about a metre and a half up on its legs, and the stair from the hatch
 * is a steep one.
 */
export const DECK_CLEARANCE = 2.6;

/**
 * Everything the ship occupies on the ground, in ship-local x/z: the hull with
 * its nose, nacelles and legs, and the ramp. `landingTransform` turns these
 * into world boxes for the walk, and `solveLanding` keeps them clear of the
 * world.
 */
export const SHIP_FOOTPRINT = {
  body: {
    minX: -(NAC.x + NAC.band) - 0.1, maxX: NAC.x + NAC.band + 0.1,
    minZ: NAC.front - NAC.len - 0.15, maxZ: BARREL_TIP_Z + 0.1
  },
  ramp: {
    minX: OUT_X, maxX: OUT_X + RAMP_RUN - 0.6,
    minZ: AIRLOCK_HATCH.z - RAMP_W / 2 - 0.1, maxZ: AIRLOCK_HATCH.z + RAMP_W / 2 + 0.1
  }
};

/**
 * Where a player stands once they have walked down the ramp: a pace clear of
 * its foot, square to the hatch.
 */
export const RAMP_FOOT = { x: OUT_X + RAMP_RUN + 0.9, z: AIRLOCK_HATCH.z };

/* ------------------------------------------------------------ triangle kit */

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** Cap a ring (CCW in x/y) with a flat face whose normal points along ±z. */
function capTris(ring, facing) {
  const faces = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
  return faces.map(([a, b, c]) => {
    const A = ring[a], B = ring[b], C = ring[c];
    const nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    return nz * facing >= 0 ? [A, B, C] : [A, C, B];
  });
}

/**
 * Loft consecutive rings (same point count, CCW, increasing z) into a closed
 * faceted solid. `skip(i, k)` leaves a facet out so the caller can cut it.
 */
function loftTris(rings, { capStart = true, capEnd = true, skip = null } = {}) {
  const tris = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1], n = A.length;
    for (let k = 0; k < n; k++) {
      if (skip && skip(i, k)) continue;
      const k1 = (k + 1) % n;
      quadInto(tris, A[k], A[k1], B[k1], B[k]);
    }
  }
  if (capStart) tris.push(...capTris(rings[0], -1));
  if (capEnd) tris.push(...capTris(rings[rings.length - 1], 1));
  return tris;
}

/** Non-indexed geometry from triangles; flat normals, so every facet reads. */
function triGeo(tris) {
  const pos = new Float32Array(tris.length * 9);
  let o = 0;
  for (const t of tris) for (const p of t) { pos[o++] = p[0]; pos[o++] = p[1]; pos[o++] = p[2]; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tris.length * 6), 2));
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------- UVs in metres */

/**
 * Box-project a geometry's UVs in the frame `matrix` puts it in, at `s`
 * metres a tile: the same texel density on every part, the way the interior
 * does it with `applyWorldUVs` (which is keyed on material, where this is
 * keyed on mesh so a lathe can keep its own cylindrical UVs).
 */
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
function boxUV(geo, matrix, s) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  if (!pos || !nor) return geo;
  const uv = new Float32Array(pos.count * 2);
  _nm.getNormalMatrix(matrix);
  for (let i = 0; i < pos.count; i++) {
    _p.fromBufferAttribute(pos, i).applyMatrix4(matrix);
    _n.fromBufferAttribute(nor, i).applyMatrix3(_nm);
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
    let u, v;
    if (ax >= ay && ax >= az) { u = _p.z * Math.sign(_n.x || 1); v = _p.y; }
    else if (ay >= az) { u = _p.x; v = _p.z * Math.sign(_n.y || 1); }
    else { u = -_p.x * Math.sign(_n.z || 1); v = _p.y; }
    uv[i * 2] = u / s;
    uv[i * 2 + 1] = v / s;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function projectUVs(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const m = new THREE.Matrix4();
  root.traverse(o => {
    if (!o.isMesh || o.userData.keepUV) return;
    const s = o.material?.userData?.tile;
    if (!s) return;
    o.geometry = boxUV(o.geometry.clone(), m.multiplyMatrices(inv, o.matrixWorld), s);
  });
}

/* --------------------------------------------------------------- materials */

/**
 * The outside of the ship has its own plate. The interior's materials are the
 * ship in service; this is the ship after forty years parked in the open:
 * paint chalked and scoured off the edges, rust bloomed out of the bare metal
 * and run down every flank, grime in every seam, sand on whatever faces up.
 */
function plate({ tile, dust = 0.4, color = 0xffffff, side, ...surf }) {
  const mat = buildMaterial(platedMetal({ size: texSize(512), ...surf }), { repeat: 1, roughness: 1.0 });
  mat.color.setHex(color);
  mat.aoMapIntensity = 0.85;
  mat.userData.tile = tile;
  if (side !== undefined) mat.side = side;
  return dust > 0 ? addDustCover(mat, { amount: dust, sharp: [0.55, 0.92], film: 0.05 }) : mat;
}

/** Olive-drab canvas: a coarse weave, stained and sun-bleached in patches. */
function tarpTexture() {
  const S = 128;
  const c = canvas2d(S, S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const rnd = makeRng(4417);
  const blot = [];
  for (let i = 0; i < 14; i++) blot.push([rnd() * S, rnd() * S, 8 + rnd() * 22, rnd() - 0.4]);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const weave = ((x >> 1) + (y >> 1)) % 2 ? 1.04 : 0.95;
      let k = weave * (0.93 + rnd() * 0.1);
      for (const [bx, by, br, bs] of blot) {
        const dx = Math.min(Math.abs(x - bx), S - Math.abs(x - bx));
        const dy = Math.min(Math.abs(y - by), S - Math.abs(y - by));
        const d = Math.hypot(dx, dy);
        if (d < br) k *= 1 + bs * 0.3 * (1 - d / br);
      }
      const i = (y * S + x) * 4;
      img.data[i] = Math.min(255, 104 * k);
      img.data[i + 1] = Math.min(255, 104 * k);
      img.data[i + 2] = Math.min(255, 72 * k);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** The lock seen through the open hatch: lamp-lit at the top, falling to shadow. */
function hatchGlowTexture() {
  const c = canvas2d(64, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#9c6a36');
  g.addColorStop(0.3, '#6c4829');
  g.addColorStop(1, '#241912');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  // The far wall of the lock and the inner door in silhouette.
  ctx.fillStyle = 'rgba(22, 15, 10, 0.8)';
  ctx.fillRect(0, 0, 6, 128);
  ctx.fillRect(58, 0, 6, 128);
  ctx.fillStyle = 'rgba(34, 23, 14, 0.55)';
  ctx.fillRect(20, 34, 24, 94);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------ build */

/**
 * Build the outside of the Avalon. `M` is the ship's interior (its material
 * set); the shell makes its own plate and borrows only the hazard stripe.
 *
 * Returns the group plus `fitToGround(localGroundAt)`, which reaches the legs
 * and the stair down to the ground the ship is standing over, and `hatchLamp`,
 * the light over the hatch as a description for the world's lamp pool.
 * `localGroundAt(x, z)` answers in ship-local metres (negative: below deck).
 */
export function buildShipExterior(M) {
  const group = new THREE.Group();
  group.name = 'avalon-exterior';
  const shell = new THREE.Group();
  shell.name = 'avalon-shell';
  group.add(shell);

  /* ---- materials ---- */
  const hullMat = plate({ tile: 3.0, paint: '#8d877b', metal: '#a39e94', rust: '#7c4526', panels: 2, seed: 17, weather: 0.9, dust: 0.42 });
  const plateMat = plate({ tile: 2.0, paint: '#8b7759', metal: '#9d968a', rust: '#74401f', panels: 2, seed: 23, weather: 0.88, dust: 0.38, size: texSize(256) });
  const engineMat = plate({ tile: 2.4, paint: '#837b6d', metal: '#958f84', rust: '#86461f', panels: 2, seed: 29, weather: 1.0, dust: 0.3 });
  const darkMat = plate({ tile: 1.5, paint: '#3d3b37', metal: '#6d6860', rust: '#613a21', panels: 3, seed: 41, weather: 0.75, dust: 0.22, size: texSize(256), side: THREE.DoubleSide });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x8e8a82, roughness: 0.38, metalness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b0e11, roughness: 0.14, metalness: 0.85 });
  const tarpMat = new THREE.MeshStandardMaterial({ map: tarpTexture(), roughness: 0.96, metalness: 0.0 });
  tarpMat.userData.tile = 1.3;
  const canMat = new THREE.MeshStandardMaterial({ color: 0x4b5634, roughness: 0.6, metalness: 0.3 });
  const hazardMat = M?.hazardMat || darkMat;
  // Filament light seen from outside: dim and local, never a bloom.
  const hatchGlowMat = new THREE.MeshBasicMaterial({ map: hatchGlowTexture() });
  const portGlowMat = new THREE.MeshBasicMaterial({ color: 0x7a5630 });
  const nozzleGlowMat = new THREE.MeshBasicMaterial({ color: 0x3e2211 });
  const redLamp = new THREE.MeshBasicMaterial({ color: 0xa3301f });
  const greenLamp = new THREE.MeshBasicMaterial({ color: 0x4f7d2a });
  const amberLamp = new THREE.MeshBasicMaterial({ color: 0xa06c2c });

  /** Triangles collected per material, turned into one mesh each at the end. */
  const T = new Map();
  const tri = (mat, tris) => { if (!T.has(mat)) T.set(mat, []); T.get(mat).push(...tris); };

  const add = (geo, mat, opts = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = opts.cast !== false;
    m.receiveShadow = true;
    if (opts.keepUV) m.userData.keepUV = true;
    shell.add(m);
    return m;
  };
  const box = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = add(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    return m;
  };
  const up = new THREE.Vector3(0, 1, 0);
  const cylBetween = (mat, a, b, r, seg = 10, r2 = r) => {
    const A = a.isVector3 ? a : V3(...a), B = b.isVector3 ? b : V3(...b);
    const d = B.clone().sub(A);
    const m = add(new THREE.CylinderGeometry(r2, r, d.length(), seg), mat);
    m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(up, d.normalize());
    return m;
  };
  /* ================================================================ HULL */

  /*
   * The hatch is a real hole in the loft: the starboard lower flank is cut
   * away between the hatch's jambs and rebuilt round the opening, with its
   * reveal lined back to the depth of the plate.
   */
  const H = AIRLOCK_HATCH;
  const hz0 = H.z - H.w / 2, hz1 = H.z + H.w / 2;
  const hy0 = H.y - H.h / 2, hy1 = H.y + H.h / 2;
  const REVEAL_X = OUT_X - 0.36;
  const zs = [STERN_Z, hz0, hz1, ...KEYS.slice(1).map(k => k.z)];
  const rings = zs.map(hullRing);
  const hatchSpan = 1;                       // ring interval hz0 → hz1
  tri(hullMat, loftTris(rings, { skip: (i, k) => i === hatchSpan && k === F.lowFlank }));
  {
    const P = (x, y, z) => [x, y, z], W = OUT_X, p = paramsAt(H.z);
    const q = (a, b, c, d) => { const t = []; quadInto(t, a, b, c, d); return t; };
    // Plate below and above the opening.
    tri(hullMat, q(P(W, p.yCL, hz0), P(W, hy0, hz0), P(W, hy0, hz1), P(W, p.yCL, hz1)));
    tri(hullMat, q(P(W, hy1, hz0), P(W, p.yGB, hz0), P(W, p.yGB, hz1), P(W, hy1, hz1)));
    // The reveal: sill, head and the two jambs, facing into the opening.
    const R = REVEAL_X;
    tri(darkMat, q(P(R, hy0, hz0), P(R, hy0, hz1), P(W, hy0, hz1), P(W, hy0, hz0)));
    tri(darkMat, q(P(R, hy1, hz0), P(W, hy1, hz0), P(W, hy1, hz1), P(R, hy1, hz1)));
    tri(darkMat, q(P(R, hy0, hz0), P(W, hy0, hz0), P(W, hy1, hz0), P(R, hy1, hz0)));
    tri(darkMat, q(P(R, hy0, hz1), P(R, hy1, hz1), P(W, hy1, hz1), P(W, hy0, hz1)));
  }

  /* ================================================================ PARTS */

  /*
   * Everything bolted to the skin, and the engines: `src/shared/avalon-shape.js` has the list, which the landing page's ship is built from too.
   */
  const MAT = {
    hull: hullMat, plate: plateMat, engine: engineMat, dark: darkMat, steel: steelMat, glass: glassMat, tarp: tarpMat, can: canMat, hazard: hazardMat,
    port: portGlowMat, nozzle: nozzleGlowMat, red: redLamp, green: greenLamp, amber: amberLamp
  };
  // Named for what reads the ship without drawing it (tools/lib/avalon-pixels.mjs).
  for (const [name, m] of Object.entries(MAT)) m.name ||= `avalon-${name}`;
  const LIT = new Set(['port', 'nozzle', 'red', 'green', 'amber']);
  const FACE = { '+x': [0, Math.PI / 2], '-x': [0, -Math.PI / 2], '-y': [Math.PI / 2, 0], '+z': [0, 0], '-z': [0, Math.PI] };
  const SEG = 32;
  /** Something flat, looking the way `face` says. */
  const flat = (mat, geo, x, y, z, face) => {
    const m = add(geo, MAT[mat], { cast: false });
    m.position.set(x, y, z);
    m.rotation.set(...FACE[face], 0);
  };
  avalonParts({
    tris: (mat, t) => tri(MAT[mat], t),
    loft: (mat, r) => tri(MAT[mat], loftTris(r)),
    box: (mat, ...at) => box(MAT[mat], ...at),
    rod: (mat, ...at) => cylBetween(MAT[mat], ...at),
    drum: (mat, r0, r1, h, seg, x, y, z, { ry = 0, rz = 0 } = {}) => {
      const m = add(new THREE.CylinderGeometry(r0, r1, h, seg), MAT[mat]);
      m.position.set(x, y, z);
      m.rotation.set(0, ry, rz);
    },
    ball: (mat, r, x, y, z) => add(new THREE.SphereGeometry(r, 8, 6), MAT[mat], { cast: !LIT.has(mat) }).position.set(x, y, z),
    disc: (mat, r, seg, x, y, z, face) => flat(mat, new THREE.CircleGeometry(r, seg), x, y, z, face),
    pane: (mat, w, h, x, y, z, face) => flat(mat, new THREE.PlaneGeometry(w, h), x, y, z, face),
    hoop: (mat, r, thick, x, y, z, side) => {
      const m = add(new THREE.TorusGeometry(r, thick, 6, 18), MAT[mat]);
      m.position.set(x, y, z);
      m.rotation.y = side * Math.PI / 2;
    },
    lathe: (mat, profile, cx, cy, wrap) => {
      const g = new THREE.LatheGeometry(profile.map(([r, a]) => new THREE.Vector2(r, a)), SEG, Math.PI, Math.PI * 2);
      const tile = wrap && MAT[mat].userData.tile;
      if (tile) {
        // UVs in metres: u along the axis, v round the circumference, so rust
        // streaks run down the sides of the cowling the way the rain ran.
        const uv = g.attributes.uv, n = profile.length;
        for (let i = 0; i <= SEG; i++) {
          for (let j = 0; j < n; j++) uv.setXY(i * n + j, profile[j][1] / tile, (i / SEG) * Math.PI * 2 * NAC.r / tile);
        }
      }
      g.rotateX(-Math.PI / 2);
      g.translate(cx, cy, NAC.front);
      add(g, MAT[mat], tile ? { keepUV: true } : {});
    }
  });

  /* ---- the lock seen through the open hatch ---- */
  {
    const glow = add(new THREE.PlaneGeometry(H.w, H.h), hatchGlowMat, { cast: false });
    glow.position.set(REVEAL_X, H.y, H.z);
    glow.rotation.y = Math.PI / 2;
  }
  const hatchLamp = {
    local: new THREE.Vector3(OUT_X + 0.7, H.y + H.h / 2 + 0.3, H.z),
    color: 0xffc27a, intensity: 1.6, distance: 9, decay: 1.6
  };

  /* ---- bake ---- */
  for (const [mat, tris] of T) add(triGeo(tris), mat);
  projectUVs(shell);
  mergeStatic(shell);

  /* ============================================================ LEGS, STAIR */

  /*
   * The legs and the stair are rebuilt for the ground under them each time
   * the ship sets down, merged into one mesh per material. They are left
   * out of the bake.
   */
  const rig = new THREE.Group();
  rig.name = 'avalon-rig';
  rig.userData.noMerge = true;
  group.add(rig);
  const rigDark = new THREE.Mesh(new THREE.BufferGeometry(), darkMat);
  const rigSteel = new THREE.Mesh(new THREE.BufferGeometry(), steelMat);
  for (const m of [rigDark, rigSteel]) { m.castShadow = true; m.receiveShadow = true; rig.add(m); }

  const nacBottom = NAC.ys[0] - NAC.r;
  const LEGS = [
    { z: 9.4, hipX: 1.8, footX: 3.3 },
    { z: 1.0, hipX: 4.2, footX: 6.5 },
    { z: -13.2, hipX: 6.45, footX: 7.5, hipY: nacBottom + 0.12 }
  ];

  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _one = new THREE.Vector3(1, 1, 1);
  const place = (geo, pos, rot) => geo.applyMatrix4(_m4.compose(pos, rot ? _q.setFromEuler(_e.set(...rot)) : _q.identity(), _one));
  const gBox = (w, h, d, pos, rot) => place(new THREE.BoxGeometry(w, h, d), pos, rot);
  const gCyl = (a, b, r, seg = 10, r2 = r) => {
    const d = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r2, r, d.length(), seg);
    return g.applyMatrix4(_m4.compose(a.clone().addScaledVector(d, 0.5), _q.setFromUnitVectors(up, d.normalize()), _one));
  };
  /** A square beam from a to b: `w` held horizontal, `d` in the vertical plane. */
  const gBeam = (a, b, w, d) => {
    const len = a.distanceTo(b);
    const y = b.clone().sub(a).normalize();
    let x = new THREE.Vector3(0, 1, 0).cross(y);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
    x.normalize();
    const z = new THREE.Vector3().crossVectors(x, y).normalize();
    _q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    return new THREE.BoxGeometry(w, len, d).applyMatrix4(_m4.compose(a.clone().add(b).multiplyScalar(0.5), _q, _one));
  };

  function buildLeg(parts, L, sx, groundAt) {
    const hipY = L.hipY ?? bottomAt(L.hipX, L.z);
    const hip = V3(sx * L.hipX, hipY, L.z);
    const g = groundAt(sx * L.footX, L.z);
    const ankle = V3(sx * L.footX, g + 0.36, L.z);
    const knee = V3(sx * (L.footX + 0.22), Math.max(hipY - 0.5, ankle.y + 0.6), L.z);
    const mid = knee.clone().lerp(ankle, 0.52);
    const D = parts.dark, S = parts.steel;
    D.push(gBox(0.55, 0.34, 0.8, V3(hip.x, hipY - 0.08, L.z)));
    D.push(gBeam(hip, knee, 0.32, 0.3));
    D.push(gCyl(V3(knee.x, knee.y, L.z - 0.3), V3(knee.x, knee.y, L.z + 0.3), 0.2, 10));
    D.push(gCyl(knee, mid, 0.17, 10));
    D.push(gCyl(mid.clone().addScaledVector(up, 0.02), mid.clone().addScaledVector(up, -0.06), 0.2, 10));
    S.push(gCyl(mid, ankle, 0.1, 10));
    D.push(gBox(0.34, 0.3, 0.42, ankle));
    // The skid: a plate, a rib, and toe plates turned up at both ends.
    D.push(gBox(0.8, 0.1, 1.9, V3(ankle.x, g + 0.05, L.z)));
    D.push(gBox(0.12, 0.22, 1.5, V3(ankle.x, g + 0.2, L.z)));
    D.push(gBox(0.8, 0.08, 0.5, V3(ankle.x, g + 0.18, L.z + 1.13), [-0.6, 0, 0]));
    D.push(gBox(0.8, 0.08, 0.5, V3(ankle.x, g + 0.18, L.z - 1.13), [0.6, 0, 0]));
    for (const dz of [-0.62, 0.62]) D.push(gCyl(ankle, V3(ankle.x, g + 0.12, L.z + dz), 0.045, 6));
    // The ram: from the hull outboard of the hip to the lower strut.
    const ax = L.hipX + 0.9;
    const aY = L.hipY !== undefined ? L.hipY + 0.05 : bottomAt(ax, L.z) + 0.02;
    const A = V3(sx * ax, aY, L.z + 0.34);
    const B = knee.clone().lerp(ankle, 0.35).add(V3(0, 0, 0.34));
    const Mr = A.clone().lerp(B, 0.55);
    D.push(gBox(0.3, 0.2, 0.3, V3(A.x, A.y - 0.05, A.z)));
    D.push(gCyl(A, Mr, 0.12, 10));
    S.push(gCyl(Mr, B, 0.055, 8));
  }

  function buildStair(parts, groundAt) {
    const D = parts.dark, S = parts.steel;
    const top = V3(HATCH_SILL.x + 0.02, HATCH_SILL.y, HATCH_SILL.z);
    const footX = HATCH_SILL.x + RAMP_RUN;
    const footY = groundAt(footX, HATCH_SILL.z) + 0.03;
    const foot = V3(footX, footY, HATCH_SILL.z);
    const drop = Math.max(0.3, top.y - footY);
    const hw = RAMP_W / 2;
    // Stringers.
    for (const s of [-1, 1]) {
      const dz = s * (hw - 0.05);
      D.push(gBeam(V3(top.x, top.y - 0.12, top.z + dz), V3(foot.x, foot.y + 0.02, foot.z + dz), 0.06, 0.28));
    }
    // Grated treads: three slats a step.
    const n = Math.max(4, Math.round(drop / 0.24));
    const run = RAMP_RUN / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.6) / n;
      const x = top.x + (foot.x - top.x) * t, y = top.y + (foot.y - top.y) * t + 0.04;
      for (let k = 0; k < 3; k++) {
        D.push(gBox(run * 0.24, 0.035, RAMP_W - 0.14, V3(x - run * 0.3 + k * run * 0.3, y, top.z)));
      }
    }
    D.push(gBox(0.6, 0.06, RAMP_W, V3(foot.x + 0.1, footY + 0.03, foot.z)));
    // Handrails: posts at the head, the middle and the foot, a top rail and a knee rail.
    const posts = [0.05, 0.5, 0.95];
    for (const s of [-1, 1]) {
      const dz = s * (hw - 0.02);
      const base = posts.map(t => V3(top.x + (foot.x - top.x) * t, top.y + (foot.y - top.y) * t, top.z + dz));
      for (const b of base) S.push(gCyl(b, b.clone().add(V3(0, 1.0, 0)), 0.026, 6));
      for (const hgt of [1.0, 0.52]) {
        S.push(gCyl(base[0].clone().add(V3(0, hgt, 0)), base[2].clone().add(V3(0, hgt, 0)), 0.024, 6));
      }
    }
  }

  function setRig(mesh, geos) {
    const flat = geos.map(g => {
      const f = g.index ? g.toNonIndexed() : g;
      if (f !== g) g.dispose();
      for (const k of Object.keys(f.attributes)) if (!['position', 'normal', 'uv'].includes(k)) f.deleteAttribute(k);
      return f;
    });
    const merged = BufferGeometryUtils.mergeGeometries(flat, false);
    for (const g of flat) g.dispose();
    if (!merged) return;
    if (mesh.material.userData.tile) boxUV(merged, new THREE.Matrix4(), mesh.material.userData.tile);
    merged.setAttribute('uv1', merged.attributes.uv);
    mesh.geometry.dispose();
    mesh.geometry = merged;
  }

  /**
   * Reach the legs and the stair down to the ground. `groundAt(x, z)` is the
   * ground height in ship-local metres (negative: below the deck).
   */
  function fitToGround(groundAt) {
    const parts = { dark: [], steel: [] };
    for (const L of LEGS) for (const sx of [-1, 1]) buildLeg(parts, L, sx, groundAt);
    buildStair(parts, groundAt);
    setRig(rigDark, parts.dark);
    setRig(rigSteel, parts.steel);
  }
  // Stand it on level ground until it is told otherwise.
  fitToGround(() => -DECK_CLEARANCE);

  return { group, fitToGround, hatchLamp };
}

/* ---------------------------------------------------------------- placement */

const _up = new THREE.Vector3(0, 1, 0);

/**
 * The transform that stands the ship at `landing`: ship-local → world.
 * Rotation is about y only, which is how a ship sits on the ground.
 */
export function landingMatrix(landing, out = new THREE.Matrix4()) {
  const q = new THREE.Quaternion().setFromAxisAngle(_up, landing.yaw);
  return out.compose(new THREE.Vector3(landing.x, landing.deckY, landing.z), q, new THREE.Vector3(1, 1, 1));
}

/** A ship-local point in world coordinates (x, z only, plus y). */
export function localToWorld(landing, x, y, z) {
  const c = Math.cos(landing.yaw), s = Math.sin(landing.yaw);
  return { x: landing.x + x * c + z * s, y: landing.deckY + y, z: landing.z - x * s + z * c };
}

/** A ship-local rectangle as a world-axis box. Exact for a yaw on the quarter turn. */
export function localRectToWorld(landing, r) {
  const pts = [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]]
    .map(([x, z]) => localToWorld(landing, x, 0, z));
  return {
    minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)),
    minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z))
  };
}

/** The boxes the walk collides with once the ship is down. */
export function shipWorldColliders(landing) {
  return [
    localRectToWorld(landing, SHIP_FOOTPRINT.body),
    localRectToWorld(landing, SHIP_FOOTPRINT.ramp)
  ];
}

/* ------------------------------------------------------------ landing solver */

function boxHitsCollider(b, c, margin) {
  if (c.radius !== undefined) {
    const cx = Math.max(b.minX, Math.min(c.x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(c.z, b.maxZ));
    return Math.hypot(cx - c.x, cz - c.z) < c.radius + margin;
  }
  if (c.minX === undefined) return false;
  return b.minX - margin < c.maxX && b.maxX + margin > c.minX &&
         b.minZ - margin < c.maxZ && b.maxZ + margin > c.minZ;
}

/**
 * Pick where the Avalon sets down on `world`, and which way it faces.
 *
 * WHAT THE WORLD ALREADY HAS DECIDES IT. The ship is built to stand on its
 * legs on open ground, so the solver starts at `prefer` (a landing pad, where
 * a world has one) and spirals outward until it finds a spot where:
 *   - nothing the walk collides with, and no landmark's declared footprint,
 *     is under the hull, the ramp or the patch of ground at the ramp's foot;
 *   - the ground under the hull is level enough for the legs to take up
 *     (it is never pitched; a ship stands level and its legs reach down);
 *   - the ramp's foot is inside the walkable bounds.
 * The heading is chosen so the ramp comes down facing `faceToward` — the
 * benches, or the first pylon — on the quarter turn, so the hull's collider
 * box is exact. Every quarter turn is tried before the solver moves on.
 */
export function solveLanding(world, { prefer, faceToward, bounds = 96 } = {}) {
  const colliders = world.colliders || [];
  const landmarks = (world.data?.landmarks || []).filter(l => l.radius && l.asset !== 'landing-pad');
  const sites = world.data?.sites || [];
  const obstacles = [
    ...colliders,
    ...landmarks.map(l => ({ x: l.pos[0], z: l.pos[2], radius: l.radius * (l.scale || 1) })),
    ...sites.map(s => ({ x: s.pos[0], z: s.pos[2], radius: 3.2 }))
  ];
  const heightAt = (x, z) => world.getTerrainHeight(x, z);

  const px = prefer?.x ?? 0, pz = prefer?.z ?? 0;
  const tx = faceToward?.x ?? 0, tz = faceToward?.z ?? 0;
  // Starboard is ship-local +x, which a yaw of θ turns to world (cos θ, −sin θ).
  const want = Math.atan2(-(tz - pz), tx - px);
  const snapped = Math.round(want / (Math.PI / 2)) * (Math.PI / 2);
  const yaws = [0, 1, -1, 2].map(k => snapped + k * Math.PI / 2);

  // Room to step off the ramp and look about: a player should not walk down
  // it face-first into a stockpile.
  const standClear = {
    minX: RAMP_FOOT.x - 1.4, maxX: RAMP_FOOT.x + 4.5,
    minZ: RAMP_FOOT.z - 2.2, maxZ: RAMP_FOOT.z + 2.2
  };

  const tryAt = (x, z, yaw) => {
    const probe = { x, z, yaw, deckY: 0 };
    const rects = [SHIP_FOOTPRINT.body, SHIP_FOOTPRINT.ramp, standClear].map(r => localRectToWorld(probe, r));
    for (const r of rects) {
      if (r.minX < -bounds || r.maxX > bounds || r.minZ < -bounds || r.maxZ > bounds) return null;
      for (const c of obstacles) if (boxHitsCollider(r, c, 0.6)) return null;
    }
    // Level enough? Sample the ground under the hull.
    let lo = Infinity, hi = -Infinity;
    const B = SHIP_FOOTPRINT.body;
    for (let i = 0; i <= 6; i++) {
      for (let j = 0; j <= 10; j++) {
        const lx = B.minX + (B.maxX - B.minX) * (i / 6);
        const lz = B.minZ + (B.maxZ - B.minZ) * (j / 10);
        const w = localToWorld(probe, lx, 0, lz);
        const h = heightAt(w.x, w.z);
        lo = Math.min(lo, h); hi = Math.max(hi, h);
      }
    }
    if (hi - lo > 2.2) return null;
    const foot = localToWorld(probe, RAMP_FOOT.x, 0, RAMP_FOOT.z);
    const footY = heightAt(foot.x, foot.z);
    const deckY = hi + DECK_CLEARANCE;
    // The ramp must come DOWN to the ground, and not by a cliff.
    if (deckY + HATCH_SILL.y - footY > 4.2) return null;
    return { x, z, yaw, deckY, groundHi: hi, groundLo: lo };
  };

  // Facing the way it should matters more than a few metres: each heading is
  // tried near the preferred spot before any heading is tried further out.
  const search = (yawList, r0, r1) => {
    for (let r = r0; r <= r1; r += 2) {
      const n = r === 0 ? 1 : Math.max(8, Math.round((2 * Math.PI * r) / 4));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
        for (const yaw of yawList) {
          const hit = tryAt(x, z, yaw);
          if (hit) return hit;
        }
      }
    }
    return null;
  };
  for (const yaw of yaws) {
    const hit = search([yaw], 0, 12);
    if (hit) return hit;
  }
  const far = search(yaws, 14, 44);
  if (far) return far;
  // Nowhere clear: stand it at the preferred spot anyway rather than nowhere.
  const deckY = heightAt(px, pz) + DECK_CLEARANCE;
  return { x: px, z: pz, yaw: snapped, deckY, groundHi: deckY - DECK_CLEARANCE, groundLo: deckY - DECK_CLEARANCE };
}

/**
 * Where the ship sets down on each place it can fly to, and which way its
 * ramp faces. A world with a landing pad lands on the pad; Erebus, which has
 * only the survey lander, sets down in the basin near where a player has
 * always arrived, with the ramp toward the first pylon.
 */
export function landingPrefsFor(world) {
  const pad = world.data?.landmarks?.find(l => l.asset === 'landing-pad');
  if (pad) {
    // The benches round the pad: not those of a part of the world that is built only when neared (Thornmere's regions).
    const sites = (world.data.sites || []).filter(v => !v.region);
    const cx = sites.reduce((s, v) => s + v.pos[0], 0) / Math.max(1, sites.length);
    const cz = sites.reduce((s, v) => s + v.pos[2], 0) / Math.max(1, sites.length);
    return { prefer: { x: pad.pos[0], z: pad.pos[2] }, faceToward: { x: cx, z: cz } };
  }
  const first = world.data?.sites?.[0];
  const spawn = world.data?.spawn?.pos || [0, 0, 0];
  return {
    prefer: { x: spawn[0] * 0.55, z: spawn[2] * 0.55 },
    faceToward: first ? { x: first.pos[0], z: first.pos[2] } : { x: 0, z: 0 }
  };
}
