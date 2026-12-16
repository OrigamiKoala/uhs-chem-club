/**
 * atmosphere.js — Tallow's sky, sun, air and the ranges on the horizon.
 *
 * THE LOOK. A salt pan at high altitude under a thin veil of cirrostratus: the
 * sun is up at thirty-odd degrees, softened to a white-hot patch rather than a
 * disc, ringed by the 22-degree ice halo that a high veil throws, and the whole
 * sky is milky and bright. The ground bounces most of that back. It is the
 * opposite of Erebus's low red sun, and it is why a white crust reads as salt.
 *
 * ONE SKY FUNCTION, as on Erebus. `tlSky(dir)` draws the dome; every material
 * in the world has its fog replaced by aerial perspective toward `tlAir` in the
 * direction it is seen, so the refinery half a kilometre off turns into exactly
 * the sky behind it, and the environment map the metal reflects is the same
 * sky. The haze still answers to `scene.fog.near/.far`, because the voyage
 * closes it into a cloud deck on the way down.
 *
 * THE FAR RANGES LIVE IN THE SKY. Mountains forty kilometres off do not move
 * when a player walks a hundred metres; drawn as geometry inside a 1000 m far
 * plane they would slide against each other like stage flats. So they are part
 * of the sky function: ridgelines as a function of azimuth, lit by the same sun
 * (a slope that faces it is bright, one that turns away is sky-blue shadow),
 * eroded into gullies, and buried in exactly the air that buries everything
 * else. Because the environment map is rendered from this same function, the
 * mirror flats on the pan reflect them.
 */

import * as THREE from 'three';
import { veilCelestial } from '../materials/celestial.js';
import { skyMaterial, uniforms, fbm } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import {
  Fn, If, Loop, reference, renderGroup, output, float, vec2, vec3, vec4, max, dot, mix, smoothstep, pow, exp, abs, sin, cos,
  atan, acos, fract, floor, normalize, clamp, step, fwidth, length, positionWorld, positionLocal, cameraPosition,
  cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';
import { createPlanetMaterial } from '../materials/celestial.js';
import { SKY_RENDER_ORDER } from '../sky-order.js';

const EL = THREE.MathUtils.degToRad(35);
const AZ = THREE.MathUtils.degToRad(152);
/** Toward the sun, in world space: high in the west-south-west. */
export const TALLOW_SUN = new THREE.Vector3(
  Math.cos(EL) * Math.cos(AZ), Math.sin(EL), Math.cos(EL) * Math.sin(AZ)
).normalize();

/** Linear colours of the sky model. Warm-neutral: bleached, never navy. */
export const TSKY = {
  zenith: new THREE.Color('#7c7f82'),
  upper: new THREE.Color('#aeaba3'),
  horizon: new THREE.Color('#e4ddcf'),
  haze: new THREE.Color('#ddd4c3'),
  ground: new THREE.Color('#d2c8b3'),
  sunGlow: new THREE.Color('#fff0d9'),
  sun: new THREE.Color('#fffaf1'),
  veil: new THREE.Color('#efe9de'),
  rock: new THREE.Color('#a8937a'),
  rockShade: new THREE.Color('#6f7176')
};

/** One uniforms object, referenced by every patched material (TSL uniform nodes: `.value` as before). */
export const tallowSkyUniforms = uniforms({
  uTSunDir: TALLOW_SUN,
  uTZenith: TSKY.zenith,
  uTUpper: TSKY.upper,
  uTHorizon: TSKY.horizon,
  uTHaze: TSKY.haze,
  uTGround: TSKY.ground,
  uTSunGlow: TSKY.sunGlow,
  uTSunCol: TSKY.sun,
  uTVeil: TSKY.veil,
  uTRock: TSKY.rock,
  uTRockShade: TSKY.rockShade,
  uTTime: 0,
  uTGain: 1.0
});
const U = tallowSkyUniforms;

export const tHash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)))
  .setLayout({ name: 'tHash', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export const tNoise = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(mix(tHash(i), tHash(i.add(vec2(1.0, 0.0))), f.x), mix(tHash(i.add(vec2(0.0, 1.0))), tHash(i.add(vec2(1.0, 1.0))), f.x), f.y);
}).setLayout({ name: 'tNoise', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export const tFbm = Fn(([p]) => fbm(tNoise, p, { octaves: 5, shift: 3.1 }))
  .setLayout({ name: 'tFbm', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
// Ridged fbm: sharp crests, the silhouette of eroded rock.
const tRidge = Fn(([p_immutable]) => {
  const p = vec2(p_immutable).toVar();
  const s = float(0.0).toVar();
  const a = float(0.55).toVar();
  const w = float(1.0).toVar();
  Loop(6, () => {
    const n = float(1.0).sub(abs(tNoise(p).mul(2.0).sub(1.0))).toVar();
    n.mulAssign(n);
    s.addAssign(a.mul(n).mul(w));
    w.assign(clamp(n.mul(1.6), 0.0, 1.0));
    // mat2(1.7, 1.1, -1.1, 1.7) * p, column-major
    p.assign(vec2(p.x.mul(1.7).sub(p.y.mul(1.1)), p.x.mul(1.1).add(p.y.mul(1.7))).add(5.3));
    a.mulAssign(0.5);
  });
  return s;
}).setLayout({ name: 'tRidge', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

// Airlight toward d: gradient, horizon haze band, forward scatter through the veil.
export const tlAir = Fn(([d]) => {
  const h = d.y.toVar();
  const hp = max(h, 0.0);
  const mu = dot(d, U.uTSunDir).toVar();
  const muc = max(mu, 0.0).toVar();
  const col = mix(U.uTHorizon, U.uTUpper, smoothstep(0.0, 0.35, pow(hp, 0.75))).toVar();
  col.assign(mix(col, U.uTZenith, smoothstep(0.3, 1.0, hp)));
  // The haze that lies on every salt pan's horizon.
  col.assign(mix(col, U.uTHaze, exp(abs(h).mul(-26.0)).mul(0.6)));
  // A veiled sun lights a great patch of sky, not a point.
  col.addAssign(U.uTSunGlow.mul(pow(muc, 4.0).mul(0.42).add(pow(muc, 24.0).mul(0.7)).add(pow(muc, 260.0).mul(1.3))));
  // The 22-degree halo: ice prisms in the veil. Faintly red on its inner edge.
  const ang = acos(clamp(mu, -1.0, 1.0)).toVar();
  const halo = exp(pow(ang.sub(0.3840).div(0.0135), 2.0).negate());
  const inner = exp(pow(ang.sub(0.3740).div(0.008), 2.0).negate());
  col.addAssign(U.uTSunGlow.mul(halo).mul(0.22).add(vec3(0.09, 0.03, 0.0).mul(inner)).mul(smoothstep(-0.05, 0.1, h)));
  // Anti-solar side a shade cooler.
  const anti = max(dot(normalize(d.xz.add(1e-5)), normalize(U.uTSunDir.xz)).negate(), 0.0);
  col.mulAssign(float(1.0).sub(anti.mul(0.08).mul(smoothstep(-0.05, 0.5, h))));
  If(h.lessThan(0.0), () => { col.assign(mix(col, U.uTGround, smoothstep(0.0, 0.18, h.negate()).mul(0.55))); });
  return col.mul(U.uTGain);
});

// One ridgeline of the ranges, as a function of azimuth: its height, and the slope of its crest.
function ridgeLine(az, scale, shift, base, lo, hi, sector, power, eps) {
  const c = vec2(cos(az), sin(az));
  const h = float(base).add(float(lo).add(sector.mul(hi)).mul(pow(tRidge(c.mul(scale).add(shift)), power))).toVar();
  const hA = float(base).add(float(lo).add(sector.mul(hi)).mul(pow(tRidge(vec2(cos(az.add(eps)), sin(az.add(eps))).mul(scale).add(shift)), power)));
  return { h, slope: hA.sub(h).div(eps) };
}

// The ranges on the horizon: two ridgelines as functions of azimuth. Returns
// coverage in .a and lit, hazed rock in .rgb. Only called near the horizon.
const tlRanges = Fn(([d]) => {
  const e = d.y.toVar();
  const outc = vec4(0.0).toVar();
  // Outside the branch: a derivative must be taken in uniform control flow (WGSL; Firefox enforces it).
  const aa = fwidth(e).mul(1.2).add(1e-5).toVar();
  If(e.lessThanEqual(0.075).and(e.greaterThanEqual(-0.03)), () => {
    const hz = normalize(d.xz.add(1e-6)).toVar();
    const az = atan(hz.y, hz.x).toVar();
    const c = vec2(cos(az), sin(az)).toVar();
    const sunH = normalize(U.uTSunDir.xz).toVar();
    const tang = vec2(hz.y.negate(), hz.x);

    // FAR RANGE: long, high, sharp, and almost all air.
    {
      const sector = smoothstep(0.25, 0.7, tNoise(c.mul(1.7).add(11.0)));
      const { h, slope } = ridgeLine(az, 3.2, 4.0, 0.006, 0.012, 0.036, sector, 1.35, 0.004);
      const cov = float(1.0).sub(smoothstep(h.sub(aa), h.add(aa), e)).toVar();
      If(cov.greaterThan(0.0), () => {
        // The face we see points back at us, turned by the ridge's lean.
        const gully = tFbm(vec2(az.mul(140.0), e.mul(420.0))).sub(0.5);
        const fn = normalize(hz.negate().add(tang.mul(clamp(slope.mul(-0.9).add(gully.mul(1.4)), -2.0, 2.0))));
        const lit = clamp(dot(fn, sunH).mul(0.8).add(0.35), 0.0, 1.0);
        const rock = mix(U.uTRockShade, U.uTRock.mul(U.uTSunCol), lit).mul(tFbm(vec2(az.mul(40.0), e.mul(90.0))).mul(0.3).add(0.82));
        const depth = float(1.0).sub(clamp(e.div(max(h, 1e-4)), 0.0, 1.0));
        const col = mix(rock.mul(U.uTGain), tlAir(vec3(d.x, max(e, 0.004), d.z)), depth.mul(0.2).add(0.74));
        outc.assign(vec4(col, cov));
      });
    }
    // NEAR RANGE: lower, broken into separate massifs, a little less air.
    {
      const sector = smoothstep(0.45, 0.72, tNoise(c.mul(2.6).sub(7.0)));
      const { h, slope } = ridgeLine(az, 6.0, -2.0, -0.004, 0.006, 0.024, sector, 1.6, 0.003);
      const cov = float(1.0).sub(smoothstep(h.sub(aa), h.add(aa), e)).mul(step(0.0, h)).toVar();
      If(cov.greaterThan(0.0), () => {
        const gully = tFbm(vec2(az.mul(260.0), e.mul(700.0))).sub(0.5);
        const fn = normalize(hz.negate().add(tang.mul(clamp(slope.mul(-1.2).add(gully.mul(1.8)), -2.5, 2.5))));
        const lit = clamp(dot(fn, sunH).mul(0.85).add(0.3), 0.0, 1.0);
        // Strata: bands of paler and darker rock at fixed elevations.
        const band = tNoise(vec2(az.mul(3.0), e.mul(900.0)));
        const rock = mix(U.uTRockShade.mul(0.9), U.uTRock.mul(U.uTSunCol).mul(1.05), lit).mul(band.mul(0.28).add(0.78));
        const depth = float(1.0).sub(clamp(e.div(max(h, 1e-4)), 0.0, 1.0));
        const col = mix(rock.mul(U.uTGain), tlAir(vec3(d.x, max(e, 0.003), d.z)), depth.mul(0.3).add(0.56));
        outc.assign(vec4(mix(outc.rgb, col, cov), max(outc.a, cov)));
      });
    }
  });
  return outc;
});

export const tlSky = Fn(([d]) => {
  const col = tlAir(d).toVar();
  const mu = dot(d, U.uTSunDir).toVar();
  // Within a third of a degree of the horizon the veil's coverage is under a
  // thousandth: the mirror flats and the mirage look there, so skip its noise.
  If(d.y.greaterThan(0.006), () => {
    // The veil: a milky sheet with slow structure, brighter toward the sun.
    const p0 = d.xz.div(d.y.add(0.12)).mul(1.1);
    // mat2(0.87, 0.49, -0.49, 0.87) * p, column-major
    const p = vec2(p0.x.mul(0.87).sub(p0.y.mul(0.49)), p0.x.mul(0.49).add(p0.y.mul(0.87))).toVar();
    const sheet = tFbm(p.mul(0.7).add(vec2(U.uTTime.mul(0.003), 0.0)));
    const fibre = tFbm(vec2(p.x.mul(0.35), p.y.mul(3.2)).add(vec2(U.uTTime.mul(0.006), 1.7)));
    const cov = float(0.22).add(smoothstep(0.35, 0.8, sheet).mul(0.3)).add(smoothstep(0.55, 0.85, fibre).mul(0.18))
      .mul(smoothstep(0.0, 0.18, d.y));
    const lit = pow(max(mu, 0.0), 5.0).mul(0.6).add(0.75);
    col.assign(mix(col, U.uTVeil.mul(lit).mul(U.uTGain), cov.mul(0.5)));
  });
  // The sun through the veil: a white-hot core and a wide soft skirt.
  const core = smoothstep(0.99985, 0.99993, mu);
  const skirt = smoothstep(0.9990, 0.99993, mu);
  col.addAssign(U.uTSunCol.mul(core.mul(7.0).add(skirt.mul(1.4))).mul(U.uTGain));
  const r = tlRanges(d).toVar();
  col.assign(mix(col, r.rgb, r.a));
  return col;
});

// The haze a surface fades into, seen along d: the air in that azimuth.
export const tlHaze = Fn(([d]) => tlAir(normalize(vec3(d.x, clamp(d.y, -0.03, 0.05), d.z))));

/** Haze tuning. Salt-pan air is clear; the distance does the work. */
export const tallowHazeUniforms = uniforms({
  uTHazeBase: -4.0,
  uTHazeScale: 90.0,
  uTHazeHeightAmt: 0.6
});

/** A dome always centred on the camera that draws it. */
export function createTallowSkyDome(radius = 900) {
  const mat = skyMaterial(d => {
    const c = tlSky(d).toVar();
    return c.add(tHash(screenCoordinate.xy.add(fract(U.uTTime))).sub(0.5).div(255.0));
  }, { name: 'tallow-sky', farPlane: false });
  // Centred on the camera: the world position is the camera's plus the dome's own, pinned to the far plane.
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 40), mat);
  mesh.frustumCulled = false;
  // DRAWN LAST OF THE OPAQUES, NOT FIRST. The dome sits at the far plane and
  // depth-tests, so drawn after the ground it is shaded only on the pixels
  // nothing else covered; drawn first (it was -10) its whole shader ran under
  // every pixel of terrain that then painted over it. Every opaque body in the
  // world writes depth, so the picture is unchanged. The bodies in the sky are
  // opaque and draw before it, which rejects it on their pixels the same way.
  mesh.renderOrder = SKY_RENDER_ORDER;
  mesh.name = 'tallow-sky';
  mesh.userData.phys = 'ambient';
  mesh.userData.noMerge = true;
  return mesh;
}

/**
 * Tallow's air in place of three's fog, for a material drawn in `builder`'s scene: distance and height haze in
 * the colour of the sky along the view, mixed in after tone mapping as three's fog was. `before(rgb)` may change
 * the colour first (the terrain's mirror flats).
 */
export function tallowFogNode(builder, before = null) {
  const fogObj = builder.scene.fog;
  const fogNear = reference('near', 'float', fogObj).setGroup(renderGroup);
  const fogFar = reference('far', 'float', fogObj).setGroup(renderGroup);
  const H = tallowHazeUniforms;
  return Fn(() => {
    const rgb = output.rgb.toVar();
    if (before) before(rgb);
    const tV = positionWorld.sub(cameraPosition).toVar();
    const tDist = length(tV).toVar();
    const tDir = tV.div(max(tDist, 1e-4));
    const tFd = max(tDist.sub(fogNear), 0.0).div(max(fogFar.sub(fogNear), 1.0)).toVar();
    const tH = positionWorld.y.add(cameraPosition.y).mul(0.5);
    const tThin = exp(max(tH.sub(H.uTHazeBase), 0.0).negate().div(H.uTHazeScale));
    const tAmt = tFd.mul(1.15).add(tFd.mul(tFd).mul(1.25)).mul(mix(1.0, tThin, H.uTHazeHeightAmt));
    const tFog = float(1.0).sub(exp(tAmt.negate())).toVar();
    // The first dozen metres carry under half a code value of air: skip the
    // sky evaluation for them, which is most of the ground at the feet.
    If(tFog.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(tlHaze(tDir)), tFog)); });
    return vec4(rgb, output.a);
  })();
}

/** Replace a material's fog with Tallow's air. Stacks with any other patch. */
export function applyTallowAir(mat) {
  if (!mat || mat.userData.tallowAir || mat.fog === false || mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial) return;
  mat.userData.tallowAir = true;
  addPatch(mat, { key: 'tallow-air', share: '', fog: builder => tallowFogNode(builder) });
}

/**
 * Put a celestial body BEHIND the air: dim it by the column in front of it and
 * add the sky over it, so its night side is sky rather than black.
 */
function veil(mat) {
  mat.uniforms.uSunDir.value = TALLOW_SUN;
  mat.uniforms.uSunColor.value = new THREE.Color('#fff4e2');
  veilCelestial(mat, (color, worldPos) => Fn(() => {
    const tD = normalize(worldPos.sub(cameraPosition)).toVar();
    const tT = exp(float(-0.22).div(max(tD.y.add(0.02), 0.02)));
    return color.mul(tT).mul(0.62).add(tlAir(tD));
  })());
  mat.fog = false;
  return mat;
}

/**
 * Tallow's primary: a great pale world low in the north-east, a quarter lit by
 * the sun and washed almost to the sky by the air in front of it — the thing a
 * player looks up at and remembers they are not on Earth. A small moon rides
 * higher. Neither moves: at these distances parallax is a pixel.
 */
export function createTallowCelestials() {
  const group = new THREE.Group();
  group.name = 'tallow-celestials';
  group.userData.phys = 'ambient';
  group.userData.noMerge = true;

  const dir = new THREE.Vector3(0.62, 0.3, -0.72).normalize();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(118, 64, 48),   // a limb error under half a pixel
    veil(createPlanetMaterial('ice', {
      colors: ['#c9c1b2', '#a39a8a', '#8a8479', '#e4ddd0'],
      seed: [2.2, 9.1, 4.4], octaves: 6
    }))
  );
  body.position.copy(dir.multiplyScalar(780));
  body.rotation.set(0.3, 1.1, 0.2);
  body.frustumCulled = false;
  group.add(body);

  const mDir = new THREE.Vector3(-0.18, 0.52, -0.84).normalize();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(10, 48, 32),
    veil(createPlanetMaterial('desert', {
      colors: ['#b8ab96', '#8f8574', '#6f675c', '#d6cab5'],
      seed: [5.5, 1.2, 8.8], octaves: 5
    }))
  );
  moon.position.copy(mDir.multiplyScalar(740));
  moon.frustumCulled = false;
  group.add(moon);

  for (const m of [body, moon]) m.renderOrder = -5;
  return group;
}

/**
 * The lights. The sun is high and white, softened by the veil; the second
 * light is the crust itself, throwing most of it back up under everything.
 */
export function createTallowLights({ shadows }) {
  const sun = new THREE.DirectionalLight(new THREE.Color('#fff1dc'), 2.95);
  sun.position.copy(TALLOW_SUN).multiplyScalar(160);
  sun.castShadow = Boolean(shadows);
  if (shadows) {
    sun.shadow.mapSize.set(2048, 2048);
    const s = 58;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 420 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    // A veiled sun casts a soft-edged shadow: PCF filtering widens with radius.
    sun.shadow.radius = 3;
  }
  // Sky above, lit salt below. The bounce off the crust is warm and strong enough to lift every underside, but it
  // stays below the sky: at 1.15 with the ground term the brighter, every face read the same and the plant was flat
  // (realism pass, 2026-11-26). The environment map carries the sun-side brightening of the sky.
  const hemi = new THREE.HemisphereLight(new THREE.Color('#c2c2bd'), new THREE.Color('#bfb29b'), 0.92);
  return { sun, hemi };
}

const _right = new THREE.Vector3(0, 1, 0).cross(TALLOW_SUN).normalize();
const _up = TALLOW_SUN.clone().cross(_right).normalize();
const _snapped = new THREE.Vector3();

/**
 * Keep the sun's shadow box on the player, snapped to whole texels. Returns
 * true when the box actually moved, i.e. when the shadow map is out of date
 * for everything that stands still.
 */
export function followTallowShadow(sun, focus, step = 0) {
  if (!sun.castShadow) return false;
  const cam = sun.shadow.camera;
  const texel = (cam.right - cam.left) / sun.shadow.mapSize.x;
  const L = TALLOW_SUN;
  // `step` metres between moves, rounded to whole texels so nothing swims.
  // At one texel (5 cm) the box moved on every frame of a walk, and every move
  // is a full re-draw of every caster into the 2048 map.
  const q = Math.max(1, Math.round(step / texel)) * texel;
  const a = Math.round(focus.dot(_right) / q) * q;
  const b = Math.round(focus.dot(_up) / q) * q;
  // Along the light the box only needs to follow coarsely: the camera's
  // near/far span covers metres of slack, and a re-render per centimetre of
  // height would defeat the point of snapping at all.
  const c = Math.round(focus.dot(L) / 0.5) * 0.5;
  _snapped.copy(_right).multiplyScalar(a).addScaledVector(_up, b).addScaledVector(L, c);
  if (_snapped.equals(sun.target.position)) return false;
  sun.target.position.copy(_snapped);
  sun.position.copy(_snapped).addScaledVector(L, 200);
  sun.target.updateMatrixWorld();
  return true;
}


/**
 * An environment map of this sky over a salt floor, so metal and brine reflect
 * the air they stand in — and the mirror flats reflect the ranges. Needs a
 * renderer; in Node there is none.
 */
export function createTallowEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createTallowSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: TSKY.ground.clone().multiplyScalar(0.95) })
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
