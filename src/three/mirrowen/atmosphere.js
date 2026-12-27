/**
 * mirrowen/atmosphere.js — The sky over Mirrowen, the light it throws, and the air between.
 *
 * The morning after the harbour froze: high thin cloud, a low white sun in the east-south-east, long blue shadows on new snow.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING. The sky is a photographed one (Poly Haven, CC0; `tools/scans/prep_mirrowen_real.py`): it is what the
 * player sees, what every surface in the open is lit by (the environment map is drawn from it), what the water and the ice show, and, blurred,
 * what distance fades into (`mwAir`). The photograph's own sun is a glare behind cloud six degrees up; the world's stands over it, on the same
 * bearing, twenty-two degrees up, so the low sky is brightest under the sun. The haze answers to `scene.fog.near/.far`, because the voyage
 * closes it into a cloud deck on the way down. Nothing blooms.
 */

import * as THREE from 'three';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { hash127, surfaceNormalWorld } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import {
  Fn, If, float, vec2, vec3, vec4, min, max, dot, mix, smoothstep, exp, atan, asin, normalize, clamp, texture, length, fract,
  reference, renderGroup, output, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';
export { followErShadow as followMwShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: east-south-east, twenty-two degrees up. */
export const MIRROWEN_SUN = new THREE.Vector3(0.8, 0.365, 0.42).normalize();

/** The low sky's own colour, for what cannot read the picture: the background behind the dome, the voyage's veil, a stock material's fog. */
export const MWSKY = { horizon: new THREE.Color('#ccd6de') };

export const mwSkyUniforms = uniforms({ uMwTime: 0, uMwSun: MIRROWEN_SUN });
const U = mwSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX); its sun is at u SKY_SUN_U (the prep script prints it). */
const SKY_MAX = 6;
const SKY_SUN_U = 0.6002;
const SKY_TURN = SKY_SUN_U - (Math.atan2(MIRROWEN_SUN.z, MIRROWEN_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const el = asin(clamp(d.y, 0.0, 1.0)).mul(2 / Math.PI);
  const c = texture(picture('sky'), vec2(u, el.mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};

/** The light the air itself sends along `d`: the photograph with its clouds blurred away, the low sky under the horizon. */
export const mwAir = d => skyLight(normalize(vec3(d.x, max(d.y, 0.0).add(0.05), d.z)), 5).mul(vec3(0.95, 0.99, 1.04));

/** The sky along `d`. `sun` adds the disc itself, for the eye: the environment map is made without it, because the sun light stands for it there. */
const mwSky = (d, sun) => Fn(() => {
  const col = mix(mwAir(d), skyLight(d), smoothstep(-0.004, 0.07, d.y)).toVar();
  if (sun) {
    // The eye gives way before bright cloud does: held under the point where the clouds round the sun would burn out.
    const L = max(col.r, max(col.g, col.b)), over = max(L.sub(0.62), 0.0);
    col.mulAssign(min(L, 0.62).add(over.div(over.mul(1.5).add(1.0))).div(max(L, 1e-4)));
    const mu = max(dot(d, U.uMwSun), 0.0);
    col.addAssign(vec3(1.0, 0.965, 0.90).mul(smoothstep(0.99955, 0.99992, mu).mul(9.0).add(smoothstep(0.9955, 0.99992, mu).pow(3.0).mul(1.5)).add(mu.pow(28.0).mul(0.16))));
  }
  return col;
})();

export function createMwSkyDome(radius = 900, { sun = true } = {}) {
  const mat = skyMaterial(d => mwSky(d, sun).add(hash127(screenCoordinate.xy.add(fract(U.uMwTime))).sub(0.5).div(255.0)), { name: 'mirrowen-sky', farPlane: false });
  // Centred on the camera and pinned to the far plane.
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'mirrowen-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** The harbour's air in place of three's fog: frost haze, thicker low down, in the colour of the sky along the view, mixed in after tone mapping. */
function airNode(builder) {
  const fogObj = builder.scene.fog;
  const near = reference('near', 'float', fogObj).setGroup(renderGroup), far = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar();
    const D = length(V).toVar(), dir = V.div(max(D, 1e-4));
    const f = max(D.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar();
    const thin = exp(max(positionWorld.y.add(cameraPosition.y).mul(0.5), 0.0).negate().div(60.0));
    const k = float(1.0).sub(exp(f.mul(1.15).add(f.mul(f).mul(1.2)).mul(thin.mul(0.72).add(0.28)).negate())).toVar();
    If(k.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(mwAir(normalize(vec3(dir.x, clamp(dir.y, 0.0, 0.08), dir.z)))), k)); });
    return vec4(rgb, output.a);
  })();
}

/** Snow on every side throws light up into the shade: what faces sideways or down gets half as much again of the sky's light, the snow itself no more. */
const snowLift = () => float(1.0).add(clamp(float(1.0).sub(surfaceNormalWorld().y), 0.0, 1.0).mul(0.5));

/** Replace a material's fog with the harbour's air, and light its shade as snow does. Stacks with any other patch. */
export function applyMwAir(mat) {
  if (!mat || mat.userData.mwAir || mat.fog === false || (mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial)) return;
  mat.userData.mwAir = true;
  addPatch(mat, { key: 'mw-air', share: '', fog: builder => airNode(builder), indirect: () => ({ diffuse: snowLift() }) });
}

/** The sun (the only shadow) and a little fill for the light the snow throws back up. The sky's own light is the environment map's. */
export function createMwLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#fff0dc'), 3.1);
  key.position.copy(MIRROWEN_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#bccfdc'), new THREE.Color('#8f9aa2'), 0.8);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, over the harbour's own snow and stone: what lights and is reflected by everything in the open. */
export function createMwEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createMwSkyDome(100, { sun: false });
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.34, 0.37, 0.40) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
