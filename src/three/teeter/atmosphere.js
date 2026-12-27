/**
 * teeter/atmosphere.js — Teeter's sky, sun and air.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING. The sky is a photographed one (Poly Haven, CC0; `tools/scans/prep_teeter_real.py`): late afternoon, a bank of gold cloud by
 * the sun and clear blue overhead. It is what the player sees, what every surface is lit by (the environment map is drawn from it), what the brine shows, and,
 * blurred, what distance fades into (`ttAir`). The photograph's sun is 8 degrees up and the world's 23, so the lower sky is drawn up by that much.
 *
 * The haze answers to `scene.fog.near/.far`, because the voyage closes it into a cloud deck on the way down.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { hash127 } from '../gpu/tsl-lib.js';
import {
  Fn, If, float, vec2, vec3, vec4, max, min, dot, mix, smoothstep, exp, atan, asin, normalize, clamp, select, texture, length, fract,
  reference, renderGroup, output, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { picture } from './pictures.js';
export { followErShadow as followTtShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: west-south-west, twenty-three degrees up (prep_teeter_far.py and prep_teeter_land.py cast their shadows from the same place). */
export const TEETER_SUN = new THREE.Vector3(-0.80, 0.40, 0.44).normalize();

/** The low sky's own colour, for what cannot read the picture: the background behind the dome, the voyage's veil. */
export const TTSKY = { horizon: new THREE.Color('#c3bfae') };

export const ttSkyUniforms = uniforms({ uTtTime: 0, uTtSun: TEETER_SUN });
const U = ttSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX); its sun is at u SKY_SUN_U, SKY_SUN_EL degrees up (the prep script prints them). */
const SKY_MAX = 6, SKY_LEVEL = 1.35, SKY_SUN_U = 0.6000, SKY_SUN_EL = 7.69, SUN_EL = THREE.MathUtils.radToDeg(Math.asin(TEETER_SUN.y));
const SKY_TURN = SKY_SUN_U - (Math.atan2(TEETER_SUN.z, TEETER_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN), el = asin(clamp(d.y, 0.0, 1.0)).mul(180 / Math.PI);
  const lift = select(el.lessThan(SUN_EL), el.mul(SKY_SUN_EL / SUN_EL), el.sub(SUN_EL).mul((90 - SKY_SUN_EL) / (90 - SUN_EL)).add(SKY_SUN_EL));
  const c = texture(picture('sky'), vec2(u, lift.div(90).mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX * SKY_LEVEL);
};

/** The light the air itself sends along `d`: the photograph with its clouds blurred away, the low sky under the horizon. */
export const ttAir = d => skyLight(normalize(vec3(d.x, max(d.y, 0.0).add(0.06), d.z)), 5).mul(vec3(0.95, 0.97, 1.03));

/** The sky along `d`. `eye` adds the sun's glare: the sun light already stands for it in the environment map. */
const ttSky = (d, eye) => Fn(() => {
  const col = mix(ttAir(d), skyLight(d), smoothstep(-0.004, 0.05, d.y)).toVar();
  if (eye) {
    // The eye gives way before bright cloud does: held under the point where the sky round the sun would burn out.
    const L = max(col.r, max(col.g, col.b)), over = max(L.sub(0.9), 0.0); col.mulAssign(min(L, 0.9).add(over.div(over.mul(1.1).add(1.0))).div(max(L, 1e-4)));
    const mu = max(dot(d, U.uTtSun), 0.0);
    col.addAssign(vec3(1.0, 0.90, 0.74).mul(smoothstep(0.99945, 0.99990, mu).mul(4.0).add(smoothstep(0.9935, 0.99990, mu).pow(3.0).mul(0.9)).add(mu.pow(40.0).mul(0.14))));
  }
  return col;
})();

/** A dome always centred on the camera that draws it, pinned to the far plane. */
export function createTtSkyDome(radius = 900, { eye = true } = {}) {
  const mat = skyMaterial(d => ttSky(d, eye).add(hash127(screenCoordinate.xy.add(fract(U.uTtTime))).sub(0.5).div(255.0)), { name: 'teeter-sky', farPlane: false });
  mat.vertexNode = Fn(() => { const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0)); return vec4(p.x, p.y, p.w.mul(0.999999), p.w); })();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'teeter-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** Dry mountain air in place of three's fog: a little dust low down, in the colour of the sky along the view, mixed in after tone mapping. */
function airNode(builder) {
  const fogObj = builder.scene.fog, near = reference('near', 'float', fogObj).setGroup(renderGroup), far = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar(), V = positionWorld.sub(cameraPosition).toVar(), D = length(V).toVar(), dir = V.div(max(D, 1e-4));
    const f = max(D.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar(), thin = exp(max(positionWorld.y.add(cameraPosition.y).mul(0.5).add(22.0), 0.0).negate().div(95.0));
    const k = float(1.0).sub(exp(f.mul(0.62).add(f.mul(f).mul(0.72)).mul(thin.mul(0.6).add(0.4)).negate())).toVar();
    If(k.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(ttAir(normalize(vec3(dir.x, clamp(dir.y, 0.0, 0.10), dir.z)))), k)); });
    return vec4(rgb, output.a);
  })();
}

/** Replace a material's fog with Teeter's air. Stacks with any other patch. */
export function applyTtAir(mat) {
  if (!mat || mat.userData.ttAir || mat.fog === false || (mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial)) return;
  mat.userData.ttAir = true;
  addPatch(mat, { key: 'tt-air', share: '', fog: builder => airNode(builder) });
}

/** The sun (the only shadow) and a little fill for what white ground throws back up. The sky's own light is the environment map's. */
export function createTtLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#ffeed8'), 3.6);
  key.name = 'teeter-sun';
  key.position.copy(TEETER_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b9c6d6'), new THREE.Color('#a89a82'), 0.6);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, over the terraces' own pale ground: what lights and is reflected by everything in the open. */
export function createTtEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene(), dome = createTtSkyDome(100, { eye: false });
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.30, 0.26, 0.20) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer), rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
