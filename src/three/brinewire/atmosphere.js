/**
 * brinewire/atmosphere.js — The sky over the barrage, and the light and the air it throws.
 *
 * Mid-morning, fair-weather cloud, a sun thirty-six degrees up in the east-south-east: it lights the wall's tall face, comes across the crest
 * road, and falls through the turbine hall's windows onto the machines.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING. The sky is a photographed one (Poly Haven, CC0). It is what the player sees, what every surface is lit by
 * (the environment map is drawn from it), what the water shows (`water.js`), and, blurred, what distance fades into. The sun light stands
 * where that picture's sun is. The haze answers to `scene.fog.near/.far`, because the voyage closes it into a cloud deck on the way down.
 *
 * The sun's shadow box and the dome that follows the eye are Ember Reach's own (`followErShadow`, `followCamera`): they know nothing about a
 * particular world. The painted sky this replaces is in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/brinewire-before-photoreal/`.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { outputTransform } from '../gpu/renderer.js';
import {
  Fn, If, asin, atan, cameraPosition, clamp, dot, exp, float, length, max, mix, normalize, output, positionWorld, reference, renderGroup, smoothstep, texture, vec2, vec3, vec4
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { picture } from './pictures.js';
export { followErShadow as followBwShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: east-south-east, thirty-six degrees up. The hall's windows and the cover's openings are laid out for it. */
export const BRINEWIRE_SUN = new THREE.Vector3(0.76, 0.588, 0.28).normalize();

export const BWSKY = { horizon: new THREE.Color('#b9c3cc'), sun: new THREE.Color('#fff1dc') };

export const bwSkyUniforms = uniforms({ uBwSun: BRINEWIRE_SUN, uBwSunCol: BWSKY.sun, uBwTime: 0 });
const U = bwSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX) (tools/scans/prep_brinewire.py); its sun is at u SKY_SUN_U, at the world's own height. */
const SKY_MAX = 6;
const SKY_SUN_U = 0.595;
const SKY_TURN = SKY_SUN_U - (Math.atan2(BRINEWIRE_SUN.z, BRINEWIRE_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const v = asin(clamp(d.y, 0.0, 1.0)).div(Math.PI / 2);
  const c = texture(picture('sky'), vec2(u, v.mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};
/** The light the air itself sends along `d`: the low sky with its clouds blurred away. */
export const bwAir = d => skyLight(normalize(vec3(d.x, max(d.y, 0.0).mul(0.6).add(0.05), d.z)), 5);

const bwSky = d => Fn(() => {
  const col = mix(bwAir(d), skyLight(d), smoothstep(0.0, 0.07, d.y)).toVar();
  const mu = dot(d, U.uBwSun);
  col.addAssign(U.uBwSunCol.mul(smoothstep(0.99985, 0.99995, mu).mul(9.0).add(smoothstep(0.985, 0.9999, mu).pow(3.0).mul(1.1))));
  return col;
})();

export function createBwSkyDome(radius = 900, { sun = true } = {}) {
  const mat = skyMaterial(d => (sun ? bwSky(d) : mix(bwAir(d), skyLight(d), smoothstep(0.0, 0.07, d.y))), { name: 'brinewire-sky' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'brinewire-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** The scene's fog (`scene.fogNode`): sea haze in the colour of the sky along the view, mixed in after tone mapping as three's fog is. */
export function bwFogNode(scene) {
  const near = reference('near', 'float', scene.fog).setGroup(renderGroup), far = reference('far', 'float', scene.fog).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar(), dist = length(V).toVar(), d = V.div(max(dist, 1e-4)).toVar();
    const f = max(dist.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar();
    // It lies low: what stands high in the distance is clearer than its foot.
    const amt = f.mul(0.9).add(f.mul(f).mul(1.2)).mul(mix(float(1.0), float(0.62), smoothstep(10.0, 120.0, positionWorld.y)));
    const k = float(1.0).sub(exp(amt.negate())).toVar();
    If(k.greaterThan(0.003), () => { rgb.assign(mix(rgb, outputTransform(bwAir(d)), k)); });
    return vec4(rgb, output.a);
  })();
}

/** The sun (the only shadow) and a little fill for what the environment map cannot see: light thrown up off the pale concrete and the water. */
export function createBwLights({ shadows }) {
  const key = new THREE.DirectionalLight(BWSKY.sun.clone(), 4.5);
  key.position.copy(BRINEWIRE_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b6c4d2'), new THREE.Color('#6f6a5c'), 0.45);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, for every surface to stand in. */
export function createBwEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createBwSkyDome(100, { sun: false });
  envScene.add(dome);
  // What lies under the horizon: pale concrete at hand, water and marsh beyond.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.225, 0.20) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
