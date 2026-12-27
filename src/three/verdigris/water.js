/**
 * verdigris/water.js — The swamp's water: brown tea over black mud, nearly still, showing the fort upside down.
 *
 *   HOW MUCH IT MIRRORS   what water does: a fiftieth looking straight down, where one sees into it; nearly all of it along the surface.
 *   WHAT IT MIRRORS       the fort, the reeds and the sky, drawn again from under it (`gpu/mirror.js`); where there is no mirror (a phone, water
 *                         indoors at its own level) the photographed sky alone.
 *   THE RIPPLE            two trains of wind ripple, a hand and a pace long, sliding slowly across each other, with calm lanes between them.
 *   DUCKWEED              green mats of it, gathered in the lee of the reeds and walls, ragged and grainy at the edge, dulling what lies under.
 *   THE STILL FILM        dust and pollen in long pale skeins.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, texture, positionWorld, cameraPosition, cameraViewMatrix, normalize, dot, max, mix, smoothstep, clamp, length, reflect, uv
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { vdSkyUniforms, skyLight, vdAir } from './atmosphere.js';

const N = 128;
let rippleTex = null;
/** The ripple: a patch of short-crested waves that tiles, its slopes in R and G (0.5 is level). */
export function ripples() {
  if (rippleTex) return rippleTex;
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const waves = [];
  for (let i = 0; i < 46; i++) {
    const k = 2 + rnd() * 13, a = 0.6 + (rnd() + rnd() + rnd() - 1.5) * 1.5, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), l = Math.hypot(kx, ky);
    if (l) waves.push([kx, ky, rnd() * 6.283, l ** -0.35]);
  }
  const g = new Float32Array(N * N * 2);
  let m = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let gx = 0, gy = 0;
    for (const [kx, ky, p, w] of waves) { const c = Math.cos((kx * x + ky * y) * 6.28319 / N + p) * w / Math.hypot(kx, ky); gx += c * kx; gy += c * ky; }
    g[(y * N + x) * 2] = gx; g[(y * N + x) * 2 + 1] = gy; m = Math.max(m, Math.abs(gx), Math.abs(gy));
  }
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = 128 + g[i * 2] / m * 127; d[i * 4 + 1] = 128 + g[i * 2 + 1] / m * 127; d[i * 4 + 2] = 128; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return (rippleTex = t);
}

/**
 * @param {{ mirror?: import('../gpu/mirror.js').LevelMirror|null, weed?: boolean, clear?: number }} o
 *   `weed`: duckweed and film lie on it; `clear`: how much of the bed shows, looking straight down
 */
export function swampWater({ mirror = null, weed = true, clear = 0.45 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0, transparent: true, depthWrite: false });
  m.envMapIntensity = 0;
  const wave = texture(ripples()), stains = texture(picture('stains'));
  let made = null;
  const look = () => made || (made = (() => {
    const w = positionWorld.xz, t = vdSkyUniforms.uVdTime;
    const V = cameraPosition.sub(positionWorld).toVar(), far = length(V).toVar('vwFar');
    V.divAssign(far);
    const n0 = weatherNoise(w.mul(0.035).add(5)).toVar(), n1 = weatherNoise(w.mul(0.16).add(31)).toVar();
    const calm = smoothstep(0.35, 0.75, n0.mul(0.65).add(n1.mul(0.35))).toVar();
    const a = wave.sample(w.div(3.7).add(vec2(t.mul(0.018), t.mul(-0.011)))).xy.mul(2).sub(1);
    const b = wave.sample(vec2(w.y.mul(0.8).add(w.x.mul(0.6)), w.y.mul(0.6).sub(w.x.mul(0.8))).div(1.13).add(vec2(t.mul(-0.031), t.mul(0.022)))).xy.mul(2).sub(1);
    const weedy = float(0).toVar(), grain = float(0.5).toVar(), film = float(0).toVar();
    if (weed) {
      const drawn = w.add(vec2(n1, n0).mul(5.5)).toVar();
      const s0 = stains.sample(w.div(0.62)).b.toVar(), s1 = stains.sample(drawn.div(3.7)).b.toVar(), n2 = weatherNoise(drawn.mul(vec2(0.9, 0.42)).add(11)).toVar();
      const cover = n0.oneMinus().mul(0.42).add(n1.mul(0.36)).add(n2.mul(0.24)).add(s1.sub(0.5).mul(0.20)).toVar();
      grain.assign(s0);
      // Single leaves loose at the edge of a mat, close-packed inside it.
      const fine = stains.sample(vec2(w.y, w.x.negate()).div(0.231)).b.toVar();
      weedy.assign(smoothstep(0.0, far.mul(0.004).add(0.045), cover.add(s0.mul(0.13)).add(fine.mul(0.12)).sub(0.83)));
      grain.assign(fine.mul(0.6).add(s0.mul(0.4)));
      film.assign(smoothstep(0.55, 0.9, weatherNoise(vec2(w.x.mul(0.9).add(n1.mul(5)), w.y.mul(0.22).add(n0.mul(4)))).mul(0.8).add(s1.mul(0.35))).mul(0.5));
    }
    const g = a.mul(0.55).add(b.mul(0.45)).mul(mix(float(0.085), float(0.022), calm)).mul(float(1).div(far.mul(0.035).add(1))).mul(weedy.mul(0.85).oneMinus()).toVar('vwG');
    const n = normalize(vec3(g.x, 1, g.y)).toVar('vwN');
    const F = float(0.021).add(float(0.979).mul(float(1).sub(clamp(dot(V, n), 0, 1)).pow(5))).toVar('vwF');
    return { w, V, far, g, n, F, weedy, grain, film, n1 };
  })());
  addPatch(m, {
    key: `vd-water:${weed ? 1 : 0}`,
    setup() { made = null; },
    color: () => {
      const k = look();
      // Tea: what light comes back out of it is brown; more of it the farther one looks through.
      const deep = vec3(0.0135, 0.0125, 0.0070);
      const leaf = mix(vec3(0.020, 0.026, 0.009), vec3(0.094, 0.108, 0.034), k.grain.mul(0.9).add(k.n1.mul(0.25)));
      const c = mix(mix(deep, vec3(0.115, 0.108, 0.080), k.film.mul(0.35)), leaf, k.weedy);
      const over = mix(mix(float(1 - clear), float(1), smoothstep(0.55, 0.10, k.V.y)), float(1), k.weedy);
      return vec4(c, max(over, k.film.mul(0.5)));
    },
    roughness: () => { const k = look(); return mix(mix(float(0.06), float(0.30), k.film), float(0.75), k.weedy); },
    normal: () => {
      const k = look();
      const bump = k.grain.sub(0.5).mul(k.weedy);
      return normalize(cameraViewMatrix.mul(vec4(normalize(k.n.add(vec3(bump.mul(0.5), 0, bump.mul(-0.4)))), 0)).xyz);
    },
    // The sky's plain reflection is left out: what the water shows is `emissive` below, the fort and the reeds in it.
    indirect: () => ({ specular: look().weedy.mul(0.5) }),
    emissive: () => {
      const k = look();
      let seen;
      if (mirror) seen = mirror.light(vec2(k.g.x.mul(0.35), k.g.y.mul(0.75)), mix(float(0.3), float(2.5), k.film.mul(0.6)).add(smoothstep(20, 90, k.far)));
      else { const r = reflect(k.V.negate(), k.n), up = normalize(vec3(r.x, max(r.y, 0.03), r.z)); seen = mix(vdAir(up), skyLight(up, 3), smoothstep(0.02, 0.2, up.y)); }
      return seen.mul(k.F).mul(k.weedy.mul(0.93).oneMinus()).mul(k.film.mul(0.35).oneMinus());
    }
  });
  return m;
}

/** Water falling in a sheet from a pipe's mouth: white where it tears, clear between. Its uv runs 0..1 down the fall. */
export function fallingWater() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  addPatch(m, {
    key: 'vd-fall',
    color: () => {
      const p = uv(), t = vdSkyUniforms.uVdTime, st = texture(picture('stains'));
      const a = st.sample(vec2(p.x.mul(0.35), p.y.mul(0.22).add(t.mul(0.55)))).b, b = st.sample(vec2(p.x.mul(0.9).add(0.3), p.y.mul(0.4).add(t.mul(0.9)))).g;
      const tear = smoothstep(0.35, 0.8, a.mul(0.7).add(b.mul(0.5)).add(p.y.oneMinus().mul(0.25)));
      const edge = smoothstep(0.0, 0.18, p.x).mul(smoothstep(1.0, 0.82, p.x));
      return vec4(mix(vec3(0.16, 0.17, 0.14), vec3(0.62, 0.64, 0.60), tear), mix(float(0.35), float(0.92), tear).mul(edge));
    }
  });
  return m;
}
