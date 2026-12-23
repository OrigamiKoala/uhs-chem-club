/**
 * ember/air.js — Ember Reach's sky, sun and air.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING. The sky is a photographed one (Poly Haven, CC0): high cloud drawn out in streaks with a veiled sun behind
 * it, over which a caldera's own fume has been laid (tools/scans/prep_ember.py). It is what the player sees, what every surface is lit by (the
 * environment map is drawn from it), what wet rock and cladding reflect, and, blurred, what distance fades into: the air in front of the far
 * wall is the colour of the low sky behind it (`emAir`). The sun light stands where that picture is brightest: the photograph's sun is 13
 * degrees up and the world's nearly 23, so the lower sky is drawn up by that much.
 *
 * The haze still answers to `scene.fog.near/.far`, because the voyage closes it into a cloud deck on the way down. It lies thicker low in the
 * caldera, and over the lava lake it carries a little of the lake's own light.
 */

import * as THREE from 'three';
import {
  Fn, If, reference, renderGroup, output, float, vec2, vec3, vec4, max, dot, mix, smoothstep, exp, atan, asin, fract, normalize, clamp,
  texture, select, length, sin, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { EMBER_SUN } from './atmosphere.js';
import { LAKE } from './caldera-plan.js';
import { picture } from './pictures.js';

export { EMBER_SUN };

export const emberAirUniforms = uniforms({
  uEmTime: 0,
  uEmGain: 1.0,
  uEmSunCol: new THREE.Color('#ffe9cf'),
  /** The light a lava lake throws, linear. */
  uEmLake: new THREE.Color(1.0, 0.27, 0.06),
  uEmLakeAmt: 0.16,
  uEmBase: -20,
  uEmScale: 70,
  uEmHeightAmt: 0.55
});
const U = emberAirUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX); its sun is at u SKY_SUN_U, SKY_SUN_EL degrees up. */
const SKY_MAX = 6, SKY_SUN_U = 0.5989, SKY_SUN_EL = 13.19;
const SUN_EL = THREE.MathUtils.radToDeg(Math.asin(EMBER_SUN.y));
const SKY_TURN = SKY_SUN_U - (Math.atan2(EMBER_SUN.z, EMBER_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const el = asin(clamp(d.y, 0.0, 1.0)).mul(180 / Math.PI);
  const lift = select(el.lessThan(SUN_EL), el.mul(SKY_SUN_EL / SUN_EL), el.sub(SUN_EL).mul((90 - SKY_SUN_EL) / (90 - SUN_EL)).add(SKY_SUN_EL));
  const c = texture(picture('sky'), vec2(u, lift.div(90).mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};

const L_DIR = new THREE.Vector2(LAKE.x, LAKE.z + 10).normalize();
/** The lake's glow in the haze that hangs over it, along `d`. */
const lakeHaze = d => {
  const h = normalize(d.xz.add(1e-5));
  const toward = max(dot(h, vec2(L_DIR.x, L_DIR.y)), 0.0);
  return U.uEmLake.mul(toward.pow(6.0)).mul(exp(max(d.y, 0.0).mul(-11.0))).mul(U.uEmLakeAmt);
};

/** The light the air itself sends along `d`: the photograph with its clouds blurred away, the low sky under the horizon. */
export const emAir = d => {
  const h = normalize(vec3(d.x, max(d.y, 0.0).add(0.04), d.z));
  return skyLight(h, 5).mul(vec3(0.80, 0.765, 0.73)).mul(U.uEmGain).add(lakeHaze(d));
};

/** The sky along `d`. `sun` adds the disc itself, for the eye: the sun light already stands for it in the environment map. */
export const emSky = (d, { sun = true } = {}) => Fn(() => {
  const col = mix(emAir(d), skyLight(d).mul(U.uEmGain), smoothstep(-0.004, 0.09, d.y)).toVar();
  if (sun) {
    // Behind the veil: a white patch with no ruled edge.
    const mu = dot(d, vec3(...EMBER_SUN.toArray()));
    col.addAssign(U.uEmSunCol.mul(smoothstep(0.99955, 0.99992, mu).mul(4.0).add(smoothstep(0.9955, 0.99992, mu).pow(3.0).mul(1.1))).mul(U.uEmGain));
  }
  return col;
})();

/** A dome always centred on the camera that draws it. */
export function createEmberSkyDome(radius = 900, { sun = true } = {}) {
  const mat = skyMaterial(d => {
    const c = emSky(d, { sun }).toVar();
    // Under a code value of grain, so the long gradients do not band.
    const p = screenCoordinate.xy.add(fract(U.uEmTime).mul(61.0));
    return c.add(fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)).sub(0.5).div(255.0));
  }, { name: 'ember-sky', farPlane: false });
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 40), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = SKY_RENDER_ORDER;   // drawn last of the opaques, as every world's sky is (sky-order.js)
  mesh.name = 'ember-sky';
  mesh.userData.phys = 'ambient';
  mesh.userData.noMerge = true;
  mesh.userData.noWeather = true;
  return mesh;
}

/** Ember's air in place of three's fog, for a material drawn in `builder`'s scene: distance and height haze in the colour of the sky behind. */
export function emberFogNode(builder) {
  const fogObj = builder.scene.fog;
  const fogNear = reference('near', 'float', fogObj).setGroup(renderGroup);
  const fogFar = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar();
    const dist = length(V).toVar();
    const dir = V.div(max(dist, 1e-4));
    const fd = max(dist.sub(fogNear), 0.0).div(max(fogFar.sub(fogNear), 1.0)).toVar();
    const mid = positionWorld.y.add(cameraPosition.y).mul(0.5);
    const thin = exp(max(mid.sub(U.uEmBase), 0.0).negate().div(U.uEmScale));
    const amt = fd.mul(0.72).add(fd.mul(fd).mul(0.85)).mul(mix(1.0, thin, U.uEmHeightAmt));
    const fog = float(1.0).sub(exp(amt.negate())).toVar();
    If(fog.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(emAir(normalize(vec3(dir.x, clamp(dir.y, 0.0, 0.10), dir.z)))), fog)); });
    return vec4(rgb, output.a);
  })();
}

/** Replace a material's fog with Ember's air. Stacks with any other patch. */
export function applyEmberAir(mat) {
  if (!mat || mat.userData.emberAir || mat.fog === false || mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial) return;
  mat.userData.emberAir = true;
  addPatch(mat, { key: 'ember-air', share: '', fog: builder => emberFogNode(builder) });
}

/**
 * The lights. A veiled afternoon sun; the sky above and the weak, warm light dark cinder throws back; and from the north, low, the lake, which
 * casts no shadow and is felt only on what faces it.
 */
export function createEmberLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#ffe0bd'), 3.3);
  key.name = 'ember-sun';
  key.position.copy(EMBER_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    const s = 60;
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 3;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b9b4ad'), new THREE.Color('#75655a'), 1.25);
  const glow = new THREE.DirectionalLight(new THREE.Color('#ff7a35'), 0.22);
  glow.position.set(-8, 14, -120);
  glow.castShadow = false;
  return { key, hemi, glow };
}

/** The environment: this sky over a cinder floor, as bright as that cinder is under it. Needs a renderer; in Node there is none. */
export function createEmberEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createEmberSkyDome(100, { sun: false });
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.105, 0.088, 0.078) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
