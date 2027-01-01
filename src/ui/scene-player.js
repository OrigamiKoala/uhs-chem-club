/**
 * scene-player.js — what a quest's opening scene has in common at 3D On (`three/mystery/director.js`) and 3D Off
 * (`pixel/intro-scene.js`): the list of shots and how long each one lasts, the cuts through black, the caption, the line
 * card, the keys and SKIP. The two games differ only in how a shot is staged and drawn.
 *
 * A subclass gives
 *   cut(shot, scene)   set everything the shot needs, at once: called while the picture is black
 *   frame(dt)          draw the moment `this.t` seconds into `this.shot` (null before the first)
 *   leave()            put everyone and the view back, while the picture is black
 * and calls `update(dt)` every frame while `active`.
 *
 * Esc or SKIP ends a scene at once. E, Space, Enter or a tap on the card shows the next line.
 */
import { openLineCard, closeLineCard, advanceLineCard, isLineCardOpen } from './npc-card.js';
import { shotsOf, wasDark, VESS } from '../npc/intros/scene-plan.js';
import { mysteryFor } from '../story/quest-story.js';
import { noteIntro } from '../story/intro-shown.js';

/** Seconds to black and back: into and out of the scene, and at a cut inside it. */
const FADE = 0.3, DIP = 0.1;

const CSS = `
#intro-bars { position: fixed; inset: 0; pointer-events: none; z-index: 1000; }
#intro-bars[hidden] { display: none; }
#intro-bars .night { position: absolute; inset: 0; background: var(--plate-000); opacity: 0.36; display: none; }
#intro-bars.past .night { display: block; }
#intro-bars .bar { position: absolute; left: 0; right: 0; height: 9vh; background: #000; }
#intro-bars .bar.top { top: 0; }
#intro-bars .bar.bottom { bottom: 0; }
#intro-bars .when { position: absolute; left: 24px; top: calc(9vh + 16px); padding: 4px 10px; background: rgba(0, 0, 0, 0.72); font-family: var(--font-display); font-size: var(--fs-body); font-weight: 700; letter-spacing: 0.06em; color: var(--text-bright); }
#intro-bars .when:empty { display: none; }
#intro-bars .skip { position: absolute; right: 16px; bottom: calc(4.5vh - 15px); pointer-events: auto; background-color: var(--plate-300); background-image: var(--grain); border: 1px solid var(--border-durasteel);
  box-shadow: inset 0 1px 0 var(--seam-light), inset 0 -2px 0 var(--seam-dark), 0 1px 0 rgba(0, 0, 0, 0.8);
  color: var(--text-secondary); font-family: var(--font-display); font-size: var(--fs-label); font-weight: 700; letter-spacing: 0.1em; padding: 6px 12px; cursor: pointer;
  transition: background-color 90ms linear, border-color 90ms linear, color 90ms linear, transform 60ms linear; }
#intro-bars .skip:hover { background-color: var(--plate-400); color: var(--text-bright); border-color: rgba(229, 155, 36, 0.45); }
#intro-bars .skip:active { background-color: var(--plate-200); transform: translateY(1px); box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.65); }
body.intro-playing :is(.touch-controls, .learn-walk-hud, .px-prompt, .px-stick, #npc-carry, #fps-interact-prompt) { display: none !important; }
body.intro-playing #npc-card { bottom: calc(9vh + 12px); }
@media (max-height: 500px) { #intro-bars .bar { height: 34px; } #intro-bars .when { top: 44px; left: 16px; } #intro-bars .skip { bottom: 3px; } body.intro-playing #npc-card { bottom: 40px; } }
#intro-fade { position: fixed; inset: 0; background: #000; opacity: 0; pointer-events: none; z-index: 1002; }
`;

let dom = null;
function ensureDom() {
  if (dom || typeof document === 'undefined') return dom;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const bars = document.createElement('div');
  bars.id = 'intro-bars';
  bars.hidden = true;
  bars.innerHTML = '<div class="night"></div><div class="bar top"></div><div class="bar bottom"></div><div class="when"></div><button type="button" class="skip">SKIP</button>';
  const fade = document.createElement('div');
  fade.id = 'intro-fade';
  document.body.append(bars, fade);
  dom = { bars, fade, when: bars.querySelector('.when'), skip: bars.querySelector('.skip') };
  return dom;
}

export class ScenePlayer {
  constructor() {
    this.active = false;
    this.black = 0;
    this.shot = null;
    this.t = 0;
    this.waiting = [];
  }

  /** Play `scene` (`npc/intros/<world>.js`) for `key` ('unit06/q1-states'); `speaker` is { name, role }. Resolves once it is over. */
  async playScene(scene, key, speaker) {
    const d = ensureDom();
    Object.assign(this, { skipping: false, waiting: [], shot: null, t: 0, active: true });
    const keys = e => {
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); this.skip(); return; }
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && isLineCardOpen()) advanceLineCard(); }
    };
    const onSkip = () => this.skip();
    window.addEventListener('keydown', keys, true);
    d?.skip.addEventListener('click', onSkip);
    document.body.classList.add('intro-playing');
    try {
      await this.fade(1, FADE);
      if (d) d.bars.hidden = false;
      const shots = shotsOf(scene, mysteryFor(key));
      for (let i = 0; i < shots.length && !this.skipping; i++) {
        const shot = shots[i];
        if (i) await this.fade(1, DIP);
        if (this.skipping) break;
        this.shot = shot;
        this.t = 0;
        if (d) { d.bars.classList.toggle('past', Boolean(shot.past) && wasDark(scene.when)); d.when.textContent = shot.caption || ''; }
        this.cut(shot, scene);
        this.frame(0);
        await this.fade(0, i ? DIP : FADE);
        if (shot.lines) await this.say(shot.lines, shot.by === 'vess' ? VESS : speaker);
        else await this.until(() => this.t >= shot.secs);
      }
    } catch (err) {
      console.error('Opening scene failed:', err);
    }
    noteIntro(key);
    this.skipping = false;
    await this.fade(1, FADE);
    this.leave();
    this.shot = null;
    window.removeEventListener('keydown', keys, true);
    d?.skip.removeEventListener('click', onSkip);
    if (d) { d.bars.hidden = true; d.bars.classList.remove('past'); d.when.textContent = ''; }
    document.body.classList.remove('intro-playing');
    this.active = false;
    // The bench opens under the black, which then lifts on its own.
    if (d) setTimeout(() => {
      if (this.active) return;
      d.fade.style.transition = `opacity ${FADE}s linear`;
      d.fade.style.opacity = '0';
      this.black = 0;
      setTimeout(() => { d.fade.style.transition = ''; }, FADE * 1000 + 50);
    }, 120);
  }

  skip() {
    if (!this.active || this.skipping) return;
    this.skipping = true;
    closeLineCard();
    this.waiting.splice(0).forEach(w => w.done());
  }

  update(delta) {
    if (!this.active) return;
    const dt = Math.min(delta, 0.1);
    this.t += dt;
    this.frame(dt);
    const now = this.waiting;
    this.waiting = [];
    for (const w of now) { if (w.test(dt)) w.done(); else this.waiting.push(w); }
  }

  /** Resolves on the frame `test(dt)` is true, or at once when the scene is skipped. */
  until(test) {
    return new Promise(done => { if (this.skipping) done(); else this.waiting.push({ test, done }); });
  }

  fade(to, secs) {
    const from = this.black;
    let k = 0;
    return this.until(dt => {
      k = Math.min(1, k + dt / secs);
      this.black = from + (to - from) * k;
      if (dom) dom.fade.style.opacity = this.black.toFixed(3);
      return k >= 1;
    });
  }

  say(lines, { name, role }) {
    return new Promise(done => { if (this.skipping || !lines.length) done(); else openLineCard({ name, role, lines, onClose: done }); });
  }
}
