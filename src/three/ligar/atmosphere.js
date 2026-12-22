/**
 * atmosphere.js — Ligar's sky, sun, air, and everything on the horizon.
 *
 * THE LOOK. A basalt province at dusk. The sun is eleven degrees up in the
 * west-south-west and going, dust-warmed to pale gold, with no hard disc — what
 * a sun this low through this much dust makes is a broad white-gold smoulder
 * with a wide skirt. The opposite sky shows what every real dusk shows and a
 * toy never does: the EARTH'S SHADOW, a slate band lying on the eastern
 * horizon, and above it the BELT OF VENUS, a band of pink back-scattered
 * light. A broken altocumulus deck is lit from UNDERNEATH — orange where it
 * faces the sun, bruise-grey in its own shade — and crepuscular rays fan out
 * of the sun across the low sky where the deck shadows the dust. A full moon
 * is rising out of the belt, as a full moon does at sunset.
 *
 * ONE SKY FUNCTION, as on Erebus and Tallow. `lgSky(dir)` draws the dome;
 * every material's fog is replaced by aerial perspective toward `lgAir` in the
 * direction it is seen, so a colonnade two hundred metres off fades into
 * exactly the sky behind it; the environment map the steel reflects is the
 * same sky. The haze still answers to `scene.fog.near/far`, because the
 * voyage closes it into a cloud deck on the way down.
 *
 * THE FAR COUNTRY LIVES IN THE SKY. Forty kilometres of flood basalt do not
 * slide against each other when a player walks a hundred metres, so the
 * horizon is part of the sky function: stepped trap escarpments whose cliffs
 * are ribbed with column jointing, and in the north-east a shield volcano
 * still breathing a plume that leans downwind and catches the last light.
 */

import * as THREE from 'three';
import { createPlanetMaterial, veilCelestial } from '../materials/celestial.js';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { skyMaterial, uniforms, fbm } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import {
  Fn, If, Loop, uniform, uniformArray, reference, renderGroup, output, float, vec2, vec3, vec4, max, dot, mix, smoothstep, pow,
  exp, abs, sin, cos, atan, fract, floor, normalize, clamp, cross, step, fwidth, length, all, greaterThanEqual,
  lessThanEqual, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix,
  screenCoordinate
} from 'three/tsl';

const EL = THREE.MathUtils.degToRad(11);
const AZ = THREE.MathUtils.degToRad(149);
/** Toward the sun: low in the west-south-west. */
export const LIGAR_SUN = new THREE.Vector3(
  Math.cos(EL) * Math.cos(AZ), Math.sin(EL), Math.cos(EL) * Math.sin(AZ)
).normalize();

/** Where the volcano stands on the horizon (azimuth, radians, atan(z, x)). */
const VOLCANO_AZ = THREE.MathUtils.degToRad(-58);

/** Linear colours of the sky model. Smoke grey with a pale warm sunset side: never navy, never saturated orange. */
export const LSKY = {
  zenith: new THREE.Color('#565a66'),
  upper: new THREE.Color('#857f82'),
  horizon: new THREE.Color('#b09c8c'),
  haze: new THREE.Color('#a39388'),
  ground: new THREE.Color('#3d3936'),
  sunGlow: new THREE.Color('#dca474'),
  sun: new THREE.Color('#ffecd2'),
  belt: new THREE.Color('#b99b98'),
  shadow: new THREE.Color('#6b6a74'),
  cloudLit: new THREE.Color('#e0b48f'),
  cloudBody: new THREE.Color('#6e686b'),
  rock: new THREE.Color('#5e544d'),
  rockShade: new THREE.Color('#2b2729'),
  plume: new THREE.Color('#6f5f5c')
};

/** One uniforms object, referenced by every patched material (TSL uniform nodes: `.value` as before). */
export const ligarSkyUniforms = uniforms({
  uLSunDir: LIGAR_SUN,
  uLZenith: LSKY.zenith,
  uLUpper: LSKY.upper,
  uLHorizon: LSKY.horizon,
  uLHaze: LSKY.haze,
  uLGround: LSKY.ground,
  uLSunGlow: LSKY.sunGlow,
  uLSunCol: LSKY.sun,
  uLBelt: LSKY.belt,
  uLShadow: LSKY.shadow,
  uLCloudLit: LSKY.cloudLit,
  uLCloudBody: LSKY.cloudBody,
  uLRock: LSKY.rock,
  uLRockShade: LSKY.rockShade,
  uLPlume: LSKY.plume,
  uLVolcAz: VOLCANO_AZ,
  uLTime: 0,
  uLGain: 1.0
});
const U = ligarSkyUniforms;

export const lHash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)))
  .setLayout({ name: 'lHash', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export const lNoise = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(mix(lHash(i), lHash(i.add(vec2(1.0, 0.0))), f.x), mix(lHash(i.add(vec2(0.0, 1.0))), lHash(i.add(vec2(1.0, 1.0))), f.x), f.y);
}).setLayout({ name: 'lNoise', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export const lFbm = Fn(([p]) => fbm(lNoise, p, { octaves: 5, shift: 3.1 }))
  .setLayout({ name: 'lFbm', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export const lFbm3 = Fn(([p]) => fbm(lNoise, p, { octaves: 3, shift: 3.1 }))
  .setLayout({ name: 'lFbm3', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

// The air toward d: the dusk gradient, the dust on the horizon, the sun's
// skirt, and on the far side the earth's shadow under the belt of Venus.
export const lgAir = Fn(([d]) => {
  const h = d.y;
  const hp = max(h, 0.0);
  const mu = dot(d, U.uLSunDir);
  const muc = max(mu, 0.0);
  const hz = normalize(d.xz.add(1e-5));
  const sunward = dot(hz, normalize(U.uLSunDir.xz)).mul(0.5).add(0.5).toVar();   // 1 toward the sun, 0 away

  const col = mix(U.uLHorizon, U.uLUpper, smoothstep(0.0, 0.3, pow(hp, 0.7))).toVar();
  col.assign(mix(col, U.uLZenith, smoothstep(0.22, 0.95, hp)));
  // The sunward horizon burns; the far horizon is cooler and paler.
  col.assign(mix(col, col.mul(vec3(1.1, 0.99, 0.9)), sunward.mul(float(1.0).sub(smoothstep(0.0, 0.5, hp)))));
  // Dust lying on the horizon everywhere.
  col.assign(mix(col, U.uLHaze, exp(abs(h).mul(-18.0)).mul(0.55)));
  // The sun: a white-gold smoulder with a skirt the width of the sky.
  col.addAssign(U.uLSunGlow.mul(pow(muc, 3.0).mul(0.55).add(pow(muc, 14.0).mul(0.8)).add(pow(muc, 90.0).mul(1.1))));
  // The anti-solar side: earth's shadow and the belt of Venus above it.
  const anti = float(1.0).sub(sunward);
  const antiK = smoothstep(0.45, 1.0, anti);
  const beltB = smoothstep(0.02, 0.07, h).mul(float(1.0).sub(smoothstep(0.09, 0.2, h)));
  const shad = float(1.0).sub(smoothstep(0.012, 0.045, h));
  col.assign(mix(col, U.uLBelt, beltB.mul(antiK).mul(0.55)));
  col.assign(mix(col, U.uLShadow, shad.mul(smoothstep(-0.01, 0.01, h)).mul(antiK).mul(0.6)));
  If(h.lessThan(0.0), () => { col.assign(mix(col, U.uLGround, smoothstep(0.0, 0.2, h.negate()).mul(0.7))); });
  return col.mul(U.uLGain);
});

// THE FAR COUNTRY. Two ridgelines as functions of azimuth, stepped into
// flat-topped trap benches with cliff fronts, the cliffs ribbed with
// columns; and the volcano. Coverage in .a, lit and hazed rock in .rgb.
const lgTrap = Fn(([az, scale, seed]) => {
  // Terraced: a smooth profile quantised into benches with steep risers.
  const c = vec2(cos(az), sin(az));
  const n = lFbm(c.mul(scale).add(seed));
  const steps = 5.0;
  const q = n.mul(steps);
  const fq = fract(q);
  return floor(q).add(smoothstep(0.78, 0.94, fq)).div(steps);
}).setLayout({ name: 'lgTrap', type: 'float', inputs: [{ name: 'az', type: 'float' }, { name: 'scale', type: 'float' }, { name: 'seed', type: 'float' }] });

const lgRanges = Fn(([d]) => {
  const e = d.y.toVar();
  const outc = vec4(0.0).toVar();
  // Outside the branch: a derivative must be taken in uniform control flow (WGSL; Firefox enforces it).
  const aa = fwidth(e).mul(1.2).add(1e-5).toVar();
  If(e.lessThanEqual(0.12).and(e.greaterThanEqual(-0.03)), () => {
    const hz = normalize(d.xz.add(1e-6)).toVar();
    const az = atan(hz.y, hz.x).toVar();
    const sunH = normalize(U.uLSunDir.xz);
    const lit = clamp(dot(hz.negate(), sunH).mul(0.5).add(0.5), 0.0, 1.0).toVar();   // a face turned to the sun

    // THE VOLCANO: a broad shield with a steeper summit cone, in the north-east.
    const dv = atan(sin(az.sub(U.uLVolcAz)), cos(az.sub(U.uLVolcAz))).toVar();
    const shield = pow(max(float(1.0).sub(abs(dv).div(0.42)), 0.0), 1.6).mul(0.042);
    const cone = pow(max(float(1.0).sub(abs(dv).div(0.09)), 0.0), 1.2).mul(0.03);
    const crater = pow(max(float(1.0).sub(abs(dv).div(0.03)), 0.0), 1.5).mul(0.005);
    const vh = float(0.004).add(shield).add(cone).sub(crater);

    // FAR RANGE: long, high benches, mostly air.
    {
      const h = max(float(0.008).add(lgTrap(az, 2.2, 7.0).mul(0.03)), vh).toVar();
      const cov = float(1.0).sub(smoothstep(h.sub(aa), h.add(aa), e)).toVar();
      If(cov.greaterThan(0.0), () => {
        const rib = lNoise(vec2(az.mul(900.0), 0.5)).mul(0.5).add(lNoise(vec2(az.mul(2300.0), 1.7)).mul(0.5));
        const band = lNoise(vec2(az.mul(6.0), e.mul(700.0)));
        const rock = mix(U.uLRockShade, U.uLRock.mul(U.uLSunCol), lit.mul(rib.mul(0.5).add(0.7))).mul(band.mul(0.3).add(0.78));
        const depth = float(1.0).sub(clamp(e.div(max(h, 1e-4)), 0.0, 1.0));
        const col = mix(rock.mul(U.uLGain), lgAir(vec3(d.x, max(e, 0.004), d.z)), depth.mul(0.2).add(0.72));
        outc.assign(vec4(col, cov));
      });
    }
    // NEAR RANGE: lower, broken into separate mesas, darker and closer.
    {
      const sector = smoothstep(0.4, 0.62, lNoise(vec2(cos(az), sin(az)).mul(2.4).sub(3.0)));
      const h = float(-0.006).add(float(0.01).add(lgTrap(az, 4.3, -2.0).mul(0.028)).mul(sector)).toVar();
      const cov = float(1.0).sub(smoothstep(h.sub(aa), h.add(aa), e)).mul(step(0.0, h)).toVar();
      If(cov.greaterThan(0.0), () => {
        // The cliff band just under each bench top is where the columns show.
        const rib = lNoise(vec2(az.mul(1600.0), 0.3));
        const band = lNoise(vec2(az.mul(9.0), e.mul(1400.0)));
        const cliff = smoothstep(h.sub(0.006), h.sub(0.0015), e);
        const rock = mix(U.uLRockShade.mul(0.85), U.uLRock.mul(U.uLSunCol).mul(1.1), lit.mul(float(0.55).add(rib.mul(0.6).mul(cliff)).add(0.2))).mul(band.mul(0.3).add(0.75));
        const depth = float(1.0).sub(clamp(e.div(max(h, 1e-4)), 0.0, 1.0));
        const col = mix(rock.mul(U.uLGain), lgAir(vec3(d.x, max(e, 0.003), d.z)), depth.mul(0.3).add(0.5));
        outc.assign(vec4(mix(outc.rgb, col, cov), max(outc.a, cov)));
      });
    }
  });
  return outc;
});

// The plume off the volcano: a column that rises, spreads and leans away
// downwind, lit on the side the low sun can see. Coverage in .a.
const lgPlume = Fn(([d]) => {
  const e = d.y.toVar();
  const res = vec4(0.0).toVar();
  If(e.greaterThanEqual(0.0).and(e.lessThanEqual(0.42)), () => {
    const hz = normalize(d.xz.add(1e-6));
    const az = atan(hz.y, hz.x);
    const dv = atan(sin(az.sub(U.uLVolcAz)), cos(az.sub(U.uLVolcAz)));
    const top = 0.068;
    const rise = max(e.sub(top), 0.0).toVar();
    // The column leans downwind (to larger azimuth) and fans as it climbs.
    const axis = rise.mul(0.9).add(rise.mul(rise).mul(2.2));
    const width = rise.mul(0.55).add(0.012);
    const x = dv.sub(axis).div(width).toVar();
    If(abs(x).lessThanEqual(1.6), () => {
      const billow = lFbm(vec2(x.mul(1.4).add(U.uLTime.mul(0.004)), rise.mul(26.0).sub(U.uLTime.mul(0.02)))).toVar();
      const dens = smoothstep(1.2, 0.2, abs(x).add(billow.sub(0.5).mul(1.1))).toVar();
      dens.mulAssign(smoothstep(top - 0.006, top + 0.006, e).mul(float(1.0).sub(smoothstep(0.22, 0.42, e))));
      If(dens.greaterThan(0.001), () => {
        const lit = smoothstep(-0.4, 0.8, x.negate()).mul(0.6).add(billow.mul(0.4));
        const c = mix(U.uLPlume.mul(0.55), U.uLPlume.mul(U.uLSunCol).mul(1.35), lit).toVar();
        // Its root glows faintly: the vent under it is open.
        c.addAssign(vec3(0.6, 0.16, 0.04).mul(smoothstep(top + 0.02, top, e)).mul(smoothstep(1.0, 0.0, abs(x))).mul(0.25));
        c.assign(mix(c, lgAir(d), 0.45));
        res.assign(vec4(c.mul(U.uLGain), dens.mul(0.85)));
      });
    });
  });
  return res;
});

export const lgSky = Fn(([d]) => {
  const col = lgAir(d).toVar();
  const mu = dot(d, U.uLSunDir).toVar();
  const hz = normalize(d.xz.add(1e-5));
  const sunward = dot(hz, normalize(U.uLSunDir.xz)).mul(0.5).add(0.5).toVar();

  // Crepuscular rays: the deck's shadows in the dusty low sky, radiating
  // from the sun (and, far side, converging on the anti-solar point).
  If(d.y.greaterThan(-0.01).and(d.y.lessThan(0.45)), () => {
    const sd = U.uLSunDir;
    const ax1 = normalize(cross(sd, vec3(0.0, 1.0, 0.0)));
    const ax2 = cross(ax1, sd);
    const ang = atan(dot(d, ax2), dot(d, ax1));
    const rays = lFbm3(vec2(ang.mul(7.0), 0.3)).toVar();
    const k = float(1.0).sub(smoothstep(0.02, 0.4, d.y)).mul(pow(max(mu, 0.0), 2.0).mul(0.65).add(0.35)).toVar();
    col.mulAssign(float(1.0).sub(k.mul(smoothstep(0.45, 0.75, rays)).mul(0.28)));
    col.addAssign(U.uLSunGlow.mul(k).mul(smoothstep(0.5, 0.2, rays)).mul(0.06).mul(sunward));
  });

  // THE DECK: broken altocumulus, lit from beneath by a sun below it.
  If(d.y.greaterThan(0.012), () => {
    const p0 = d.xz.div(d.y.add(0.07)).mul(0.9);
    // mat2(0.9, 0.44, -0.44, 0.9) * p (column-major)
    const p = vec2(p0.x.mul(0.9).sub(p0.y.mul(0.44)), p0.x.mul(0.44).add(p0.y.mul(0.9))).add(vec2(U.uLTime.mul(0.004), U.uLTime.mul(0.0015))).toVar();
    const big = lFbm(p.mul(0.45)).toVar();
    const cell = lFbm(p.mul(1.7).add(big.mul(1.3))).toVar();
    const cov = smoothstep(0.5, 0.72, big.mul(0.55).add(cell.mul(0.6))).toVar();
    cov.mulAssign(smoothstep(0.012, 0.12, d.y).mul(float(1.0).sub(smoothstep(0.55, 0.95, d.y).mul(0.6))));
    If(cov.greaterThan(0.0), () => {
      const thick = smoothstep(0.55, 0.9, cell).toVar();
      const under = pow(max(mu, 0.0), 1.5).mul(0.8).add(sunward.mul(0.45));
      const cc = mix(U.uLCloudBody, U.uLCloudLit, clamp(under.mul(float(1.1).sub(thick.mul(0.7))), 0.0, 1.0)).toVar();
      // A lining where a cloud's thin edge stands against the sun.
      cc.addAssign(U.uLSunCol.mul(pow(max(mu, 0.0), 12.0)).mul(float(1.0).sub(thick)).mul(1.4));
      // High cloud keeps the day longer: pinker overhead, greyer far off.
      cc.assign(mix(cc, cc.mul(vec3(1.05, 0.88, 0.92)), smoothstep(0.3, 0.8, d.y).mul(0.5)));
      cc.assign(mix(cc, lgAir(d), float(1.0).sub(smoothstep(0.02, 0.2, d.y)).mul(0.7)));
      col.assign(mix(col, cc.mul(U.uLGain), cov.mul(0.92)));
    });
    // A thin high cirrus veil in fibres, the last thing lit.
    const q = d.xz.div(d.y.add(0.2)).mul(0.6).toVar();
    const fib = lFbm3(vec2(q.x.mul(0.3).add(q.y.mul(0.2)), q.y.mul(3.0).sub(q.x.mul(0.9))).add(U.uLTime.mul(0.002)));
    const ci = smoothstep(0.58, 0.8, fib).mul(smoothstep(0.15, 0.5, d.y));
    col.assign(mix(col, vec3(0.86, 0.7, 0.62).mul(U.uLGain).mul(sunward.mul(0.5).add(0.5)), ci.mul(0.25)));
  });

  // The sun itself: no disc, a white-hot smoulder behind the dust.
  col.addAssign(U.uLSunCol.mul(smoothstep(0.9975, 0.99995, mu).mul(2.4).add(smoothstep(0.9990, 0.99995, mu).mul(3.0))).mul(U.uLGain));

  const pl = lgPlume(d).toVar();
  col.assign(mix(col, pl.rgb, pl.a));
  const r = lgRanges(d).toVar();
  col.assign(mix(col, r.rgb, r.a));
  return col;
});

// The haze a surface fades into, seen along d: the air in that azimuth.
export const lgHaze = Fn(([d]) => lgAir(normalize(vec3(d.x, clamp(d.y, -0.03, 0.06), d.z))));

/** Haze tuning. Dusty air, thickest in the cut and thinning with height. */
export const ligarHazeUniforms = uniforms({
  uLHazeBase: -6.0,
  uLHazeScale: 70.0,
  uLHazeHeightAmt: 0.55
});

/** A dome always centred on the camera that draws it. */
export function createLigarSkyDome(radius = 900) {
  const mat = skyMaterial(d => {
    const c = lgSky(d).toVar();
    return c.add(lHash(screenCoordinate.xy.add(fract(U.uLTime))).sub(0.5).div(255.0));
  }, { name: 'ligar-sky', farPlane: false });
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
  mesh.name = 'ligar-sky';
  mesh.userData.phys = 'ambient';
  mesh.userData.noMerge = true;
  return mesh;
}

/**
 * Ligar's air in place of three's fog, for a material drawn in `builder`'s scene: distance and height haze in
 * the colour of the sky along the view, mixed in after tone mapping as three's fog was.
 */
export function ligarFogNode(builder) {
  const fogObj = builder.scene.fog;
  const fogNear = reference('near', 'float', fogObj).setGroup(renderGroup);
  const fogFar = reference('far', 'float', fogObj).setGroup(renderGroup);
  const H = ligarHazeUniforms;
  return Fn(() => {
    const lV = positionWorld.sub(cameraPosition).toVar();
    const lDist = length(lV).toVar();
    const lDir = lV.div(max(lDist, 1e-4));
    const lFd = max(lDist.sub(fogNear), 0.0).div(max(fogFar.sub(fogNear), 1.0)).toVar();
    const lH = positionWorld.y.add(cameraPosition.y).mul(0.5);
    const lThin = exp(max(lH.sub(H.uLHazeBase), 0.0).negate().div(H.uLHazeScale));
    const lAmt = lFd.mul(1.2).add(lFd.mul(lFd).mul(1.1)).mul(mix(1.0, lThin, H.uLHazeHeightAmt));
    const lFog = float(1.0).sub(exp(lAmt.negate())).toVar();
    const rgb = output.rgb.toVar();
    If(lFog.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(lgHaze(lDir)), lFog)); });
    return vec4(rgb, output.a);
  })();
}

/* ======================================================================
   UNDER A HILL
   On a phone there is no shadow map, so the sun and the sky's fill would light the
   inside of a drift as if it were open to the sky. The COVER MASK is a small table of
   the workings' boxes: a fragment inside one has the sun, the sky's hemisphere and the
   environment taken away, with a short falloff outside each so a portal's mouth is dim
   rather than cut. What is left underground is lamps (the pool's three lights) and
   nothing else. It is baked once: the boxes are uniforms, never recomputed per frame.
   ====================================================================== */

/** Roofed volumes per hill the mask holds, and how many hills. */
export const COVER_PER_HILL = 8;
export const COVER_HILLS = 2;
const COVER_N = COVER_PER_HILL * COVER_HILLS;
const far = v => new THREE.Vector4(v, v, v, 0);

// Pack all 4 cover arrays into one vec4 uniformArray (1 WebGPU uniform buffer instead of 4).
const COVER_HI_OFF = COVER_N;
const COVER_HILL_LO_OFF = COVER_N * 2;
const COVER_HILL_HI_OFF = COVER_HILL_LO_OFF + COVER_HILLS;
const coverPacked = [
  ...Array.from({ length: COVER_N }, () => far(1e6)),
  ...Array.from({ length: COVER_N }, () => far(-1e6)),
  ...Array.from({ length: COVER_HILLS }, () => far(1e6)),
  ...Array.from({ length: COVER_HILLS }, () => far(-1e6))
];

export const ligarCoverUniforms = {
  uCoverLo: { value: coverPacked.slice(0, COVER_N) },
  uCoverHi: { value: coverPacked.slice(COVER_HI_OFF, COVER_HILL_LO_OFF) },
  uCoverHillLo: { value: coverPacked.slice(COVER_HILL_LO_OFF, COVER_HILL_HI_OFF) },
  uCoverHillHi: { value: coverPacked.slice(COVER_HILL_HI_OFF) },
  uCoverFall: uniform(1.3)
};
const coverData = uniformArray(coverPacked, 'vec4');

/**
 * Give the mask the workings' boxes, one list per hill: `[{ min: [x, y, z], max: [x, y, z] }, ...]`.
 * A hill's bounds are the union of its boxes, which is what a fragment is tested against first.
 */
export function setLigarCover(perHill) {
  const C = ligarCoverUniforms;
  C.uCoverLo.value.forEach(v => v.set(1e6, 1e6, 1e6, 0));
  C.uCoverHi.value.forEach(v => v.set(-1e6, -1e6, -1e6, 0));
  C.uCoverHillLo.value.forEach(v => v.set(1e6, 1e6, 1e6, 0));
  C.uCoverHillHi.value.forEach(v => v.set(-1e6, -1e6, -1e6, 0));
  perHill.slice(0, COVER_HILLS).forEach((boxes, h) => {
    if (boxes.length > COVER_PER_HILL) throw new Error(`a hill has ${boxes.length} roofed workings; the cover mask holds ${COVER_PER_HILL}`);
    boxes.forEach((b, i) => {
      C.uCoverLo.value[h * COVER_PER_HILL + i].set(b.min[0], b.min[1], b.min[2], 0);
      C.uCoverHi.value[h * COVER_PER_HILL + i].set(b.max[0], b.max[1], b.max[2], 0);
      C.uCoverHillLo.value[h].min(C.uCoverLo.value[h * COVER_PER_HILL + i]);
      C.uCoverHillHi.value[h].max(C.uCoverHi.value[h * COVER_PER_HILL + i]);
    });
    if (boxes.length) {
      C.uCoverHillLo.value[h].subScalar(C.uCoverFall.value);
      C.uCoverHillHi.value[h].addScalar(C.uCoverFall.value);
    }
  });
}

/** 1 under a hill, 0 in the open, with a short falloff outside each working's box. */
export const ligarCover = Fn(([p]) => {
  const c = float(0.0).toVar();
  Loop(COVER_HILLS, ({ i: h }) => {
    const inHill = all(greaterThanEqual(p, coverData.element(h.add(COVER_HILL_LO_OFF)).xyz))
      .and(all(lessThanEqual(p, coverData.element(h.add(COVER_HILL_HI_OFF)).xyz)));
    If(inHill, () => {
      Loop(COVER_PER_HILL, ({ i }) => {
        const k = h.mul(COVER_PER_HILL).add(i);
        const dd = max(max(coverData.element(k).xyz.sub(p), p.sub(coverData.element(k.add(COVER_HI_OFF)).xyz)), 0.0);
        c.assign(max(c, float(1.0).sub(smoothstep(0.0, ligarCoverUniforms.uCoverFall, length(dd)))));
      });
    });
  });
  return c;
});

/**
 * The cover as a lighting patch: the sun scaled out of a covered fragment, and the sky's fill (hemisphere and
 * environment) scaled away after it. Lamps are point lights and are left alone. Only with fog in the scene,
 * as the GLSL tested under USE_FOG.
 */
export function ligarCoverPatch() {
  let k = null;
  const K = () => k || (k = ligarCover(positionWorld).toVar('lgCoverK'));
  return {
    key: 'ligar-cover',
    share: '', // the world's one cover (module uniforms)
    setup(builder) { k = builder.scene?.fog ? null : float(0.0); },
    direct: (c, light) => (light && light.isDirectionalLight ? c.mul(float(1.0).sub(K())) : c),
    indirect: () => { const s = float(1.0).sub(K()); return { diffuse: s, specular: s }; }
  };
}

/** Replace a material's fog with Ligar's air, and put the cover on it. */
export function applyLigarAir(mat) {
  if (!mat || mat.userData.ligarAir || mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial || mat.fog === false) return;
  mat.userData.ligarAir = true;
  addPatch(mat, ligarCoverPatch());
  addPatch(mat, { key: 'ligar-air', share: '', fog: builder => ligarFogNode(builder) });
}

/**
 * Put a celestial body BEHIND the air: dimmed by the column in front of it,
 * reddened by the dust, and with the sky added over it, so its dark limb is
 * sky rather than black.
 */
function veil(mat) {
  mat.uniforms.uSunDir.value = LIGAR_SUN;
  mat.uniforms.uSunColor.value = new THREE.Color('#ffd9b0');
  veilCelestial(mat, (color, worldPos) => Fn(() => {
    const lD = normalize(worldPos.sub(cameraPosition)).toVar();
    const lT = exp(float(-0.3).div(max(lD.y.add(0.02), 0.02)));
    // Low in the dust, blue goes first.
    return color.mul(lT).mul(vec3(0.95, 0.72, 0.55)).add(lgAir(lD));
  })());
  return mat;
}

/**
 * Ligar's moon: large, full, rising out of the belt of Venus in the east-
 * north-east exactly opposite the setting sun, the colour of old bone through
 * the dust. It does not move: at this distance parallax is a pixel.
 */
export function createLigarCelestials() {
  const group = new THREE.Group();
  group.name = 'ligar-celestials';
  group.userData.phys = 'ambient';
  group.userData.noMerge = true;

  // Opposite the sun in azimuth, a little north of it, eight degrees up.
  const az = AZ + Math.PI + 0.34;
  const el = THREE.MathUtils.degToRad(10.5);
  const dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(52, 64, 48),
    veil(createPlanetMaterial('volcanic', {
      colors: ['#b4a48c', '#7d7062', '#c9b89c', '#000000'],
      seed: [3.1, 7.7, 1.9], octaves: 6
    }))
  );
  moon.position.copy(dir.multiplyScalar(760));
  moon.rotation.set(0.4, 2.2, 0.1);
  moon.frustumCulled = false;
  moon.renderOrder = -5;
  group.add(moon);
  return group;
}

/**
 * The lights. The sun is low and a pale warm white: the stone, rust and dust are
 * warm already, and an amber sun on them turned everything one orange. The sky
 * fill is a cool grey strong enough that a face in shade still shows its
 * surface (daylight.js, ratio 1.5), and the bounce off the ground is weaker.
 */
export function createLigarLights({ shadows }) {
  const sun = new THREE.DirectionalLight(new THREE.Color('#ffdfc0'), 2.9);
  sun.position.copy(LIGAR_SUN).multiplyScalar(200);
  sun.castShadow = Boolean(shadows);
  if (shadows) {
    sun.shadow.mapSize.set(2048, 2048);
    const s = 62;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 480 });
    sun.shadow.camera.updateProjectionMatrix();
    // A sun this low grazes every flat surface, which is exactly when acne
    // appears; the normal bias is what keeps the pavement clean.
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.06;
    sun.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b4b6bf'), new THREE.Color('#7a7067'), 2.6);
  return { sun, hemi };
}

const _right = new THREE.Vector3(0, 1, 0).cross(LIGAR_SUN).normalize();
const _up = LIGAR_SUN.clone().cross(_right).normalize();
const _snapped = new THREE.Vector3();

/**
 * Keep the sun's shadow box on the player, snapped to whole texels. Returns
 * true when the box actually moved, i.e. when the map is out of date for
 * everything that stands still.
 *
 * `step` is how far (metres) the player walks before the box follows. At one
 * texel (6 cm) the box moved on every frame of a walk, and every move is a
 * full re-draw of every caster into a 2048 map. The box is 124 m across, so
 * re-centring it every couple of metres is invisible; the step is still a
 * whole number of texels, so shadows never swim when it does.
 */
export function followLigarShadow(sun, focus, step = 0) {
  if (!sun.castShadow) return false;
  const cam = sun.shadow.camera;
  const texel = (cam.right - cam.left) / sun.shadow.mapSize.x;
  const q = Math.max(1, Math.round(step / texel)) * texel;
  const L = LIGAR_SUN;
  const a = Math.round(focus.dot(_right) / q) * q;
  const b = Math.round(focus.dot(_up) / q) * q;
  const c = Math.round(focus.dot(L) / 0.5) * 0.5;
  _snapped.copy(_right).multiplyScalar(a).addScaledVector(_up, b).addScaledVector(L, c);
  if (_snapped.equals(sun.target.position)) return false;
  sun.target.position.copy(_snapped);
  sun.position.copy(_snapped).addScaledVector(L, 240);
  sun.target.updateMatrixWorld();
  return true;
}

/**
 * An environment map of this sky over black stone, so steel and water
 * reflect the dusk they stand in. Needs a renderer; in Node there is none.
 */
export function createLigarEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createLigarSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: LSKY.ground.clone().multiplyScalar(0.8) })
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
