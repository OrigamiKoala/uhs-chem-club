/**
 * atmosphere.js — Erebus's sky, sun, haze and the bodies hanging in it.
 *
 * ONE SKY FUNCTION. What makes a rendered desert read as a toy is almost always
 * the air: a sky painted one colour and a fog painted another, meeting in a
 * visible line at the horizon, with distant hills greyed toward something that
 * is not the sky behind them. Here there is one sky function, `erebusSky(dir)` (TSL),
 * and everything that shows air uses it:
 *
 *   - the sky dome draws it directly;
 *   - every material in the world has its fog replaced by aerial perspective —
 *     the surface fades toward `erebusSky` in the direction it is seen, thinner
 *     with altitude — so a butte eight hundred metres off turns into exactly the
 *     sky behind it, brighter on the sun's side of the view than the other;
 *   - the gas giant and its moon are ADDED to the sky and dimmed by the air
 *     column in front of them, which is how a daytime moon looks: its night side
 *     is not black, it is sky.
 *
 * The haze still answers to `scene.fog.near` / `.far`, because the voyage closes
 * the fog in to a cloud deck on the way down and eases it back out on landing.
 *
 * The sun is low (17 degrees), dust-reddened, and its disc is soft-edged; the
 * sky round it carries the forward-scattering glow of a dusty atmosphere.
 */

import * as THREE from 'three';
import { createPlanetMaterial, createRingMaterial, veilCelestial } from '../materials/celestial.js';
import { skyMaterial, uniforms, fbm } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { hash127, noise127 } from '../gpu/tsl-lib.js';
import {
  Fn, If, reference, renderGroup, output, float, vec2, vec3, vec4, max, dot, mix, smoothstep, pow, exp, abs, fract, normalize,
  clamp, length, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix,
  screenCoordinate
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';

const EL = THREE.MathUtils.degToRad(17);
const AZ = THREE.MathUtils.degToRad(29);
/** Toward the sun, in world space. */
export const EREBUS_SUN = new THREE.Vector3(
  Math.cos(EL) * Math.cos(AZ), Math.sin(EL), Math.cos(EL) * Math.sin(AZ)
).normalize();

/** Linear colours of the sky model. Kept here so the lights can agree with the air. */
export const SKY = {
  zenith: new THREE.Color('#4a3a33'),
  upper: new THREE.Color('#9a6a47'),
  horizon: new THREE.Color('#e3b684'),
  haze: new THREE.Color('#cf9f70'),
  ground: new THREE.Color('#8f6a4b'),
  sunGlow: new THREE.Color('#ffc98a'),
  sun: new THREE.Color('#fff0d6'),
  cloud: new THREE.Color('#f2d2aa')
};

/** The shared uniforms: one object, referenced by every patched material (TSL uniform nodes: `.value` as before). */
export const skyUniforms = uniforms({
  uSunDir: EREBUS_SUN,
  uZenith: SKY.zenith,
  uUpper: SKY.upper,
  uHorizon: SKY.horizon,
  uHaze: SKY.haze,
  uGround: SKY.ground,
  uSunGlow: SKY.sunGlow,
  uSunCol: SKY.sun,
  uCloudCol: SKY.cloud,
  uTime: 0,
  uSkyGain: 1.0
});
const U = skyUniforms;

/** Five octaves of the grime noise, rotated and shifted per octave: the cirrus streaks. */
const eFbm = Fn(([p]) => fbm(noise127, p, { octaves: 5, shift: 3.1 }))
  .setLayout({ name: 'eFbm', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

/** Airlight toward direction d, without the sun's disc or the clouds. Linear HDR out. */
export const erebusAir = Fn(([d]) => {
  const h = d.y.toVar();
  const mu = max(dot(d, U.uSunDir), 0.0).toVar();
  const hp = max(h, 0.0).toVar();
  const col = mix(U.uHorizon, U.uUpper, smoothstep(0.0, 0.32, pow(hp, 0.8))).toVar();
  col.assign(mix(col, U.uZenith, smoothstep(0.25, 1.0, hp)));
  // The dust band that sits on every desert horizon.
  col.assign(mix(col, U.uHaze, exp(abs(h).mul(-22.0)).mul(0.55)));
  // Forward scattering off dust: a broad warm glow round the sun, and a tighter aureole.
  col.addAssign(U.uSunGlow.mul(pow(mu, 5.0).mul(0.55).add(pow(mu, 28.0).mul(0.9)).add(pow(mu, 400.0).mul(1.6))));
  // Opposite the sun the air is a shade cooler and darker.
  const anti = max(dot(d.xz, normalize(U.uSunDir.xz)).negate(), 0.0);
  col.mulAssign(float(1.0).sub(anti.mul(0.12).mul(smoothstep(-0.05, 0.4, h))));
  // Below the horizon: the lit dust over ground too far off to resolve.
  If(h.lessThan(0.0), () => { col.assign(mix(col, U.uGround, smoothstep(0.0, 0.2, h.negate()).mul(0.6))); });
  return col.mul(U.uSkyGain);
});

/** The sky, as a function of direction. Linear HDR out. */
export const erebusSky = Fn(([d]) => {
  const col = erebusAir(d).toVar();
  const mu = dot(d, U.uSunDir).toVar();
  // High cirrus, combed out by the upper wind, lit through from the sun's side.
  // Below 0.02 its coverage is exactly zero, so the noise is not evaluated.
  If(d.y.greaterThan(0.02), () => {
    const p0 = d.xz.div(d.y.add(0.08)).mul(1.4);
    // mat2(0.91, 0.41, -0.41, 0.91) * p, column-major
    const p = vec2(p0.x.mul(0.91).sub(p0.y.mul(0.41)), p0.x.mul(0.41).add(p0.y.mul(0.91))).toVar();
    const streak = eFbm(vec2(p.x.mul(0.45), p.y.mul(2.6)).add(vec2(U.uTime.mul(0.004), 0.0)));
    const cov = smoothstep(0.52, 0.82, streak).mul(smoothstep(0.02, 0.2, d.y)).mul(float(1.0).sub(smoothstep(0.55, 0.9, d.y)));
    const lit = pow(max(mu, 0.0), 6.0).mul(0.8).add(0.6);
    col.assign(mix(col, U.uCloudCol.mul(lit).mul(U.uSkyGain), cov.mul(0.45)));
  });
  // The disc: soft-limbed, and reddened toward the horizon.
  const disc = smoothstep(0.99988, 0.99994, mu);
  const limb = smoothstep(0.99975, 0.99994, mu);
  const sunC = U.uSunCol.mul(mix(vec3(1.0, 0.72, 0.45), vec3(1.0), smoothstep(0.05, 0.4, U.uSunDir.y)));
  col.addAssign(sunC.mul(disc.mul(14.0).add(limb.mul(2.0))).mul(U.uSkyGain));
  return col;
});

/** What haze a surface fades into, seen along d: the air at the horizon in that azimuth. */
export const erebusHaze = Fn(([d]) => erebusAir(normalize(vec3(d.x, clamp(d.y, -0.03, 0.05), d.z))));

/** Haze tuning, shared by every patched material. */
export const hazeUniforms = uniforms({
  uHazeBase: -2.0,       // air thins upward from here
  uHazeScale: 70.0,      // metres per e-fold
  uHazeHeightAmt: 0.7
});

/**
 * A sky dome that is always centred on whatever camera draws it, so its
 * horizon is at the true horizon from anywhere — the walk, the bench or the
 * voyage coming down through the cloud.
 */
export function createSkyDome(radius = 900) {
  const mat = skyMaterial(d => {
    const c = erebusSky(d).toVar();
    // Dither: a sky gradient in eight bits bands without it.
    return c.add(hash127(screenCoordinate.xy.add(fract(U.uTime))).sub(0.5).div(255.0));
  }, { name: 'erebus-sky', farPlane: false });
  // Centred on the camera: the world position is the camera's plus the dome's own, pinned to the far plane.
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  mesh.frustumCulled = false;
  // DRAWN LAST OF THE OPAQUES, NOT FIRST. The dome sits at the far plane and
  // depth-tests, so drawn after the ground it is shaded only on the pixels
  // nothing else covered; drawn first (it was -10) its whole shader ran under
  // every pixel of terrain that then painted over it. Every opaque body in the
  // world writes depth, so the picture is unchanged. The bodies in the sky are
  // opaque and draw before it, which rejects it on their pixels the same way.
  mesh.renderOrder = SKY_RENDER_ORDER;
  mesh.name = 'erebus-sky';
  // A sky is the world's backdrop, not an object standing in it.
  mesh.userData.phys = 'ambient';
  mesh.userData.noMerge = true;
  return mesh;
}

/**
 * Erebus's air in place of three's fog, for a material drawn in `builder`'s scene: distance and height haze in
 * the colour of the sky along the view, mixed in after tone mapping as three's fog was.
 */
export function erebusFogNode(builder) {
  const fogObj = builder.scene.fog;
  const fogNear = reference('near', 'float', fogObj).setGroup(renderGroup);
  const fogFar = reference('far', 'float', fogObj).setGroup(renderGroup);
  const H = hazeUniforms;
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const eV = positionWorld.sub(cameraPosition).toVar();
    const eDist = length(eV).toVar();
    const eDir = eV.div(max(eDist, 1e-4));
    const eFd = max(eDist.sub(fogNear), 0.0).div(max(fogFar.sub(fogNear), 1.0)).toVar();
    const eH = positionWorld.y.add(cameraPosition.y).mul(0.5);
    const eThin = exp(max(eH.sub(H.uHazeBase), 0.0).negate().div(H.uHazeScale));
    const eAmt = eFd.mul(1.3).add(eFd.mul(eFd).mul(1.1)).mul(mix(1.0, eThin, H.uHazeHeightAmt));
    const eFog = float(1.0).sub(exp(eAmt.negate())).toVar();
    // The first few metres carry no air worth a sky evaluation (under half a
    // code value): skip it for them, which is most of the ground at the feet.
    If(eFog.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(erebusHaze(eDir)), eFog)); });
    return vec4(rgb, output.a);
  })();
}

/**
 * Replace a material's fog with Erebus's aerial perspective. Safe to call on
 * any built-in material (standard, basic, lambert, points); stacks with any
 * other patch.
 */
export function applyAerialPerspective(mat) {
  if (!mat || mat.userData.erebusAir || mat.fog === false || mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial) return;
  mat.userData.erebusAir = true;
  addPatch(mat, { key: 'erebus-air', share: '', fog: builder => erebusFogNode(builder) });
}

/** Walk a scene and give every material in it the air. */
export function applyAtmosphereToScene(root) {
  root.traverse(o => {
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) applyAerialPerspective(m);
  });
}

/**
 * Add the sky to a celestial body's shader and dim the body by the air in
 * front of it. The body is drawn over the dome, so this is what makes it sit
 * BEHIND the atmosphere rather than on top of it.
 */
function veil(mat, { additive = true } = {}) {
  // The same Vector3 the sky's uSunDir holds, so the two never disagree.
  mat.uniforms.uSunDir.value = EREBUS_SUN;
  if (mat.uniforms.uSunColor) mat.uniforms.uSunColor.value = new THREE.Color('#ffe2bd');
  veilCelestial(mat, (color, worldPos) => Fn(() => {
    const eD = normalize(worldPos.sub(cameraPosition)).toVar();
    const eT = exp(float(-0.13).div(max(eD.y.add(0.02), 0.02)));
    const c = color.mul(eT).mul(vec3(1.0, 0.86, 0.7));
    return additive ? c.add(erebusAir(eD)) : c;
  })());
  mat.fog = false;
  return mat;
}

/**
 * The gas giant, its rings and one moon, set in the sky at distances the
 * camera's far plane can hold. They never move with the player — they are far
 * enough that parallax would be a few pixels — but they are dimmed by the air.
 */
export function createCelestials() {
  const group = new THREE.Group();
  group.name = 'erebus-celestials';
  group.userData.phys = 'ambient';
  group.userData.noMerge = true;

  // Up and to the north-east, 20 degrees above the horizon, ~9 degrees across.
  const dir = new THREE.Vector3(0.52, 0.34, -0.78).normalize();
  const dist = 760;
  const R = 112;
  const center = dir.clone().multiplyScalar(dist);

  const giant = new THREE.Group();
  giant.position.copy(center);
  giant.rotation.set(0.25, 0.4, 0.42);
  group.add(giant);

  const bodyMat = veil(createPlanetMaterial('gas', {
    colors: ['#c79a66', '#8b5e3b', '#e4c79a', '#a0492c'],
    seed: [3.1, 1.7, 5.9], octaves: 6
  }));
  // 64 x 48: at seventeen degrees across, the limb stays within half a pixel of round.
  const body = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), bodyMat);
  body.frustumCulled = false;
  giant.add(body);

  // The planet's own centre in world space is where `center` is; the ring
  // shader needs it to cast the planet's shadow across the ring plane.
  const ringMat = veil(createRingMaterial({
    inner: R * 1.32, outer: R * 2.25, planetCenter: center, planetRadius: R,
    colors: ['#b89872', '#6f5a45']
  }), { additive: false });
  // In a daylit sky a ring can only ADD light — it is ice in sunlight behind
  // the air — so it blends additively, like the day side of a moon.
  ringMat.blending = THREE.AdditiveBlending;
  const ring = new THREE.Mesh(new THREE.RingGeometry(R * 1.32, R * 2.25, 160, 1), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.frustumCulled = false;
  giant.add(ring);

  // A small pale moon, lower and further round toward the sun.
  const mDir = new THREE.Vector3(0.1, 0.22, -0.97).normalize();
  const moonMat = veil(createPlanetMaterial('ice', {
    colors: ['#b7ab98', '#8e8272', '#6a6056', '#d8cdb9'],
    seed: [7.3, 0.4, 2.8], octaves: 5
  }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(13, 48, 32), moonMat);
  moon.position.copy(mDir.multiplyScalar(730));
  moon.frustumCulled = false;
  group.add(moon);

  for (const m of [body, ring, moon]) m.renderOrder = -5;
  return group;
}

/**
 * The lights: a dust-reddened low sun that casts, a hemisphere of sky above and
 * sunlit sand below, and nothing else. On a desert the ground is the second
 * light source, and it is warm.
 */
export function createLights({ shadows }) {
  const sun = new THREE.DirectionalLight(new THREE.Color('#ffd3a1'), 3.4);
  sun.position.copy(EREBUS_SUN).multiplyScalar(150);
  sun.castShadow = Boolean(shadows);
  if (shadows) {
    sun.shadow.mapSize.set(2048, 2048);
    const s = 55;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 400 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b99a7c'), new THREE.Color('#8a5f3c'), 1.25);
  return { sun, hemi };
}

/**
 * Keep the sun's shadow box on the player: a 110 m box that travels with them
 * is five times sharper than one stretched over the whole basin. It moves in
 * whole shadow texels, or every step would make the shadows crawl.
 */
const _right = new THREE.Vector3(0, 1, 0).cross(EREBUS_SUN).normalize();
const _up = EREBUS_SUN.clone().cross(_right).normalize();
const _snapped = new THREE.Vector3();

export function followShadow(sun, focus, step = 0) {
  if (!sun.castShadow) return false;
  const cam = sun.shadow.camera;
  const texel = (cam.right - cam.left) / sun.shadow.mapSize.x;
  // Snap in the light's own frame; along the light, coarsely (the camera's
  // near/far span has metres of slack). Returns true when the box moved.
  const L = EREBUS_SUN;
  // `step` metres between moves, rounded to whole texels so nothing swims.
  // At one texel (5 cm) the box moved on every frame of a walk, and every move
  // is a full re-draw of every caster into the 2048 map.
  const q = Math.max(1, Math.round(step / texel)) * texel;
  const a = Math.round(focus.dot(_right) / q) * q;
  const b = Math.round(focus.dot(_up) / q) * q;
  const c = Math.round(focus.dot(L) / 0.5) * 0.5;
  _snapped.copy(_right).multiplyScalar(a).addScaledVector(_up, b).addScaledVector(L, c);
  if (_snapped.equals(sun.target.position)) return false;
  sun.target.position.copy(_snapped);
  sun.position.copy(_snapped).addScaledVector(L, 180);
  sun.target.updateMatrixWorld();
  return true;
}

/**
 * An environment map of this sky, so metal and painted plate reflect the air
 * they stand in rather than nothing. Needs a renderer; in Node there is none
 * and the world simply has no reflections to check.
 */
export function createSkyEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createSkyDome(100);
  envScene.add(dome);
  // Sand below the horizon, so a hull's underside reflects warm ground, not sky.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: SKY.ground.clone().multiplyScalar(0.8) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.02);
  pmrem.dispose();
  dome.geometry.dispose();
  floor.geometry.dispose();
  return rt;
}
