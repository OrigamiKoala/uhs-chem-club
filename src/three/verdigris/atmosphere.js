/**
 * verdigris/atmosphere.js — The sky over the drowned fort, and the light and the damp air it throws.
 *
 * Late afternoon after rain: broken cloud lit from beneath, the sun low behind a gap in it, and the whole marsh breathing mist.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING (2026-12-23, as Tallow's does). The sky is a photographed one (Poly Haven, CC0). It is what the player sees,
 * what every surface is lit by (the environment map is drawn from it), what the water shows (`water.js`), and, blurred, what distance fades
 * into: the air in front of a far tower is the colour of the low sky behind it. The sun light stands where that picture is brightest.
 *
 * THE AIR is in two parts. The haze answers to `scene.fog.near/.far`, because the voyage closes it into a cloud deck on the way down. The MIST
 * lies on the water: thick at its face, gone a few metres up, so towers stand out of it and the reeds go pale at their feet.
 *
 * The sun's shadow box and the dome that follows the eye are Ember Reach's own (`followErShadow`, `followCamera`): they know nothing about a
 * particular world. The procedural sky this replaces is in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-23/verdigris-procedural/`.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { outputTransform } from '../gpu/renderer.js';
import {
  Fn, If, abs, asin, atan, cameraPosition, clamp, dot, exp, float, length, max, mix, normalize, output, positionWorld, reference, renderGroup,
  select, smoothstep, texture, vec2, vec3, vec4
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { picture } from './pictures.js';
import { WATER } from './fort-plan.js';
export { followErShadow as followVdShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: west-south-west, seventeen degrees up. The rooms' doors and the cover's openings are laid out for it. */
export const VERDIGRIS_SUN = new THREE.Vector3(-0.8, 0.3, 0.5).normalize();

export const VDSKY = { horizon: new THREE.Color('#a9aca0'), sun: new THREE.Color('#ffdfae') };

export const vdSkyUniforms = uniforms({ uVdSun: VERDIGRIS_SUN, uVdSunCol: VDSKY.sun, uVdMist: 1, uVdTime: 0 });
const U = vdSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX) (tools/scans/prep_verdigris.py); its sun is at u SKY_SUN_U, at the world's own height. */
const SKY_MAX = 6;
const SKY_SUN_U = 0.6025;
const SKY_TURN = SKY_SUN_U - (Math.atan2(VERDIGRIS_SUN.z, VERDIGRIS_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const v = asin(clamp(d.y, 0.0, 1.0)).div(Math.PI / 2);
  const c = texture(picture('sky'), vec2(u, v.mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};

/** The light the air itself sends along `d`: the low sky with its clouds blurred away. */
export const vdAir = d => skyLight(normalize(vec3(d.x, max(d.y, 0.0).mul(0.6).add(0.05), d.z)), 5);

const vdSky = d => Fn(() => {
  const col = mix(vdAir(d), skyLight(d), smoothstep(0.0, 0.10, d.y)).toVar();
  // The sun through thin cloud: a white-hot patch with a soft edge, not a ruled disc.
  const mu = dot(d, U.uVdSun);
  col.addAssign(U.uVdSunCol.mul(smoothstep(0.99945, 0.99990, mu).mul(5.0).add(smoothstep(0.985, 0.9999, mu).pow(3.0).mul(0.9))));
  return col;
})();

export function createVdSkyDome(radius = 900, { sun = true } = {}) {
  const mat = skyMaterial(d => (sun ? vdSky(d) : mix(vdAir(d), skyLight(d), smoothstep(0.0, 0.10, d.y))), { name: 'verdigris-sky' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'verdigris-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** The mist on the water: how thick at its face (a metre's worth), and how many metres up it thins by e. */
const MIST = 0.0105, MIST_UP = 2.6;

/** The scene's fog (`scene.fogNode`): haze and mist in the colour of the sky along the view, mixed in after tone mapping as three's fog is. */
export function vdFogNode(scene) {
  const near = reference('near', 'float', scene.fog).setGroup(renderGroup), far = reference('far', 'float', scene.fog).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar(), dist = length(V).toVar(), d = V.div(max(dist, 1e-4)).toVar();
    // Haze: nothing at hand, thickening past `far`.
    const f = max(dist.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar();
    // Mist: its thickness at a height, averaged along the ray (exact for an exponential layer).
    const a = max(cameraPosition.y.sub(WATER), 0.0).div(MIST_UP), b = max(positionWorld.y.sub(WATER), 0.0).div(MIST_UP);
    const ab = b.sub(a), mean = select(abs(ab).lessThan(0.01), exp(a.negate()), exp(a.negate()).sub(exp(b.negate())).div(ab));
    const amt = f.mul(0.75).add(f.mul(f).mul(1.1)).add(mean.mul(max(dist.sub(3.0), 0.0)).mul(MIST).mul(U.uVdMist));
    const k = float(1.0).sub(exp(amt.negate())).toVar();
    If(k.greaterThan(0.003), () => { rgb.assign(mix(rgb, outputTransform(vdAir(d)), k)); });
    return vec4(rgb, output.a);
  })();
}

/** The sun (the only shadow) and a little fill for what the environment map cannot see: the dark water's olive bounce. */
export function createVdLights({ shadows }) {
  const key = new THREE.DirectionalLight(VDSKY.sun.clone(), 4.4);
  key.position.copy(VERDIGRIS_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 3;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#aeb8c0'), new THREE.Color('#4c4c38'), 0.35);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, for every surface to stand in. */
export function createVdEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createVdSkyDome(100, { sun: false });
  envScene.add(dome);
  // The marsh under it: black water between olive reeds.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.085, 0.085, 0.055) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
