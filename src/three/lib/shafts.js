/**
 * lib/shafts.js — the sun in a room's dust (Tallow's halls, Bellows' rooms).
 *
 * Where the sun comes into a room (a lost roof sheet, a doorway: the openings the cover mask takes, `lib/cover.js`) the dust hanging in the air is lit along the
 * whole way it falls. Each room's air is one box, drawn from inside, and for each pixel the length of the view ray that lies in sunlit air
 * is worked out exactly: an opening carried along the sun's direction is a slanted prism, and a ray and a prism meet as a ray and a box do
 * once both are sheared upright. Nothing is marched and nothing is drawn where no sun falls.
 */

import * as THREE from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import { Fn, vec2, vec3, vec4, float, uniform, positionWorld, cameraPosition, length, max, min, dot, pow, abs, select } from 'three/tsl';
import { weatherNoise } from '../gpu/tsl-lib.js';

const AXIS = { x: 0, y: 1, z: 2 };

/** One room's air. `openings` as the cover mask takes them, all with the same `reach` (the room). `sun` points toward the sun. */
export function buildShaft(openings, sun, color, strength) {
  const { min: lo, max: hi } = openings[0].reach;
  const k = 0.06;
  const size = lo.map((v, i) => hi[i] - v - k * 2);
  const geo = new THREE.BoxGeometry(...size);
  const mat = new MeshBasicNodeMaterial({ side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const L = vec3(...sun.toArray()), C = uniform(new THREE.Color(color)), K = uniform(strength);
  mat.colorNode = Fn(() => {
    const ro = cameraPosition, far = positionWorld.sub(cameraPosition).toVar();
    const T = length(far).toVar(), rd = far.div(T).toVar();
    /** The span of the ray inside a <= p <= b on one line of a frame (origin o, step d). */
    const slab = (o, d, a, b, t) => {
      const s = select(abs(d).lessThan(1e-5), float(1e-5), d);
      const p = float(a).sub(o).div(s), q = float(b).sub(o).div(s);
      t.assign(vec2(max(t.x, min(p, q)), min(t.y, max(p, q))));
    };
    const sum = float(0.0).toVar();
    for (const o of openings) {
      const ax = AXIS[o.axis], key = ['x', 'y', 'z'][ax], [u, v] = ['x', 'y', 'z'].filter((_, i) => i !== ax);
      // Carried along the sun back to the opening's plane: a point's (u, v) there, linear along the ray.
      const back = (p, w) => p[w].sub(p[key].mul(L[w].div(L[key])));
      const at = (w) => float(o.at).mul(L[w].div(L[key]));
      const t = vec2(0.0, T).toVar();
      slab(back(ro, u).add(at(u)), back(rd, u), o.lo[0], o.hi[0], t);
      slab(back(ro, v).add(at(v)), back(rd, v), o.lo[1], o.hi[1], t);
      for (let i = 0; i < 3; i++) {
        const c = ['x', 'y', 'z'][i];
        // The room, and on the opening's own axis only the side the light goes to.
        const a = i === ax && sun.getComponent(ax) < 0 ? Math.max(lo[i], o.at) : lo[i], b = i === ax && sun.getComponent(ax) > 0 ? Math.min(hi[i], o.at) : hi[i];
        slab(ro[c], rd[c], a, b, t);
      }
      const d = max(t.y.sub(t.x), 0.0);
      const m = ro.add(rd.mul(t.x.add(t.y).mul(0.5)));
      // Thicker in places, as air is.
      sum.addAssign(d.mul(weatherNoise(vec2(m.x.add(m.y.mul(0.6)), m.z.sub(m.y.mul(0.4))).mul(0.8)).mul(0.8).add(0.6)));
    }
    // Salt dust throws most of the light on the way it was going.
    const phase = pow(max(dot(rd, L), 0.0), 6.0).mul(1.6).add(0.55);
    return vec4(C.mul(sum.mul(phase).mul(K)), 1.0);
  })();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...lo.map((v, i) => (v + hi[i]) / 2));
  mesh.name = 'hall-air';
  mesh.userData.lit = k => { K.value = strength * k; mesh.visible = k > 0; };
  mesh.renderOrder = 5;
  Object.assign(mesh.userData, { phys: 'ambient', noMerge: true, noSalt: true, noBake: true });
  return mesh;
}

/** The light in a room's dust as it is seen from `p`: nothing `at + band` metres from the room and further, whole from `at - band`. */
export function showShaft(mesh, p, at, band) {
  const b = mesh.geometry.parameters, d = (v, c, h) => Math.max(0, Math.abs(v - c) - h / 2);
  mesh.userData.lit(Math.min(1, Math.max(0, (at + band - Math.hypot(d(p.x, mesh.position.x, b.width), d(p.z, mesh.position.z, b.depth))) / (2 * band))));
}
