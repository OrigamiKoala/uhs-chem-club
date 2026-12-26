/**
 * ember/effects.js — The moving air over Ember Reach.
 *
 *  - STEAM off every vent that breathes: the fumaroles, the plant's silencers,
 *    cooling cells and separator, the geyser between eruptions. Each plume is
 *    a stream of soft puffs on their own clocks, rising, swelling, leaning
 *    east-north-east with the wind and thinning out, lit on the side that faces
 *    the sun and grey in their own shade.
 *  - FUME off the lava lake and the cone, far below and beyond the rim: the
 *    same puffs, many times larger, with their bellies lit orange by the melt.
 *  - MIST lying on the hot spring, lifting off the water and rolling downwind.
 *  - THE GEYSER, which erupts every forty-odd seconds for a few seconds: a
 *    column of water thrown up and falling back, and a burst of steam after it.
 *  - SULPHUR MOTES at the eye: fine pale grit hanging in the air.
 *
 * They are SOFT and DIM: nothing blooms, and no puff or mote is bright enough to
 * read as a lamp (CLAUDE.md §1). All of it is one group tagged `ambient`, so
 * the overlap check leaves it alone.
 */

import * as THREE from 'three';
import { PointSprites } from '../gpu/points.js';
import { pointAttribute } from '../gpu/points.js';
import { smokePuffMaterial } from '../gpu/air-fx.js';
import { useComputeParticles, createComputeAirField, createComputePlumes, createComputeBallistic } from '../gpu/compute-particles.js';
import { float, vec2, texture, uniform, clamp, pow, smoothstep, dot as tdot, mix, exp } from 'three/tsl';
import { canvas2d } from '../materials/pbr-kit.js';
import { EMBER_SUN } from './atmosphere.js';

/** Ember Reach's wind, out of the west-south-west: steam leans east-north-east. */
export const EMBER_WIND = Object.freeze((() => { const x = 0.9, z = -0.42; const n = Math.hypot(x, z); return { x: x / n, z: z / n }; })());

/** How long the geyser sleeps between eruptions, and how long one lasts (seconds). */
export const GEYSER = Object.freeze({ period: 46, burst: 8, first: 14 });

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

/** How far into its eruption the geyser is at `time`: 0..1 while it plays, -1 while it sleeps. */
/**
 * One puff of steam: a heap of soft lobes, small ones out along the edge, so a plume of them has the billows and ragged edge of the real
 * thing rather than a string of blurred balls.
 */
function billow(size = 256) {
  const c = canvas2d(size, size), ctx = c.getContext('2d'), r = rng(0x51ea);
  if (ctx.createRadialGradient) {
    for (let i = 0; i < 230; i++) {
      const q = Math.pow(r(), 0.6), a = r() * 6.283, d = q * size * 0.33, k = size * (0.17 - 0.115 * q) * (0.6 + r() * 0.8);
      const x = size / 2 + Math.cos(a) * d, y = size / 2 + Math.sin(a) * d, g = ctx.createRadialGradient(x, y, 0, x, y, k), v = 0.045 + r() * 0.10;
      if (!g) break;
      g.addColorStop(0, `rgba(255,255,255,${v})`); g.addColorStop(0.55, `rgba(255,255,255,${v * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - k, y - k, 2 * k, 2 * k);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function geyserPhase(time) {
  const t = time - GEYSER.first;
  if (t < 0) return -1;
  const k = t % GEYSER.period;
  return k < GEYSER.burst ? k / GEYSER.burst : -1;
}

/**
 * @param {object} o
 *   heightAt(x, z)  the walking surface
 *   t4              full fidelity
 *   vents           [{ x, y, z, size, rate, rise, life, tint, alpha }] mouths in world space
 *   geyser          { x, y, z } the geyser's vent, or null
 *   spring          { x, y, z, radius } the hot spring's water, or null
 */
export function createEmberEffects({ heightAt, t4 = false, vents = [], geyser = null, spring = null, renderer = null } = {}) {
  const group = new THREE.Group();
  group.name = 'ember-air';
  group.userData.phys = 'ambient';
  group.userData.noMerge = true;
  group.userData.noWeather = true;
  const dot = softDot();
  const puff = billow();
  const r = rng(0xe5ea);
  const disposables = [dot, puff];
  const W = EMBER_WIND;

  if (useComputeParticles(renderer)) {
    const plumes = [...vents];
    if (geyser) plumes.push({ ...geyser, size: 0.9, rate: 0.9, rise: 22, life: 14, alpha: 0.35, isGeyser: true });
    const emitters = [];
    for (const p of plumes) {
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
          tint: p.tint ?? 0,
          isGeyser: Boolean(p.isGeyser),
          lean
        });
      }
    }
    if (spring) {
      for (let i = 0; i < 240; i++) {
        const rr = Math.sqrt(r()) * spring.radius * 0.9;
        const ang = r() * 6.283;
        emitters.push({
          ox: spring.x + Math.sin(ang) * rr,
          oy: spring.y + 0.3,
          oz: spring.z + Math.cos(ang) * rr,
          life: 14 + r() * 6,
          size: 4.5 + r() * 4.0,
          riseSpeed: 0.35,
          spread: 1.5,
          alpha: 0.16,
          tint: 0,
          isGeyser: false,
          lean: 0.65
        });
      }
    }

    let plumeSys = null;
    if (emitters.length) {
      plumeSys = createComputePlumes({
        renderer,
        name: 'ember-plumes-gpu',
        emitters,
        wind: W,
        windSpeed: 2.8,
        turb: 0.55,
        puffTexture: puff,
        grow: [0.3, 1.8],
        hazeColor: '#a39a90',
        litColor: '#fffaf3',
        shadeColor: '#d3cdc5',
        glowColor: '#c4673a',
        sunDir: EMBER_SUN,
        hazeDist: 650.0,
        ageDim: 0.35,
        rng: r
      });
      group.add(plumeSys.mesh);
      disposables.push(plumeSys);
    }

    let waterSys = null;
    if (geyser) {
      waterSys = createComputeBallistic({
        renderer,
        name: 'ember-geyser-water-gpu',
        count: 3200,
        origin: geyser,
        floorY: geyser.y,
        wind: W,
        windAccel: 2.4,
        gravity: -9.8,
        turb: 0.5,
        spreadXZ: 0.35,
        speedRange: [9.0, 18.0],
        lateralMax: 1.15,
        lifeRange: [1.3, 2.4],
        restitution: 0.28,
        color: 0xf2efe8,
        size: 0.14,
        opacity: 0.78,
        map: dot,
        startActive: false,
        rng: r
      });
      group.add(waterSys.mesh);
      disposables.push(waterSys);
    }

    const moteSys = createComputeAirField({
      renderer,
      name: 'ember-sulphur-motes-gpu',
      count: 8000,
      box: { x: 44, y: 12, z: 44 },
      wind: W,
      windSpeed: 0.75,
      swirl: 0.18,
      fallSpeed: 0.03,
      yMode: 'ground',
      yOffset: 0.2,
      color: 0xe6d6a6,
      size: 0.03,
      opacity: 0.42,
      map: dot,
      rng: r
    });
    group.add(moteSys.mesh);
    disposables.push(moteSys);

    return {
      group,
      setViewportHeight(h) { plumeSys?.setViewportHeight(h); },
      update(delta, time, camPos) {
        const phase = geyserPhase(time);
        const sinceBurst = (() => {
          const t = time - GEYSER.first;
          if (t < 0) return 99;
          const k = t % GEYSER.period;
          return k < GEYSER.burst ? 0 : k - GEYSER.burst;
        })();
        if (plumeSys) {
          plumeSys.uGeyserAlpha.value = phase >= 0 ? 0.56 : (0.14 + 0.42 * Math.exp(-sinceBurst / 6));
          plumeSys.update(delta, time, camPos);
        }
        if (waterSys) {
          const strength = phase >= 0 ? Math.sin(Math.min(1, phase * 1.15) * Math.PI) : 0;
          waterSys.update(delta, time, strength);
        }
        if (camPos) {
          const ground = heightAt ? heightAt(camPos.x, camPos.z) : 0;
          moteSys.update(delta, time, camPos, ground);
        }
      },
      dispose() { for (const d of disposables) d.dispose?.(); }
    };
  }

  /* ---- the puffs: every plume, the fume and the mist, in ONE draw ---- */
  const sets = [];
  const plumes = [...vents];
  if (geyser) plumes.push({ ...geyser, size: 0.9, rate: 0.9, rise: 22, life: 14, alpha: 0.35, isGeyser: true });
  let total = 0;
  for (const p of plumes) {
    const N = Math.max(6, Math.round((t4 ? 54 : 22) * (p.rate ?? 1)));
    sets.push({ p, start: total, N, seeds: Array.from({ length: N }, () => [r(), r(), r()]) });
    total += N;
  }
  let mist = null;
  if (spring) {
    const N = t4 ? 70 : 26;
    mist = { start: total, N, seeds: Array.from({ length: N }, () => [r(), r(), r(), r()]) };
    total += N;
  }
  const arr = new Float32Array(total * 3);
  const age = new Float32Array(total);
  const size = new Float32Array(total);
  const tint = new Float32Array(total);
  const alpha = new Float32Array(total);
  for (const s of sets) {
    for (let i = 0; i < s.N; i++) {
      size[s.start + i] = (4.2 + s.seeds[i][2] * 3.5) * (s.p.size ?? 1);
      tint[s.start + i] = s.p.tint ?? 0;
      alpha[s.start + i] = s.p.alpha ?? 0.34;
    }
  }
  if (mist) {
    for (let i = 0; i < mist.N; i++) {
      size[mist.start + i] = 4.5 + mist.seeds[i][2] * 4;
      alpha[mist.start + i] = 0.2;
    }
  }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  pgeo.setAttribute('aAge', new THREE.BufferAttribute(age, 1));
  pgeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  pgeo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1));
  pgeo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const plumeU = {
    uPuff: texture(puff),
    uViewH: uniform(900),
    uSun: uniform(EMBER_SUN),
    uHaze: uniform(new THREE.Color('#a39a90')),
    uLit: uniform(new THREE.Color('#fffaf3')),
    uShade: uniform(new THREE.Color('#d3cdc5')),
    uGlow: uniform(new THREE.Color('#c4673a'))
  };
  const pmat = smokePuffMaterial(plumeU, {
    grow: [0.3, 1.8],
    shade: ({ pc, age, dist, sunScr, a }) => {
      const off = vec2(pc.x.sub(0.5), float(0.5).sub(pc.y)).toVar();
      // Lit on the side that faces the sun, grey in its own shade.
      const lit = clamp(tdot(off, sunScr).mul(1.3).add(0.5), 0.0, 1.0);
      const c = mix(plumeU.uShade, plumeU.uLit, lit.mul(float(1.0).sub(age.mul(0.35)))).toVar();
      // Over the melt, the belly of a puff takes its glow.
      c.assign(mix(c, plumeU.uGlow, pointAttribute('aTint', 'float').mul(smoothstep(0.15, -0.45, off.y)).mul(float(1.0).sub(age.mul(0.6)))));
      c.assign(mix(c, plumeU.uHaze, float(1.0).sub(exp(dist.negate().div(650.0)))));
      return {
        color: c,
        alpha: a.mul(smoothstep(0.0, 0.06, age)).mul(pow(float(1.0).sub(age), 1.5)).mul(pointAttribute('aAlpha', 'float'))
      };
    }
  });
  const pts = new PointSprites(pgeo, pmat);
  pts.frustumCulled = false;
  pts.renderOrder = 3;
  group.add(pts);
  disposables.push(pgeo, pmat);

  /* ---- the geyser's water ---- */
  let water = null;
  if (geyser) {
    const N = t4 ? 420 : 160;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf2efe8, size: 0.16, map: dot, transparent: true, opacity: 0.8,
      depthWrite: false, sizeAttenuation: true
    });
    const w = new PointSprites(geo, mat);
    w.frustumCulled = false;
    w.renderOrder = 4;
    group.add(w);
    disposables.push(geo, mat);
    water = { geo, mat, N, seeds: Array.from({ length: N }, () => [r(), r(), r(), r()]) };
  }

  /* ---- sulphur motes at the eye ---- */
  const BOX = { x: 44, y: 12, z: 44 };
  const nMote = t4 ? 900 : 300;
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
    color: 0xe6d6a6, size: 0.03, map: dot, transparent: true, opacity: 0.42,
    depthWrite: false, sizeAttenuation: true
  });
  const motes = new PointSprites(mGeo, mMat);
  motes.frustumCulled = false;
  group.add(motes);
  disposables.push(mGeo, mMat);

  function update(delta, time, camPos) {
    const phase = geyserPhase(time);
    // After a burst the vent keeps steaming hard for a while, then settles.
    const sinceBurst = (() => {
      const t = time - GEYSER.first;
      if (t < 0) return 99;
      const k = t % GEYSER.period;
      return k < GEYSER.burst ? 0 : k - GEYSER.burst;
    })();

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
        if (p.isGeyser) alpha[j] = phase >= 0 ? 0.75 : 0.18 + 0.55 * Math.exp(-sinceBurst / 6);
      }
    }
    if (mist) {
      for (let i = 0; i < mist.N; i++) {
        const [a, b, c, d] = mist.seeds[i];
        const t = (time / (14 + d * 6) + a) % 1;
        const rr = Math.sqrt(b) * spring.radius * 0.9;
        const ang = c * 6.283;
        const j = mist.start + i;
        arr[j * 3] = spring.x + Math.sin(ang) * rr + W.x * t * 9;
        arr[j * 3 + 1] = spring.y + 0.3 + t * (2.5 + d * 3);
        arr[j * 3 + 2] = spring.z + Math.cos(ang) * rr + W.z * t * 9;
        age[j] = t;
      }
    }
    pgeo.attributes.position.needsUpdate = true;
    pgeo.attributes.aAge.needsUpdate = true;
    if (geyser) pgeo.attributes.aAlpha.needsUpdate = true;

    // The column: thrown up hard and fast while the burst lasts, falling back as spray.
    if (water) {
      const e = water.geo.attributes.position.array;
      const live = phase >= 0;
      const strength = live ? Math.sin(Math.min(1, phase * 1.15) * Math.PI) : 0;
      for (let i = 0; i < water.N; i++) {
        const [a, b, c, d] = water.seeds[i];
        const fl = 1.3 + d * 1.1;
        const t = ((time + a * 10) % fl);
        if (!live) { e[i * 3] = geyser.x; e[i * 3 + 1] = geyser.y - 50; e[i * 3 + 2] = geyser.z; continue; }
        const v0 = (9 + c * 9) * (0.45 + 0.55 * strength);
        const ang = b * 6.283;
        const lateral = (0.25 + c * 0.9) * t;
        const y = v0 * t - 4.9 * t * t;
        e[i * 3] = geyser.x + Math.cos(ang) * lateral + W.x * t * t * 1.6;
        e[i * 3 + 1] = y < -0.2 ? geyser.y - 50 : geyser.y + y;
        e[i * 3 + 2] = geyser.z + Math.sin(ang) * lateral + W.z * t * t * 1.6;
      }
      water.geo.attributes.position.needsUpdate = true;
    }

    if (camPos) {
      const out = mGeo.attributes.position.array;
      const ground = heightAt ? heightAt(camPos.x, camPos.z) : 0;
      for (let i = 0; i < nMote; i++) {
        const ph = mPhase[i] + time * 0.3;
        mPos[i * 3] += W.x * 0.7 * delta + Math.sin(ph) * 0.12 * delta;
        mPos[i * 3 + 1] += Math.sin(ph * 1.3) * 0.05 * delta - 0.03 * delta;
        mPos[i * 3 + 2] += W.z * 0.7 * delta + Math.cos(ph * 0.9) * 0.12 * delta;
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
