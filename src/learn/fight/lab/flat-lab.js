/** flat-lab.js — One assault as it is at 3D Off, on a bare page: `?boss=hopper&phase=2`. With `&hand=1` nothing moves until `lab.run` is called. */
import { fightFlat } from '../flat.js';
import { BODIES } from '../names.js';
import { FOES } from '../../chamber/foe.js';
import { bot as makeBot } from './bot.js';

const q = new URLSearchParams(location.search), id = q.get('boss') || 'hopper', phase = Number(q.get('phase') || 0), total = Number(q.get('total') || 5), hand = q.has('hand'); if (hand) window.requestAnimationFrame = () => 0;
const world = Object.keys(BODIES).find(k => BODIES[k].id === id), foe = Object.values(FOES).find(f => f.id === id);
const start = () => fightFlat({ id, species: world || id, shed: foe?.shed || [], place: world ? null : 'bog', index: phase, total, last: phase === total - 1, clean: true, onEnd: () => { window.lab.over = true; if (!hand) setTimeout(start, 900); } }).then(f => { window.lab = { ...f, over: false,
  run(sec, bot = null, until = null) { const w = window.lab; if (bot && !w.brain) { w.brain = typeof bot === 'function' ? bot : makeBot({ slip: 0.05 }); f.fight.input.read = () => ({ sx: 0, sy: 0, auto: true, ...w.brain(f.fight.s, 1 / 60) }); } let t = 0; for (; t < sec && !w.over; t += 1 / 60) { f.step(1 / 60); if (until && until(f.fight.s)) break; } const s = f.fight.s; return { t: +s.t.toFixed(1), state: s.state, hp: Math.round(s.hp), pips: s.you.pips, over: w.over, haz: s.haz.map(h => `${h.kind}/${h.look} ${(h.at - h.t).toFixed(2)}`) }; } }; document.title = 'ready'; });
await start();
