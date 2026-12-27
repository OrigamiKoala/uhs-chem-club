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
 *   view) and hands them to the lit sources nearest the eye. A light keeps its
 *   lamp at full strength; when another lamp comes nearer by `HOLD` metres the
 *   light fades out over `FADE` seconds, moves, and fades in, so nothing pops.
 *   (Lamps were once weighed by distance against the first one left out: in a
 *   room with one lamp more than the pool has lights, all of them stood about
 *   equally near, so all of them went dark. `verify:lite` holds this.)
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

/** Metres nearer a lamp must be to take another's light; seconds a light takes to go out or come up; an eye that moves further than `JUMP` metres at once was put there. */
const HOLD = 1, FADE = 0.45, JUMP = 9;

export class LampPool {
  /**
   * @param {THREE.Object3D} parent where the lights live (a scene: sources are world space)
   * @param {number} size how many real lights in pooled fallback mode
   * @param {{ renderer?: any, clustered?: boolean|null }} [opts]
   */
  constructor(parent, size, { renderer = null, clustered = null } = {}) {
    this.parent = parent;
    this.held = [];   // for each pooled light, the lamp it stands for and how far up it is: { s, w }
    this._eye = null;
    this._then = 0;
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
        this.held.push({ s: null, w: 0 });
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
      _d: 0,
      _near: false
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
    for (const h of this.held) if (h.s === src) { h.s = null; h.w = 0; }
    if (this.clustered && src?._light) {
      this.parent.remove(src._light);
      const li = this.lights.indexOf(src._light);
      if (li >= 0) this.lights.splice(li, 1);
      src._light = null;
    }
  }

  /** @param {THREE.Vector3} eye @param {number} [now] seconds, for the checks */
  update(eye, now = performance.now() / 1000) {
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
    const jump = !this._eye || this._eye.distanceTo(eye) > JUMP;
    (this._eye = this._eye || new THREE.Vector3()).copy(eye);
    const step = jump ? 1 : Math.min(0.1, Math.max(0, now - this._then)) / FADE;
    this._then = now;
    const live = this._live;
    live.length = 0;
    for (const s of this.sources) {
      s._near = false;
      if (!s.on || s.intensity <= 0) continue;
      s._d = s.position.distanceTo(eye);
      live.push(s);
    }
    // A lamp that has a light keeps it until another is nearer by HOLD.
    if (!jump) for (const h of this.held) if (h.s) h.s._d -= HOLD;
    live.sort((a, b) => a._d - b._d);
    if (live.length > this.lights.length) live.length = this.lights.length;
    for (const s of live) s._near = true;
    // The lights that stay, and those on their way out.
    for (const h of this.held) {
      if (h.s && h.s._near) { h.w = Math.min(1, h.w + step); h.s._near = false; continue; }
      h.w = h.s && h.s.on && h.s.intensity > 0 ? Math.max(0, h.w - step) : 0;
      if (h.w === 0) h.s = null;
    }
    // A light that is out goes to the nearest lamp still without one.
    for (let i = 0; i < this.lights.length; i++) {
      const h = this.held[i], light = this.lights[i];
      if (!h.s) {
        h.s = live.find(s => s._near) || null;
        if (!h.s) { light.intensity = 0; continue; }
        h.s._near = false;
        h.w = Math.min(1, step);
      }
      light.position.copy(h.s.position);
      light.color.copy(h.s.color);
      light.distance = h.s.distance;
      light.decay = h.s.decay;
      light.intensity = h.s.intensity * h.w;
    }
  }
}
