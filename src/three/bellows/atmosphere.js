/**
 * bellows/atmosphere.js — The sky over Bellows, the cloud sea under it, the air between, and the light.
 *
 * Bellows is a works in thin air above a sea of cloud: the one world with no ground. What you stand on is plate, and what is under the plate
 * is weather.
 *
 * THE SKY IS A PHOTOGRAPH (Poly Haven, CC0) with its sun brought to where the world's stands. THE CLOUD IS A RENDER: one volume of cloud
 * (a billowing deck, cumulus heads out of it) lit by that sun and that sky, each view of it worked out in full, offline, for about an hour
 * (`tools/scans/clouds/clouds.cpp`, packed by `tools/scans/prep_bellows_sky.py`). No game frame could afford it, and none has to: the cloud
 * does not change while a player is here, only where they stand, and they stand within a hundred metres of the middle of the works. So:
 *
 *   near    the sea under and round the works, as relief: a mesh with the cloud's own heights, wearing its own light. A leg goes down into a
 *           billow, and the billow in front hides it.
 *   far     everything past it to the horizon: one strip of picture, on a mesh that stands as far off as the cloud in it does, so a bank a
 *           kilometre away slides against one three kilometres away as the player walks.
 *   heads   the fourteen cumulus heads near enough to pass one another: a card each, at its true place.
 *   wisps   torn cloud carried past below the decks on the wind: the only part that moves.
 *
 * All of them send out the light they were rendered with (nothing in the scene lights them), and all are drawn before the dome, which shows
 * only between them. The same meshes, seen from the middle of the works, make the environment everything is lit by.
 *
 * THE AIR. Every surface fades into the colour of the low sky behind it, as the cloud in the pictures does (`HAZE` is clouds.cpp's), and what
 * goes down into the cloud is lost in it over a few metres (`sink`), so no leg is cut off by a line.
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { weatherNoise } from '../gpu/tsl-lib.js';
import {
  Fn, If, Discard, attribute, varying, asin, atan, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cross, dot, exp, float, fract, length, max,
  min, mix, mod, normalize, output, positionLocal, positionWorld, reference, renderGroup, screenCoordinate, sin, smoothstep, texture, uv, vec2, vec3, vec4
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { picture, seaShape } from './pictures.js';
import SEA_MAN from '../world-data/bellows-sky.json' with { type: 'json' };

/** Where the sun stands: 34 degrees up, west-south-west (clouds.cpp and prep_bellows_sky.py hold the same two numbers). */
const SUN_EL = THREE.MathUtils.degToRad(34);
const SUN_AZ = THREE.MathUtils.degToRad(250);
export const SUN_DIR = new THREE.Vector3(
  Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), Math.cos(SUN_AZ) * Math.cos(SUN_EL)
).normalize();

/** The middle of the works, where the cloud's pictures were taken from. */
export const SEEN_FROM = [0, 8, 20];
const SEA_Y = -46;
/** The low sky's colour, and what the sun adds to it on its own side (clouds.cpp HZ and HS). */
const HAZE = { low: [0.38, 0.56, 0.72], sun: [0.80, 0.74, 0.62], metres: 9000 };
export const BWSKY = { horizon: new THREE.Color(0.40, 0.57, 0.72) };

/** Shared by everything here: one clock, one sun. */
export const bwSkyUniforms = uniforms({ uBwTime: 0, uBwSun: SUN_DIR });
const { uBwTime, uBwSun } = bwSkyUniforms;
const TAU = 2 * Math.PI;
const EYE = vec3(...SEEN_FROM);

/* ---------------------------------------------------------------- the pictures, read by direction or by place */

/** What the pictures hold is sqrt(L / max). */
const light = (c, top) => c.mul(c).mul(top);
const grain = () => fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5).div(255.0);
/** The way round the horizon as the pictures run, 0..1, with no seam in its derivative: the picture is read at a level worked out by hand. */
const round = d => atan(d.z, d.x).div(TAU).add(0.5);

/** The photographed sky along `d`, linear. */
export const skyLight = (d, level = 0) => {
  const el = asin(clamp(d.y, 0.0, 1.0)).mul(2 / Math.PI);
  return light(texture(picture('sky'), vec2(round(d), el.mul(0.998).add(0.001))).level(level).rgb, 3);
};
const [FAR_W, FAR_H, E0, E1] = SEA_MAN.far;
/** The far strip along `d`: cloud below, the sky behind it, 34 degrees down to 14 up. */
const farLight = d => {
  const el = asin(clamp(d.y, -1.0, 1.0)).mul(180 / Math.PI);
  return light(texture(picture('far'), vec2(round(d), clamp(el.sub(E0).div(E1 - E0), 0.0005, 0.9995))).level(0).rgb, 2.2);
};
const [NEAR_M, NEAR_N] = SEA_MAN.near;
/** A place's spot in the near pictures (their row 0, the north edge, is v = 1). */
const nearUv = p => vec2(p.x.sub(SEEN_FROM[0]).div(NEAR_M).add(0.5), float(0.5).sub(p.z.sub(SEEN_FROM[2]).div(NEAR_M)));
/** How high the cloud's top stands under a place. */
const seaTop = p => texture(picture('seah'), nearUv(p)).level(0).r.mul(128).add(SEA_Y - 64);

/** The low sky along `d`, which distance fades into. */
export const bwAir = d => {
  const mu = max(dot(normalize(d.xz.add(1e-5)), normalize(uBwSun.xz)), 0.0);
  return vec3(...HAZE.low).add(vec3(...HAZE.sun).mul(mu.mul(mu).mul(mu)));
};

/* ---------------------------------------------------------------- the dome */

/** The sky along `d`. `sun` adds the disc, for the eye: the environment map is made without it, because the sun light stands for it there. */
const domeLight = (d, sun) => Fn(() => {
  const c = mix(farLight(d), skyLight(d), smoothstep(0.17, 0.235, d.y)).toVar();
  if (sun) {
    const mu = dot(d, uBwSun);
    c.addAssign(vec3(1.0, 0.95, 0.86).mul(smoothstep(0.99982, 0.99996, mu).mul(14.0).add(smoothstep(0.9975, 0.99996, mu).pow(4.0).mul(1.4))));
  }
  return c;
})();

export function createBwSkyDome(radius = 900, { sun = true } = {}) {
  const mat = skyMaterial(d => domeLight(d, sun).add(grain()), { name: 'bellows-sky' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'bellows-sky';
  dome.frustumCulled = false;
  // Drawn after everything that writes depth, so early-z throws away every fragment the works or the cloud has already covered (sky-order.js).
  dome.renderOrder = SKY_RENDER_ORDER;
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/**
 * A dome that follows whatever camera draws it, so the sky never parallaxes. Takes the eye's position (what `update(delta, cameraPos)` is
 * handed by the stage and the voyage), or a camera.
 */
export function followCamera(dome, eye) {
  const pos = eye?.isVector3 ? eye : eye?.position;
  if (pos) dome.position.copy(pos);
}

/* ---------------------------------------------------------------- the cloud */

/** A material that sends out the light it is given and takes none. */
function lightOnly(name, fragment, { transparent = false, side = THREE.FrontSide } = {}) {
  const mat = new NodeMaterial();
  Object.assign(mat, { name, fog: false, lights: false, transparent, depthWrite: !transparent, side });
  mat.fragmentNode = fragment;
  return mat;
}
/** Far past what the camera keeps: brought in along the line of sight, so it lands on the same pixel and is still behind everything nearer. */
const within = (p, reach) => Fn(() => {
  const v = p.sub(cameraPosition).toVar();
  const d = length(v).toVar();
  return cameraPosition.add(v.mul(min(float(1.0), float(reach).add(d.sub(reach).max(0.0).mul(0.01)).div(max(d, 1e-3)))));
})();
const clip = p => cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(p, 1.0));
/** Where the near sea gives way to the far: the ring over which one is mixed into the other, metres from the middle. */
const RING = [330, 455];

function gridGeometry(nu, nv, at) {
  const pos = new Float32Array(nu * nv * 3), idx = new Uint32Array((nu - 1) * (nv - 1) * 6);
  for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++, k += 3) pos.set(at(i, j), k);
  for (let j = 0, k = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++, k += 6) { const a = j * nu + i, b = a + 1, c = a + nu; idx.set([a, c, b, b, c, c + 1], k); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/**
 * The cloud sea: the far country and the near relief.
 * @returns {{ far: THREE.Mesh, near: THREE.Mesh, heads: THREE.Mesh, heightAt: (x: number, z: number) => number }}
 */
export function createCloudSea() {
  const bin = seaShape();
  const H = bin ? new Uint16Array(bin, 0, NEAR_N * NEAR_N) : null, D = bin ? new Uint16Array(bin, NEAR_N * NEAR_N * 2, FAR_W * FAR_H) : null;
  const [ex, ey, ez] = SEEN_FROM;
  const high = (i, j) => (H ? H[j * NEAR_N + i] / 65535 * 128 - 64 : 0) + SEA_Y;

  /* The far country: each point as far off, along the way it was seen, as the cloud in the picture is. */
  const farGeo = gridGeometry(FAR_W + 1, FAR_H, (i, j) => {
    const u = (i % FAR_W) / FAR_W, e = THREE.MathUtils.degToRad(E1 + (E0 - E1) * j / (FAR_H - 1)), a = (u - 0.5) * TAU;
    const flat = (ey - SEA_Y) / Math.max(Math.sin(-e), 0.01);
    const d = D ? D[j * FAR_W + i % FAR_W] / 4 : Math.min(6000, flat);
    return [ex + Math.cos(a) * Math.cos(e) * d, ey + Math.sin(e) * d, ez + Math.sin(a) * Math.cos(e) * d];
  });
  const farMat = lightOnly('bellows-cloud-far', Fn(() => {
    const P = varying(positionLocal, 'vFarP');
    const r = length(P.xz.sub(vec2(ex, ez)));
    If(r.lessThan(RING[0] + 20), () => { Discard(); });
    const d = normalize(P.sub(EYE)).toVar();
    // Over its last degrees it is the dome's own sky, so there is no top edge to it.
    const seen = normalize(P.sub(cameraPosition));
    return vec4(mix(farLight(d), domeLight(seen, false), smoothstep(0.17, 0.235, d.y)).add(grain()), 1.0);
  })(), { side: THREE.DoubleSide });
  farMat.vertexNode = clip(within(positionLocal, 880));
  const far = new THREE.Mesh(farGeo, farMat);
  far.name = 'bellows-cloud-sea';

  /* The near sea. */
  const nearGeo = gridGeometry(NEAR_N, NEAR_N, (i, j) => [ex + (i / (NEAR_N - 1) - 0.5) * NEAR_M, high(i, j), ez + (j / (NEAR_N - 1) - 0.5) * NEAR_M]);
  const nearMat = lightOnly('bellows-cloud-near', Fn(() => {
    const P = positionWorld;
    const r = length(P.xz.sub(vec2(ex, ez))).toVar();
    If(r.greaterThan(RING[1]), () => { Discard(); });
    // Fine curdling the picture is too coarse to hold, near the eye only.
    const close = smoothstep(190.0, 60.0, length(P.sub(cameraPosition)));
    const q = P.xz.add(P.y.mul(0.7)).toVar();
    const w = vec2(weatherNoise(q.mul(0.55)), weatherNoise(q.mul(0.55).add(17.3))).sub(0.5);
    const fine = weatherNoise(q.mul(1.3).add(w.mul(1.7))).add(weatherNoise(q.mul(3.1)).mul(0.5)).sub(0.75);
    const c = light(texture(picture('near'), nearUv(P.add(vec3(w.x, 0.0, w.y).mul(close.mul(1.4))))).rgb, 1.6).mul(fine.mul(close).mul(0.075).add(1.0)).toVar();
    c.assign(mix(c, farLight(normalize(P.sub(EYE))), smoothstep(RING[0], RING[1] - 15, r)));
    return vec4(c.add(grain()), 1.0);
  })(), { side: THREE.DoubleSide });
  const near = new THREE.Mesh(nearGeo, nearMat);
  near.name = 'bellows-cloud-near';

  /* The heads: a card each, square to the middle of the works, farthest first. */
  const cards = SEA_MAN.cards.filter(c => c.at).map(c => ({ ...c, d: Math.hypot(c.at[0] - ex, c.at[2] - ez) })).sort((a, b) => b.d - a.d);
  const heads = new THREE.Mesh(cardGeometry(cards.map(c => {
    const rx = -(c.at[2] - ez) / c.d, rz = (c.at[0] - ex) / c.d;       // to the right, seen from the middle
    return { uv: c.uv, corner: (s, t) => [c.at[0] + rx * s * c.half[0], c.at[1] + t * c.half[1], c.at[2] + rz * s * c.half[0]] };
  })), cardMaterial('bellows-cloud-heads', { place: p => within(p, 860) }));
  heads.name = 'bellows-cloud-heads';

  for (const m of [far, near, heads]) {
    m.frustumCulled = false;
    Object.assign(m.userData, { phys: m === far ? 'ground' : 'ambient', noWeather: true, noMerge: true, noBake: true });
  }
  // The heads after the dome (they are seen through at their edges), and in front of it.
  heads.renderOrder = SKY_RENDER_ORDER + 1;
  return { far, near, heads };
}

/** Cards out of heads.jpg as one mesh. `uv` is where each lies in the picture's upper half, from its top left. */
function cardGeometry(cards) {
  const pos = [], uvs = [], idx = [], extra = [];
  cards.forEach((c, k) => {
    const [u0, v0, u1, v1] = c.uv;
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(...c.corner(s, t));
      uvs.push(s < 0 ? u0 : u1, 1 - (t < 0 ? v1 : v0) / 2);
      extra.push(...(c.extra ? c.extra(s, t) : [0, 0, 0, 0]));
    }
    idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aCard', new THREE.Float32BufferAttribute(extra, 4));
  g.setIndex(idx);
  return g;
}
/** Premultiplied: cloud covers what is behind it by its own thickness and adds its own light. */
function cardMaterial(name, { place, fade = null }) {
  const mat = lightOnly(name, Fn(() => {
    const at = uv();
    const c = light(texture(picture('heads'), at).rgb, 1.6);
    const a = texture(picture('heads'), at.sub(vec2(0.0, 0.5))).r.toVar();
    if (fade) a.mulAssign(fade());
    return vec4(c.add(grain()), a);
  })(), { transparent: true, side: THREE.DoubleSide });
  mat.vertexNode = clip(place(positionLocal));
  return mat;
}

/* ---------------------------------------------------------------- the wisps */

const WISP_SPAN = 420;
const WIND = new THREE.Vector2(0.93, 0.36).normalize();

/** Torn cloud on the wind, below the decks and past them. Each turns to face the eye about its upright, and thins away before it can touch it. */
export function createWisps(count = 26) {
  const pics = SEA_MAN.cards.filter(c => !c.at);
  let s = 77;
  const r = () => ((s = Math.imul(s ^ (s >>> 13), 1274126177) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const cards = Array.from({ length: count }, (_, k) => {
    const x = (r() - 0.5) * WISP_SPAN, z = (r() - 0.5) * WISP_SPAN, low = r() ** 1.7, y = -36 + low * 34, size = 0.55 + r() * 1.1, speed = 1.6 + r() * 1.5;
    const flip = r() < 0.5 ? -1 : 1, half = pics[k % pics.length].half;
const dense = 0.55 + 0.45 * r();
    return { uv: pics[k % pics.length].uv, corner: () => [x, y, z], extra: (a, b) => [a * half[0] * size * flip, b * half[1] * size, speed, dense] };
  });
  const span = v => mod(v.add(WISP_SPAN / 2), WISP_SPAN).sub(WISP_SPAN / 2);
  const mat = cardMaterial('bellows-wisps', {
    place: () => Fn(() => {
      const a = attribute('aCard', 'vec4');
      const gone = uBwTime.mul(a.z);
      const c = vec3(span(positionLocal.x.add(gone.mul(WIND.x))), positionLocal.y, span(positionLocal.z.add(gone.mul(WIND.y))).add(SEEN_FROM[2])).toVar();
      const to = c.sub(cameraPosition).toVar();
      const right = normalize(cross(vec3(0.0, 1.0, 0.0), normalize(to.mul(vec3(1.0, 0.0, 1.0)).add(vec3(1e-4, 0.0, 0.0)))));
      const up = normalize(cross(normalize(to), right));
      return c.add(right.mul(a.x)).add(up.mul(a.y));
    })(),
    fade: () => {
      const a = attribute('aCard', 'vec4');
      const c = vec2(span(positionLocal.x.add(uBwTime.mul(a.z).mul(WIND.x))), span(positionLocal.z.add(uBwTime.mul(a.z).mul(WIND.y))));
      const edge = smoothstep(0.0, 60.0, float(WISP_SPAN / 2).sub(max(c.x.abs(), c.y.abs())));
      const eye = length(vec3(c.x, positionLocal.y, c.y.add(SEEN_FROM[2])).sub(cameraPosition));
      return varying(edge.mul(smoothstep(24.0, 62.0, eye)).mul(a.w).mul(0.8), 'vWispA');
    }
  });
  const mesh = new THREE.Mesh(cardGeometry(cards), mat);
  mesh.name = 'bellows-wisps';
  mesh.frustumCulled = false;
  mesh.renderOrder = SKY_RENDER_ORDER + 2;
  Object.assign(mesh.userData, { phys: 'ambient', noWeather: true, noMerge: true, noBake: true });
  return mesh;
}

/* ---------------------------------------------------------------- the air in front of everything else */

/**
 * Bellows' air in place of three's fog. Clear: a kilometre takes a tenth of a thing's contrast. `scene.fog.near/.far` still count, because
 * the voyage closes them into a white-out on the way down. `sink`: this body goes down into the cloud, and is lost in it.
 */
function airNode(builder, sink) {
  const fogObj = builder.scene.fog;
  const near = reference('near', 'float', fogObj).setGroup(renderGroup), far = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar(), d = length(V).toVar();
    if (sink) {
      If(positionWorld.y.lessThan(-6.0), () => {
        const P = positionWorld;
        const curl = weatherNoise(vec2(P.x.add(P.y.mul(0.8)), P.z.sub(P.y.mul(0.6))).mul(0.22).add(uBwTime.mul(0.05))).sub(0.5).mul(9.0);
        const under = smoothstep(9.0, -1.5, P.y.sub(seaTop(P)).add(curl));
        rgb.assign(mix(rgb, outputTransform(light(texture(picture('near'), nearUv(P)).level(2).rgb, 1.6)), under));
      });
    }
    const shut = smoothstep(420.0, 60.0, far);
    const f = max(float(1.0).sub(exp(d.div(-HAZE.metres))), shut.mul(smoothstep(near, far, d))).toVar();
    If(f.greaterThan(0.003), () => { rgb.assign(mix(rgb, outputTransform(mix(bwAir(V), vec3(0.74, 0.79, 0.86), shut)), f)); });
    return vec4(rgb, output.a);
  })();
}

/** Put the air in front of a material. Stacks with any other patch. */
export function applyBwAir(mat, { sink = false } = {}) {
  if (!mat || mat.userData.bwAir || mat.fog === false || (mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial)) return;
  mat.userData.bwAir = true;
  addPatch(mat, { key: `bw-air:${sink ? 1 : 0}`, share: '', fog: builder => airNode(builder, sink) });
}

/* ---------------------------------------------------------------- the light */

/** The sun, and a little fill for what the environment map cannot reach (it is made from the middle of the works, in the open). */
export function createBwLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#fff1dc'), 3.6);
  key.position.copy(SUN_DIR).multiplyScalar(160);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    const s = 60;
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 420 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.00008;   // 3 cm over the camera's 410 m: more, and what stands on a deck floats off its shadow
    key.shadow.normalBias = 0.035;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#9db4d6'), new THREE.Color('#d3d9e2'), 0.7);
  return { key, hemi };
}

const _dir = new THREE.Vector3();
const _snap = new THREE.Vector3();

/**
 * The sun's shadow box follows the player in whole texels, so nothing swims, and
 * reports whether it moved (so the shadow is only re-drawn then).
 */
export function followBwShadow(key, focus, step = 0) {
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

/** The sky and the cloud, seen from the middle of the works, as an environment map. `sea` is what `createCloudSea` made. Needs a renderer. */
export function createBwEnvironment(renderer, sea) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const scene = new THREE.Scene();
  const dome = createBwSkyDome(700, { sun: false });
  dome.position.set(...SEEN_FROM);
  scene.add(dome, ...[sea.far, sea.near, sea.heads].map(m => { const c = new THREE.Mesh(m.geometry, m.material); c.frustumCulled = false; c.renderOrder = m.renderOrder; return c; }));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.01, 0.5, 1000, { position: new THREE.Vector3(...SEEN_FROM) });
  pmrem.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  return rt;
}
