/**
 * lab/gesture.js — What a hand's movement does: how far a bottle is tipped, how fast it then pours, how far a tap is open.
 *
 * The controls follow the owner's `reaction-chamber` (`bench/handling_math.ts`, `pipetting_math.ts`, `titration_math.ts`): carry a thing over another and it locks on; drag up to
 * tip it, farther for faster, and let go to stop; a pipet draws on the way up and lets go on the way down; a tap's lever opens upward and stays where it is left, and a click on
 * it is one drop. Pure sums over the bench's state, so `verify:labs` can pour with them too.
 */
import { keysFor, wareOf, isVessel, DROP } from './bench.js';
import { tippedLevel } from './ware.js';
import { TOOL_SIZE } from './layout.js';

export const TILT_MAX = 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
/** Flow against how far past the pouring point a thing is tipped: a trickle first, then a quick climb over 0.6 rad. */
export const flowRate = (excess, lo, hi) => (excess > 0 ? smooth(excess / 0.025) * lo * (hi / lo) ** clamp(excess / 0.6, 0, 1) : 0);
/** mL/s through a tap opened this far, 0 to 1. */
export const tapFlow = (open, kind = 'buret') => (open <= 0.03 ? 0 : (kind === 'sep' ? 10 : 1.8) * ((open - 0.03) / 0.97) ** 2.2);
/** Pixels that swing a tap's lever from shut to wide open. */
export const LEVER_PX = 170;
export const flowWord = q => (q <= 0 ? '' : q < 0.12 ? 'Drop by drop' : q < 0.5 ? 'Fast drops' : q < 4 ? 'Thin stream' : 'Stream');

/** The tilt at which what is inside first stands as high as the lip. */
export function onsetTilt(i) {
  const w = wareOf(i); if (i.kind === 'jar') return 0.8; if (!w.levelOf) return 0.7; const ml = i.bottle ? w.cap * 0.72 : Math.max(0.2, i.c.ml); let lo = 0.1; let hi = 1.75;
  for (let k = 0; k < 12; k++) { const t = (lo + hi) / 2; if (tippedLevel(w, ml, t) < w.h * Math.cos(t) - (w.rim || w.R) * Math.sin(t)) lo = t; else hi = t; } return hi;
}

/**
 * What carrying `a` to `b` would do: { kind, verb, lo, hi, onset } or null.
 * kind: pour (mL/s), powder (g/s), drops, tip (all at once), pipet, place (happens when it is let go). `low`: the finger is on the lower half of a stand.
 */
export function modeFor(s, a, b, low = false) {
  const keys = keysFor(s, a, b); if (!keys.length) return null; const A = s.items[a]; const B = s.items[b]; const has = id => keys.find(k => k.id === id); const put = has('put');
  if (put && (low || !has('pour'))) return { kind: 'place', key: put };
  if (has('draw') || has('drain')) return { kind: 'pipet', onset: 0 };
  if (has('tip')) return { kind: 'tip', verb: 'tip', onset: 0.95 };
  if (A?.kind === 'dropper' && has('pour')) return { kind: 'drops', verb: 'pour', onset: 0.12 };
  if (has('scoop')) { const g = A.scoop || 0.5; return { kind: 'powder', verb: 'scoop', lo: g / 40, hi: g * 2.2, onset: 0.8 }; }
  if (has('back')) return { kind: 'powder', verb: 'back', lo: 0.01, hi: 0.4, onset: 0.8 };
  const flow = has('pour') || has('filter') || has('wash');
  if (flow) { const w = wareOf(A); const mouth = B ? wareOf(B) : null; const wide = mouth ? (mouth.kind === 'cuvette' ? 0.5 : mouth.rim || mouth.R) : 3.8; const hi = Math.min(30, clamp(12 * (w.rim || 1), 5, 30), 3 + wide * 9); return { kind: 'pour', verb: flow.id, lo: 0.25, hi: A.conc ? 1.5 : hi, onset: A.kind === 'wash' ? 0.5 : onsetTilt(A) }; }
  return { kind: 'place', key: keys[0] };
}
/** Keys still worth a button once movement has taken over pouring. */
export const plainKeys = keys => keys.filter(k => !['pour', 'scoop', 'back', 'filter', 'wash', 'tap', 'rinse-with'].includes(k.id) && !(k.id === 'tip' && !k.v));

/** One thing held over another, and how far it is tipped. */
export class Grip {
  constructor(s, a, b, mode) { this.a = a; this.b = b; this.mode = mode; this.want = 0; this.tilt = 0; this.signal = 0; this.rate = 0; this.acc = 0; this.t = 0; this.spent = false; }
  /** Where the finger is on the glass: the first pixels take it to the pouring point, the rest are fine. */
  lock(y, H) { const fine = clamp(0.15 * H, 70, 140); const k = clamp((y - 10) / (60 + 0.7 * fine), 0.4, 1); this.y0 = y; this.pre = 60 * k; this.fine = fine * k; }
  finger(y, slow = false) {
    if (this.mode.kind === 'pipet') { const d = this.y0 - y; const m = Math.max(0, Math.abs(d) - 10); this.signal = Math.sign(d) * smooth(m / 120) * (slow ? 0.25 : 1); return; }
    if (y > this.y0) this.y0 = y; const d = this.y0 - y; const on = this.mode.onset; this.want = this.mode.kind === 'drops' ? clamp(d / this.fine, 0, 1.3) : d <= this.pre ? on * d / this.pre : Math.min(TILT_MAX, on + (d - this.pre) / this.fine * (slow ? 0.3 : 1));
  }
  /** The same from a slide, 0 to 1. */
  slide(v) { const on = this.mode.onset; this.want = this.mode.kind === 'drops' ? v * 1.3 : v < 0.35 ? on * v / 0.35 : Math.min(TILT_MAX, on + (v - 0.35) / 0.65 * 0.7); }
  get slid() { const on = this.mode.onset; return this.mode.kind === 'drops' ? this.want / 1.3 : this.want <= on ? this.want / on * 0.35 : Math.min(1, 0.35 + (this.want - on) / 0.7 * 0.65); }
  rest() { this.want = 0; this.signal = 0; }
  /** Time goes by: eases the tilt and returns the act that follows, if one does. */
  step(dt, s) {
    const m = this.mode; const A = s.items[this.a]; this.tilt += (this.want - this.tilt) * (1 - Math.exp(-dt * (this.want > this.tilt ? 9 : 14))); this.t += dt; const act = (verb, x = {}) => ({ do: verb, a: this.a, b: this.b, ...x }); this.rate = 0; if (!A) return null;
    if (m.kind === 'pipet') { const V = wareOf(A).nominal; const q = Math.abs(this.signal); if (q < 0.01 || (this.signal > 0 ? A.c.ml >= V * 0.995 : A.c.ml < 0.01)) return null; this.rate = V / 40 * 24 ** q; this.acc += this.rate * dt; if (this.t < 0.08) return null; const n = this.acc; this.acc = 0; this.t = 0; return act(this.signal > 0 ? 'draw' : 'drain', { n }); }
    if (m.kind === 'tip') { if (this.tilt < 0.9) { this.spent = false; return null; } if (this.spent) return null; this.spent = true; return act('tip'); }
    if (m.kind === 'drops') { const x = this.tilt - 0.12; if (x <= 0) return null; const per = 0.5 * 10 ** clamp(x / 0.9, 0, 1); this.rate = per * DROP; this.acc += per * dt; if (this.acc < 1) return null; this.acc -= 1; return act('pour', { n: DROP }); }
    if (m.kind === 'pour' || m.kind === 'powder') {
      if (m.verb !== 'scoop' && m.verb !== 'back' && !A.bottle && A.kind !== 'wash') { const on = onsetTilt(A); m.onset += (on - m.onset) * Math.min(1, dt * 6); }
      this.rate = flowRate(this.tilt - m.onset, m.lo, m.hi); if (!this.rate) return null; this.acc += this.rate * dt; if (m.kind === 'powder') { if (this.t < 0.1) return null; } else if (this.rate < 0.5 ? this.acc < DROP : this.t < 0.09 || this.acc < DROP) return null;
      let n = m.kind === 'pour' && this.rate < 0.5 ? DROP : this.acc; this.acc -= n; if (this.acc < 0) this.acc = 0; this.t = 0; if (m.kind === 'pour' && !A.bottle && A.c.ml - n < 0.25) n = 1e3; return act(m.verb, { n });
    }
    return null;
  }
}

/** A tap left open goes on running: one act for each drop, or for each tenth of a second of stream. */
export class Tap {
  constructor(id, kind) { this.id = id; this.kind = kind; this.open = 0; this.acc = 0; this.t = 0; }
  step(dt) { const q = tapFlow(this.open, this.kind); if (!q) { this.acc = 0; return null; } this.acc += q * dt; this.t += dt; if (q < 0.5 ? this.acc < DROP : this.t < 0.09) return null; const n = q < 0.5 ? DROP : this.acc; this.acc -= n; this.t = 0; return { do: 'tap', a: this.id, n }; }
}

/** Keys and knobs on the instruments themselves: where a finger finds them, in centimeters from the foot, and what they do. */
export const CONTROLS = {
  balance: [{ x: -6.3, y: 3, z: 8.8, r: 2.9, act: { do: 'tare' }, hint: 'Zero the balance' }],
  hotplate: [{ x: 0, y: 4.4, z: 9, r: 2.4, knob: true, hint: 'Click or drag to turn the heat' }],
  spectro: [{ x: -10.5, y: 4.5, z: 10.3, r: 1.5, act: { do: 'blank' }, hint: 'Set this liquid to zero' }, { x: -7.6, y: 4.5, z: 10.3, r: 1.5, act: { do: 'nm', n: -10 }, again: true, hint: '10 nm down' }, { x: -4.7, y: 4.5, z: 10.3, r: 1.5, act: { do: 'nm', n: 10 }, again: true, hint: '10 nm up' }],
  watch: [{ x: 0, y: 8, z: 0, r: 2.8, act: { do: 'start' }, hint: 'Start the clock' }]
};
/** The same keys on a drawn instrument's face: [x, y, width, height] in centimeters, from the middle of its foot. */
export const FACE = {
  balance: [{ at: [3.9, 1, 4.3, 2.4], name: 'ZERO' }], hotplate: [{ at: [-6.6, 1, 6, 6], knob: true }], watch: [{ at: [-3.3, 0.9, 6.6, 2.5], name: 'START' }],
  spectro: [{ at: [8.6, 0.9, 4.4, 2.3], name: 'ZERO' }, { at: [-2.8, 0.9, 2.3, 2.3], name: '-' }, { at: [5.4, 0.9, 2.3, 2.3], name: '+' }]
};
/** A tap's lever, from the foot of its stand. */
export const leverAt = i => { const w = wareOf(i); return w.stand ? { x: 1.4, y: w.lift + (w.kind === 'sep' ? 3.6 : 7), z: 0, r: 2.2 } : null; };

/** Side to side, and back, and back again: a hand that swirls. */
export class Shake {
  constructor() { this.clear(); }
  clear() { this.x = null; this.way = 0; this.turns = []; }
  move(x, t) { if (this.x === null) { this.x = x; return false; } const d = x - this.x; if (Math.abs(d) < 12) return false; const way = Math.sign(d); this.x = x; if (way !== this.way) { if (this.way) this.turns.push(t); this.way = way; } this.turns = this.turns.filter(q => t - q < 1400); if (this.turns.length < 3) return false; this.turns = this.turns.slice(-1); return true; }
}

/** The thing a finger carrying `a` has reached: { id, mode } for the nearest one that takes it. `at(id)` gives its box in pixels { x, w, top, base, k }. */
export function reach(s, a, x, y, at) {
  let best = null; for (const id of [...Object.keys(s.items), ...Object.keys(s.tools)]) {
    if (id === a) continue; const b = at(id); if (!b) continue; const i = s.items[id]; const stand = i && wareOf(i).stand; const side = b.w + (i ? 3 * b.k : 0); const head = (i ? 9 : 12) * b.k; if (Math.abs(x - b.x) > side || y > b.base + 1.5 * b.k || y < b.top - head) continue;
    const low = stand ? y > b.base - 34 * b.k : false; const mode = modeFor(s, a, id, low); if (!mode) continue; const far = Math.abs(x - b.x) / Math.max(20, side) + Math.max(0, b.top - y, y - b.base) / (20 * b.k) + (mode.kind === 'place' ? 0.15 : 0); if (!best || far < best.far) best = { id, mode, far };
  } return best;
}
export const sized = kind => TOOL_SIZE[kind]; void isVessel;
