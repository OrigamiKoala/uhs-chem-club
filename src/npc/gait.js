/**
 * gait.js — which clip a crew body plays, and how the clips blend. Pure: no THREE, no DOM.
 * The runtime (`three/npc/figures.js`, `three/npc/crew.js`) drives the bodies with it, and
 * `tools/verify-npc.mjs` runs it on ten simulated minutes to prove a body always comes to rest in a
 * standing pose.
 *
 * WHY. The simulation's speed is not smooth: a walker reaching a corner moves a few centimetres for one
 * frame, and a walker that meets someone stops and starts as the other person shifts. Choosing the clip
 * straight from that speed switched clips every frame or two, and every switch restarted the walk from
 * its first frame, so the body hung in mid-stride, blended with the standing clip's head and arms.
 *
 * Gait  picks the clip. A body counts as stopped only once it has stood still for STOP_AFTER seconds; any
 *       movement starts the walk again at once (so feet never slide). Walk against slow walk is chosen
 *       on a smoothed speed with a gap between the two thresholds, so it does not flip back and forth.
 * Blend holds each clip's weight. A new clip fades in while the others fade out; the weights always sum
 *       to one (below one the body would be pulled towards its bind pose, the T-shape it was modelled in).
 *       A clip still fading out keeps playing from where it is when asked for again: nothing restarts
 *       while it is still visible. A walk clip that starts while another walk clip is visible starts at
 *       the same point of the stride.
 */

export const WALK_CLIPS = Object.freeze(['walk', 'walkSlow']);
export const isWalkClip = name => WALK_CLIPS.includes(name);

/** Seconds a body must stand still before it leaves its walk. */
export const STOP_AFTER = 0.2;
/** Below this (m/s) the simulation's speed counts as standing still. */
const STILL = 0.08;
/** Smoothed speed (m/s) above which the full walk is used, and below which it gives way to the slow walk. */
const FAST_IN = 0.72, FAST_OUT = 0.52;
/** How quickly the smoothed speed follows the simulation's (per second). */
const SPEED_RATE = 6;

/** Cross-fade times (s) between kinds of clip. */
export const FADE = Object.freeze({
  start: 0.3,      // standing to walking
  stop: 0.45,      // walking to standing
  stride: 0.25,    // walk to slow walk and back
  stand: 0.6,      // one standing clip to another
  talk: 0.35       // into or out of talking
});

export function fadeBetween(from, to) {
  if (to === 'talk' || from === 'talk') return FADE.talk;
  const a = isWalkClip(from), b = isWalkClip(to);
  if (a && b) return FADE.stride;
  if (b) return FADE.start;
  if (a) return FADE.stop;
  return FADE.stand;
}

export class Gait {
  constructor(clip = 'idle') {
    this.clip = clip;
    this.speed = 0;       // smoothed, m/s
    this.still = 0;       // seconds the body has stood still
  }

  /**
   * Advance by `dt` for member `m` ({ state, act, speed, talking }). `has(name)` says whether the body
   * has that clip. Returns { clip, fade, changed }.
   */
  step(m, dt, has = () => true) {
    const raw = m.talking || m.state !== 'walk' ? 0 : m.speed || 0;
    this.speed += (raw - this.speed) * (1 - Math.exp(-SPEED_RATE * dt));
    this.still = raw > STILL ? 0 : this.still + dt;

    let want;
    if (m.talking) want = 'talk';
    else if (raw > STILL || (isWalkClip(this.clip) && this.still < STOP_AFTER)) {
      if (raw <= STILL && isWalkClip(this.clip)) want = this.clip;   // stopping: finish in the stride it is in
      else {
        const fast = this.clip === 'walk' ? this.speed > FAST_OUT : this.speed > FAST_IN;
        want = fast ? 'walk' : 'walkSlow';
        if (!has(want)) want = fast ? 'walkSlow' : 'walk';
      }
    } else {
      want = m.state === 'act' && m.act ? m.act : 'idle';
    }
    if (!has(want)) want = 'idle';

    const from = this.clip;
    if (want === from) return { clip: want, fade: 0, changed: false };
    this.clip = want;
    return { clip: want, fade: fadeBetween(from, want), changed: true };
  }

  /** The walk clip's playback rate for a clip captured at `clipSpeed` m/s. */
  timeScale(clipSpeed) {
    const s = clipSpeed > 0 ? this.speed / clipSpeed : 1;
    return Math.min(1.4, Math.max(0.5, s));
  }
}

export class Blend {
  constructor() {
    this.weights = new Map();   // clip name -> weight
    this.target = null;
    this.rate = Infinity;       // weight per second
  }

  /**
   * Fade to `name` over `fade` seconds. Returns 'fresh' when the clip was not visible and must start
   * from a new point, 'kept' when it was still fading and carries on from where it is, or 'same'.
   */
  to(name, fade) {
    if (this.target === name) return 'same';
    const fresh = !(this.weights.get(name) > 0);
    if (fresh) this.weights.set(name, 0);
    this.target = name;
    this.rate = fade > 0 ? 1 / fade : Infinity;
    return fresh ? 'fresh' : 'kept';
  }

  /** Move the weights `dt` seconds on. Returns the clips that reached zero (to be stopped). */
  step(dt) {
    const gone = [];
    const d = this.rate === Infinity ? Infinity : this.rate * dt;
    for (const [name, w] of this.weights) {
      this.weights.set(name, name === this.target ? Math.min(1, w + d) : Math.max(0, w - d));
    }
    let sum = 0;
    for (const w of this.weights.values()) sum += w;
    if (!(sum > 0)) {
      // Nothing visible: the target takes the whole body.
      for (const name of this.weights.keys()) this.weights.set(name, name === this.target ? 1 : 0);
      sum = 1;
    }
    for (const [name, w] of this.weights) {
      const n = w / sum;
      if (n <= 0 && name !== this.target) { this.weights.delete(name); gone.push(name); }
      else this.weights.set(name, n);
    }
    return gone;
  }

  /** The visible walk clip with the most weight other than `except`, or null. */
  walkShowing(except) {
    let best = null, bw = 0;
    for (const [name, w] of this.weights) if (name !== except && isWalkClip(name) && w > bw) { best = name; bw = w; }
    return best;
  }
}
