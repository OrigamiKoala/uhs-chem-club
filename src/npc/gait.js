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
 * Gait  picks the clip. A body that arrives at its post, or is spoken to, stops at once; one that is held
 *       up on its way counts as stopped only once it has stood still for STOP_AFTER seconds; any movement
 *       starts the walk again at once (so feet never slide). Walk against slow walk is chosen
 *       on a smoothed speed with a gap between the two thresholds, so it does not flip back and forth.
 * Blend holds each clip's weight. Every clip but the current one fades out at the rate it was given; the
 *       current one takes the rest, so the weights always sum to one (below one the body would be pulled
 *       towards its bind pose, the T-shape it was modelled in) and every fade ends when it was planned to.
 *       A clip still fading out keeps playing from where it is when asked for again: nothing restarts
 *       while it is still visible. A walk clip that starts while another walk clip is visible starts at
 *       the same point of the stride.
 * Stops and starts. Fading a mid-stride walk straight into a standing clip drags the feet together across
 *       the ground and, half way, shows a body frozen in a half-step. So a stop is timed (`stopPlan`): the
 *       walk plays on to the next frame where the feet pass each other (`NPC_STRIDE` in `models.js`) and its
 *       weight reaches zero on exactly that frame, which reads as the closing step of someone halting. A walk
 *       that starts from standing starts on such a frame too (`startPhase`).
 * ClipPlayer holds one body's clip times, rates and Blend; the figure's animation actions only sample it.
 */

export const WALK_CLIPS = Object.freeze(['walk', 'walkSlow']);
export const isWalkClip = name => WALK_CLIPS.includes(name);

/** Seconds a body must stand still before it leaves its walk. */
export const STOP_AFTER = 0.2;
/** Below this (m/s) the simulation's speed counts as standing still. */
const STILL = 0.08;
/** Smoothed speed (m/s) above which the full walk is used, and below which it gives way to the slow walk. */
const FAST_IN = 0.72, FAST_OUT = 0.52;
/** The fastest a walk clip plays: past this a walk looks like a scuttle. Scripted walks are held under it. */
export const TIME_SCALE_MAX = 1.6;
/** How quickly the smoothed speed follows the simulation's (per second). */
const SPEED_RATE = 6;

/** Cross-fade times (s) between kinds of clip. */
export const FADE = Object.freeze({
  start: 0.3,      // standing to walking
  stop: 0.45,      // walking to standing, longest (see stopPlan)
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

/** Shortest stop (s): a closing step quicker than this looks like a twitch. */
const STOP_MIN = 0.22;

/**
 * How to stop a walk clip at `phase` (0-1 of a clip `duration` s long) whose feet pass at `passings`:
 * play it on at `timeScale` while it fades out over `fade` seconds, so it reaches the next passing frame
 * as its weight reaches zero. `end` is that frame's phase.
 */
export function stopPlan(phase, passings, duration) {
  let gap = Infinity, end = phase;
  for (const p of passings || []) {
    const g = ((p - phase) % 1 + 1) % 1;
    if (g < gap) { gap = g; end = p; }
  }
  if (gap === Infinity) return { fade: FADE.stop, timeScale: 1, end: phase };
  const remaining = gap * duration;
  const fade = Math.min(FADE.stop, Math.max(STOP_MIN, remaining));
  return { fade, timeScale: remaining / fade, end };
}

/** The phase a walk starts on from standing: the first frame where the feet pass. */
export const startPhase = passings => (passings && passings.length ? passings[0] : 0);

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
    else if (raw > STILL || (m.state === 'walk' && isWalkClip(this.clip) && this.still < STOP_AFTER)) {
      if (raw <= STILL && isWalkClip(this.clip)) want = this.clip;   // stopping: finish in the stride it is in
      else {
        const fast = this.clip === 'walk' ? this.speed > FAST_OUT : this.speed > FAST_IN;
        want = fast ? 'walk' : 'walkSlow';
        if (!has(want)) want = fast ? 'walkSlow' : 'walk';
      }
    } else if (m.state === 'act' && m.act) {
      want = m.act;
    } else {
      // On the way but standing (setting off, held up): keep whatever standing clip is showing.
      want = isWalkClip(this.clip) || this.clip === 'talk' ? 'idle' : this.clip;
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
    return Math.min(TIME_SCALE_MAX, Math.max(0.5, s));
  }
}

export class Blend {
  constructor() {
    this.weights = new Map();   // clip name -> weight
    this.target = null;
    this.rate = Infinity;       // weight per second the target fades in at
    this.outRate = new Map();   // clip name -> weight per second it fades out at, fixed when it stopped being the target
  }

  /**
   * Fade to `name` over `fade` seconds. Returns 'fresh' when the clip was not visible and must start
   * from a new point, 'kept' when it was still fading and carries on from where it is, or 'same'.
   */
  to(name, fade) {
    if (this.target === name) return 'same';
    const fresh = !(this.weights.get(name) > 0);
    if (fresh) this.weights.set(name, 0);
    const rate = fade > 0 ? 1 / fade : Infinity;
    if (this.target !== null) this.outRate.set(this.target, rate);
    this.outRate.delete(name);
    this.target = name;
    this.rate = rate;
    return fresh ? 'fresh' : 'kept';
  }

  /**
   * Move the weights `dt` seconds on. Every clip but the target fades out at the rate it was given when it
   * stopped being the target; the target holds whatever weight is left, so the weights always sum to one
   * and each fade ends exactly when it was planned to. Returns the clips that reached zero (to be stopped).
   */
  step(dt) {
    const gone = [];
    let others = 0;
    for (const [name, w] of this.weights) {
      if (name === this.target) continue;
      const r = this.outRate.get(name) ?? this.rate;
      const n = r === Infinity ? 0 : Math.max(0, w - r * dt);
      if (n <= 0) { this.weights.delete(name); this.outRate.delete(name); gone.push(name); }
      else { this.weights.set(name, n); others += n; }
    }
    if (this.target !== null) this.weights.set(this.target, Math.max(0, 1 - others));
    return gone;
  }

  /** The visible walk clip with the most weight other than `except`, or null. */
  walkShowing(except) {
    let best = null, bw = 0;
    for (const [name, w] of this.weights) if (name !== except && isWalkClip(name) && w > bw) { best = name; bw = w; }
    return best;
  }
}

/**
 * The clips of one body, played without THREE: each visible clip's time and playback rate, and the Blend.
 * `three/npc/figures.js` copies its times and weights onto the body's animation actions every frame, and
 * `tools/verify-npc.mjs` runs the same object, so the check sees exactly what the bodies do.
 *
 * @param {object} durations  clip name -> length (s)
 * @param {object} stride     walk clip name -> phases where the feet pass (`NPC_STRIDE`)
 */
export class ClipPlayer {
  constructor(durations, stride = {}, random = Math.random) {
    this.durations = durations;
    this.stride = stride;
    this.random = random;
    this.blend = new Blend();
    this.clips = new Map();   // name -> { time, scale }
    this.ended = new Map();
  }

  has(name) { return this.durations[name] > 0; }
  phase(name) {
    const c = this.clips.get(name);
    return c ? c.time / this.durations[name] : 0;
  }
  get target() { return this.blend.target; }

  /**
   * Fade to `name` over `fade` s. Leaving a walk for a standing clip ignores `fade` and stops the walk on its
   * next feet-together frame (`stopPlan`). Returns false when the body has no such clip.
   */
  play(name, fade) {
    if (!this.has(name)) return false;
    const from = this.blend.target;
    if (from === name) return true;
    if (from && isWalkClip(from) && !isWalkClip(name) && this.clips.has(from)) {
      const plan = stopPlan(this.phase(from), this.stride[from], this.durations[from]);
      fade = plan.fade;
      const c = this.clips.get(from);
      c.scale = plan.timeScale;
      c.left = plan.timeScale * plan.fade;   // clip-seconds to the feet-together frame, where it holds
      c.stopAt = plan.end * this.durations[from];
    }
    const how = this.blend.to(name, fade);
    if (how === 'kept') {
      const c = this.clips.get(name);
      if (c) { delete c.stopAt; delete c.left; if (!(c.scale > 0)) c.scale = 1; }
    }
    if (how === 'fresh') {
      const dur = this.durations[name];
      const other = this.blend.walkShowing(name);
      let phase;
      if (isWalkClip(name)) phase = other ? this.phase(other) : startPhase(this.stride[name]);
      else phase = this.random();
      this.clips.set(name, { time: phase * dur, scale: 1 });
    }
    return true;
  }

  /** Playback rate of a visible clip (a walk follows the body's speed). */
  setScale(name, scale) {
    const c = this.clips.get(name);
    if (c) c.scale = scale;
  }

  /** Move `dt` s on. Returns the clips that faded out. */
  tick(dt) {
    for (const [name, c] of this.clips) {
      const dur = this.durations[name];
      if (c.stopAt !== undefined) {
        c.left -= c.scale * dt;
        if (c.left <= 0) { c.time = c.stopAt; c.scale = 0; continue; }
      }
      c.time = ((c.time + c.scale * dt) % dur + dur) % dur;
    }
    const gone = this.blend.step(dt);
    this.ended = new Map();   // name -> the phase it faded out on (read by the check)
    for (const name of gone) {
      this.ended.set(name, this.phase(name));
      this.clips.delete(name);
    }
    return gone;
  }
}
