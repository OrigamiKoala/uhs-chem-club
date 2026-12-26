/**
 * ember/lake.js — the lava lake: a skin of dark plates on something far too bright to look at for long.
 *
 * The picture (`lava_c`, `lava_n`: tools/scans/prep_ember.py) is the crust, with how hot each point is in its blue channel. Here the crust
 * drifts, slowly, from the upwelling at the north-west to the shore it founders at; which cracks are open wanders; and a crack's colour is its
 * temperature's: red where it is closing, orange, and near yellow where the plates have only just parted. Along the shore the skin is always
 * broken, so the edge glows. It is one of the world's two emissive materials (the lamps are the other).
 */

import * as THREE from 'three';
import { float, vec2, vec3, vec4, texture, uniform, positionWorld, positionLocal, cameraViewMatrix, normalize, length, smoothstep, mix, sin, clamp } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { weatherNoise, weatherFbm } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';

const TILE = 26;

export function emberLakeMaterial(lake) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, emissive: 0xffffff, emissiveIntensity: 1 });
  mat.userData.skinMean = 0x3a2520;
  const C = texture(picture('lava_c')), N = texture(picture('lava_n')), t = uniform(0);
  mat.userData.time = t;
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, q = positionLocal.xz.div(vec2(lake.rx, lake.rz));
    const warp = vec2(weatherNoise(P.xz.mul(0.021).add(t.mul(0.0016))), weatherNoise(P.xz.mul(0.021).add(31.0).sub(t.mul(0.0013)))).sub(0.5).mul(9.0);
    const uv = P.xz.add(warp).add(vec2(t.mul(-0.055), t.mul(-0.03))).div(TILE).toVar('lkUv');
    const c = C.sample(uv).rgb, n = N.sample(uv).rgb.toVar('lkN');
    // A second skin, larger and turned, over patches: no plate comes round again.
    const uv2 = vec2(uv.x.mul(0.6).sub(uv.y.mul(0.8)), uv.x.mul(0.8).add(uv.y.mul(0.6))).mul(0.63).add(0.31);
    const k = smoothstep(0.44, 0.56, weatherNoise(P.xz.mul(0.045).add(7.0)));
    const col = mix(c, C.sample(uv2).rgb, k).toVar('lkC'), nr = mix(n, N.sample(uv2).rgb, k).toVar('lkNR');
    const rim = smoothstep(0.80, 0.97, length(q).add(weatherFbm(P.xz.mul(0.13)).sub(0.5).mul(0.16)));
    const wake = weatherFbm(P.xz.mul(0.028).add(vec2(t.mul(0.004), t.mul(-0.003))));
    // Upwelling: here the skin is young, thin and torn everywhere.
    const well = smoothstep(26.0, 4.0, length(P.xz.sub(vec2(lake.x - lake.rx * 0.42, lake.z - lake.rz * 0.32))).add(weatherNoise(P.xz.mul(0.2)).mul(9.0)));
    const live = clamp(smoothstep(0.34, 0.66, wake).mul(0.85).add(rim.mul(0.55)).add(well).add(0.12), 0.0, 1.5);
    const heat = clamp(nr.b.mul(live).mul(1.15).add(well.mul(0.26)).add(rim.mul(rim).mul(weatherNoise(P.xz.mul(0.9).add(t.mul(0.05)))).mul(0.42)), 0.0, 1.0).toVar('lkH');
    // Far off, a crack is narrower than a pixel and its light is spread over it: kept as bright as it was.
    const flick = sin(t.mul(0.7).add(P.x.mul(0.11))).mul(0.05).add(1.0);
    const glow = vec3(1.0, 0.075, 0.006).mul(smoothstep(0.06, 0.42, heat)).mul(0.85)
      .add(vec3(1.0, 0.30, 0.035).mul(smoothstep(0.30, 0.75, heat)).mul(2.6))
      .add(vec3(1.0, 0.62, 0.20).mul(smoothstep(0.66, 1.0, heat)).mul(3.4)).mul(flick);
    const nn = nr.xy.mul(2.0).sub(1.0).mul(1.4);
    return { col, heat, glow, n: normalize(vec3(nn.x, 1.0, nn.y)), rough: mix(0.62, 0.92, weatherNoise(P.xz.mul(0.3))) };
  })());
  return addPatch(mat, {
    key: 'ember-lake',
    setup() { S = null; },
    color: c => vec4(c.rgb.mul(at().col).mul(float(1.0).sub(at().heat.mul(0.8))), c.a),
    roughness: () => at().rough,
    emissive: e => e.mul(at().glow),
    normal: () => normalize(cameraViewMatrix.mul(vec4(at().n, 0.0)).xyz)
  });
}

/** The lake's sheet: wider than its basin, so the shore is where the ground comes up through it. */
export function buildLakeSheet(lake) {
  const geo = new THREE.CircleGeometry(1, 72);
  geo.rotateX(-Math.PI / 2);
  geo.scale(lake.rx * 1.2, 1, lake.rz * 1.2);
  return geo;
}
