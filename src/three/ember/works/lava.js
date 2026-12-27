/**
 * ember/works/lava.js — the lava river's surface: the lake's own crust (`ember/lake.js`), carried down a channel.
 *
 * The mesh's uv is laid in metres, across and along; its `color` holds where a point is: red 0 mid-channel to 1 at the bank, green 0 at the vent to 1 at
 * the lake. It is hottest and most open near the vent and where the skin tears against the banks; further down the plates have closed over it.
 */

import * as THREE from 'three';
import { float, vec2, vec3, vec4, texture, uniform, uv, attribute, smoothstep, mix, clamp } from 'three/tsl';
import { addPatch } from '../../gpu/patch.js';
import { weatherNoise } from '../../gpu/tsl-lib.js';
import { picture } from '../pictures.js';

export function lavaRiverMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 1 });
  m.name = 'ember-lava-river'; m.userData.skinMean = 0x7a2c14;
  const C = texture(picture('lava_c')), N = texture(picture('lava_n')), t = uniform(0); m.userData.time = t;
  let S = null;
  const at = () => S || (S = (() => {
    const p = uv(), bank = attribute('color', 'vec3').x, down = attribute('color', 'vec3').y;
    const wob = weatherNoise(p.mul(vec2(0.35, 0.12)).add(vec2(0.0, t.mul(0.02)))).sub(0.5).mul(1.6);
    const q = vec2(p.x.add(wob), p.y.mul(0.55).sub(t.mul(0.42)));
    const q2 = vec2(q.x.mul(0.7).add(3.1), q.y.mul(0.8).add(5.7)).div(6.0), b = C.sample(q.div(11.0));
    // How hot each point of the crust is lies in the picture's blue channel (`ember/lake.js`).
    const crack = clamp(N.sample(q.div(11.0)).b.add(N.sample(q2).b.mul(0.5)), 0.0, 1.0);
    const tear = smoothstep(0.62, 0.86, bank).mul(smoothstep(1.0, 0.93, bank));
    const open = weatherNoise(vec2(p.x.mul(0.25), p.y.mul(0.07).sub(t.mul(0.05)))).mul(0.5);
    const heat = clamp(crack.mul(1.25).add(tear.mul(0.55)).add(float(1.0).sub(down).mul(0.5).add(open).sub(0.38)), 0.0, 1.0).toVar('lrHeat');
    const glow = vec3(1.0, 0.075, 0.006).mul(smoothstep(0.06, 0.42, heat)).mul(0.85).add(vec3(1.0, 0.30, 0.035).mul(smoothstep(0.30, 0.75, heat)).mul(2.4)).add(vec3(1.0, 0.62, 0.20).mul(smoothstep(0.7, 1.0, heat)).mul(2.6));
    return { col: b.rgb, heat, glow };
  })());
  return addPatch(m, { key: 'ember-lava-river', setup() { S = null; }, color: c => vec4(at().col.mul(float(1.0).sub(at().heat.mul(0.8))), c.a), emissive: e => e.mul(at().glow) });
}
