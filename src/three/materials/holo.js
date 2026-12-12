/**
 * holo.js — a warm, grainy holographic film: scanlines, a bright rim and fine grain, added over what is behind it.
 * (Ported to TSL; the GLSL version is archived in archive/2026-12-11/webgpu-glsl/holo.glsl.js.)
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import {
  Fn, uniform, varying, vec4, float, uv, normalize, abs, dot, sin, pow, normalViewGeometry, positionView
} from 'three/tsl';
import { hash12 } from '../gpu/tsl-lib.js';

export function createHoloMaterial(colorHex = '#ff9f1c', scanDensity = 45.0) {
  const U = {
    uColor: uniform(new THREE.Color(colorHex)),
    uTime: uniform(0),
    uDensity: uniform(scanDensity)
  };
  const mat = new NodeMaterial();
  Object.assign(mat, {
    name: 'holo', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    fog: false, lights: false
  });
  // The old shader wrote its colour straight out: no tone mapping, no sRGB.
  mat.userData.rawOutput = true;
  mat.uniforms = U;
  const vUv = varying(uv(), 'vHoloUv');
  mat.fragmentNode = Fn(() => {
    const viewDir = normalize(positionView.negate());
    // Both normal and viewDir must be in view space (as GLSL `normalMatrix * normal` and `-mvPosition.xyz` were).
    const rim = float(1.0).sub(abs(dot(normalViewGeometry, viewDir))).max(0.0);
    const scanline = sin(vUv.y.mul(U.uDensity).sub(U.uTime.mul(2.5))).mul(0.5).add(0.5);
    const grain = hash12(vUv.mul(120.0).add(U.uTime.mul(0.1))).mul(0.35);
    // Warm particulate shimmer.
    const alpha = pow(rim, 2.2).mul(0.75).add(0.25).mul(scanline.mul(0.45).add(0.55).add(grain));
    return vec4(U.uColor, alpha);
  })();
  return mat;
}
