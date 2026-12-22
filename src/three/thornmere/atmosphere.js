/**
 * thornmere/atmosphere.js — Thornmere's sky and light (unit13): just after rain, a bright broken overcast with the sun soft behind it, mist on the tar.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING (2026-12-22). The sky is a photographed one (Poly Haven, CC0), and it is what the player sees, what every
 * surface is lit by (the environment map is drawn from it), what wet ground and tar reflect, and what the mist fades to. The sun light stands
 * where that picture is brightest. So the numbers follow from each other: the environment is at full strength, because it is the real light of
 * that sky; the sun adds about as much again on a face turned to it; the hemisphere light is only what the ground gives back.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, abs, asin, atan, cameraPosition, clamp, exp, float, length, max, mix, normalize, output, positionWorld, select, smoothstep, texture,
  vec2, vec3, vec4
} from 'three/tsl';
import { loadImageTexture } from '../materials/image-texture.js';
import { outputTransform } from '../gpu/renderer.js';
import { TAR_LEVEL } from './site-plan.js';
import { SKY_RENDER_ORDER } from '../sky-order.js';
export { followErShadow as followTmShadow, followCamera } from '../ember/atmosphere.js';

/** The sun stands where the photographed sky is brightest: a soft break in the cloud, 25 degrees up. */
export const THORNMERE_SUN = new THREE.Vector3(-0.35, 0.4226, 0.836).normalize();

/** Elevation of the photograph's brightest point is 23 degrees at u 0.582; the picture is turned so that it lies on THORNMERE_SUN's bearing. */
const SKY_TURN = 0.582 - (Math.atan2(THORNMERE_SUN.z, THORNMERE_SUN.x) / (2 * Math.PI) + 0.5);
/** sky.jpg holds sqrt(L / SKY_MAX) (tools/scans/prep_images.py). */
const SKY_MAX = 6;
const SKY_URL = '/textures/thornmere/real/sky.jpg';

export const TMSKY = {
  /** The haze along the horizon, for whatever needs a plain colour (the clear colour, three's own fog where the mist node is not used). */
  horizon: new THREE.Color(0.66, 0.70, 0.78),
  ground: new THREE.Color('#1d1b18')
};
/** The lamps against a sky at its true strength: the exposure came down for the day, and a lit room must not. */
export const LAMPS_UP = 2.6;
export const tmSkyUniforms = uniforms({ uTmTime: 0, uTmMist: 1 });

/* ------------------------------------------------------------------ the photographed sky */

let skyTex = null, skyLoad = null;
/** A plain sky, dark above and bright along the horizon, for the checks (no pictures there) and for a picture that did not come. */
function plainSky() {
  const n = 64, data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), L = [0.72 + 0.7 * Math.sin(t * Math.PI) ** 2, 0.78 + 0.68 * Math.sin(t * Math.PI) ** 2, 0.9 + 0.66 * Math.sin(t * Math.PI) ** 2];
    for (let k = 0; k < 3; k++) data[i * 4 + k] = 255 * Math.sqrt(L[k] / SKY_MAX);
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, 1, n, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const theSky = () => skyTex || (skyTex = plainSky());
/**
 * Fetch the sky before the world is built (`stage.loadWorld` waits for it): the environment every surface is lit by is drawn from it once,
 * in the constructor. A picture that does not come within a few seconds leaves the plain sky.
 */
export function loadSky() {
  if (typeof document === 'undefined' || typeof fetch !== 'function') return Promise.resolve();
  if (!skyLoad) {
    skyLoad = Promise.race([
      new Promise(done => loadImageTexture(SKY_URL, t => {
        t.colorSpace = THREE.NoColorSpace;
        t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
        t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
        t.anisotropy = 1;
        if (!skyTex) skyTex = t; else t.dispose();
        done();
      }, () => done())),
      new Promise(done => setTimeout(done, 6000))
    ]);
  }
  return skyLoad;
}

/** The sky's light along `d` (a unit vector node), linear; `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const v = asin(clamp(d.y, 0.0, 1.0)).div(Math.PI / 2);
  const c = texture(theSky(), vec2(u, v.mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};

/* ------------------------------------------------------------------ the mist */

/**
 * MIST. Thin everywhere, thick over the tar: the air's density is `AIR` plus `LOW` at the tar, falling by e every `RISE` metres up. What lies
 * between the eye and a surface is that density added up along the line, which has a closed form. It is the colour of the sky behind it low
 * down in that direction, so the far country fades into the very sky it stands against, brighter toward the sun.
 */
const AIR = 0.0014, LOW = 0.0032, RISE = 4.2;
const mistAmount = Fn(([p]) => {
  const ray = p.sub(cameraPosition).toVar(), L = length(ray).toVar();
  const y0 = cameraPosition.y.sub(TAR_LEVEL).max(0.0).div(RISE), y1 = p.y.sub(TAR_LEVEL).max(0.0).div(RISE);
  const dy = y1.sub(y0).toVar();
  const mean = select(abs(dy).greaterThan(0.01), exp(y0.negate()).sub(exp(y1.negate())).div(dy), exp(y0.negate()));
  // The first steps are clear: mist gathers over a distance.
  return float(1.0).sub(exp(L.mul(smoothstep(2.0, 60.0, L)).mul(mean.mul(LOW).add(AIR)).mul(tmSkyUniforms.uTmMist).negate()));
});
/** The low sky in the direction of `d`, blurred. */
const lowSky = d => { const h = normalize(vec3(d.x, max(d.y, 0.0).mul(0.5).add(0.05), d.z)); return skyLight(h, 5); };
export const mistFog = () => Fn(() => {
  const d = normalize(positionWorld.sub(cameraPosition));
  return vec4(mix(output.rgb, outputTransform(lowSky(d)), mistAmount(positionWorld)), output.a);
})();

/* ------------------------------------------------------------------ dome, lights, environment */

const tmSky = d => {
  const up = skyLight(d), low = lowSky(d);
  // The mist lies along the horizon in the sky as well, and below it there is nothing but mist (the tar's far edge).
  return mix(low, up, smoothstep(0.0, 0.11, d.y));
};

export function createTmSkyDome(radius = 900) {
  const mat = skyMaterial(d => tmSky(d), { name: 'thornmere-sky' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'thornmere-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

export function createTmLights({ shadows }) {
  // Through thin cloud: barely warm, its shadows soft.
  const key = new THREE.DirectionalLight(new THREE.Color('#fff3e2'), 4.6);
  key.position.copy(THORNMERE_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 4;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#c9d2dd'), new THREE.Color('#8a7a66'), 0.55);
  return { key, hemi };
}

export function createTmEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createTmSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.075, 0.07, 0.062) })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
