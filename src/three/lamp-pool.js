/**
 * lamp-pool.js — many lamps in a world, real lights everywhere on WebGPU, pooled lights on WebGL 2 / phones.
 *
 * WHY THIS EXISTS. A forward renderer shades every lit fragment against every
 * PointLight in the scene, and it does so whether that light is lit or not: a
 * light at intensity zero, or forty metres away with a four-metre range, still
 * costs the full specular term on every pixel of sand on the screen.
 *
 * - On the desktop WebGPU tier (`tierAtLeast('T4') && isWebGPUTier(renderer)`),
 *   the stage renderer uses three r187's `ClusteredLighting` (Forward+ 3D cluster
 *   grid). Every declared lamp owns its own unshadowed `PointLight`, toggled via
 *   `visible` / `intensity` without recompiling any material.
 * - On WebGL 2 (Chromebooks, <= 4 GB / weak-iGPU laptops, software adapters,
 *   browsers without WebGPU) and on phones/tablets, the pool keeps a FIXED
 *   number of real lights (a changing count would recompile every material in
 *   view) and hands them to the lit sources nearest the eye, weighted over
 *   `band` metres so nothing pops.
 */

import * as THREE from 'three';
import { tierAtLeast } from './tier.js';
import { isWebGPUTier } from './gpu/renderer.js';

/** Shared cluster grid limits for `ClusteredLighting` (stage.js + verify-shaders.mjs).
 * Sized to keep the per-frame cluster compute dispatch and storage buffer lean (64px tiles × 16 Z slices
 * = ~6x fewer clusters and ~12x less buffer bandwidth than 32px × 24 × 32) while covering every world's lamps. */
export const CLUSTERED_LIMITS = Object.freeze({
  maxLights: 128,
  tileSize: 64,
  zSlices: 16,
  maxLightsPerCluster: 16
});

/** True on desktop WebGPU at T4, where every lamp gets a real clustered PointLight. */
export function useClusteredLights(renderer) {
  return Boolean(tierAtLeast('T4') && isWebGPUTier(renderer));
}

export class LampPool {
  /**
   * @param {THREE.Object3D} parent where the lights live (a scene: sources are world space)
   * @param {number} size how many real lights in pooled fallback mode
   * @param {{ band?: number, renderer?: any, clustered?: boolean|null }} [opts]
   */
  constructor(parent, size, { band = 6, renderer = null, clustered = null } = {}) {
    this.parent = parent;
    this.band = band;
    this.clustered = clustered === null ? useClusteredLights(renderer) : Boolean(clustered);
    this.sources = [];
    this.lights = [];
    this._live = [];
    if (!this.clustered) {
      for (let i = 0; i < size; i++) {
        const light = new THREE.PointLight(0xffffff, 0, 1, 2);
        light.castShadow = false;
        light.name = `lamp-pool-${i}`;
        parent.add(light);
        this.lights.push(light);
      }
    }
  }

  /**
   * Declare a lamp. Returns the source; set `on` or `intensity` on it later.
   * @param {{ position: THREE.Vector3, color: number|THREE.Color, intensity: number,
   *           distance: number, decay?: number, on?: boolean }} src
   */
  add(src) {
    const s = {
      on: true, decay: 2, ...src,
      position: src.position.clone(),
      color: new THREE.Color(src.color),
      _d: 0
    };
    if (this.clustered) {
      // Never pass distance <= 0 to ClusteredLightsNode: it treats <= 0 as unbounded (-1).
      const dist = Math.max(s.distance || 8, 0.01);
      const active = Boolean(s.on && s.intensity > 0);
      const light = new THREE.PointLight(s.color, active ? s.intensity : 0, dist, s.decay);
      light.castShadow = false;
      light.position.copy(s.position);
      light.visible = active;
      light.name = `lamp-clustered-${this.lights.length}`;
      this.parent.add(light);
      s._light = light;
      this.lights.push(light);
    }
    this.sources.push(s);
    return s;
  }

  /** Forget a previously declared lamp. */
  remove(src) {
    const i = this.sources.indexOf(src);
    if (i >= 0) this.sources.splice(i, 1);
    if (this.clustered && src?._light) {
      this.parent.remove(src._light);
      const li = this.lights.indexOf(src._light);
      if (li >= 0) this.lights.splice(li, 1);
      src._light = null;
    }
  }

  update(eye) {
    if (this.clustered) {
      for (const s of this.sources) {
        const light = s._light;
        if (!light) continue;
        const active = Boolean(s.on && s.intensity > 0);
        light.visible = active;
        if (active) {
          light.position.copy(s.position);
          light.color.copy(s.color);
          light.intensity = s.intensity;
          light.distance = Math.max(s.distance || 8, 0.01);
          light.decay = s.decay;
        } else {
          light.intensity = 0;
        }
      }
      return;
    }
    if (!eye) return;
    const live = this._live;
    live.length = 0;
    for (const s of this.sources) {
      if (!s.on || s.intensity <= 0) continue;
      s._d = s.position.distanceTo(eye);
      live.push(s);
    }
    live.sort((a, b) => a._d - b._d);
    const n = this.lights.length;
    const next = live.length > n ? live[n]._d : Infinity;
    for (let i = 0; i < n; i++) {
      const light = this.lights[i];
      const s = live[i];
      if (!s) { light.intensity = 0; continue; }
      const w = Math.min(1, (next - s._d) / this.band);
      light.position.copy(s.position);
      light.color.copy(s.color);
      light.distance = s.distance;
      light.decay = s.decay;
      light.intensity = s.intensity * w;
    }
  }
}
