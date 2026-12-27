/**
 * lodestone/atmosphere.js — The sky over the canyon, the light it throws, and the air between.
 *
 * Late on a dry-season afternoon: a deep clear sky with a few high clouds, a warm sun in the south-south-west, twenty-seven degrees up. It rakes the
 * head of the canyon and the upper walls; the floor of the slot is in open shade, lit by the sky over it and by the red wall the sun is on.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING. The sky is a photographed one (Poly Haven, CC0; `tools/scans/prep_lodestone_real.py`): it is what the player sees,
 * what every surface in the open is lit by (the environment map is drawn from it) and, blurred, what distance fades into (`lsAir`). The photograph's own
 * sun stands behind thin cloud eight degrees up; the world's is over it on the same bearing. The haze answers to `scene.fog.near/.far`, because the
 * voyage closes it into a dust deck on the way down. Nothing blooms.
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
  diffuseColor, reference, renderGroup, output, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';
export { followErShadow as followLsShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: south-south-west, twenty-seven degrees up. It is on the left of a player who has just landed and faces the cleft. */
export const LODESTONE_SUN = new THREE.Vector3(-0.42, 0.46, 0.80).normalize();

/** The low sky's own colour, for what cannot read the picture: the background behind the dome, the voyage's veil, a stock material's fog. */
export const LSSKY = { horizon: new THREE.Color('#d9c6b2') };

export const lsSkyUniforms = uniforms({ uLsTime: 0, uLsSun: LODESTONE_SUN });
const U = lsSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX); its sun is at u SKY_SUN_U (the prep script prints it). */
const SKY_MAX = 6;
const SKY_SUN_U = 0.6;
const SKY_TURN = SKY_SUN_U - (Math.atan2(LODESTONE_SUN.z, LODESTONE_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const el = asin(clamp(d.y, 0.0, 1.0)).mul(2 / Math.PI);
  const c = texture(picture('sky'), vec2(u, el.mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};

/** The light the air itself sends along `d`: the photograph with its clouds blurred away, warmed by the dust in it. */
export const lsAir = d => skyLight(normalize(vec3(d.x, max(d.y, 0.0).add(0.05), d.z)), 5).mul(vec3(0.92, 0.83, 0.76));

const EYE = 0.60;
/** The sky along `d`. `sun` adds the disc itself, for the eye: the environment map is made without it, because the sun light stands for it there. */
const lsSky = (d, sun) => Fn(() => {
  const col = mix(lsAir(d), skyLight(d), smoothstep(-0.004, 0.09, d.y)).toVar();
  if (sun) {
    // Looked at, a clear sky is deeper than the light it gives: held down, and its blue with it.
    const g = dot(col, vec3(0.2126, 0.7152, 0.0722)); col.assign(max(mix(vec3(g), col, 1.32), vec3(0.0)).mul(EYE));
    // The eye gives way before bright cloud does: held under the point where the clouds round the sun would burn out.
    const L = max(col.r, max(col.g, col.b)), over = max(L.sub(0.62), 0.0);
    col.mulAssign(min(L, 0.62).add(over.div(over.mul(1.5).add(1.0))).div(max(L, 1e-4)));
    const mu = max(dot(d, U.uLsSun), 0.0);
    col.addAssign(vec3(1.0, 0.93, 0.80).mul(smoothstep(0.99955, 0.99992, mu).mul(9.0).add(smoothstep(0.9955, 0.99992, mu).pow(3.0).mul(1.5)).add(mu.pow(28.0).mul(0.14))));
  }
  return col;
})();

export function createLsSkyDome(radius = 900, { sun = true } = {}) {
  const mat = skyMaterial(d => lsSky(d, sun).add(hash127(screenCoordinate.xy.add(fract(U.uLsTime))).sub(0.5).div(255.0)), { name: 'lodestone-sky', farPlane: false });
  // Centred on the camera and pinned to the far plane.
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'lodestone-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** The dry air in place of three's fog: dust haze, a little thicker down on the plain, in the colour of the sky along the view, mixed in after tone mapping. */
function airNode(builder) {
  const fogObj = builder.scene.fog;
  const near = reference('near', 'float', fogObj).setGroup(renderGroup), far = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar();
    const D = length(V).toVar(), dir = V.div(max(D, 1e-4));
    const f = max(D.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar();
    const thin = exp(max(positionWorld.y.add(cameraPosition.y).mul(0.5), 0.0).negate().div(90.0));
    const k = float(1.0).sub(exp(f.mul(0.9).add(f.mul(f).mul(1.4)).mul(thin.mul(0.6).add(0.4)).negate())).toVar();
    If(k.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(lsAir(normalize(vec3(dir.x, clamp(dir.y, 0.0, 0.08), dir.z))).mul(EYE)), k)); });
    return vec4(rgb, output.a);
  })();
}

/** Red ground in the sun throws its own light up into the shade: what faces sideways or down gets a little more, and warmer, than the sky alone sends. */
const groundLift = () => { const k = clamp(float(1.0).sub(surfaceNormalWorld().y), 0.0, 1.0); return vec3(1.0).add(vec3(0.42, 0.22, 0.10).mul(k)); };

let rooms = null;
/**
 * Where only three lamps can be real lights (a phone, a browser without WebGPU), the lamps of an alcove across the canyon would be out and the room black: what
 * they send round it is then laid on whatever stands in it. `boxes` are the alcoves (the cover's); null where every lamp is a light.
 */
export function setLsGlow(boxes) { rooms = boxes; }
const roomGlow = () => {
  const P = positionWorld; let k = float(0.0);
  for (const { min, max } of rooms) { const [x, z] = [[P.x, 0], [P.z, 2]].map(([p, i]) => smoothstep(min[i] + 0.8, min[i] + 2.8, p).mul(smoothstep(max[i] - 2.8, max[i] - 0.8, p).oneMinus())); k = k.add(x.mul(z).mul(smoothstep(max[1] - 0.7, max[1] + 0.7, P.y).oneMinus())); }
  return vec3(0.30, 0.21, 0.13).mul(k).mul(surfaceNormalWorld().y.mul(0.3).add(0.7));
};

/** Replace a material's fog with the canyon's air, and light its shade as red ground does. Stacks with any other patch. */
export function applyLsAir(mat) {
  if (!mat || mat.userData.lsAir || mat.fog === false || (mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial)) return;
  mat.userData.lsAir = true;
  addPatch(mat, { key: 'ls-air', share: rooms ? 'glow' : '', fog: builder => airNode(builder), indirect: () => ({ diffuse: groundLift() }), ...(rooms ? { emissive: e => e.add(diffuseColor.rgb.mul(roomGlow())) } : null) });
}

/** The sun (the only shadow) and the light the red walls throw back. The sky's own light is the environment map's. */
export function createLsLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#ffe6c8'), 3.7);
  key.position.copy(LODESTONE_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#c9c4c2'), new THREE.Color('#a8765a'), 1.0);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, over red ground in the sun: what lights and is reflected by everything in the open. */
export function createLsEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createLsSkyDome(100, { sun: false });
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.30, 0.185, 0.125) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
