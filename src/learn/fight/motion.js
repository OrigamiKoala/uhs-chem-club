/**
 * motion.js — How a boss moves. PURE: numbers only, so the built body (`body3d.js`) and the pixel one (`view2d.js`) make the same moves
 * at the same moments, and `verify:fights` can hold that a blow lands when the rules say it does.
 *
 * Every joint is driven by a few named channels, and every channel is a sprung weight: a move sets where it should go and how hard it is
 * pulled there, so a limb is heaved back slowly, comes down fast, overshoots and settles, and a hit in the middle of it is felt.
 *
 *   L, R   lift (up +), yaw (drawn back +, reached across -), fold (bent in +)     the two sides' limbs
 *   head   nod (down +), look (side +), jaw (open +)
 *   body   sink (down +), lean (at the player +), roll, turn (yaw), x, z (toward the player +), y (off the ground)
 *   leg    stepL, stepR (a foot lifted), stride (how far through a walk)
 */

const CH = ['Llift', 'Lyaw', 'Lfold', 'Rlift', 'Ryaw', 'Rfold', 'nod', 'look', 'jaw', 'sink', 'lean', 'roll', 'turn', 'x', 'z', 'y', 'stepL', 'stepR'];
const ease = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const side = l => (l === 'armL' ? -1 : l === 'armR' ? 1 : 0);

/** Both sides at once, or one. */
const arms = (l, o) => { const out = {}; for (const s of l === 'armL' ? ['L'] : l === 'armR' ? ['R'] : ['L', 'R']) for (const k in o) out[s + k] = o[k]; return out; };

/** [gathered, struck] for a danger thrown with a limb. */
function shapes(kind, limb, reach) {
  const s = side(limb), arm = limb === 'armL' || limb === 'armR' || limb === 'both';
  if (kind === 'charge') return [{ sink: 0.34, z: -1.0, lean: -0.20, ...arms('both', { yaw: 0.8, lift: 0.3 }), nod: 0.15, jaw: 0.3 }, { z: reach, lean: 0.34, sink: 0.12, ...arms('both', { yaw: -0.8, lift: 0.1 }), nod: -0.15, jaw: 0.9 }];
  if (kind === 'sweep') return [{ ...arms(limb === 'body' ? 'both' : limb, { yaw: 1.15, lift: 0.1, fold: -0.2 }), turn: (s || 1) * 0.55, sink: 0.12, lean: -0.05 }, { ...arms(limb === 'body' ? 'both' : limb, { yaw: -1.35, lift: -0.55, fold: -0.35 }), turn: (s || 1) * -0.75, sink: 0.30, lean: 0.22, z: 0.7 }];
  if (kind === 'wall') return [{ ...arms('both', { yaw: 1.0, lift: 0.45, fold: -0.2 }), lean: -0.12, sink: -0.05, jaw: 0.5 }, { ...arms('both', { yaw: -1.15, lift: -0.35, fold: 0.1 }), lean: 0.28, sink: 0.24, z: 0.8 }];
  if (kind === 'wave') return [{ sink: -0.18, lean: -0.16, ...arms('both', { lift: 0.75, yaw: 0.2 }), nod: -0.25, stepL: 0.35 }, { sink: 0.48, lean: 0.20, ...arms('both', { lift: -0.5, yaw: -0.3 }), nod: 0.25, jaw: 0.6 }];
  if (kind === 'beam') return arm ? [{ ...arms(limb, { yaw: 0.7, lift: 0.25 }), lean: -0.12 }, { ...arms(limb, { yaw: -0.55, lift: -0.1, fold: -0.2 }), lean: 0.12, sink: 0.1 }] : [{ nod: -0.45, jaw: 0.25, lean: -0.18, ...arms('both', { yaw: 0.5, lift: -0.1 }) }, { nod: 0.16, jaw: 1, lean: 0.20, sink: 0.10, ...arms('both', { yaw: 0.7, lift: 0.2 }) }];
  if (kind === 'seeker') return [{ sink: 0.2, lean: 0.12, ...arms('both', { yaw: 0.4, fold: 0.4 }) }, { sink: -0.12, lean: -0.2, ...arms('both', { lift: 0.8, yaw: 0.6 }), nod: -0.35, jaw: 0.8 }];
  if (kind === 'bolt') return arm ? [{ ...arms(limb, { yaw: 0.95, lift: 0.55, fold: 0.5 }), turn: s * 0.35, lean: -0.10 }, { ...arms(limb, { yaw: -0.95, lift: 0.05, fold: -0.5 }), turn: s * -0.40, lean: 0.20, z: 0.3 }] : [{ nod: -0.42, lean: -0.14, sink: 0.08, jaw: 0.1 }, { nod: 0.28, lean: 0.16, z: 0.25, jaw: 0.95 }];
  // A blow on the ground.
  if (limb === 'legs') return [{ stepL: 0.9, roll: -0.10, lean: -0.10, sink: -0.05 }, { stepL: 0, sink: 0.30, lean: 0.16, z: 0.4 }];
  if (arm) return [{ ...arms(limb, { lift: 1.25, yaw: 0.35, fold: 0.6 }), turn: s * 0.28, lean: -0.18, sink: -0.06, roll: s * -0.06 }, { ...arms(limb, { lift: -0.85, yaw: -0.85, fold: -0.55 }), turn: s * -0.34, lean: 0.34, sink: 0.26, z: 0.8, roll: s * 0.05 }];
  if (limb === 'head') return [{ nod: -0.40, lean: -0.12, jaw: 0.1 }, { nod: 0.42, lean: 0.24, jaw: 0.85, z: 0.3 }];
  return [{ sink: 0.22, lean: 0.10, ...arms('both', { fold: 0.4 }) }, { sink: -0.16, lean: -0.22, ...arms('both', { lift: 0.95, yaw: 0.4 }), nod: -0.35, jaw: 0.9 }];
}

export class Motion {
  /** `flies` hangs in the air; `reach`: how far toward the player a charge carries it; `dist`: how far off the player's line is; `calm`: stand still. */
  constructor({ flies = false, reach = 4, dist = 9, calm = false } = {}) {
    this.flies = flies; this.reach = reach; this.dist = dist; this.calm = calm; this.t = 0; this.v = {}; this.dv = {}; for (const k of CH) this.v[k] = this.dv[k] = 0;
    this.moves = []; this.mode = 'idle'; this.anger = 0; this.stride = 0; this.walk = 0; this.eyeX = 0; this.foot = 0; this.shake = 0; this.glow = 1; this.flash = 0; this.home = 0; this.steps = []; this.enterT = null; this.n = 0;
  }

  /** Everything a mode holds the body to while nothing is being thrown. */
  rest() {
    const t = this.t, a = 1 + this.anger * 0.8, b = Math.sin(t * 1.55 * a), o = { sink: 0.025 * b + (this.mode === 'fight' ? 0.05 : 0), lean: 0.012 * Math.sin(t * 0.9), roll: 0.018 * Math.sin(t * 0.62), turn: 0, nod: 0.05 * Math.sin(t * 0.83 + 1), look: 0.10 * Math.sin(t * 0.41), jaw: 0.06 + 0.05 * Math.sin(t * 1.7) + this.anger * 0.12, x: 0, z: 0, y: 0, stepL: 0, stepR: 0, Llift: 0.05 * Math.sin(t * 0.77), Rlift: 0.05 * Math.sin(t * 0.77 + 2.4), Lyaw: 0.05 * Math.sin(t * 0.53 + 0.7), Ryaw: 0.05 * Math.sin(t * 0.53 + 2.9), Lfold: 0.06 * Math.sin(t * 0.94), Rfold: 0.06 * Math.sin(t * 0.94 + 1.9) };
    if (this.flies) { o.y = 0.16 * Math.sin(t * 1.3); o.Llift += 0.32 * Math.sin(t * 4.6 * a); o.Rlift += 0.32 * Math.sin(t * 4.6 * a); }
    if (this.mode === 'fight') { o.lean += 0.05; o.Lyaw -= 0.12; o.Ryaw -= 0.12; o.x = this.home; }
    if (this.mode === 'down') Object.assign(o, { sink: 0.55, lean: 0.30, nod: 0.45, jaw: 0.5, Llift: -0.7 + 0.03 * b, Rlift: -0.7 - 0.03 * b, Lyaw: -0.1, Ryaw: -0.1, y: this.flies ? -1.1 : 0, z: 0.5 });
    if (this.mode === 'broken') Object.assign(o, { sink: 0.62, lean: 0.20 + 0.02 * Math.sin(t * 21), roll: 0.05 * Math.sin(t * 17), nod: 0.3 + 0.1 * Math.sin(t * 6), jaw: 0.8, Llift: -0.6 + 0.12 * Math.sin(t * 13), Rlift: -0.6 + 0.12 * Math.sin(t * 15), y: this.flies ? -1.0 : 0, z: 0.4 });
    return o;
  }

  /** Throw something: the gathering fills `tell` seconds and the blow lands on the last of them. `hold`: how long it is kept up; `at`: where along the player's line it falls. */
  strike(kind, limb, tell, hold = 0, at = null) { if (this.calm) return; if (limb === 'legs' || kind === 'wave') this.foot ^= 1; const [a, b] = shapes(kind, limb, this.reach); const m = { kind, limb, t: 0, tell: Math.max(0.12, tell), hold, at, a: { ...a }, b: { ...b } }; if (this.foot && a.stepL) { m.a.stepR = a.stepL; m.a.stepL = 0; m.b.stepR = 0; m.a.roll = -(a.roll || 0); } this.moves.push(m); if (this.moves.length > 5) this.moves.shift(); }
  cancel() { this.moves.length = 0; }
  setMode(m) { this.mode = m; if (m !== 'fight') this.cancel(); }
  roar(dur = 1.3) { if (this.calm) return; this.moves.push({ kind: 'roar', t: 0, tell: 0.35, hold: dur, a: { sink: 0.25, lean: 0.16, nod: 0.3, ...arms('both', { fold: 0.4 }) }, b: { sink: -0.12, lean: -0.22, nod: -0.5, jaw: 1.1, ...arms('both', { lift: 0.75, yaw: 0.65 }) } }); this.roarT = dur; }
  /** Struck: `n` from 0 (a shot) to 1 (the last of a fight). */
  hit(n) { this.flash = Math.max(this.flash, 0.25 + 0.75 * n); if (this.calm) return; this.dv.lean -= 0.5 * n + 0.05; this.dv.z -= 2.4 * n; this.dv.nod -= 1.6 * n + 0.1; this.dv.roll += (this.n++ % 2 ? 1 : -1) * (0.7 * n + 0.04); this.shake = Math.max(this.shake, n); }
  enter(kind) { this.enterT = 0; this.enterKind = this.calm ? 'none' : kind; }
  get entering() { return this.enterT !== null; }

  step(dt) {
    this.t += dt; const want = this.rest(); let k = this.mode === 'down' || this.mode === 'broken' ? 60 : 38, damp = 0.72, quick = false; this.steps.length = 0;
    for (const m of this.moves) {
      m.t += dt; const u = m.t / m.tell; let w, from; const lead = Math.min(0.16, m.tell * 0.3);
      if (m.t < m.tell - lead) { w = ease(u * 1.6); from = m.a; k = Math.max(k, 55); damp = 0.85; }
      else if (m.t < m.tell + m.hold + 0.22) { w = 1; from = m.b; k = 420; damp = 0.55; }
      else { const r = 1 - ease((m.t - m.tell - m.hold - 0.22) / 0.55); w = r; from = m.b; k = Math.max(k, 60); if (r <= 0) m.over = true; }
      for (const c in from) want[c] = (want[c] || 0) * (1 - w) + (from[c] + (c === 'x' ? this.home : 0)) * w;
      if (from === m.b && (m.kind === 'charge' || m.at !== null)) { want.x = this.home + ((m.at ?? this.eyeX) - this.home) * (m.kind === 'charge' ? 0.8 : 0.62) * w; quick = true; if (m.at !== null) want.z += this.reach * 0.55 * w; }
    }
    this.moves = this.moves.filter(m => !m.over);
    // It keeps itself square to whoever it is fighting.
    want.turn += Math.atan2(this.eyeX - this.v.x, this.dist) * (this.mode === 'down' ? 0.3 : 0.85); want.look += Math.atan2(this.eyeX - this.v.x, this.dist) * 0.35;
    if (this.enterT !== null) this.arrive(dt, want);
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n, kk = this.calm ? 200 : k;
    for (let i = 0; i < n; i++) for (const c of CH) { const stiff = c === 'x' ? (quick ? 90 : 7) : kk; this.dv[c] += ((want[c] - this.v[c]) * stiff - this.dv[c] * 2 * Math.sqrt(stiff) * damp) * h; this.v[c] += this.dv[c] * h; }
    const speed = Math.hypot(this.dv.x, this.dv.z) * (this.flies ? 0 : 1); this.walk += (Math.min(1, speed / 1.6) - this.walk) * Math.min(1, dt * 8); const was = Math.floor(this.stride); this.stride += Math.min(speed, 3.2) * dt * 0.95; if (Math.floor(this.stride) !== was && this.walk > 0.3) this.steps.push('step');
    this.flash = Math.max(0, this.flash - dt * 5); this.shake = Math.max(0, this.shake - dt * 2.4); if (this.roarT > 0) this.roarT -= dt;
  }

  arrive(dt, want) {
    const was = this.enterT; this.enterT += dt; const t = this.enterT, set = (c, v) => { this.v[c] = v; this.dv[c] = 0; want[c] = v; }; const end = () => { this.enterT = null; };
    if (this.enterKind === 'none') return end();
    if (this.enterKind === 'drop') { const T = 1.0; if (t < T) { set('y', 15 * (1 - (t / T) ** 2)); want.Llift = want.Rlift = 1.1; want.sink = -0.2; } else { if (was < T) { set('y', 0); this.dv.sink = 7; this.dv.lean = 2.4; this.steps.push('land'); } if (t > T + 0.5) end(); } }
    else if (this.enterKind === 'glide') { const T = 2.0; if (t < T) { const u = 1 - ease(t / T); set('y', 8 * u); set('z', -5 * u); set('x', 5 * u * Math.sin(t * 1.4)); } else end(); }
    else { const T = 2.6; if (t < T) { set('z', -4.6 * (1 - t / T)); this.dv.z = 1.77; } else { this.steps.push('step'); end(); } }
  }
}
