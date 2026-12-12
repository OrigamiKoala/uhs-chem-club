/**
 * kettle/atmosphere.js — The sky over the soda flat, and the light it throws.
 *
 * An afternoon under a haze of works dust: amber on the horizon, paling upward to a warm grey, a high thin
 * veil drifting from the west, and a low sun with a wide skirt and no hard disc. Nothing blooms. The same
 * function is the fog colour and the environment map the cladding and glass reflect. The sun's shadow box
 * and the dome that follows the eye are Ember Reach's own (`followErShadow`, `followCamera`): they know
 * nothing about a particular world.
 */

import * as THREE from 'three';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { skyMaterial, uniforms, skyNoise, fbm } from '../gpu/sky.js';
import { Fn, If, float, vec2, max, dot, mix, smoothstep, pow, exp, abs } from 'three/tsl';
export { followErShadow as followKtShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: west-south-west, twenty-three degrees up. */
export const KETTLE_SUN = new THREE.Vector3(-0.8, 0.42, 0.42).normalize();

export const KTSKY = {
  zenith: new THREE.Color('#5d5b58'),
  upper: new THREE.Color('#8f8678'),
  horizon: new THREE.Color('#bfa77d'),
  haze: new THREE.Color('#c8b088'),
  ground: new THREE.Color('#9a8c76'),
  sunGlow: new THREE.Color('#f0c586'),
  veilLit: new THREE.Color('#e3cfa8'),
  veilBody: new THREE.Color('#8a8074')
};

export const ktSkyUniforms = uniforms({
  uKtTime: 0,
  uKtSun: KETTLE_SUN,
  uKtZenith: KTSKY.zenith,
  uKtUpper: KTSKY.upper,
  uKtHorizon: KTSKY.horizon,
  uKtHaze: KTSKY.haze,
  uKtGround: KTSKY.ground,
  uKtSunGlow: KTSKY.sunGlow,
  uKtVeilLit: KTSKY.veilLit,
  uKtVeilBody: KTSKY.veilBody
});

const U = ktSkyUniforms;

/** The clear air along `d`: horizon to upper to zenith, a low haze band, and the sun's skirt. */
const ktAir = Fn(([d]) => {
  const hp = max(d.y, 0.0);
  const mu = max(dot(d, U.uKtSun), 0.0);
  const col = mix(U.uKtHorizon, U.uKtUpper, smoothstep(0.0, 0.36, pow(hp, 0.75))).toVar();
  col.assign(mix(col, U.uKtZenith, smoothstep(0.35, 1.0, hp)));
  col.assign(mix(col, U.uKtHaze, exp(abs(d.y).mul(-12.0)).mul(0.6)));
  col.addAssign(U.uKtSunGlow.mul(pow(mu, 4.0).mul(0.3).add(pow(mu, 22.0).mul(0.45)).add(pow(mu, 140.0).mul(0.5))));
  return col;
});

/** The sky along `d`: the air, the drifting veil above the horizon, the ground below it. */
const ktSky = Fn(([d]) => {
  const col = ktAir(d).toVar();
  If(d.y.greaterThan(0.0), () => {
    const p = d.xz.div(d.y.add(0.1)).mul(1.2).add(vec2(U.uKtTime.mul(0.008), U.uKtTime.mul(-0.003))).toVar();
    const cover = smoothstep(0.45, 0.8, fbm(skyNoise, p).mul(0.8).add(fbm(skyNoise, p.mul(2.6).add(5.0)).mul(0.3))).toVar();
    cover.mulAssign(smoothstep(0.0, 0.08, d.y).mul(0.8));
    const veil = mix(U.uKtVeilBody, U.uKtVeilLit, smoothstep(-0.2, 0.9, dot(d, U.uKtSun)));
    col.assign(mix(col, veil, cover.mul(0.7)));
    col.assign(mix(col, ktAir(d), exp(d.y.mul(-10.0)).mul(0.5)));
  });
  return mix(col, U.uKtGround, float(1.0).sub(smoothstep(-0.1, 0.0, d.y)));
});

export function createKtSkyDome(radius = 900) {
  const mat = skyMaterial(d => ktSky(d), { name: 'kettle-sky' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'kettle-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** The sun (the only shadow) and a hemisphere fill: pale sky above, the crust's warm bounce below. */
export function createKtLights({ shadows }) {
  // Realism pass: the sun a little stronger and the fill a little weaker, so a wall in shade reads as in shade.
  const key = new THREE.DirectionalLight(new THREE.Color('#ffe0b0'), 2.4);
  key.position.copy(KETTLE_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  // The bounce is the crust's: warm, and darker than the sky, strong enough to keep covered bays readable.
  const hemi = new THREE.HemisphereLight(new THREE.Color('#d8cab0'), new THREE.Color('#a48d6d'), 1.45);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, for the cladding and the glass to reflect. */
export function createKtEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createKtSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#cfc8b4').multiplyScalar(0.55) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
