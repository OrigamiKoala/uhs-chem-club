/**
 * kettle/atmosphere.js — The sky over the soda flat, the light it throws, and the air between.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING (2026-12-23, as Tallow's). The sky is a photographed one (Poly Haven, CC0; greyed and warmed by the works' own
 * dust, `tools/scans/prep_kettle_real.py`): it is what the player sees, what every surface in the open is lit by (the environment map is drawn from
 * it), what glass and standing water reflect, and, blurred, what distance fades into (`ktAir`). The sun light stands where that picture is brightest:
 * the photograph's sun is 12.9 degrees up and the world's 24.9, so the lower sky is drawn up by that much. The haze still answers to
 * `scene.fog.near/.far`, because the voyage closes it into a cloud deck on the way down. Nothing blooms.
 * The sun's shadow box is Ember Reach's own (`followErShadow`): it knows nothing about a particular world.
 */

import * as THREE from 'three';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { hash127 } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { min,
  Fn, If, float, vec2, vec3, vec4, max, dot, mix, smoothstep, exp, atan, asin, normalize, clamp, texture, select, length, fract,
  reference, renderGroup, output, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';
export { followErShadow as followKtShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: west-south-west, twenty-five degrees up. */
export const KETTLE_SUN = new THREE.Vector3(-0.8, 0.42, 0.42).normalize();
const SUN_EL = THREE.MathUtils.radToDeg(Math.asin(KETTLE_SUN.y));

/** The low sky's own colour, for what cannot read the picture: the background behind the dome, the voyage's veil, a stock material's fog. */
export const KTSKY = { horizon: new THREE.Color('#b3a998') };

export const ktSkyUniforms = uniforms({ uKtTime: 0, uKtSun: KETTLE_SUN });
const U = ktSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX); its sun is at u SKY_SUN_U, SKY_SUN_EL degrees up (the prep script prints both). */
const SKY_MAX = 6;
const SKY_SUN_U = 0.6376;
const SKY_SUN_EL = 12.88;
const SKY_TURN = SKY_SUN_U - (Math.atan2(KETTLE_SUN.z, KETTLE_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const el = asin(clamp(d.y, 0.0, 1.0)).mul(180 / Math.PI);
  const lift = select(el.lessThan(SUN_EL), el.mul(SKY_SUN_EL / SUN_EL), el.sub(SUN_EL).mul((90 - SKY_SUN_EL) / (90 - SUN_EL)).add(SKY_SUN_EL));
  const c = texture(picture('sky'), vec2(u, lift.div(90).mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};

/** The light the air itself sends along `d`: the photograph with its clouds blurred away, the low sky under the horizon. */
export const ktAir = d => skyLight(normalize(vec3(d.x, max(d.y, 0.0).add(0.045), d.z)), 5).mul(vec3(1.02, 0.985, 0.93));

/** The sky along `d`. `sun` adds the disc itself, for the eye: the environment map is made without it, because the sun light stands for it there. */
const ktSky = (d, sun) => Fn(() => {
  const col = mix(ktAir(d), skyLight(d), smoothstep(-0.004, 0.09, d.y)).toVar();
  if (sun) {
    // The eye, and film, give way before the bright air round a low sun does: held under the point where the clouds in it would burn out.
    const L = max(col.r, max(col.g, col.b)), over = max(L.sub(0.55), 0.0);
    col.mulAssign(min(L, 0.55).add(over.div(over.mul(1.25).add(1.0))).div(max(L, 1e-4)));
    const mu = dot(d, U.uKtSun);
    col.addAssign(vec3(1.0, 0.92, 0.78).mul(smoothstep(0.99955, 0.99992, mu).mul(9.0).add(smoothstep(0.9965, 0.99992, mu).pow(3.0).mul(1.6))));
  }
  return col;
})();

export function createKtSkyDome(radius = 900, { sun = true } = {}) {
  const mat = skyMaterial(d => ktSky(d, sun).add(hash127(screenCoordinate.xy.add(fract(U.uKtTime))).sub(0.5).div(255.0)), { name: 'kettle-sky', farPlane: false });
  // Centred on the camera and pinned to the far plane.
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'kettle-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/**
 * The works' air in place of three's fog, for a material drawn in `builder`'s scene: smoke and soda dust, thicker low down, in the colour of the sky
 * along the view, mixed in after tone mapping as three's fog is.
 */
function airNode(builder) {
  const fogObj = builder.scene.fog;
  const near = reference('near', 'float', fogObj).setGroup(renderGroup), far = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar();
    const D = length(V).toVar(), dir = V.div(max(D, 1e-4));
    const f = max(D.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar();
    const thin = exp(max(positionWorld.y.add(cameraPosition.y).mul(0.5), 0.0).negate().div(70.0));
    const k = float(1.0).sub(exp(f.mul(1.5).add(f.mul(f).mul(1.6)).mul(thin.mul(0.6).add(0.4)).negate())).toVar();
    If(k.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(ktAir(normalize(vec3(dir.x, clamp(dir.y, 0.0, 0.08), dir.z)))), k)); });
    return vec4(rgb, output.a);
  })();
}

/** Replace a material's fog with the works' air. Stacks with any other patch. */
export function applyKettleAir(mat) {
  if (!mat || mat.userData.kettleAir || mat.fog === false || (mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial)) return;
  mat.userData.kettleAir = true;
  addPatch(mat, { key: 'kettle-air', share: '', fog: builder => airNode(builder) });
}

/** The sun (the only shadow) and a little fill for the light the yard throws back up. The sky's own light is the environment map's. */
export function createKtLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#ffd9a6'), 3.5);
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
  const hemi = new THREE.HemisphereLight(new THREE.Color('#c4c6c8'), new THREE.Color('#8d7a62'), 0.62);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, over the yard's own ground: what lights and is reflected by everything in the open. */
export function createKtEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createKtSkyDome(100, { sun: false });
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.27, 0.235, 0.19) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
