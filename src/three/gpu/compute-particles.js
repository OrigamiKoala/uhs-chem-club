/**
 * gpu/compute-particles.js — WebGPU compute-driven particle systems with CPU reference steppers.
 *
 * Used behind the desktop WebGPU tier gate (`useComputeParticles(renderer)` =
 * `tierAtLeast('T4') && isWebGPUTier(renderer)`). WebGL 2, Chromebooks, low-RAM/weak-iGPU laptops
 * and phones keep each world's lightweight CPU `PointSprites` fallback unchanged.
 *
 * Four reusable behaviours:
 *   1. `createComputeAirField` — eye-wrapped atmospheric dust, ash, salt, diamond dust, spindrift.
 *      Driven by wind, gust waves, curl-like swirl, gravity/settling, and radial parting around the player.
 *   2. `createComputePlumes` — buoyant steam, smoke, lava fume and sea smoke.
 *      Driven by thermal updraft, wind drag, turbulent spread, age growth and world-tuned shading.
 *   3. `createComputeVortex` — dust / salt / ash devils (spiral vortex updrafts leaning downwind).
 *   4. `createComputeBallistic` — forge embers and geyser water spray with gravity/buoyancy,
 *      wind drift, and floor bounce/settle.
 *
 * RENDERING & TRAA:
 *   Each system draws as one instanced camera-facing quad (`InstancedBufferGeometry` with 2 vertex
 *   buffers: `position` and `uv`, well under WebGPU's 8-buffer limit), reading particle state from
 *   storage buffers (`instancedArray`) via `instanceIndex`. Every material is `transparent: true`,
 *   `depthWrite: false`, so `gpu/post.js`'s `unlessBlended` preserves the solid surface's normal
 *   and velocity targets behind particles under TRAA + GTAO.
 *
 * HEADLESS VERIFICATION:
 *   Each mesh attaches `userData.computeNodes = [computeNode]` so `verify-shaders.mjs` compiles
 *   both the compute WGSL and the render WGSL. Each system also exports a pure-JS CPU reference
 *   stepper (`step*CPU`) that mirrors the GPU compute math for 300-frame bounds/settling checks.
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import {
  Fn, If, instancedArray, instanceIndex, uniform, varying, texture,
  float, vec2, vec3, vec4, int,
  sin, cos, sqrt, pow, exp, clamp, smoothstep, mix, max, min, length, dot, floor, fract, normalize,
  uv, screenSize, modelViewMatrix, cameraViewMatrix, cameraProjectionMatrix
} from 'three/tsl';
import { tierAtLeast } from '../tier.js';
import { isWebGPUTier } from './renderer.js';
import { pointCoord } from './points.js';

/** Sanitize a particle system name into a valid WGSL identifier (alphanumeric + underscore, no leading digit). */
function wgslIdent(name) {
  const s = String(name || 'particles').replace(/[^A-Za-z0-9_]/g, '_');
  return /^[0-9]/.test(s) ? `_${s}` : s;
}

/** True on desktop WebGPU at T4, where scenery particles run as GPU compute shaders. */
export function useComputeParticles(renderer) {
  return Boolean(tierAtLeast('T4') && isWebGPUTier(renderer));
}

/** Build a 2-buffer (position + uv) instanced quad geometry for `count` particles. */
function makeQuadGeometry(count) {
  const corners = new THREE.PlaneGeometry(1, 1);
  const quad = new THREE.InstancedBufferGeometry();
  quad.setIndex(corners.index);
  quad.setAttribute('position', corners.getAttribute('position'));
  quad.setAttribute('uv', corners.getAttribute('uv'));
  quad.instanceCount = count;
  return quad;
}

/** Clip-space billboard position for world-space diameter `sizeWorld` (matches PointsMaterial sizeAttenuation). */
function billboardWorldClip(center, sizeWorld) {
  return Fn(() => {
    const mv = modelViewMatrix.mul(vec4(center, 1.0));
    const clip = cameraProjectionMatrix.mul(mv).toVar();
    const q = vec2(uv().x.sub(0.5), uv().y.sub(0.5));
    const aspect = screenSize.x.div(max(screenSize.y, 1.0));
    // Collapse particles behind the near plane so they never invert.
    const vis = mv.z.lessThan(-0.08).select(sizeWorld, float(0.0));
    clip.xy.addAssign(q.mul(vis).mul(vec2(float(1.0).div(aspect), 1.0)));
    return clip;
  })();
}

/** Clip-space billboard position for screen-pixel diameter `sizePx` (matches smokePuffMaterial). */
function billboardPixelClip(center, sizePx) {
  return Fn(() => {
    const mv = modelViewMatrix.mul(vec4(center, 1.0));
    const clip = cameraProjectionMatrix.mul(mv).toVar();
    const q = vec2(uv().x.sub(0.5), uv().y.sub(0.5));
    const vis = mv.z.lessThan(-0.08).select(sizePx, float(0.0));
    clip.xy.addAssign(q.mul(vis).mul(vec2(2.0).div(max(screenSize, vec2(1.0)))).mul(clip.w));
    return clip;
  })();
}

function tagAmbientMesh(mesh, name, computeNodes) {
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  mesh.userData.phys = 'ambient';
  mesh.userData.noMerge = true;
  mesh.userData.noWeather = true;
  mesh.userData.computeNodes = computeNodes;
  return mesh;
}

function dispatchCompute(renderer, node) {
  if (renderer && renderer._initialized && typeof renderer.compute === 'function') {
    renderer.compute(node);
  }
}

/* ============================================================================
 * 1. AIR FIELD (dust, salt motes, falling ash, diamond dust, spindrift, sulphur)
 * ============================================================================ */

/**
 * Pure-JS reference step matching `createComputeAirField`'s GPU compute kernel.
 * Used by headless checks to verify bounds, wind drift, settling, and player parting.
 */
export function stepAirFieldCPU(state, params) {
  const { pos, vel, count } = state;
  const {
    dt, time, camX, camY, camZ, groundY,
    boxX, boxY, boxZ,
    windX, windZ, windSpeed,
    swirl = 0.25, fallSpeed = 0.0, yMode = 'eye', yOffset = 1.55,
    wakeRadius = 2.0, wakeStrength = 2.4
  } = params;
  const gust = 1.0 + 0.35 * Math.sin(time * 0.45) * Math.cos(time * 0.23);
  const halfX = boxX * 0.5;
  const halfZ = boxZ * 0.5;
  const baseY = yMode === 'ground' ? groundY + yOffset : camY - yOffset;

  for (let i = 0; i < count; i++) {
    const i4 = i * 4;
    let px = pos[i4], py = pos[i4 + 1], pz = pos[i4 + 2], phase = pos[i4 + 3];
    let vx = vel[i4], vy = vel[i4 + 1], vz = vel[i4 + 2], fallMul = vel[i4 + 3];

    const ph = phase + time * 0.45;
    const tx = windX * windSpeed * gust + Math.sin(ph + py * 0.35) * swirl;
    const ty = -fallSpeed * fallMul + Math.sin(ph * 1.3 + px * 0.12) * swirl * 0.35;
    const tz = windZ * windSpeed * gust + Math.cos(ph * 0.9 + pz * 0.2) * swirl;

    // Smoothly relax velocity toward local air velocity
    const damp = Math.min(1, dt * 3.0);
    vx += (tx - vx) * damp;
    vy += (ty - vy) * damp;
    vz += (tz - vz) * damp;

    // Player wake: part particles radially away from the player's body
    const dx = px - camX;
    const dy = (baseY + py) - (camY - 0.35);
    const dz = pz - camZ;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < wakeRadius && dist > 0.001) {
      const push = (1.0 - dist / wakeRadius) * wakeStrength * dt;
      vx += (dx / dist) * push;
      vy += ((dy / dist) * 0.4 + 0.25) * push;
      vz += (dz / dist) * push;
    }

    px += vx * dt;
    py += vy * dt;
    pz += vz * dt;

    // Wrap horizontally around camera
    let rx = px - camX;
    let rz = pz - camZ;
    rx = (((rx + halfX) % boxX) + boxX) % boxX - halfX;
    rz = (((rz + halfZ) % boxZ) + boxZ) % boxZ - halfZ;
    px = rx + camX;
    pz = rz + camZ;

    // Wrap vertically in [0, boxY)
    py = ((py % boxY) + boxY) % boxY;

    pos[i4] = px; pos[i4 + 1] = py; pos[i4 + 2] = pz;
    vel[i4] = vx; vel[i4 + 1] = vy; vel[i4 + 2] = vz;
  }
}

/** Density multiplier for ambient compute particle fields/vortices to keep MRT overdraw and power draw low. */
const AMBIENT_PARTICLE_SCALE = 0.6;
function scaleAmbientCount(count) {
  return Math.max(128, Math.round(count * AMBIENT_PARTICLE_SCALE));
}

/**
 * Create a GPU compute eye-wrapped atmospheric particle field.
 */
export function createComputeAirField({
  renderer,
  name = 'compute_air',
  count = 8000,
  box = { x: 60, y: 16, z: 60 },
  wind = { x: 1, z: 0 },
  windSpeed = 1.4,
  swirl = 0.25,
  fallSpeed = 0.0,
  fallRange = [0.6, 1.4],
  yBiasPow = 1.0,
  yMode = 'eye',       // 'eye' -> camY - yOffset + py; 'ground' -> groundY + yOffset + py
  yOffset = 1.55,
  wakeRadius = 2.0,
  wakeStrength = 2.4,
  color = 0xdcb88c,
  size = 0.04,
  opacity = 0.5,
  map = null,
  blending = THREE.NormalBlending,
  rng = Math.random
}) {
  count = scaleAmbientCount(count);
  const posArr = new Float32Array(count * 4);
  const velArr = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    posArr[i * 4 + 0] = (rng() - 0.5) * box.x;
    posArr[i * 4 + 1] = Math.pow(rng(), yBiasPow) * box.y;
    posArr[i * 4 + 2] = (rng() - 0.5) * box.z;
    posArr[i * 4 + 3] = rng() * 100.0;
    velArr[i * 4 + 0] = wind.x * windSpeed;
    velArr[i * 4 + 1] = -fallSpeed;
    velArr[i * 4 + 2] = wind.z * windSpeed;
    velArr[i * 4 + 3] = fallRange[0] + rng() * (fallRange[1] - fallRange[0]);
  }

  const id = wgslIdent(name);
  const posBuf = instancedArray(posArr, 'vec4').setName(`${id}_pos`);
  const velBuf = instancedArray(velArr, 'vec4').setName(`${id}_vel`);

  const uDt = uniform(0.016);
  const uTime = uniform(0.0);
  const uCam = uniform(new THREE.Vector3(0, 1.7, 0));
  const uGroundY = uniform(0.0);
  const uOpacity = uniform(opacity);
  const uColor = uniform(new THREE.Color(color));
  const uWind = uniform(new THREE.Vector2(wind.x, wind.z));

  const boxX = float(box.x), boxY = float(box.y), boxZ = float(box.z);
  const halfX = float(box.x * 0.5), halfZ = float(box.z * 0.5);
  const cWindSpeed = float(windSpeed), cSwirl = float(swirl), cFall = float(fallSpeed);
  const cWakeR = float(wakeRadius), cWakeS = float(wakeStrength), cYOff = float(yOffset);
  const isGround = yMode === 'ground';

  const computeNode = Fn(() => {
    const p = posBuf.element(instanceIndex).toVar();
    const v = velBuf.element(instanceIndex).toVar();

    const gust = float(1.0).add(sin(uTime.mul(0.45)).mul(cos(uTime.mul(0.23))).mul(0.35));
    const ph = p.w.add(uTime.mul(0.45));

    const targetV = vec3(
      uWind.x.mul(cWindSpeed).mul(gust).add(sin(ph.add(p.y.mul(0.35))).mul(cSwirl)),
      cFall.negate().mul(v.w).add(sin(ph.mul(1.3).add(p.x.mul(0.12))).mul(cSwirl).mul(0.35)),
      uWind.y.mul(cWindSpeed).mul(gust).add(cos(ph.mul(0.9).add(p.z.mul(0.2))).mul(cSwirl))
    );

    const damp = min(float(1.0), uDt.mul(3.0));
    const nextV = mix(v.xyz, targetV, damp).toVar();

    const baseY = isGround ? uGroundY.add(cYOff) : uCam.y.sub(cYOff);
    const worldY = baseY.add(p.y);
    const dVec = vec3(p.x.sub(uCam.x), worldY.sub(uCam.y.sub(0.35)), p.z.sub(uCam.z));
    const dist = length(dVec);

    If(dist.lessThan(cWakeR).and(dist.greaterThan(0.001)), () => {
      const dir = dVec.div(dist);
      const push = float(1.0).sub(dist.div(cWakeR)).mul(cWakeS).mul(uDt);
      nextV.addAssign(vec3(dir.x.mul(push), dir.y.mul(0.4).add(0.25).mul(push), dir.z.mul(push)));
    });

    const nx = p.x.add(nextV.x.mul(uDt));
    const ny = p.y.add(nextV.y.mul(uDt));
    const nz = p.z.add(nextV.z.mul(uDt));

    const rx = nx.sub(uCam.x).add(halfX);
    const rz = nz.sub(uCam.z).add(halfZ);
    const wx = rx.sub(floor(rx.div(boxX)).mul(boxX)).sub(halfX).add(uCam.x);
    const wz = rz.sub(floor(rz.div(boxZ)).mul(boxZ)).sub(halfZ).add(uCam.z);
    const wy = ny.sub(floor(ny.div(boxY)).mul(boxY));

    posBuf.element(instanceIndex).assign(vec4(wx, wy, wz, p.w));
    velBuf.element(instanceIndex).assign(vec4(nextV, v.w));
  })().compute(count).setName(`${id}_compute`);

  const mat = new NodeMaterial();
  Object.assign(mat, {
    name: `${name}-mat`,
    transparent: true,
    depthWrite: false,
    fog: false,
    lights: false,
    blending
  });

  const pNode = posBuf.element(instanceIndex);
  const baseYNode = isGround ? uGroundY.add(cYOff) : uCam.y.sub(cYOff);
  const worldPos = vec3(pNode.x, baseYNode.add(pNode.y), pNode.z);
  // Slight size variation per grain from phase
  const sizeNode = float(size).mul(float(0.75).add(fract(pNode.w.mul(0.137)).mul(0.5)));
  mat.vertexNode = billboardWorldClip(worldPos, sizeNode);

  const texNode = map ? texture(map) : null;
  mat.fragmentNode = Fn(() => {
    const pc = pointCoord();
    const mask = texNode
      ? texNode.sample(pc).a
      : smoothstep(0.5, 0.08, length(pc.sub(0.5)));
    return vec4(uColor, mask.mul(uOpacity));
  })();

  const geo = makeQuadGeometry(count);
  const mesh = tagAmbientMesh(new THREE.Mesh(geo, mat), name, [computeNode]);

  return {
    mesh,
    computeNode,
    uOpacity,
    update(dt, time, camPos, groundY = 0) {
      if (!camPos) return;
      uDt.value = Math.min(Math.max(dt, 0.001), 0.05);
      uTime.value = time;
      uCam.value.copy(camPos);
      uGroundY.value = groundY;
      dispatchCompute(renderer, computeNode);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      posBuf.value?.dispose?.();
      velBuf.value?.dispose?.();
      computeNode.dispose?.();
    }
  };
}

/* ============================================================================
 * 2. BUOYANT PLUMES (steam, smoke, lava fume, sea smoke)
 * ============================================================================ */

/**
 * Pure-JS reference step matching `createComputePlumes`'s GPU compute kernel.
 */
export function stepPlumesCPU(state, params) {
  const { pos, vel, origin, meta, count } = state;
  const { dt, time, windX, windZ, windSpeed = 3.2, turb = 0.6, camX = 0, camY = -999, camZ = 0 } = params;
  const gust = 1.0 + 0.25 * Math.sin(time * 0.35);

  for (let i = 0; i < count; i++) {
    const i4 = i * 4;
    let px = pos[i4], py = pos[i4 + 1], pz = pos[i4 + 2], age = pos[i4 + 3];
    let vx = vel[i4], vy = vel[i4 + 1], vz = vel[i4 + 2], seed = vel[i4 + 3];
    const ox = origin[i4], oy = origin[i4 + 1], oz = origin[i4 + 2], life = origin[i4 + 3];
    const riseSpeed = meta[i4 + 1], spread = meta[i4 + 2];

    age += dt / Math.max(life, 0.5);
    if (age >= 1.0) {
      age = age - Math.floor(age);
      const ang = seed * 6.283185 + time * 1.7;
      const rad = (0.15 + ((seed * 7.13) % 1) * 0.35) * spread;
      px = ox + Math.cos(ang) * rad;
      py = oy;
      pz = oz + Math.sin(ang) * rad;
      vx = Math.cos(ang) * 0.35 * spread;
      vy = riseSpeed * (0.85 + ((seed * 3.71) % 1) * 0.3);
      vz = Math.sin(ang) * 0.35 * spread;
    } else {
      const ph = seed * 62.83 + time * 0.8 + age * 4.0;
      const buoy = riseSpeed * Math.pow(1.0 - age, 1.15);
      const drag = Math.min(1, dt * 1.4);
      const tx = windX * windSpeed * gust * (0.35 + age * 1.35) + Math.cos(ph) * turb * (0.4 + age * spread);
      const ty = buoy + Math.sin(ph * 1.3) * turb * 0.25;
      const tz = windZ * windSpeed * gust * (0.35 + age * 1.35) + Math.sin(ph) * turb * (0.4 + age * spread);
      vx += (tx - vx) * drag;
      vy += (ty - vy) * drag;
      vz += (tz - vz) * drag;

      // Subtle parting if player stands in low mist/steam
      const dx = px - camX, dy = py - camY, dz = pz - camZ;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 2.2 && dist > 0.01) {
        const push = (1.0 - dist / 2.2) * 1.8 * dt;
        vx += (dx / dist) * push;
        vz += (dz / dist) * push;
      }

      px += vx * dt;
      py += vy * dt;
      pz += vz * dt;
    }

    pos[i4] = px; pos[i4 + 1] = py; pos[i4 + 2] = pz; pos[i4 + 3] = age;
    vel[i4] = vx; vel[i4 + 1] = vy; vel[i4 + 2] = vz;
  }
}

/**
 * Create a GPU compute buoyant plume system (handles multiple vents + sea smoke in ONE draw).
 *
 * `emitters` is an array of per-particle descriptors:
 *   { ox, oy, oz, life, size, riseSpeed, spread, alpha, tint?, isGeyser? }
 */
export function createComputePlumes({
  renderer,
  name = 'compute_plumes',
  emitters,
  wind = { x: 1, z: 0 },
  windSpeed = 3.2,
  turb = 0.6,
  puffTexture,
  grow = [0.25, 1.9],
  hazeColor = '#ddd4c3',
  litColor = '#fbf6ee',
  shadeColor = '#b9b6ae',
  glowColor = null,
  sunDir = null,
  hazeDist = 650.0,
  ageDim = 0.35,
  rng = Math.random
}) {
  const count = emitters.length;
  const posArr = new Float32Array(count * 4);
  const velArr = new Float32Array(count * 4);
  const originArr = new Float32Array(count * 4);
  const metaArr = new Float32Array(count * 4);   // x: baseSize, y: riseSpeed, z: spread, w: alpha
  const extraArr = new Float32Array(count * 4);  // x: tint, y: isGeyser, z: lean, w: 0

  for (let i = 0; i < count; i++) {
    const e = emitters[i];
    const seed = rng();
    const age = rng();
    const life = e.life ?? 14;
    const rise = e.riseSpeed ?? 2.2;
    const spread = e.spread ?? 1.0;
    const lean = e.lean ?? 1.0;

    // Pre-seed along the plume so frame 0 already looks full (no pop-in at world load)
    const up = (1 - Math.pow(1 - age, 1.7)) * rise * life * 0.55;
    const drift = age * age * windSpeed * life * 0.45 * lean;
    const ang = seed * 6.283185 + age * 2.5;
    const rad = (0.3 + age * 2.5) * spread;

    posArr[i * 4 + 0] = e.ox + wind.x * drift + Math.cos(ang) * rad;
    posArr[i * 4 + 1] = e.oy + up;
    posArr[i * 4 + 2] = e.oz + wind.z * drift + Math.sin(ang) * rad;
    posArr[i * 4 + 3] = age;

    velArr[i * 4 + 0] = wind.x * windSpeed * (0.35 + age) * lean;
    velArr[i * 4 + 1] = rise * Math.pow(1 - age, 1.15);
    velArr[i * 4 + 2] = wind.z * windSpeed * (0.35 + age) * lean;
    velArr[i * 4 + 3] = seed;

    originArr[i * 4 + 0] = e.ox;
    originArr[i * 4 + 1] = e.oy;
    originArr[i * 4 + 2] = e.oz;
    originArr[i * 4 + 3] = life;

    metaArr[i * 4 + 0] = e.size ?? 5.0;
    metaArr[i * 4 + 1] = rise;
    metaArr[i * 4 + 2] = spread;
    metaArr[i * 4 + 3] = e.alpha ?? 0.32;

    extraArr[i * 4 + 0] = e.tint ?? 0.0;
    extraArr[i * 4 + 1] = e.isGeyser ? 1.0 : 0.0;
    extraArr[i * 4 + 2] = lean;
    extraArr[i * 4 + 3] = 0.0;
  }

  const id = wgslIdent(name);
  const posBuf = instancedArray(posArr, 'vec4').setName(`${id}_pos`);
  const velBuf = instancedArray(velArr, 'vec4').setName(`${id}_vel`);
  const originBuf = instancedArray(originArr, 'vec4').setName(`${id}_origin`);
  const metaBuf = instancedArray(metaArr, 'vec4').setName(`${id}_meta`);
  const extraBuf = instancedArray(extraArr, 'vec4').setName(`${id}_extra`);

  const uDt = uniform(0.016);
  const uTime = uniform(0.0);
  const uCam = uniform(new THREE.Vector3(0, -999, 0));
  const uViewH = uniform(900.0);
  const uGeyserAlpha = uniform(0.35);
  const uWind = uniform(new THREE.Vector2(wind.x, wind.z));
  const uHaze = uniform(new THREE.Color(hazeColor));
  const uLit = uniform(new THREE.Color(litColor));
  const uShade = uniform(new THREE.Color(shadeColor));
  const uGlow = glowColor ? uniform(new THREE.Color(glowColor)) : null;
  const uSun = sunDir ? uniform(sunDir.clone ? sunDir.clone() : new THREE.Vector3(sunDir.x, sunDir.y, sunDir.z)) : null;

  const cWindSpeed = float(windSpeed);
  const cTurb = float(turb);

  const computeNode = Fn(() => {
    const p = posBuf.element(instanceIndex).toVar();
    const v = velBuf.element(instanceIndex).toVar();
    const o = originBuf.element(instanceIndex);
    const m = metaBuf.element(instanceIndex);
    const ex = extraBuf.element(instanceIndex);

    const life = max(o.w, 0.5);
    const nextAge = p.w.add(uDt.div(life)).toVar();
    const seed = v.w;
    const riseSpeed = m.y;
    const spread = m.z;
    const lean = ex.z;

    const gust = float(1.0).add(sin(uTime.mul(0.35)).mul(0.25));

    If(nextAge.greaterThanEqual(1.0), () => {
      const a0 = fract(nextAge);
      const ang = seed.mul(6.283185).add(uTime.mul(1.7));
      const rad = float(0.15).add(fract(seed.mul(7.13)).mul(0.35)).mul(spread);
      p.assign(vec4(o.x.add(cos(ang).mul(rad)), o.y, o.z.add(sin(ang).mul(rad)), a0));
      v.assign(vec4(
        cos(ang).mul(0.35).mul(spread),
        riseSpeed.mul(float(0.85).add(fract(seed.mul(3.71)).mul(0.3))),
        sin(ang).mul(0.35).mul(spread),
        seed
      ));
    }).Else(() => {
      const age = nextAge;
      const ph = seed.mul(62.83).add(uTime.mul(0.8)).add(age.mul(4.0));
      const buoy = riseSpeed.mul(pow(max(float(1.0).sub(age), 0.001), 1.15));
      const drag = min(float(1.0), uDt.mul(1.4));
      const wMul = cWindSpeed.mul(gust).mul(float(0.35).add(age.mul(1.35))).mul(lean);
      const tSpread = float(0.4).add(age.mul(spread));
      const targetV = vec3(
        uWind.x.mul(wMul).add(cos(ph).mul(cTurb).mul(tSpread)),
        buoy.add(sin(ph.mul(1.3)).mul(cTurb).mul(0.25)),
        uWind.y.mul(wMul).add(sin(ph).mul(cTurb).mul(tSpread))
      );
      const nv = mix(v.xyz, targetV, drag).toVar();

      // Subtle parting when player walks through low mist/steam
      const dVec = p.xyz.sub(uCam);
      const dist = length(dVec);
      If(dist.lessThan(2.2).and(dist.greaterThan(0.01)), () => {
        const push = float(1.0).sub(dist.div(2.2)).mul(1.8).mul(uDt);
        nv.x.addAssign(dVec.x.div(dist).mul(push));
        nv.z.addAssign(dVec.z.div(dist).mul(push));
      });

      p.assign(vec4(p.xyz.add(nv.mul(uDt)), age));
      v.assign(vec4(nv, seed));
    });

    posBuf.element(instanceIndex).assign(p);
    velBuf.element(instanceIndex).assign(v);
  })().compute(count).setName(`${id}_compute`);

  const mat = new NodeMaterial();
  Object.assign(mat, {
    name: `${name}-mat`,
    transparent: true,
    depthWrite: false,
    fog: false,
    lights: false
  });

  const pNode = posBuf.element(instanceIndex);
  const mNode = metaBuf.element(instanceIndex);
  const exNode = extraBuf.element(instanceIndex);
  const center = pNode.xyz;
  const age = pNode.w;
  const mvz = modelViewMatrix.mul(vec4(center, 1.0)).z.negate();
  const sizePx = mNode.x.mul(age.mul(grow[1]).add(grow[0]))
    .mul(cameraProjectionMatrix.element(1).element(1)).mul(uViewH).mul(0.5).div(max(mvz, 1.0));

  mat.vertexNode = billboardPixelClip(center, sizePx);

  const vAge = varying(age, 'vAge');
  const vDist = varying(mvz, 'vDist');
  const vAlpha = varying(mix(mNode.w, uGeyserAlpha, exNode.y), 'vAlpha');
  const vTint = varying(exNode.x, 'vTint');
  const sunScr = uSun ? varying(normalize(cameraViewMatrix.mul(vec4(uSun, 0.0)).xyz.xy.add(vec2(1e-4))), 'vSunScr') : null;
  const puffTexNode = texture(puffTexture);

  mat.fragmentNode = Fn(() => {
    const pc = pointCoord().toVar();
    const a = puffTexNode.sample(pc).a;
    const lit = sunScr
      ? clamp(dot(vec2(pc.x.sub(0.5), float(0.5).sub(pc.y)), sunScr).mul(1.3).add(0.5), 0.0, 1.0)
      : clamp(float(0.55).add(float(0.5).sub(pc.x).mul(0.6)).add(float(0.5).sub(pc.y).mul(0.5)), 0.0, 1.0);
    const litScale = ageDim > 0 ? lit.mul(float(1.0).sub(vAge.mul(ageDim))) : lit;
    const c = mix(uShade, uLit, litScale).toVar();
    if (uGlow) {
      const offY = float(0.5).sub(pc.y);
      c.assign(mix(c, uGlow, vTint.mul(smoothstep(0.15, -0.45, offY)).mul(float(1.0).sub(vAge.mul(0.6)))));
    }
    c.assign(mix(c, uHaze, float(1.0).sub(exp(vDist.negate().div(hazeDist)))));
    const alpha = a.mul(smoothstep(0.0, 0.06, vAge)).mul(pow(max(float(1.0).sub(vAge), 0.0), 1.55)).mul(vAlpha);
    return vec4(c, alpha);
  })();

  const geo = makeQuadGeometry(count);
  const mesh = tagAmbientMesh(new THREE.Mesh(geo, mat), name, [computeNode]);
  mesh.renderOrder = 3;

  return {
    mesh,
    computeNode,
    uViewH,
    uGeyserAlpha,
    setViewportHeight(h) { if (h > 0) uViewH.value = h; },
    update(dt, time, camPos) {
      uDt.value = Math.min(Math.max(dt, 0.001), 0.05);
      uTime.value = time;
      if (camPos) uCam.value.copy(camPos);
      dispatchCompute(renderer, computeNode);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      posBuf.value?.dispose?.();
      velBuf.value?.dispose?.();
      originBuf.value?.dispose?.();
      metaBuf.value?.dispose?.();
      extraBuf.value?.dispose?.();
      computeNode.dispose?.();
    }
  };
}

/* ============================================================================
 * 3. VORTEX FUNNELS (dust devils, salt devils, ash devils)
 * ============================================================================ */

/**
 * Pure-JS reference step matching `createComputeVortex`'s GPU compute kernel.
 */
export function stepVortexCPU(state, params) {
  const { pos, seed, count } = state;
  const { dt, time, cx, gy, cz, height, spin, windX, windZ, flare = 9.0, lean = 8.0 } = params;

  for (let i = 0; i < count; i++) {
    const i4 = i * 4;
    let t = pos[i4 + 3];
    const b = seed[i4 + 1], c = seed[i4 + 2], speed = seed[i4 + 3];

    // Rise through the funnel and recycle at the base
    t = (t + dt * speed) % 1.0;
    const hh = Math.pow(t, 1.3) * height;
    const tn = hh / Math.max(height, 1.0);
    const rad = 0.8 + tn * tn * flare + (c - 0.5) * 1.4 * (0.35 + tn) + Math.sin(time * 2.1 + b * 25.0) * 0.35 * tn;
    const ang = b * 6.283185 + time * spin * (1.7 - tn * 0.9) + t * 5.0;
    const l = tn * tn * lean;

    pos[i4 + 0] = cx + Math.cos(ang) * rad + windX * l;
    pos[i4 + 1] = gy + hh;
    pos[i4 + 2] = cz + Math.sin(ang) * rad + windZ * l;
    pos[i4 + 3] = t;
  }
}

/**
 * Create one GPU compute dust/salt/ash devil funnel.
 */
export function createComputeVortex({
  renderer,
  name = 'compute_vortex',
  count = 1400,
  wind = { x: 1, z: 0 },
  flare = 9.0,
  lean = 8.0,
  color = 0xc9a176,
  size = 2.4,
  map = null,
  rng = Math.random
}) {
  count = scaleAmbientCount(count);
  const posArr = new Float32Array(count * 4);
  const seedArr = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const a = rng(), b = rng(), c = rng();
    posArr[i * 4 + 3] = a;
    seedArr[i * 4 + 0] = a;
    seedArr[i * 4 + 1] = b;
    seedArr[i * 4 + 2] = c;
    seedArr[i * 4 + 3] = 0.08 + rng() * 0.12;
  }

  const id = wgslIdent(name);
  const posBuf = instancedArray(posArr, 'vec4').setName(`${id}_pos`);
  const seedBuf = instancedArray(seedArr, 'vec4').setName(`${id}_seed`);

  const uDt = uniform(0.016);
  const uTime = uniform(0.0);
  const uCenter = uniform(new THREE.Vector3(0, 0, 0)); // x, gy, z
  const uParams = uniform(new THREE.Vector3(30, 1.5, 0)); // height, spin, opacity
  const uWind = uniform(new THREE.Vector2(wind.x, wind.z));
  const uColor = uniform(new THREE.Color(color));
  const cFlare = float(flare), cLean = float(lean);

  const computeNode = Fn(() => {
    const p = posBuf.element(instanceIndex).toVar();
    const s = seedBuf.element(instanceIndex);

    const t = fract(p.w.add(uDt.mul(s.w)));
    const height = max(uParams.x, 1.0);
    const spin = uParams.y;
    const hh = pow(t, 1.3).mul(height);
    const tn = hh.div(height);
    const rad = float(0.8)
      .add(tn.mul(tn).mul(cFlare))
      .add(s.z.sub(0.5).mul(1.4).mul(float(0.35).add(tn)))
      .add(sin(uTime.mul(2.1).add(s.y.mul(25.0))).mul(0.35).mul(tn));
    const ang = s.y.mul(6.283185).add(uTime.mul(spin).mul(float(1.7).sub(tn.mul(0.9)))).add(t.mul(5.0));
    const l = tn.mul(tn).mul(cLean);

    posBuf.element(instanceIndex).assign(vec4(
      uCenter.x.add(cos(ang).mul(rad)).add(uWind.x.mul(l)),
      uCenter.y.add(hh),
      uCenter.z.add(sin(ang).mul(rad)).add(uWind.y.mul(l)),
      t
    ));
  })().compute(count).setName(`${id}_compute`);

  const mat = new NodeMaterial();
  Object.assign(mat, {
    name: `${name}-mat`,
    transparent: true,
    depthWrite: false,
    fog: false,
    lights: false
  });

  const pNode = posBuf.element(instanceIndex);
  mat.vertexNode = billboardWorldClip(pNode.xyz, float(size));
  const vT = varying(pNode.w, 'vT');
  const texNode = map ? texture(map) : null;

  mat.fragmentNode = Fn(() => {
    const pc = pointCoord();
    const mask = texNode ? texNode.sample(pc).a : smoothstep(0.5, 0.08, length(pc.sub(0.5)));
    const fade = smoothstep(0.0, 0.12, vT).mul(smoothstep(1.0, 0.72, vT));
    return vec4(uColor, mask.mul(uParams.z).mul(fade));
  })();

  const geo = makeQuadGeometry(count);
  const mesh = tagAmbientMesh(new THREE.Mesh(geo, mat), name, [computeNode]);

  return {
    mesh,
    computeNode,
    update(dt, time, { x, gy, z, height, spin, opacity }) {
      uDt.value = Math.min(Math.max(dt, 0.001), 0.05);
      uTime.value = time;
      uCenter.value.set(x, gy, z);
      uParams.value.set(height, spin, opacity);
      dispatchCompute(renderer, computeNode);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      posBuf.value?.dispose?.();
      seedBuf.value?.dispose?.();
      computeNode.dispose?.();
    }
  };
}

/* ============================================================================
 * 4. BALLISTIC / BUOYANT SPARKS & SPRAY (forge embers, geyser water)
 * ============================================================================ */

/**
 * Pure-JS reference step matching `createComputeBallistic`'s GPU compute kernel.
 */
export function stepBallisticCPU(state, params) {
  const { pos, vel, seed, count } = state;
  const {
    dt, time, originX, originY, originZ, floorY,
    windX, windZ, windAccel = 1.6,
    gravity = -9.8, turb = 0.4,
    spreadXZ = 0.5, speedMin = 8, speedMax = 16, lateralMax = 1.1,
    lifeMin = 1.2, lifeMax = 2.4,
    restitution = 0.28, active = 1.0
  } = params;

  for (let i = 0; i < count; i++) {
    const i4 = i * 4;
    let px = pos[i4], py = pos[i4 + 1], pz = pos[i4 + 2], age = pos[i4 + 3];
    let vx = vel[i4], vy = vel[i4 + 1], vz = vel[i4 + 2], life = vel[i4 + 3];
    const s0 = seed[i4], s1 = seed[i4 + 1], s2 = seed[i4 + 2];

    age += dt / Math.max(life, 0.25);
    if (age >= 1.0) {
      age = age - Math.floor(age);
      if (active > 0.01) {
        const ang = s0 * 6.283185 + time * 3.1;
        const rad = s1 * spreadXZ;
        px = originX + Math.cos(ang) * rad;
        py = originY + 0.05;
        pz = originZ + Math.sin(ang) * rad;
        const spd = (speedMin + s2 * (speedMax - speedMin)) * (0.45 + 0.55 * active);
        const lat = (0.2 + s1 * lateralMax);
        vx = Math.cos(ang) * lat;
        vy = spd;
        vz = Math.sin(ang) * lat;
      } else {
        px = originX; py = floorY - 50; pz = originZ;
        vx = 0; vy = 0; vz = 0;
      }
    } else if (py > floorY - 20) {
      const ph = s0 * 50.0 + time * 3.5;
      vx += (windX * windAccel + Math.sin(ph) * turb) * dt;
      vy += gravity * dt;
      vz += (windZ * windAccel + Math.cos(ph * 1.1) * turb) * dt;
      px += vx * dt;
      py += vy * dt;
      pz += vz * dt;
      if (py < floorY) {
        py = floorY;
        vy = Math.abs(vy) * restitution;
        vx *= 0.55;
        vz *= 0.55;
      }
    }

    pos[i4] = px; pos[i4 + 1] = py; pos[i4 + 2] = pz; pos[i4 + 3] = age;
    vel[i4] = vx; vel[i4 + 1] = vy; vel[i4 + 2] = vz;
  }
}

/**
 * Create a GPU compute ballistic/buoyant particle system (sparks/embers with thermal curl, or geyser spray with gravity & ground bounce).
 */
export function createComputeBallistic({
  renderer,
  name = 'compute_ballistic',
  count = 600,
  origin = { x: 0, y: 0, z: 0 },
  floorY = 0,
  wind = { x: 0, z: 0 },
  windAccel = 1.6,
  gravity = -9.8,
  turb = 0.4,
  spreadXZ = 0.5,
  speedRange = [8, 16],
  lateralMax = 1.1,
  lifeRange = [1.2, 2.4],
  restitution = 0.28,
  color = 0xf2efe8,
  size = 0.14,
  opacity = 0.8,
  map = null,
  blending = THREE.NormalBlending,
  startActive = true,
  rng = Math.random
}) {
  const posArr = new Float32Array(count * 4);
  const velArr = new Float32Array(count * 4);
  const seedArr = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const s0 = rng(), s1 = rng(), s2 = rng(), s3 = rng();
    const life = lifeRange[0] + s3 * (lifeRange[1] - lifeRange[0]);
    const age = rng();
    seedArr[i * 4 + 0] = s0;
    seedArr[i * 4 + 1] = s1;
    seedArr[i * 4 + 2] = s2;
    seedArr[i * 4 + 3] = s3;

    posArr[i * 4 + 0] = origin.x;
    posArr[i * 4 + 1] = startActive ? origin.y + 0.05 : floorY - 50;
    posArr[i * 4 + 2] = origin.z;
    posArr[i * 4 + 3] = age;

    velArr[i * 4 + 0] = 0;
    velArr[i * 4 + 1] = startActive ? speedRange[0] + s2 * (speedRange[1] - speedRange[0]) : 0;
    velArr[i * 4 + 2] = 0;
    velArr[i * 4 + 3] = life;
  }

  const id = wgslIdent(name);
  const posBuf = instancedArray(posArr, 'vec4').setName(`${id}_pos`);
  const velBuf = instancedArray(velArr, 'vec4').setName(`${id}_vel`);
  const seedBuf = instancedArray(seedArr, 'vec4').setName(`${id}_seed`);

  const uDt = uniform(0.016);
  const uTime = uniform(0.0);
  const uActive = uniform(startActive ? 1.0 : 0.0);
  const uOpacity = uniform(opacity);
  const uOrigin = uniform(new THREE.Vector3(origin.x, origin.y, origin.z));
  const uWind = uniform(new THREE.Vector2(wind.x, wind.z));
  const uColor = uniform(new THREE.Color(color));

  const cFloorY = float(floorY);
  const cWindAccel = float(windAccel);
  const cGravity = float(gravity);
  const cTurb = float(turb);
  const cSpreadXZ = float(spreadXZ);
  const cSpeedMin = float(speedRange[0]);
  const cSpeedSpan = float(speedRange[1] - speedRange[0]);
  const cLatMax = float(lateralMax);
  const cRest = float(restitution);

  const computeNode = Fn(() => {
    const p = posBuf.element(instanceIndex).toVar();
    const v = velBuf.element(instanceIndex).toVar();
    const s = seedBuf.element(instanceIndex);

    const life = max(v.w, 0.25);
    const nextAge = p.w.add(uDt.div(life)).toVar();

    If(nextAge.greaterThanEqual(1.0), () => {
      const a0 = fract(nextAge);
      If(uActive.greaterThan(0.01), () => {
        const ang = s.x.mul(6.283185).add(uTime.mul(3.1));
        const rad = s.y.mul(cSpreadXZ);
        const spd = cSpeedMin.add(s.z.mul(cSpeedSpan)).mul(float(0.45).add(uActive.mul(0.55)));
        const lat = float(0.2).add(s.y.mul(cLatMax));
        p.assign(vec4(uOrigin.x.add(cos(ang).mul(rad)), uOrigin.y.add(0.05), uOrigin.z.add(sin(ang).mul(rad)), a0));
        v.assign(vec4(cos(ang).mul(lat), spd, sin(ang).mul(lat), life));
      }).Else(() => {
        p.assign(vec4(uOrigin.x, cFloorY.sub(50.0), uOrigin.z, a0));
        v.assign(vec4(0.0, 0.0, 0.0, life));
      });
    }).Else(() => {
      If(p.y.greaterThan(cFloorY.sub(20.0)), () => {
        const ph = s.x.mul(50.0).add(uTime.mul(3.5));
        const nvx = v.x.add(uWind.x.mul(cWindAccel).add(sin(ph).mul(cTurb)).mul(uDt)).toVar();
        const nvy = v.y.add(cGravity.mul(uDt)).toVar();
        const nvz = v.z.add(uWind.y.mul(cWindAccel).add(cos(ph.mul(1.1)).mul(cTurb)).mul(uDt)).toVar();
        const npx = p.x.add(nvx.mul(uDt));
        const npy = p.y.add(nvy.mul(uDt)).toVar();
        const npz = p.z.add(nvz.mul(uDt));
        If(npy.lessThan(cFloorY), () => {
          npy.assign(cFloorY);
          nvy.assign(nvy.abs().mul(cRest));
          nvx.mulAssign(0.55);
          nvz.mulAssign(0.55);
        });
        p.assign(vec4(npx, npy, npz, nextAge));
        v.assign(vec4(nvx, nvy, nvz, life));
      }).Else(() => {
        p.w.assign(nextAge);
      });
    });

    posBuf.element(instanceIndex).assign(p);
    velBuf.element(instanceIndex).assign(v);
  })().compute(count).setName(`${id}_compute`);

  const mat = new NodeMaterial();
  Object.assign(mat, {
    name: `${name}-mat`,
    transparent: true,
    depthWrite: false,
    fog: false,
    lights: false,
    blending
  });

  const pNode = posBuf.element(instanceIndex);
  const alive = pNode.y.greaterThan(cFloorY.sub(10.0)).select(float(size), float(0.0));
  mat.vertexNode = billboardWorldClip(pNode.xyz, alive);
  const vAge = varying(pNode.w, 'vAge');
  const texNode = map ? texture(map) : null;

  mat.fragmentNode = Fn(() => {
    const pc = pointCoord();
    const mask = texNode ? texNode.sample(pc).a : smoothstep(0.5, 0.08, length(pc.sub(0.5)));
    const fade = smoothstep(0.0, 0.08, vAge).mul(smoothstep(1.0, 0.72, vAge));
    return vec4(uColor, mask.mul(uOpacity).mul(fade));
  })();

  const geo = makeQuadGeometry(count);
  const mesh = tagAmbientMesh(new THREE.Mesh(geo, mat), name, [computeNode]);
  mesh.renderOrder = 4;

  return {
    mesh,
    computeNode,
    uActive,
    uOpacity,
    update(dt, time, active = 1.0) {
      uDt.value = Math.min(Math.max(dt, 0.001), 0.05);
      uTime.value = time;
      uActive.value = active;
      dispatchCompute(renderer, computeNode);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      posBuf.value?.dispose?.();
      velBuf.value?.dispose?.();
      seedBuf.value?.dispose?.();
      computeNode.dispose?.();
    }
  };
}
