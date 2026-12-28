/**
 * flat.js — The assaults at 3D Off. `fightFlat` plays one over whatever page is up; `FlatArena` is what a world's boss quest is given in place of
 * `BossArena`, so the bench tells both the same things (`encounter.js`).
 */
import { Assault } from './assault.js';
import { assaultsOff } from './known.js';
import { View2D, loadSprite } from './view2d.js';
import { bossOf } from './bosses.js';
import { BODIES } from './names.js';
import { reducedMotion } from './still.js';
import { getActiveBossArena, setActiveBossArena } from '../engine/boss-arena.js';

const HALF = 4.8;

/** @returns {Promise<{ dispose(): void } | null>} null when it was called off before it began */
export async function fightFlat({ id, species, shed = [], place = null, index, total, last, clean, dead = () => false, onEnd }) {
  const sprite = await loadSprite(id); if (dead()) return null; const boss = bossOf(species), view = new View2D({ id, sprite, boss, half: HALF, shed: shed.slice(0, index), place, flies: Boolean(BODIES[species]?.hovers) }), late = []; let raf = 0, fight = null, gone = false;
  const stop = () => { gone = true; cancelAnimationFrame(raf); };
  const collapse = () => { const M = view.motion; M.setMode('broken'); for (let i = 0; i < 7; i++) late.push({ t: i * 0.19, fn: () => { const p = view.at(i % 2 ? 'weak1' : 'weak2'); view.boom([p[0] + (Math.random() - 0.5) * 50, p[1] + (Math.random() - 0.5) * 40], 0.9); M.hit(0.6); view.shake(0.3); fight.score.play('crack'); } }); late.push({ t: 1.33, fn: () => { view.boom(view.at('weak1'), 3); view.shake(1); view.pose.burst(1.1); fight.score.play('finisher'); } }); return 4.0; };
  fight = new Assault({ view, boss, index, total, half: HALF, clean, flat: true, onCollapse: collapse, onEnd: r => { stop(); onEnd(r, last); } }); view.motion.setMode('fight'); view.motion.roar(0.9); view.onStep = () => fight.score.play('step', 0.7); fight.score.play('roar');
const step = dt => { for (let i = late.length - 1; i >= 0; i--) if ((late[i].t -= dt) <= 0) late.splice(i, 1)[0].fn(); fight.update(dt); };
  let was = performance.now(); const tick = now => { if (gone) return; const dt = Math.min(0.1, (now - was) / 1000); was = now; step(dt); if (!gone) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  return { fight, view, step, dispose: () => { stop(); fight.dispose(); } };
}

/** A world's boss at 3D Off. The bench keeps its own foe plate; this only brings the assaults. */
export class FlatArena {
  constructor({ species }) { this.flat = true; this.species = species; this.fought = new Set(); this.now = null; this.disposed = false; this.busy = false; if (!reducedMotion() && !assaultsOff()) loadSprite(BODIES[species]?.id).catch(() => {}); }
  setPhase() {}
  onWrong() {}
  onCorrect({ index = 0, total = 5, last = false, clean = false } = {}) {
    if (this.disposed || this.busy || this.fought.has(index) || reducedMotion() || assaultsOff()) return; this.fought.add(index); this.busy = true; const done = () => { this.busy = false; this.now = null; };
    fightFlat({ id: BODIES[this.species]?.id, species: this.species, index, total, last, clean, dead: () => this.disposed, onEnd: done }).then(f => { if (this.disposed) f?.dispose(); else if (this.busy) this.now = f; }).catch(err => { console.warn('The assault could not start:', err); document.body.classList.remove('fight-on'); done(); });
  }
  dispose() { this.disposed = true; if (getActiveBossArena() === this) setActiveBossArena(null); this.now?.dispose(); this.now = null; }
}
