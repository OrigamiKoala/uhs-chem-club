/**
 * cinderhalo/atmosphere.js — The sky over the craters, the ring that stands in it, the light, and the air between.
 *
 * Late in the afternoon under thin high haze: a bright sky, deep overhead and white toward the horizon, the sun in the west twenty-seven degrees up, so
 * every crater has a lit wall and a shaded one.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING. The sky is a photographed one (Poly Haven, CC0; `tools/scans/prep_cinderhalo_real.py`): it is what the player sees, what
 * every surface in the open is lit by (the environment map is drawn from it) and, blurred, what distance fades into (`chAir`).
 *
 * THE RING is worked out, not painted. The player stands twenty-five degrees from the planet's equator; the ring is a flat disc of ice and rock over the
 * equator, from 1.32 to 2.28 planet radii out. A line of sight is followed to where it meets that plane, and how much is there is read from its distance. The
 * planet's own shadow falls across it on the side away from the sun. It is seen by day, as the Moon is: its light is added to the sky's in front of it.
 *
 * The haze answers to `scene.fog.near/.far`, because the voyage closes it into a dust deck on the way down. Nothing blooms.
 */

import * as THREE from 'three';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { hash127, surfaceNormalWorld, weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import {
  Fn, If, float, vec2, vec3, vec4, max, min, dot, mix, smoothstep, exp, atan, asin, normalize, clamp, texture, length, fract,
  diffuseColor, reference, renderGroup, output, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';
export { followErShadow as followChShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: the west, a little south, twenty-seven degrees up. */
export const CINDER_SUN = new THREE.Vector3(-0.78, 0.42, 0.22).normalize();

/** The low sky's own colour, for what cannot read the picture: the background behind the dome, the voyage's veil, a stock material's fog. */
export const CHSKY = { horizon: new THREE.Color('#cbc8c2') };

export const chSkyUniforms = uniforms({ uChTime: 0, uChSun: CINDER_SUN });
const U = chSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX); its sun is at u SKY_SUN_U (the prep script prints it). */
const SKY_MAX = 6;
const SKY_SUN_U = 0.60046;
const SKY_TURN = SKY_SUN_U - (Math.atan2(CINDER_SUN.z, CINDER_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const el = asin(clamp(d.y, 0.0, 1.0)).mul(2 / Math.PI);
  const c = texture(picture('sky'), vec2(u, el.mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};

/** The light the air itself sends along `d`: the photograph blurred, with the grey of blown ash in it. */
export const chAir = d => skyLight(normalize(vec3(d.x, max(d.y, 0.0).add(0.05), d.z)), 5).mul(vec3(0.90, 0.89, 0.87));

/* ---------------------------------------------------------------- the ring */

const LAT = 25 * Math.PI / 180;
/** The way to the planet's far pole lies this far round from -z, so the ring crosses the sky aslant to the walk. */
const SKEW = 0.30;
/** The sun in the ring's own frame (x along the equator, y up here, z toward the near pole's side). */
const turned = v => new THREE.Vector3(v.x * Math.cos(SKEW) - v.z * Math.sin(SKEW), v.y, v.x * Math.sin(SKEW) + v.z * Math.cos(SKEW));
const RSUN = turned(CINDER_SUN);
/** The ring's light along `d`: how much of it is there, how lit. */
const ringLight = d => Fn(() => {
  const e = vec3(d.x.mul(Math.cos(SKEW)).sub(d.z.mul(Math.sin(SKEW))), d.y, d.x.mul(Math.sin(SKEW)).add(d.z.mul(Math.cos(SKEW)))).toVar();
  const k = e.y.mul(Math.sin(LAT)).add(e.z.mul(Math.cos(LAT))).toVar(), out = vec3(0.0).toVar();
  If(k.lessThan(-0.02).and(d.y.greaterThan(0.0)), () => {
    const q = e.mul(float(-Math.sin(LAT)).div(k)).add(vec3(0.0, 1.0, 0.0)).toVar(), r = length(q).toVar();
    const n = f => weatherNoise(vec2(r.mul(f), 3.7));
    // Broad bands, ringlets in them, and the finest at the edge of sight.
    const much = n(9.0).mul(0.55).add(n(31.0).mul(0.30)).add(n(97.0).mul(0.15)).toVar();
    const lie = smoothstep(1.315, 1.36, r).mul(smoothstep(2.285, 2.255, r)).toVar();
    // Thin inside, the bright band, a wide gap swept clean, a paler band with one hair gap in it.
    const band = mix(float(0.20), float(1.0), smoothstep(1.50, 1.56, r)).mul(float(1.0).sub(smoothstep(1.885, 1.90, r).mul(smoothstep(1.975, 1.962, r)).mul(0.94))).mul(mix(float(1.0), float(0.66), smoothstep(1.93, 1.97, r))).mul(float(1.0).sub(smoothstep(2.168, 2.172, r).mul(smoothstep(2.186, 2.182, r)).mul(0.8)));
    const den = lie.mul(band).mul(smoothstep(0.16, 0.74, much).mul(0.75).add(0.25)).toVar();
    // The planet's shadow across it.
    const s = vec3(RSUN.x, RSUN.y, RSUN.z), a = dot(q, s).toVar(), off = length(q.sub(s.mul(a))), dark = smoothstep(0.02, -0.02, a).mul(smoothstep(1.012, 0.988, off));
    const tint = mix(vec3(0.86, 0.80, 0.72), vec3(0.90, 0.90, 0.92), smoothstep(1.5, 2.1, r));
    out.assign(tint.mul(den).mul(float(1.0).sub(dark.mul(0.95))).mul(smoothstep(0.02, 0.34, d.y)));
  });
  return out;
})();

const EYE = 0.62;
/** The sky along `d`. `sun` adds the disc itself, for the eye: the environment map is made without it, because the sun light stands for it there. */
const chSky = (d, sun) => Fn(() => {
  const col = mix(chAir(d), skyLight(d), smoothstep(-0.004, 0.09, d.y)).toVar();
  if (sun) {
    const g = dot(col, vec3(0.2126, 0.7152, 0.0722)); col.assign(max(mix(vec3(g), col, 1.18), vec3(0.0)).mul(EYE));
    // The eye gives way before bright haze does: held under the point where the sky round the sun would burn out.
    const L = max(col.r, max(col.g, col.b)), over = max(L.sub(0.62), 0.0);
    col.mulAssign(min(L, 0.62).add(over.div(over.mul(1.5).add(1.0))).div(max(L, 1e-4)));
    col.addAssign(ringLight(d).mul(0.30));
    const mu = max(dot(d, U.uChSun), 0.0);
    col.addAssign(vec3(1.0, 0.95, 0.86).mul(smoothstep(0.99955, 0.99992, mu).mul(9.0).add(smoothstep(0.9955, 0.99992, mu).pow(3.0).mul(1.5)).add(mu.pow(28.0).mul(0.14))));
  }
  return col;
})();

export function createChSkyDome(radius = 900, { sun = true } = {}) {
  const mat = skyMaterial(d => chSky(d, sun).add(hash127(screenCoordinate.xy.add(fract(U.uChTime))).sub(0.5).div(255.0)), { name: 'cinderhalo-sky', farPlane: false });
  // Centred on the camera and pinned to the far plane.
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'cinderhalo-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** Fine ash hanging in the air, in place of three's fog: in the colour of the sky along the view, mixed in after tone mapping. */
function airNode(builder) {
  const fogObj = builder.scene.fog;
  const near = reference('near', 'float', fogObj).setGroup(renderGroup), far = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar();
    const D = length(V).toVar(), dir = V.div(max(D, 1e-4));
    const f = max(D.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar();
    const thin = exp(max(positionWorld.y.add(cameraPosition.y).mul(0.5), 0.0).negate().div(80.0));
    const k = float(1.0).sub(exp(f.mul(0.62).add(f.mul(f).mul(0.9)).mul(thin.mul(0.6).add(0.4)).negate())).toVar();
    If(k.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(chAir(normalize(vec3(dir.x, clamp(dir.y, 0.0, 0.08), dir.z))).mul(EYE)), k)); });
    return vec4(rgb, output.a);
  })();
}

/** Pale ash in the sun throws light up into the shade: what faces sideways or down gets a little more than the sky alone sends. */
const groundLift = () => { const k = clamp(float(1.0).sub(surfaceNormalWorld().y), 0.0, 1.0); return vec3(1.0).add(vec3(0.24, 0.225, 0.20).mul(k)); };

let rooms = null;
/**
 * Where only three lamps can be real lights (a phone, a browser without WebGPU), the lamps of a cell across the site would be out and the room black: what
 * they send round it is then laid on whatever stands in it. `boxes` are the rooms (the cover's); null where every lamp is a light.
 */
export function setChGlow(boxes) { rooms = boxes; }
const roomGlow = () => {
  const P = positionWorld; let k = float(0.0);
  for (const { min: lo, max: hi } of rooms) { const [x, z] = [[P.x, 0], [P.z, 2]].map(([p, i]) => smoothstep(lo[i] - 0.05, lo[i] + 0.3, p).mul(smoothstep(hi[i] - 0.3, hi[i] + 0.05, p).oneMinus())); k = k.add(x.mul(z).mul(smoothstep(hi[1] - 0.2, hi[1] + 0.4, P.y).oneMinus()).mul(smoothstep(lo[1] - 0.2, lo[1], P.y))); }
  return vec3(0.26, 0.225, 0.175).mul(k).mul(surfaceNormalWorld().y.mul(0.3).add(0.7));
};

/** Replace a material's fog with this air, and light its shade as pale ground does. Stacks with any other patch. */
export function applyChAir(mat) {
  if (!mat || mat.userData.chAir || mat.fog === false || (mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial)) return;
  mat.userData.chAir = true;
  addPatch(mat, { key: 'ch-air', share: rooms ? 'glow' : '', fog: builder => airNode(builder), indirect: () => ({ diffuse: groundLift() }), ...(rooms ? { emissive: e => e.add(diffuseColor.rgb.mul(roomGlow())) } : null) });
}

/** The sun (the only shadow) and the light the ground throws back. The sky's own light is the environment map's. */
export function createChLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#fff0dc'), 3.8);
  key.position.copy(CINDER_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#c6cad0'), new THREE.Color('#8f8a82'), 1.0);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, over grey ground in the sun: what lights and is reflected by everything in the open. */
export function createChEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createChSkyDome(100, { sun: false });
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.155, 0.150, 0.142) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}
