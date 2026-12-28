/**
 * score.js — What an assault sounds like. Everything is made on the spot with Web Audio, as the rest of the game's sound is
 * (`audio/soundscape.js`), and follows its volume controls: the music the ambience, the blows the effects.
 *
 * The music is a pattern of sixteen steps with layers that come in as the fight heats up (`heat` 0..1: how well the player is doing, how hurt the
 * boss is, how close to going down either of them stands), so a fight that is going well sounds like one.
 */
import { soundscape } from '../../audio/soundscape.js';
import { session } from '../../session.js';

const N = s => 73.42 * 2 ** (s / 12);   // semitones over a low D
/** The ground each four bars stand on, and the run over it (a minor scale with a flat second: it leans on what is under it). */
const ROOTS = [0, 0, -4, 1], RUN = [0, 12, 7, 12, 0, 12, 8, 7, 0, 12, 7, 13, 0, 12, 10, 8], LEAD = [24, null, null, 25, null, null, 20, null, 19, null, null, 20, null, 15, null, null];

export class Score {
  constructor({ bpm = 128, key = 0 } = {}) { this.bpm = bpm; this.key = key; this.heat = 0.2; this.n = 0; this.timer = null; this.dead = false; this.last = {}; }
  get ctx() { return soundscape.ctx; }
  ready() { if (this.dead) return false; if (!soundscape.ctx) soundscape.initContext?.(); return Boolean(soundscape.ctx && soundscape.ctx.state === 'running'); }
  noise() { const c = this.ctx; if (Score.buf?.ctx === c) return Score.buf.b; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; Score.buf = { ctx: c, b }; return b; }

  /* ------------------------------------------------------------ voices */

  tone(t, { f, to = f, dur = 0.2, type = 'sine', gain = 0.3, a = 0.004, out = null, cut = 0, q = 1, detune = 0, bend = dur }) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(Math.max(20, f), t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + bend);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); let n = o; if (cut) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(60, cut * 0.35), t + dur); l.Q.value = q; o.connect(l); n = l; } n.connect(g); g.connect(out || soundscape.effectsGain); o.start(t); o.stop(t + dur + 0.03);
  }
  hiss(t, { dur = 0.2, f = 1200, to = f, q = 0.8, type = 'bandpass', gain = 0.3, a = 0.002, out = null }) {
    const c = this.ctx, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise(); s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (to !== f) l.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(l); l.connect(g); g.connect(out || soundscape.effectsGain); s.start(t, Math.random()); s.stop(t + dur + 0.03);
  }

  /* ------------------------------------------------------------ the music */

  start() { if (!this.ready() || this.timer) return; const c = this.ctx; this.bus = c.createGain(); this.bus.gain.setValueAtTime(0.0001, c.currentTime); this.bus.gain.exponentialRampToValueAtTime(0.9, c.currentTime + 0.4); const k = c.createDynamicsCompressor(); k.threshold.value = -18; k.ratio.value = 4; this.bus.connect(k); soundscape.duckBed?.(true); this.out = c.createGain(); this.out.gain.value = (session.sound?.ambience ?? 60) / 100 * 0.62; k.connect(this.out); this.out.connect(soundscape.masterGain); this.comp = k; this.at = c.currentTime + 0.08; this.n = 0; this.timer = setInterval(() => this.ahead(), 40); this.ahead(); }
  ahead() { if (this.dead || !this.ctx) return; const c = this.ctx, step = 60 / this.bpm / 4; if (this.at < c.currentTime - 0.3) this.at = c.currentTime + 0.05; while (this.at < c.currentTime + 0.16) { if (!this.hush) this.bar(this.n, this.at, step); this.n++; this.at += step; } }
  bar(n, t, step) {
    const i = n % 16, bar = Math.floor(n / 16), root = ROOTS[Math.floor(bar / 2) % 4] + this.key, h = this.heat, out = this.bus;
    // Drums: a deep drum on the beat; heat fills the gaps between.
    if (i === 0 || i === 6 || i === 10 || (h > 0.55 && (i === 3 || i === 13))) { this.tone(t, { f: 128, to: 41, bend: 0.09, dur: 0.30, gain: 0.85, out }); this.hiss(t, { dur: 0.03, f: 2600, gain: 0.16, out }); }
    if (i === 4 || i === 12) { this.hiss(t, { dur: 0.17, f: 1700, q: 0.5, gain: 0.34 + 0.12 * h, out }); this.tone(t, { f: 205, to: 130, dur: 0.12, type: 'triangle', gain: 0.30, out }); }
    if (h > 0.25 && (i % 2 === 0 || h > 0.7)) this.hiss(t, { dur: i % 4 === 2 ? 0.07 : 0.03, f: 8200, type: 'highpass', gain: 0.055 + 0.05 * h, out });
    if (bar % 4 === 3 && i >= 12) this.tone(t, { f: 160 - (i - 12) * 22, to: 60, dur: 0.20, gain: 0.5, out });
    // The bass runs under everything.
    const b = RUN[i]; if (h > 0.4 || i % 2 === 0) { this.tone(t, { f: N(root + b - 12), type: 'sawtooth', dur: step * 1.5, gain: 0.23, cut: 340 + 1500 * h, q: 5, out }); }
    // Low brass on the turn of each bar, and a figure over it when it is going well.
    if (i === 0 || (h > 0.6 && i === 11)) for (const d of [-9, 7]) for (const k of [0, 7, 12]) this.tone(t, { f: N(root + k), type: 'sawtooth', dur: step * (i ? 3 : 7), a: 0.03, gain: 0.055 + 0.05 * h, cut: 700 + 1300 * h, detune: d, out });
    const l = LEAD[i]; if (h > 0.62 && l !== null && bar % 2) for (const d of [-6, 6]) this.tone(t, { f: N(root + l), type: 'square', dur: step * 2.2, a: 0.01, gain: 0.038, cut: 2400, detune: d, out });
  }
  /** Drop out for a beat, and come back in. */
  breath(sec) { this.hush = true; clearTimeout(this.hushT); this.hushT = setTimeout(() => { this.hush = false; this.n = Math.ceil(this.n / 16) * 16; }, sec * 1000); }
  slow(on) { if (!this.bus) return; const t = this.ctx.currentTime; this.bus.gain.cancelScheduledValues(t); this.bus.gain.setTargetAtTime(on ? 0.35 : 0.9, t, 0.05); }
  stop(sec = 0.8) { clearInterval(this.timer); this.timer = null; if (this.bus && this.ctx) { const t = this.ctx.currentTime, b = this.bus, k = this.comp, o = this.out; soundscape.duckBed?.(false); b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0.0001, t, sec / 4); setTimeout(() => { b.disconnect(); k.disconnect(); o.disconnect(); }, sec * 1000 + 300); } this.bus = null; }

  /* ------------------------------------------------------------ the blows */

  play(name, k = 1) {
    if (!this.ready()) return; const t = this.ctx.currentTime + 0.002; const now = this.ctx.currentTime; if (now - (this.last[name] || 0) < 0.035) return; this.last[name] = now; const T = o => this.tone(t + (o.wait || 0), o), H = o => this.hiss(t + (o.wait || 0), o);
    switch (name) {
      case 'shot': T({ f: 560 + Math.random() * 60, to: 130, dur: 0.09, type: 'sawtooth', gain: 0.13, cut: 3200 }); H({ dur: 0.05, f: 3400, gain: 0.10 }); break;
      case 'body': H({ dur: 0.05, f: 900, gain: 0.10 }); break;
      case 'weak': T({ f: 1480, to: 1960, dur: 0.07, type: 'triangle', gain: 0.17 }); H({ dur: 0.05, f: 4800, gain: 0.09 }); break;
      case 'jam': T({ f: 210, to: 70, dur: 0.35, type: 'square', gain: 0.14, cut: 900 }); H({ dur: 0.7, f: 5200, to: 1600, gain: 0.13 }); break;
      case 'cool': T({ f: 660, dur: 0.06, type: 'triangle', gain: 0.12 }); T({ wait: 0.06, f: 990, dur: 0.09, type: 'triangle', gain: 0.12 }); break;
      case 'dash': H({ dur: 0.22, f: 700, to: 2600, gain: 0.26, q: 0.6, a: 0.02 }); break;
      case 'jump': H({ dur: 0.16, f: 500, to: 1300, gain: 0.13 }); break;
      case 'land': T({ f: 95, to: 50, dur: 0.12, gain: 0.3 }); break;
      case 'guard': H({ dur: 0.08, f: 2600, to: 1200, gain: 0.12 }); break;
      case 'cue': T({ f: 1318, dur: 0.16, type: 'triangle', gain: 0.17 }); T({ f: 1976, dur: 0.12, type: 'sine', gain: 0.10 }); break;
      case 'warn': T({ f: 196, to: 233, dur: 0.18, type: 'sawtooth', gain: 0.10, cut: 900 }); break;
      case 'parry': for (const f of [830, 1245, 2217, 3320]) T({ f, dur: 0.55, type: 'triangle', gain: 0.17 }); H({ dur: 0.10, f: 6000, gain: 0.34 }); T({ f: 150, to: 45, dur: 0.25, gain: 0.6 }); break;
      case 'perfect': T({ f: 330, to: 1320, dur: 0.5, type: 'sine', gain: 0.2, a: 0.03 }); H({ dur: 0.6, f: 5200, to: 420, gain: 0.2, a: 0.02 }); break;
      case 'hurt': T({ f: 180, to: 48, dur: 0.4, type: 'sawtooth', gain: 0.42, cut: 900 }); H({ dur: 0.28, f: 600, to: 160, gain: 0.5 }); break;
      case 'slam': T({ f: 92 * (1.1 - 0.1 * k), to: 28, dur: 0.55, gain: 0.85 * Math.min(1, k) }); H({ dur: 0.42, f: 420, to: 90, type: 'lowpass', gain: 0.7 * Math.min(1, k) }); H({ wait: 0.05, dur: 0.5, f: 2400, to: 700, gain: 0.08 }); break;
      case 'step': T({ f: 70, to: 30, dur: 0.3, gain: 0.5 }); H({ dur: 0.2, f: 260, type: 'lowpass', gain: 0.32 }); break;
      case 'launch': T({ f: 240, to: 70, dur: 0.24, type: 'sawtooth', gain: 0.18, cut: 1400 }); H({ dur: 0.25, f: 1000, to: 300, gain: 0.25 }); break;
      case 'sweep': H({ dur: 0.45, f: 260, to: 1500, gain: 0.42, a: 0.14, q: 0.9 }); break;
      case 'wave': H({ dur: 0.9, f: 130, to: 520, type: 'lowpass', gain: 0.55, a: 0.10 }); break;
      case 'arc': for (let i = 0; i < 5; i++) H({ wait: i * 0.03, dur: 0.04, f: 3000 + 2500 * Math.random(), gain: 0.3 }); T({ f: 110, to: 60, dur: 0.2, type: 'sawtooth', gain: 0.2, cut: 2200 }); break;
      case 'beam': H({ dur: 1.9 * k, f: 900, to: 620, gain: 0.34, a: 0.08, q: 0.5 }); T({ f: 74, dur: 1.9 * k, type: 'sawtooth', gain: 0.18, cut: 700, a: 0.05 }); break;
      case 'pop': T({ f: 700, to: 120, dur: 0.16, type: 'square', gain: 0.16, cut: 2600 }); H({ dur: 0.2, f: 1500, to: 500, gain: 0.26 }); break;
      case 'crack': case 'broken': T({ f: 130, to: 32, dur: 0.7, gain: 0.8 }); H({ dur: 0.6, f: 2000, to: 240, gain: 0.55 }); for (const f of [415, 622, 932]) T({ f, to: f * 0.8, dur: 0.6, type: 'triangle', gain: 0.10 }); break;
      case 'down': T({ f: 240, to: 34, dur: 1.2, type: 'sawtooth', gain: 0.34, cut: 1200 }); H({ dur: 0.9, f: 700, to: 110, type: 'lowpass', gain: 0.6 }); T({ wait: 0.75, f: 74, to: 28, dur: 0.6, gain: 0.8 }); break;
      case 'roar': for (const d of [-22, 0, 17]) T({ f: 88 * k, to: 47 * k, dur: 1.25, type: 'sawtooth', gain: 0.20, cut: 1500, a: 0.10, detune: d, q: 3 }); H({ dur: 1.3, f: 480, to: 230, gain: 0.42, a: 0.12, q: 0.7 }); break;
      case 'burst': T({ f: 60, to: 900, bend: 0.12, dur: 0.6, type: 'sawtooth', gain: 0.32, cut: 5000 }); H({ dur: 0.7, f: 3200, to: 300, gain: 0.55 }); T({ wait: 0.08, f: 110, to: 30, dur: 0.6, gain: 0.8 }); break;
      case 'finisher': T({ f: 48, to: 1200, bend: 0.3, dur: 0.9, type: 'sawtooth', gain: 0.4, cut: 6000 }); H({ wait: 0.12, dur: 1.6, f: 3600, to: 90, gain: 0.8 }); T({ wait: 0.16, f: 120, to: 24, dur: 1.5, gain: 1 }); for (const f of [146.8, 220, 293.7, 440]) T({ wait: 0.2, f, dur: 2.0, type: 'triangle', gain: 0.10, a: 0.05 }); break;
      case 'heart': T({ f: 62, to: 40, dur: 0.13, gain: 0.5 }); T({ wait: 0.17, f: 56, to: 36, dur: 0.14, gain: 0.38 }); break;
      case 'floored': T({ f: 220, to: 30, dur: 1.4, type: 'sawtooth', gain: 0.4, cut: 700 }); H({ dur: 0.8, f: 380, to: 80, type: 'lowpass', gain: 0.6 }); break;
      case 'won': [0, 7, 12, 16, 19].forEach((s, i) => T({ wait: i * 0.07, f: N(24 + this.key + s), dur: 1.2, type: 'triangle', gain: 0.13 })); break;
      default:
    }
  }
  /** The sound of one thing the rules said happened. */
  event(e, s) {
    const h = e.h; switch (e.type) {
      case 'shot': this.play('shot'); if (e.on === 'weak') this.play('weak'); else if (e.on) this.play('body'); break;
      case 'tell': if (h.kind === 'charge' || h.kind === 'wall' || h.kind === 'beam') this.play('warn'); break;
      case 'land_blow': if (h.kind === 'sweep') this.play('sweep'); else if (h.kind === 'beam') this.play('beam', h.stay / 1.9); else if (h.kind === 'wave') this.play('wave'); else if (h.look === 'arc') this.play('arc'); else this.play('slam', h.look === 'slam' || h.kind !== 'zone' ? 1 : 0.6); break;
      case 'dash': case 'jump': case 'land': case 'guard': case 'jam': case 'cool': case 'parry': case 'hurt': case 'crack': case 'down': case 'burst': case 'broken': case 'floored': case 'finisher': this.play(e.type); if (e.type === 'broken') this.breath(9); if (e.type === 'floored') this.breath(3); break;
      case 'perfect': this.play('perfect'); break; case 'popped': this.play('pop'); break; case 'rage': this.play('roar', 1.15); break; case 'begin': break; case 'up': this.play('roar', 0.9); break; default:
    }
  }
  dispose() { this.dead = true; clearTimeout(this.hushT); this.stop(0.3); }
}
