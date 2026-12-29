/**
 * assault.js — One assault, from the cut away from the table to the cut back: it steps the rules (`sim.js`), hands them the player's keys
 * (`input.js`), and tells the view, the glass (`hud.js`) and the sound (`score.js`) what happened.
 *
 * The phase it follows is already solved and recorded, so nothing here can lose it: an assault can be won, tried again or skipped, and all three
 * lead back to the table with the next phase waiting.
 *
 * A view is `{ sight, left, enter(), leave(sec), aim(s, input), event(e, s), update(s, dt, input, still), weakSpots(s), spotOf(h), release() }`:
 * `arena3d.js` at 3D On, `view2d.js` at 3D Off.
 */
import { newAssault, step, drain, again, COUNTER } from './sim.js';
import { FightInput } from './input.js';
import { FightHud } from './hud.js';
import { Score } from './score.js';
import { KNOWN, read, write, setAssaultsOff } from './known.js';
import { isTouchPrimary } from '../../three/tier.js';

const STEP = 1 / 120;
/** How long the picture holds on a blow, in seconds. */
const HOLD = { parry: 0.10, perfect: 0.05, crack: 0.12, down: 0.16, hurt: 0.10, broken: 0.22, finisher: 0.16, burst: 0.08, popped: 0.03 };

export class Assault {
  /** @param {{ view, boss, index, total, half, clean?, ease?, flat?: boolean, onEnd: (r: { won: boolean, skipped?: boolean, tally?: object }) => void, onCollapse?: () => number }} o */
  constructor(o) {
    this.o = o; this.view = o.view; const known = new Set((read(KNOWN) || '').split(' ').filter(Boolean)); this.known = known; this.touch = isTouchPrimary();
    this.s = newAssault(o.boss, { index: o.index, total: o.total, half: o.half, clean: o.clean, ease: o.ease || 0, seed: (Date.now() % 1e6) | 1, teach: [...new Set(Object.values(COUNTER))].filter(c => !known.has(c)) });
    this.hud = new FightHud({ name: o.boss.name, index: o.index, total: o.total, touch: this.touch, flat: o.flat, onPause: () => this.pause() }); this.input = new FightInput(this.hud.root, { touch: this.touch, onPause: away => { if (!away && this.state === 'paused') this.resume(); else this.pause(away); } }); if (this.touch) this.input.thumbs(this.hud.root.querySelector('.bf-stick'), this.hud.root.querySelectorAll('.bf-keys button'));
    this.score = new Score({ bpm: o.boss.bpm, key: o.boss.key }); this.hold = 0; this.lag = 0; this.state = 'on'; this.cue = new Set(); this.beat = 0; this.endT = 0; this.was = document.activeElement; document.body.classList.add('fight-on'); this.input.on = true; this.view.enter(); if (this.view.attach) this.view.attach(this.hud.view); this.score.start(); this.hud.root.tabIndex = -1; this.hud.root.focus({ preventScroll: true });
  }

  pause(away = false) {
    if (this.state !== 'on' || this.s.over) return; this.state = 'paused'; this.input.paused = true; this.input.release(); this.score.slow(true); const on = () => this.resume();
    this.hud.card('Paused', this.touch ? ['Red ground: get off it. Pale: jump it. Amber: parry it.'] : [['Move', 'A D'], ['Jump', 'Space'], ['Dash', 'Shift'], ['Blast', 'Hold the left button, or J'], ['Parry', 'E, or the right button'], ['Release a full charge', 'F'], 'Red ground: get off it. Pale: jump it. Amber: parry it.'], [{ label: 'Resume', run: on }, { label: 'Skip this fight', run: () => this.skip() }, { label: 'Skip every fight', run: () => { setAssaultsOff(true); this.skip(); } }]); void away;
  }
  resume() { if (this.state !== 'paused') return; this.hud.card(null); this.input.paused = false; this.score.slow(false); this.state = 'on'; this.hold = 0.25; this.hud.root.focus({ preventScroll: true }); }
  skip() { if (this.state === 'done') return; this.hud.card(null); this.end({ won: false, skipped: true }); }

  floored() {
    this.state = 'floored'; this.input.paused = true; this.input.release(); const s = this.s;
    this.hud.card('Integrity lost', [`The phase you solved still stands. ${s.boss.name} keeps ${Math.round(Math.min(1, s.hp / s.max + 0.2) * 100)}% of this phase's strength and moves slower.`], [{ label: 'Go again', run: () => { this.hud.card(null); this.view.clear?.(); this.s = again(s); this.input.paused = false; this.state = 'on'; this.view.motion?.setMode('fight'); this.view.again?.(); this.score.hush = false; this.hud.root.focus({ preventScroll: true }); } }, { label: 'Skip this fight', run: () => this.skip() }]);
  }

  end(r) {
    if (this.state === 'done') return; this.state = 'leaving'; this.result = { ...r, tally: this.s.tally }; this.input.on = false; this.input.release(); this.score.stop(0.8); this.hud.root.classList.add('is-leaving'); this.view.leave(r.skipped ? 0.6 : 0.95);
  }

  /** The keys, with what the sight is on. */
  hands(dt) { const i = this.input.read(); i.dt = dt; i.aim = this.view.aim(this.s, i); return i; }

  update(dt) {
    dt = Math.min(dt, 0.1); const s = this.s; if (this.state === 'done') return;
    if (this.state === 'leaving') { this.view.update(s, dt, {}, true); if (this.view.left) { this.state = 'done'; const r = this.result; this.dispose(); this.o.onEnd(r); } return; }
    if (this.state === 'paused' || this.state === 'floored') { this.view.update(s, this.state === 'paused' ? 0 : dt * 0.4, {}, true); this.hud.update(s, 0, this.view); return; }
    const inp = this.hands(dt); let run = dt; if (this.hold > 0) { const h = Math.min(this.hold, dt); this.hold -= h; run = dt - h; this.late = { jump: this.late?.jump || inp.jump, dash: this.late?.dash || inp.dash, parry: this.late?.parry || inp.parry, burst: this.late?.burst || inp.burst }; }
    this.lag += run; let first = true; const evs = [];
    while (this.lag >= STEP) { const i = first ? { ...inp, jump: inp.jump || this.late?.jump, dash: inp.dash || this.late?.dash, parry: inp.parry || this.late?.parry, burst: inp.burst || this.late?.burst } : { move: inp.move, fire: inp.fire, aim: inp.aim }; if (first) this.late = null; first = false; step(s, STEP, i); this.lag -= STEP; evs.push(...drain(s)); if (s.over && !this.over) break; }
    if (first && (inp.jump || inp.dash || inp.parry || inp.burst)) this.late = { ...this.late, ...Object.fromEntries(Object.entries(inp).filter(([k, v]) => ['jump', 'dash', 'parry', 'burst'].includes(k) && v)) };
    for (const e of evs) { this.view.event(e, s); this.hud.event(e, s); this.score.event(e, s); if (HOLD[e.type]) this.hold = Math.max(this.hold, HOLD[e.type]); if (e.type === 'learned') { this.known.add(e.counter); write(KNOWN, [...this.known].join(' ')); } if (e.type === 'hurt' || e.type === 'parry') { try { navigator.vibrate?.(e.type === 'hurt' ? 60 : 25); } catch { /* no motor */ } } }
    for (const h of s.haz) if (h.parry && !this.cue.has(h.id) && h.at - h.t < 0.34) { this.cue.add(h.id); if (Math.abs(h.x - s.you.x) < h.r + 0.6) this.score.play('cue'); }
    const near = s.you.pips <= 1 ? 0.35 : 0; this.score.heat = Math.min(1, 0.18 + 0.32 * s.level + 0.42 * s.flow + (s.rage ? 0.25 : 0) + near); if (near && s.state === 'fight') { this.beat -= dt; if (this.beat <= 0) { this.beat = 0.8; this.score.play('heart'); } }
    this.view.update(s, dt * (this.hold > 0 ? 0.12 : 1), inp); this.hud.update(s, dt, this.view);
    if (s.over === 'floored') { this.floored(); return; }
    if (s.over === 'won') { if (!this.over) { this.over = true; this.endT = 1.7; this.score.stop(1.2); this.score.play('won'); if (s.last) this.endT = Math.max(1.7, this.o.onCollapse?.() || 0); this.tallyT = s.last ? this.endT - 1.7 : 0.25; } this.endT -= dt; if (this.tallyT !== null && (this.tallyT -= dt) <= 0) { this.tallyT = null; this.hud.tally(s); } if (this.endT <= 0) this.end({ won: true }); }
  }

  dispose() { if (this.gone) return; this.gone = true; this.input.dispose(); this.score.dispose(); this.hud.dispose(); this.view.release(); document.body.classList.remove('fight-on'); if (this.was?.isConnected) this.was.focus?.({ preventScroll: true }); }
}
