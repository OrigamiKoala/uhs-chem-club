/**
 * lanternfall/atmosphere.js — The sky over Lanternfall, and the light it throws.
 *
 * Lanternfall is an ice field under a permanent aurora. The sun is below the horizon and stays there: a band of twilight low in the south, a
 * deep blue over it, the stars and the Milky Way as they were photographed (`real/stars.bin`, `milky.jpg`), and in front of them the aurora
 * (`aurora.js`), whose colours are the lines oxygen and nitrogen give out: the first emission spectrum the player ever sees.
 *
 * ONE SKY FUNCTION. `lfSky` draws the dome, and the same function is rendered once into a cube to make the environment the ice and the metal
 * reflect. The aurora on the dome comes from its picture (`AuroraMap`), drawn before the frame; in the cube it is worked out directly.
 *
 * THE FOG IS THE HORIZON'S COLOUR. Aerial perspective is three's own `Fog`, in the colour the dome shows low down, with `near` and `far` read
 * by the voyage when it closes a cloud deck over the world.
 *
 * Aesthetic contract (CLAUDE.md): nothing blooms. The aurora is a SKY: never a lamp, it lights the ground through the key light and the cube.
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { Fn, vec2, vec3, vec4, atan, asin, dot, exp, max, mix, pow, smoothstep, sin, fract, length, texture, clamp } from 'three/tsl';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { PointSprites, pointAttribute, pointClip, pointCoord } from '../gpu/points.js';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { AuroraMap, auroraLight } from './aurora.js';
import { picture, numbers } from './pictures.js';

export const LFSKY = {
  zenith: new THREE.Color(0.0042, 0.0074, 0.0190),
  mid: new THREE.Color(0.0085, 0.0170, 0.0400),
  horizon: new THREE.Color(0.0270, 0.0480, 0.0800),
  blue: new THREE.Color(0.050, 0.115, 0.215),
  warm: new THREE.Color(0.300, 0.135, 0.060),
  ground: new THREE.Color(0.0270, 0.0400, 0.0600)
};

/** Where the sun is under the horizon: a little west of south (from north, turning east). */
export const TWILIGHT_AZ = THREE.MathUtils.degToRad(200);

/** Shared by the dome, the aurora's picture and the environment cube: one clock. */
export const lfSkyUniforms = uniforms({ uLfTime: 0 });
const { uLfTime } = lfSkyUniforms;

/** The sky's light along `d`. `aurora(d)` gives the aurora's. */
const lfSky = aurora => Fn(([d]) => {
  const h = max(d.y, 0.0).toVar();
  const C = c => vec3(c.r, c.g, c.b);
  const sun = vec2(Math.sin(TWILIGHT_AZ), -Math.cos(TWILIGHT_AZ));
  const side = dot(d.xz.div(max(length(d.xz), 0.001)), sun).toVar();
  const near = smoothstep(-0.9, 1.0, side).toVar();
  // The night: darker with height as the air above thins.
  const c = mix(C(LFSKY.mid), C(LFSKY.zenith), smoothstep(0.18, 0.95, h)).toVar();
  c.addAssign(C(LFSKY.horizon).mul(exp(h.mul(-6.5))));
  // What is left of the day: blue well up the sky on that side, and the red end of it where the light has come farthest through the air.
  c.addAssign(C(LFSKY.blue).mul(exp(h.mul(-4.2))).mul(near.mul(near)));
  c.addAssign(C(LFSKY.warm).mul(exp(h.mul(-15.0))).mul(pow(near, 5.0)));
  c.addAssign(vec3(0.10, 0.085, 0.05).mul(exp(pow(h.sub(0.10).div(0.075), 2.0).negate())).mul(pow(near, 6.0)));
  // The Milky Way.
  const m = texture(picture('milky'), vec2(atan(d.x, d.z.negate()).div(Math.PI * 2), asin(clamp(d.y, 0.0, 1.0)).div(Math.PI / 2))).level(0).rgb;
  c.addAssign(m.mul(m).mul(vec3(0.030, 0.031, 0.036)).mul(near.mul(0.6).oneMinus()));
  c.addAssign(aurora(d));
  return mix(C(LFSKY.ground), c, smoothstep(-0.02, 0.0, d.y));
});

/**
 * The stars, each where it stood when it was photographed over Rogland: a point a pixel or two across whose light is spread as a lens spreads it.
 * Those near the horizon flicker, as the air there is deep.
 */
function createStars(radius) {
  const buf = numbers.stars, n = buf ? (buf.byteLength - 4) / 10 : 1;
  const pos = new Float32Array(n * 3), light = new Float32Array(n * 4);
  const dv = buf && new DataView(buf);
  for (let i = 0; i < n; i++) {
    if (!dv) { pos.set([0, radius, 0], 0); break; }
    const o = 4 + i * 10;
    for (let c = 0; c < 3; c++) { pos[i * 3 + c] = dv.getInt16(o + c * 2, true) / 32767 * radius; light[i * 4 + c] = Math.pow(dv.getUint8(o + 6 + c) / 255, 1.6); }
    light[i * 4 + 3] = Math.pow(2, dv.getUint8(o + 9) / 235 * 9);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('light', new THREE.BufferAttribute(light, 4));
  const m = new NodeMaterial();
  Object.assign(m, { name: 'lanternfall-stars', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, lights: false });
  const P = pointAttribute('position', 'vec3'), L = pointAttribute('light', 'vec4');
  const big = smoothstep(2.0, 200.0, L.w);
  m.vertexNode = Fn(() => { const c = pointClip(P, big.mul(4.0).add(3.0)); return vec4(c.xy, c.w.mul(0.999998), c.w); })();
  m.fragmentNode = Fn(() => {
    const q = pointCoord().sub(0.5).mul(2.0), r2 = dot(q, q);
    const up = P.y.div(radius);
    const flick = sin(uLfTime.mul(fract(P.x.mul(7.13)).mul(6.0).add(5.0)).add(P.z)).mul(smoothstep(0.7, 0.1, up)).mul(0.35).add(1.0);
    // Past a point more light only makes a star look bigger, not whiter: the bright ones are held back.
    const e = pow(L.w, 0.62).mul(0.05).mul(flick).mul(smoothstep(0.05, 0.4, up));
    return vec4(L.rgb.mul(e).mul(exp(r2.mul(-5.0)).sub(0.0067)).max(0.0), 1.0);
  })();
  const s = new PointSprites(geo, m);
  s.name = 'lanternfall-stars';
  s.frustumCulled = false;
  s.renderOrder = SKY_RENDER_ORDER + 1;
  Object.assign(s.userData, { phys: 'ambient', noWeather: true, noMerge: true });
  return s;
}

/** The dome. `map` (an AuroraMap) gives the aurora; without one it is worked out at every pixel. */
export function createLfSkyDome(radius = 900, map = null) {
  const sky = lfSky(map ? d => map.light(d) : d => auroraLight(d, uLfTime));
  const mat = skyMaterial(d => sky(d), { name: 'lanternfall-sky' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'lanternfall-sky';
  dome.frustumCulled = false;
  // Drawn last of the opaques: it stands at the far plane and is shaded only on the pixels nothing else covered (sky-order.js).
  dome.renderOrder = SKY_RENDER_ORDER;
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  if (map) { dome.stars = createStars(radius * 0.98); dome.add(dome.stars); }
  return dome;
}

export const createAuroraMap = o => new AuroraMap(uLfTime, o);

/**
 * A dome that follows whatever camera draws it, so the sky never parallaxes.
 * Takes the eye's position (what `update(delta, cameraPos)` is handed by the
 * stage and the voyage), or a camera.
 */
export function followCamera(dome, eye) {
  const pos = eye?.isVector3 ? eye : eye?.position;
  if (pos) dome.position.copy(pos);
}

/**
 * The light on the ice. The aurora fills the north-western sky, so what comes from it comes from one broad side: a key light with a wide soft
 * edge to its shadows, a little green in it. The rest is the dusk overhead and what the snow gives back of it. Nothing here is a sun.
 */
export function createLfLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#dcebe4'), LF_KEY);
  key.position.set(-40, 120, -90);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    const s = 60;
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 420 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 5;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#a3b8d8'), new THREE.Color('#8b97a4'), 0.55);
  return { key, hemi };
}
/** The key light's strength when the aurora is at its middle. */
export const LF_KEY = 1.05;

const _dir = new THREE.Vector3();
const _snap = new THREE.Vector3();

/**
 * The key light's shadow box follows the player in whole texels, so nothing
 * swims, and reports whether it moved (so the shadow is only re-drawn then).
 */
export function followLfShadow(key, focus, step = 0) {
  if (!key.castShadow) return false;
  const cam = key.shadow.camera;
  const texel = (cam.right - cam.left) / key.shadow.mapSize.x;
  const q = Math.max(1, Math.round(step / texel)) * texel;
  _dir.copy(key.position).sub(key.target.position).normalize();
  const right = _snap.set(0, 1, 0).cross(_dir).normalize().clone();
  const up = new THREE.Vector3().copy(_dir).cross(right).normalize();
  const a = Math.round(focus.dot(right) / q) * q;
  const b = Math.round(focus.dot(up) / q) * q;
  const c = Math.round(focus.dot(_dir) / 0.5) * 0.5;
  const target = new THREE.Vector3().copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(_dir, c);
  if (target.equals(key.target.position)) return false;
  key.target.position.copy(target);
  key.position.copy(target).addScaledVector(_dir, 240);
  key.target.updateMatrixWorld();
  return true;
}

/** The sky rendered into a cube and filtered, for the ice and the metal to reflect. */
export function createLfEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createLfSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.085, 0.105, 0.130) })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  floor.geometry.dispose();
  floor.material.dispose();
  return rt;
}
