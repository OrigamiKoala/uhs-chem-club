/**
 * tier.js — 3D graphics mode probe and runtime management
 * 2 Settings:
 * - 3D On: Full 3D through WebGPURenderer (WebGPU, or WebGL 2 where WebGPU is missing).
 * - 3D Off: DOM-only 2D fallback (the pixel game, zero GPU load).
 *
 * For backwards compatibility with shaders, stage lighting, and tests:
 * - 3D On maps internally to T4.
 * - 3D Off maps internally to T1.
 */

import { session } from '../session.js';

/** Bumped when a change to the probe invalidates tiers stored by older builds. */
const TIER_REV_KEY = 'avalon_gfx_rev';
const TIER_REV = '4';

export const TIER_RANKS = {
  T1: 1,
  T2: 2,
  T3: 3,
  T4: 4
};

export function tierAtLeast(requiredTier, currentTier = tierManager.currentTier) {
  return (TIER_RANKS[currentTier] || 1) >= (TIER_RANKS[requiredTier] || 1);
}

/**
 * True when the primary input is a finger.
 */
export function isTouchPrimary() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
  const fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  return !fine && (navigator.maxTouchPoints || 0) > 0;
}

/**
 * Device capability probe for 3D support: can `WebGPURenderer` start on either
 * of its backends? WebGPU where the browser has it, else WebGL 2 (it has no
 * WebGL 1 path). If WebGPU is listed but no adapter comes, the renderer falls
 * back to WebGL 2 by itself; if that fails too, the stage drops to 3D Off.
 */
export function is3DCapable() {
  if (typeof window === 'undefined') return false;
  try {
    if (navigator.gpu) return true;
    const c = document.createElement('canvas');
    if (!c.getContext('webgl2')) return false;
  } catch (e) {
    return false;
  }
  return true;
}

export function isT4Capable() {
  return is3DCapable();
}

export function is3DEligible() {
  return is3DCapable();
}

export function isT4Eligible() {
  return is3DCapable();
}

export function is3DEnabled() {
  return tierManager.is3D();
}

class TierManager {
  constructor() {
    this.currentTier = 'T4';
    this.probeComplete = false;
    this.listeners = new Set();
  }

  /**
   * Migrate legacy tier settings (T2/T3) from older builds into 3D On ('T4').
   */
  migrateStoredTier() {
    let done = false;
    try { done = localStorage.getItem(TIER_REV_KEY) === TIER_REV; } catch (e) { return; }
    if (done) return;
    try { localStorage.setItem(TIER_REV_KEY, TIER_REV); } catch (e) {}

    // Legacy T2 or T3 preference becomes T4 (3D On)
    if (session.gfxTierPref && (session.gfxTierPref === 'T2' || session.gfxTierPref === 'T3')) {
      session.setGfxTier('T4', true);
    }
  }

  init() {
    this.migrateStoredTier();

    const pref = session.gfxTierPref;
    if (pref === 'T1' || pref === 'off') {
      this.setTier('T1');
      this.probeComplete = true;
      return;
    }
    if (pref === 'T4' || pref === 'T3' || pref === 'T2' || pref === 'on') {
      this.setTier(is3DCapable() ? 'T4' : 'T1');
      this.probeComplete = true;
      return;
    }

    // Default: 3D On where the renderer can start
    if (is3DCapable()) {
      this.setTier('T4');
    } else {
      this.setTier('T1');
    }
    this.probeComplete = true;
  }

  recordFrame() {}

  is3D() {
    return this.currentTier !== 'T1';
  }

  set3D(enabled, opts = {}) {
    this.setTier(enabled ? 'T4' : 'T1', opts);
  }

  choose3D(enabled) {
    this.set3D(enabled, { persist: true });
  }

  toggle3D() {
    this.choose3D(!this.is3D());
  }

  cycleTier() {
    this.toggle3D();
  }

  /**
   * @param {string|boolean} tier
   * @param {{persist?: boolean}} [opts]
   */
  setTier(tier, opts = {}) {
    if (tier === 'on' || tier === true || tier === 'T2' || tier === 'T3') tier = 'T4';
    if (tier === 'off' || tier === false) tier = 'T1';
    if (tier !== 'T1' && tier !== 'T4') return;

    this.currentTier = tier;
    session.setGfxTier(tier, Boolean(opts.persist));

    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('tier-t4', tier === 'T4');
      // 3D Off is the pixel game (`src/pixel/`): its styles key off this class.
      document.body.classList.toggle('pixel-mode', tier === 'T1');
    }

    // Toggle backdrop visibility
    const fallbackEl = document.getElementById('fallback-backdrop');
    const canvasEl = document.getElementById('webgl-canvas');
    if (fallbackEl && canvasEl) {
      if (tier === 'T1') {
        fallbackEl.classList.remove('hidden');
        canvasEl.classList.add('hidden');
      } else {
        fallbackEl.classList.add('hidden');
        canvasEl.classList.remove('hidden');
      }
    }

    const label = document.getElementById('gfx-tier-label');
    if (label) label.textContent = tier === 'T1' ? '3D OFF' : '3D ON';

    const dot = document.querySelector('.gfx-dot');
    if (dot) dot.classList.toggle('is-off', tier === 'T1');

    for (const fn of this.listeners) {
      try { fn(tier); } catch (e) {}
    }
  }

  chooseTier(tier) {
    this.setTier(tier, { persist: true });
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}

export const tierManager = new TierManager();

