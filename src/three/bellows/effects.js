/**
 * bellows/effects.js — The moving air over the works.
 *
 * Two things move of their own accord in Bellows besides the Compressor's own rod and wheel. Torn cloud, carried past below the decks on the
 * wind (`atmosphere.js` `createWisps`). And the plumes: steam off the exhaust stack and the vent stacks, rising from each mouth, spreading and
 * thinning with age.
 */

import * as THREE from 'three';
import { PointSprites } from '../gpu/points.js';
import { useComputeParticles, createComputePlumes } from '../gpu/compute-particles.js';
import { canvas2d } from '../materials/pbr-kit.js';
import { createWisps } from './atmosphere.js';

const PUFFS = 26;       // per plume

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function softPuff(size = 128) {
  const c = canvas2d(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient?.(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  if (g) {
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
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

/** @param {{ t4?: boolean, vents?: number[][], renderer?: any }} opts vents are world-space mouths */
export function createBellowsEffects({ t4 = false, vents = [], renderer = null } = {}) {
  const group = new THREE.Group();
  group.name = 'bellows-effects';
  const wind = new THREE.Vector2(0.9, 0.35);

  if (useComputeParticles(renderer)) {
    const pr = rng(0x57ea3);
    const puffTex = softPuff(128);
    const windLen = Math.hypot(wind.x, wind.y);
    const windDir = { x: wind.x / windLen, z: wind.y / windLen };

    const wisps = createWisps(t4 ? 26 : 12);
    group.add(wisps);

    let plumes = null;
    if (vents.length) {
      const perVent = 160;
      const emitters = [];
      for (const [vx, vy, vz] of vents) {
        for (let k = 0; k < perVent; k++) {
          emitters.push({
            ox: vx, oy: vy, oz: vz,
            life: 9.0,
            size: 1.6 + pr() * 1.4,
            riseSpeed: 2.2,
            spread: 0.9,
            alpha: 0.22
          });
        }
      }
      plumes = createComputePlumes({
        renderer,
        name: 'bellows-plumes-gpu',
        emitters,
        wind: windDir,
        windSpeed: 2.4,
        turb: 0.45,
        puffTexture: puffTex,
        grow: [0.35, 1.8],
        hazeColor: '#d7e0ec',
        litColor: '#f4f7fb',
        shadeColor: '#bac4d2',
        hazeDist: 550.0,
        ageDim: 0.25,
        rng: pr
      });
      group.add(plumes.mesh);
    }

    return {
      group,
      setViewportHeight(h) { plumes?.setViewportHeight(h); },
      update(delta, time, cameraPos) {
        plumes?.update(delta, time, cameraPos);
      },
      dispose() { wisps.geometry.dispose(); wisps.material.dispose(); plumes?.dispose(); puffTex.dispose(); }
    };
  }

  const wisps = createWisps(t4 ? 26 : 12);
  group.add(wisps);

  /* ---- plumes ---- */
  const plumeN = vents.length * PUFFS;
  const pgeo = new THREE.BufferGeometry();
  const ppos = new Float32Array(plumeN * 3);
  const page = new Float32Array(plumeN);
  const pr = rng(0x57ea3);
  for (let i = 0; i < plumeN; i++) page[i] = pr();
  pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  const pmat = new THREE.PointsMaterial({
    color: 0xf2f4f8, size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0.2,
    depthWrite: false, fog: false
  });
  const plumes = new PointSprites(pgeo, pmat);
  plumes.frustumCulled = false;
  plumes.userData.phys = 'ambient';
  plumes.userData.noWeather = true;
  if (plumeN) group.add(plumes);

  const plive = pgeo.attributes.position;

  return {
    group,
    setViewportHeight() {},
    update(delta, time) {
      // Each puff rises from its vent, drifting down the wind and widening as it ages.
      for (let v = 0; v < vents.length; v++) {
        const [vx, vy, vz] = vents[v];
        for (let k = 0; k < PUFFS; k++) {
          const i = v * PUFFS + k;
          const age = (page[i] + time * 0.11) % 1;
          const spread = age * 3.2;
          const a = (i * 2.399) % (Math.PI * 2);
          plive.setXYZ(
            i,
            vx + wind.x * age * 14 + Math.cos(a) * spread,
            vy + age * 16 + Math.sin(a * 1.7) * spread * 0.4,
            vz + wind.y * age * 14 + Math.sin(a) * spread
          );
        }
      }
      if (plumeN) plive.needsUpdate = true;
    },
    dispose() { wisps.geometry.dispose(); wisps.material.dispose(); pgeo.dispose(); pmat.dispose(); }
  };
}
