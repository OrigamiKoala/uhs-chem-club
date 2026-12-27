/**
 * brinewire/water.js — Brinewire's two waters, and the white water between them.
 *
 *   THE LAGOON    copper brine, held still behind the wall: turquoise where the light goes down into it, paler over its shoals, wind ripple on it.
 *   THE TIDEWAY   grey-green tide, short waves, and the foam the outfalls throw into it trailing away east down the channel.
 *
 * Each mirrors what stands over it (`gpu/mirror.js`: only the water the player stands over is drawn that way; the other shows the
 * photographed sky). `aDeep` on the sheet is the water's depth at each point, `aFoam` how white it is worked.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, texture, attribute, positionWorld, cameraPosition, cameraViewMatrix, normalize, dot, max, mix, smoothstep, clamp, length, reflect, uniform, uv, exp, abs
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { weatherNoise } from '../gpu/tsl-lib.js';
import { ripples } from '../verdigris/water.js';
import { bwSkyUniforms, skyLight, bwAir } from './atmosphere.js';

/** Lacy foam at `p` (metres): bubbles drawn out into strings, torn into holes. 0..1. */
const lace = (p, t) => {
  const w = vec2(weatherNoise(p.mul(0.35).add(vec2(t.mul(-0.10), 3))), weatherNoise(p.mul(0.35).add(vec2(7, t.mul(0.08))))).sub(0.5);
  const q = p.mul(vec2(0.55, 1)).add(w.mul(1.5));
  const a = abs(weatherNoise(q.mul(0.8).add(vec2(t.mul(-0.35), 0))).sub(0.5)).mul(2), b = weatherNoise(q.mul(3.1).add(vec2(t.mul(-0.9), 11))), c = weatherNoise(p.mul(9).add(vec2(t.mul(-2.5), 5)));
  return float(1).sub(a.mul(0.55).add(b.mul(0.42)).add(c.mul(0.22)));
};

/** @param {{ mirror?: import('../gpu/mirror.js').LevelMirror|null, tide?: boolean }} o `mirror`: its `.on` uniform says whether its picture is fresh */
export function barrageWater({ mirror = null, tide = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: tide ? 0x4a5a58 : 0x2f8f88, roughness: 0.07, metalness: 0, transparent: true, depthWrite: false });
  m.envMapIntensity = 0;
  const wave = texture(ripples()), on = mirror ? mirror.on || (mirror.on = uniform(0)) : null;
  let made = null;
  const look = () => made || (made = (() => {
    const w = positionWorld.xz, t = bwSkyUniforms.uBwTime;
    const V = cameraPosition.sub(positionWorld).toVar(), far = length(V).toVar('bwFar');
    V.divAssign(far);
    const n0 = weatherNoise(w.mul(0.021).add(vec2(t.mul(0.01), 5))).toVar(), n1 = weatherNoise(w.mul(0.11).add(31)).toVar();
    const gust = smoothstep(0.3, 0.75, n0.mul(0.7).add(n1.mul(0.3))).toVar();
    const flow = tide ? 0.16 : 0.03;
    const a = wave.sample(w.div(9.3).add(vec2(t.mul(-flow * 0.5), t.mul(0.012)))).xy.mul(2).sub(1);
    const b = wave.sample(vec2(w.y.mul(0.8).add(w.x.mul(0.6)), w.y.mul(0.6).sub(w.x.mul(0.8))).div(2.9).add(vec2(t.mul(-flow), t.mul(0.026)))).xy.mul(2).sub(1);
    const c = wave.sample(w.yx.div(0.97).add(vec2(t.mul(0.05), t.mul(-flow * 1.6)))).xy.mul(2).sub(1);
    const deep = attribute('aDeep', 'float'), work = attribute('aFoam', 'float');
    const foam = smoothstep(0.42, 0.78, lace(w, t).mul(0.75).add(work.mul(0.95)).sub(0.22)).mul(smoothstep(0.02, 0.35, work)).toVar('bwFoam');
    // A thin line of scum where it laps the shore.
    const lap = smoothstep(0.35, 0.05, deep).mul(smoothstep(0.35, 0.7, lace(w.mul(1.7), t.mul(0.4)))).mul(0.55);
    foam.assign(max(foam, lap));
    const swell = mix(float(tide ? 0.10 : 0.045), float(tide ? 0.17 : 0.10), gust).add(work.mul(0.16));
    const g = a.mul(0.42).add(b.mul(0.36)).add(c.mul(0.22)).mul(swell).mul(float(1).div(far.mul(0.012).add(1))).toVar('bwG');
    const n = normalize(vec3(g.x, 1, g.y)).toVar('bwN');
    const F = float(0.021).add(float(0.979).mul(float(1).sub(clamp(dot(V, n), 0, 1)).pow(5))).toVar('bwF');
    return { w, V, far, g, n, F, foam, deep, n0, n1, work };
  })());
  addPatch(m, {
    key: `bw-water:${tide ? 1 : 0}:${mirror ? 1 : 0}`,
    setup() { made = null; },
    color: () => {
      const k = look();
      const body = tide
        ? mix(vec3(0.120, 0.125, 0.098), vec3(0.030, 0.050, 0.046), smoothstep(0.2, 2.4, k.deep)).add(vec3(0.05, 0.075, 0.07).mul(k.work))
        : mix(vec3(0.120, 0.265, 0.215), vec3(0.014, 0.092, 0.092), smoothstep(0.4, 6.5, k.deep.add(k.n1.sub(0.5).mul(1.6)))).mul(k.n0.mul(0.35).add(0.82));
      const clear = float(1).sub(exp(k.deep.mul(tide ? -1.5 : -0.75))).toVar();
      const over = mix(clear, float(1), smoothstep(0.45, 0.08, k.V.y));
      return vec4(mix(body, vec3(0.78, 0.80, 0.78), k.foam), max(clamp(over, 0.12, 0.985), k.foam));
    },
    roughness: () => mix(float(0.09), float(0.85), look().foam),
    normal: () => {
      const k = look();
      return normalize(cameraViewMatrix.mul(vec4(k.n, 0)).xyz);
    },
    indirect: () => ({ specular: float(0) }),
    emissive: () => {
      const k = look(), r = reflect(k.V.negate(), k.n), up = normalize(vec3(r.x, max(r.y, 0.03), r.z));
      const sky = mix(bwAir(up), skyLight(up, 2.5), smoothstep(0.02, 0.2, up.y));
      const seen = mirror ? mix(sky, mirror.light(vec2(k.g.x.mul(0.45), k.g.y.mul(0.95)), smoothstep(20, 110, k.far).mul(1.5).add(0.4)), on) : sky;
      return seen.mul(k.F).mul(k.foam.oneMinus());
    }
  });
  return m;
}

/**
 * White water in a sheet or a jet: torn, streaming the way its uv's v runs (metres), clear at the edges (`edge`, in u 0..1 carried by `aEdge`).
 * Every fall in the world shares this material and one clock (`userData.slide`), which `brinewire.js` turns.
 */
export function whiteWater() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const slide = uniform(0);
  m.userData.slide = slide;
  addPatch(m, {
    key: 'bw-white',
    color: () => {
      const p = uv(), e = attribute('aEdge', 'vec2');       // x: 0 at a sheet's side, 1 inside it; y: how torn it is by here
      const q = vec2(p.x, p.y.sub(slide));
      const a = weatherNoise(q.mul(vec2(2.6, 0.55))), b = weatherNoise(q.mul(vec2(8.5, 1.5)).add(9)), c = weatherNoise(q.mul(vec2(0.8, 0.28)).add(4));
      const tear = a.mul(0.45).add(b.mul(0.35)).add(c.mul(0.3)).toVar();
      const white = smoothstep(0.40, 0.86, tear.add(e.y.mul(0.28)));
      const alpha = smoothstep(0.0, 0.34, e.x.add(tear.sub(0.5).mul(0.55))).mul(mix(float(0.72), float(1.0), white)).mul(smoothstep(1.05, 0.75, e.y.sub(tear.mul(0.35))));
      return vec4(mix(vec3(0.17, 0.25, 0.24), vec3(0.74, 0.78, 0.77), white), alpha);
    }
  });
  return m;
}
