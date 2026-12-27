/**
 * quicklight/effects.js — The moving air over the refinery.
 *
 *  - STEAM off the cooling tower's fans and the boilers' relief stacks, and out of the lava's front, which is still warm under the rain;
 *    SMOKE off the power house's chimney: soft puffs on their own clocks, rising, swelling, leaning with the wind, lit on the side toward the break in the cloud.
 *  - FLAME at the flare's tip and at the neighbours' flare on the horizon: the gas a plant burns off. It is the refinery's one declared light that is not a
 *    lamp or lightning, and it casts none.
 *  - DRIZZLE left in the air after the shower: fine motes at the eye.
 *
 * All of it is one group tagged `ambient`, so the overlap check leaves it alone.
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { PointSprites } from '../gpu/points.js';
import { pointAttribute } from '../gpu/points.js';
import { smokePuffMaterial, puffColor } from '../gpu/air-fx.js';
import { useComputeParticles, createComputeAirField, createComputePlumes } from '../gpu/compute-particles.js';
import { Fn, float, vec2, vec3, vec4, attribute, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, normalize, abs, mix, varying, texture, uniform, clamp, pow, smoothstep, dot as tdot } from 'three/tsl';
import { weatherNoise, weatherFbm } from '../gpu/tsl-lib.js';
import { canvas2d } from '../materials/pbr-kit.js';
import { QUICKLIGHT_SUN } from './atmosphere.js';

/** The storm's wind, out of the south-west: everything leans north-east. */
export const QUICKLIGHT_WIND = Object.freeze((() => { const x = 0.8, z = -0.45; const n = Math.hypot(x, z); return { x: x / n, z: z / n }; })());

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function softDot(size = 64, falloff = 0.35) {
  const c = canvas2d(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient?.(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  if (g) {
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(falloff, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = '#fff';
  }
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * A flame, drawn on two crossed sheets that stand on the burner and turn to the eye: its body is noise carried up past an outline that narrows and leans with
 * the wind, white-yellow at the root and red where it tears off. One mesh for every flame.
 */
function flameSheets(flames, W) {
  const pos = [], uvs = [], org = [], idx = [];
  flames.forEach((f, i) => {
    const w = f.size, h = f.rise;
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(a * w, b * h, 0); uvs.push(a, b); org.push(f.x, f.y, f.z, i * 7.3 + 1); }
    const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute('org', new THREE.Float32BufferAttribute(org, 4)); geo.setIndex(idx);
  const uT = uniform(0), mat = Object.assign(new NodeMaterial(), { name: 'flame', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, lights: false });
  const o = attribute('org', 'vec4'), p = attribute('position', 'vec3'), q = varying(attribute('uv', 'vec2'), 'flUv'), seed = varying(o.w, 'flSeed'), rise = attribute('uv', 'vec2').y;
  // The sheet stands upright and turns about its burner to the eye; its top leans downwind.
  const to = cameraPosition.sub(o.xyz), side = normalize(vec3(to.z, 0, to.x.negate()));
  const world = o.xyz.add(side.mul(p.x)).add(vec3(0, 1, 0).mul(p.y)).add(vec3(W.x, 0, W.z).mul(rise.mul(rise).mul(p.y).mul(0.75)));
  mat.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(world, 1));
  const t = uT.add(seed), body = Fn(() => {
    // Three tongues in one body: each its own column of noise carried up, faster as it rises, thinning to torn licks.
    const u = q.x, v = q.y, up = v.mul(2.0).sub(t.mul(2.1)), bend = weatherNoise(vec2(v.mul(1.7).sub(t.mul(1.5)), seed)).sub(0.5).mul(v).mul(1.1), x = u.sub(bend).toVar();
    const n = weatherFbm(vec2(x.mul(2.1).add(seed), up)).toVar(), m = weatherFbm(vec2(x.mul(5.5).add(seed.mul(3)), up.mul(2.3).sub(t.mul(1.6)))).toVar();
    const wide = smoothstep(-0.05, 0.3, v).mul(0.62).mul(smoothstep(1.15, 0.2, v).mul(0.85).add(0.15)).add(0.05);
    const d = float(1).sub(abs(x).div(wide)).add(n.sub(0.5).mul(v.mul(2.6).add(0.5))).add(m.sub(0.5).mul(v.mul(2.4).add(0.35))).sub(v.mul(v).mul(0.9)).toVar();
    const a = smoothstep(0.02, 0.4, d), hot = smoothstep(0.25, 1.25, d.add(m.sub(0.5).mul(0.9)).sub(v.mul(0.35)));
    const c = mix(vec3(0.62, 0.07, 0.01), mix(vec3(1.25, 0.34, 0.03), vec3(2.6, 1.7, 0.7), smoothstep(0.45, 1.0, hot)), smoothstep(0.0, 0.5, hot));
    return vec4(c, a.mul(mix(float(0.95), float(0.7), v)));
  })();
  mat.fragmentNode = body;
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'flare-flame'; mesh.frustumCulled = false; mesh.renderOrder = 2;
  return { mesh, update(time) { uT.value = time; }, dispose() { geo.dispose(); mat.dispose(); } };
}

/**
 * @param {object} o
 *   heightAt(x, z)  the walking surface
 *   t4              full fidelity
 *   vents           [{ x, y, z, size, rate, rise, life, alpha, lean }] mouths in world space
 *   flames          [{ x, y, z, size, rise }] burner tips in world space
 */
export function createQuicklightEffects({ heightAt, t4 = false, vents = [], flames = [], renderer = null } = {}) {
  const group = new THREE.Group();
  group.name = 'quicklight-air';
  group.userData.phys = 'ambient';
  group.userData.noMerge = true;
  group.userData.noWeather = true;
  const dot = softDot();
  const puff = softDot(128, 0.55);
  const r = rng(0x31770);
  const disposables = [dot, puff];
  const W = QUICKLIGHT_WIND;

  const fire = flames.length ? flameSheets(flames, W) : null;
  if (fire) { group.add(fire.mesh); disposables.push(fire); }

  if (useComputeParticles(renderer)) {
    const emitters = [];
    for (const p of vents) {
      const N = Math.max(20, Math.round(200 * (p.rate ?? 1)));
      const life = p.life ?? 12;
      const k = p.size ?? 1;
      const rise = p.rise ?? 16;
      const lean = p.lean ?? 1;
      for (let i = 0; i < N; i++) {
        emitters.push({
          ox: p.x, oy: p.y, oz: p.z,
          life,
          size: (3.8 + r() * 3.2) * k,
          riseSpeed: (rise / life) * 1.8,
          spread: 1.2 * k,
          alpha: (p.alpha ?? 0.34) * 0.72,
          lean
        });
      }
    }
    let plumeSys = null;
    if (emitters.length) {
      plumeSys = createComputePlumes({
        renderer,
        name: 'quicklight-plumes-gpu',
        emitters,
        wind: W,
        windSpeed: 2.8,
        turb: 0.48,
        puffTexture: puff,
        grow: [0.3, 1.8],
        hazeColor: '#7b7f84',
        litColor: '#d9cfc2',
        shadeColor: '#6a6d72',
        sunDir: QUICKLIGHT_SUN,
        hazeDist: 650.0,
        ageDim: 0.35,
        rng: r
      });
      group.add(plumeSys.mesh);
      disposables.push(plumeSys);
    }

    const moteSys = createComputeAirField({
      renderer,
      name: 'quicklight-drizzle-gpu',
      count: 4000,
      box: { x: 44, y: 12, z: 44 },
      wind: W,
      windSpeed: 0.55,
      swirl: 0.14,
      fallSpeed: 0.5,
      yMode: 'ground',
      yOffset: 0.2,
      color: 0xaeb6bd,
      size: 0.018,
      opacity: 0.3,
      map: dot,
      rng: r
    });
    group.add(moteSys.mesh);
    disposables.push(moteSys);

    return {
      group,
      setViewportHeight(h) { plumeSys?.setViewportHeight(h); },
      update(delta, time, camPos) {
        fire?.update(time);
        plumeSys?.update(delta, time, camPos);
        if (camPos) {
          const ground = heightAt ? heightAt(camPos.x, camPos.z) : 0;
          moteSys.update(delta, time, camPos, ground);
        }
      },
      dispose() { for (const d of disposables) d.dispose?.(); }
    };
  }

  const sets = [];
  let total = 0;
  for (const p of vents) {
    const N = Math.max(6, Math.round((t4 ? 54 : 22) * (p.rate ?? 1)));
    sets.push({ p, start: total, N, seeds: Array.from({ length: N }, () => [r(), r(), r()]) });
    total += N;
  }
  const arr = new Float32Array(total * 3);
  const age = new Float32Array(total);
  const size = new Float32Array(total);
  const alpha = new Float32Array(total);
  for (const s of sets) {
    for (let i = 0; i < s.N; i++) {
      size[s.start + i] = (4.2 + s.seeds[i][2] * 3.5) * (s.p.size ?? 1);
      alpha[s.start + i] = s.p.alpha ?? 0.34;
    }
  }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  pgeo.setAttribute('aAge', new THREE.BufferAttribute(age, 1));
  pgeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  pgeo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const plumeU = {
    uPuff: texture(puff),
    uViewH: uniform(900),
    uSun: uniform(QUICKLIGHT_SUN),
    uHaze: uniform(new THREE.Color('#7b7f84')),
    uLit: uniform(new THREE.Color('#d9cfc2')),
    uShade: uniform(new THREE.Color('#6a6d72'))
  };
  const pmat = smokePuffMaterial(plumeU, {
    grow: [0.3, 1.8],
    shade: ({ pc, age, dist, sunScr, a }) => {
      const off = vec2(pc.x.sub(0.5), float(0.5).sub(pc.y)).toVar();
      // Lit on the side that faces the sun, grey in its own shade.
      const lit = clamp(tdot(off, sunScr).mul(1.3).add(0.5), 0.0, 1.0);
      return {
        color: puffColor(plumeU, lit, age, 0.35, dist, 650.0),
        alpha: a.mul(smoothstep(0.0, 0.06, age)).mul(pow(float(1.0).sub(age), 1.5)).mul(pointAttribute('aAlpha', 'float'))
      };
    }
  });
  const pts = new PointSprites(pgeo, pmat);
  pts.frustumCulled = false;
  pts.renderOrder = 3;
  group.add(pts);
  disposables.push(pgeo, pmat);

  /* ---- drizzle at the eye ---- */
  const BOX = { x: 44, y: 12, z: 44 };
  const nMote = t4 ? 700 : 240;
  const mPos = new Float32Array(nMote * 3);
  const mPhase = new Float32Array(nMote);
  for (let i = 0; i < nMote; i++) {
    mPos[i * 3] = (r() - 0.5) * BOX.x;
    mPos[i * 3 + 1] = r() * BOX.y;
    mPos[i * 3 + 2] = (r() - 0.5) * BOX.z;
    mPhase[i] = r() * 100;
  }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nMote * 3), 3));
  const mMat = new THREE.PointsMaterial({
    color: 0xaeb6bd, size: 0.018, map: dot, transparent: true, opacity: 0.3,
    depthWrite: false, sizeAttenuation: true
  });
  const motes = new PointSprites(mGeo, mMat);
  motes.frustumCulled = false;
  group.add(motes);
  disposables.push(mGeo, mMat);

  function update(delta, time, camPos) {
    fire?.update(time);
    for (const s of sets) {
      const { p, start, N, seeds } = s;
      const life = p.life ?? 12;
      const k = p.size ?? 1;
      const rise = p.rise ?? 16;
      const lean = p.lean ?? 1;
      for (let i = 0; i < N; i++) {
        const [a, b, c] = seeds[i];
        const t = (time / life + a) % 1;
        const up = (1 - Math.pow(1 - t, 1.8)) * rise;
        const drift = t * t * rise * 1.4 * lean;
        const spread = (0.4 + t * 6) * k;
        const j = start + i;
        arr[j * 3] = p.x + W.x * drift + Math.cos(b * 6.283 + t * 2) * spread * (c - 0.5);
        arr[j * 3 + 1] = p.y + up + Math.sin(b * 6.283) * spread * 0.25;
        arr[j * 3 + 2] = p.z + W.z * drift + Math.sin(b * 6.283 + t * 2) * spread * (c - 0.5);
        age[j] = t;
      }
    }
    pgeo.attributes.position.needsUpdate = true;
    pgeo.attributes.aAge.needsUpdate = true;

    if (camPos) {
      const out = mGeo.attributes.position.array;
      const ground = heightAt ? heightAt(camPos.x, camPos.z) : 0;
      for (let i = 0; i < nMote; i++) {
        const ph = mPhase[i] + time * 0.3;
        mPos[i * 3] += W.x * 0.5 * delta + Math.sin(ph) * 0.1 * delta;
        mPos[i * 3 + 1] += Math.sin(ph * 1.3) * 0.05 * delta - 0.5 * delta;
        mPos[i * 3 + 2] += W.z * 0.5 * delta + Math.cos(ph * 0.9) * 0.1 * delta;
        if (mPos[i * 3 + 1] < 0) mPos[i * 3 + 1] += BOX.y;
        let x = mPos[i * 3] - camPos.x, z = mPos[i * 3 + 2] - camPos.z;
        x = ((x + BOX.x / 2) % BOX.x + BOX.x) % BOX.x - BOX.x / 2;
        z = ((z + BOX.z / 2) % BOX.z + BOX.z) % BOX.z - BOX.z / 2;
        mPos[i * 3] = x + camPos.x;
        mPos[i * 3 + 2] = z + camPos.z;
        out[i * 3] = x + camPos.x;
        out[i * 3 + 1] = ground + 0.2 + mPos[i * 3 + 1];
        out[i * 3 + 2] = z + camPos.z;
      }
      mGeo.attributes.position.needsUpdate = true;
    }
  }

  /** The drawing buffer's height, so a puff's size is in the same units everywhere. */
  function setViewportHeight(h) {
    if (h > 0) plumeU.uViewH.value = h;
  }

  function dispose() {
    for (const d of disposables) d.dispose?.();
  }

  return { group, update, dispose, setViewportHeight };
}
