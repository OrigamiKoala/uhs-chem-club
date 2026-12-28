/**
 * fight-bot.mjs — A player for `verify:fights`: sees a danger `see` seconds after it is shown, answers it as a person would, shoots when it is
 * safe to, and makes mistakes at a stated rate. Nothing in it knows what the boss will do next.
 */
import { COUNTER, touches, sweepAt, dice, RULES } from '../sim.js';

export function bot({ see = 0.3, slip = 0.12, aim = 0.8, seed = 5, idle = false } = {}) {
  const r = dice(seed), seen = new Map(); let hold = 0;
  return (s, dt) => {
    const inp = { move: 0, fire: false, aim: { body: r() < aim } }; if (idle) return { move: 0 };
    const you = s.you, live = s.haz.filter(h => !h.gone && !h.met);
    for (const h of live) if (!seen.has(h.id)) seen.set(h.id, { from: s.t + see * (0.8 + r() * 0.5), slip: r() < slip, late: (r() - 0.5) * 0.09, side: 0 });
    const known = live.filter(h => s.t >= seen.get(h.id).from && !seen.get(h.id).slip).sort((a, b) => (a.at - a.t) - (b.at - b.t));
    // Where to stand: the nearest place no known ground danger covers.
    const bad = x => { let c = 0; for (const h of known) { const left = h.at - h.t; if (left > 1.5) continue; if (h.kind === 'zone' || h.kind === 'beam') c += Math.abs(x - h.x) < h.r + 0.35 ? 10 / (0.3 + Math.max(0, left)) : 0; else if (h.kind === 'bolt') c += Math.abs(x - h.x) < h.r + 0.25 ? 4 : 0; else if (h.kind === 'wall') c += Math.abs(x - h.x) > h.r - 0.3 ? 14 : 0; } return c; };
    if (bad(you.x) > 0 || Math.abs(you.x) > s.half - 0.6) { let best = you.x, cost = Infinity; for (let x = -s.half; x <= s.half; x += 0.25) { const c = bad(x) + Math.abs(x - you.x) * 0.5 + Math.abs(x) * 0.12; if (c < cost) { cost = c; best = x; } } if (Math.abs(best - you.x) > 0.12) inp.move = Math.sign(best - you.x); }
    for (const h of known) {
      const k = seen.get(h.id), left = h.at - h.t + k.late, c = COUNTER[h.kind];
      if (h.kind === 'wave' && left < 0.20 && you.y <= 0) inp.jump = true;
      if (h.kind === 'sweep' && h.t >= h.at - 0.25 && you.y <= 0 && Math.abs(sweepAt(s, h) + h.dir * 3.5 - you.x) < 2.2) inp.jump = true;
      if (h.kind === 'charge' && left < 0.13 && touches(s, h)) inp.parry = true;
      if (h.kind === 'bolt' && left < 0.12 && touches(s, h)) inp.parry = true;
      if (h.kind === 'seeker') { if (left < 0.10 && touches(s, h)) inp.parry = true; if (h.t > 0.4) { inp.aim = { seeker: r() < aim ? h.id : null }; } }
      if (h.kind === 'zone' && left < 0.2 && left > 0 && touches(s, h) && Math.abs(you.x - h.x) < h.r - 0.5) { inp.dash = true; inp.move ||= you.x >= h.x ? 1 : -1; }
      if (h.kind === 'wall' && left < 0.25 && left > 0 && touches(s, h)) { inp.dash = true; inp.move = Math.sign(h.x - you.x); }
    }
    if (!inp.aim.seeker) { const w = Object.keys(s.open)[0]; if (w && r() < aim * 0.8) inp.aim = { weak: w }; }
    if (you.heat > 0.88) hold = 0.55; hold = Math.max(0, hold - dt); inp.fire = hold <= 0; if (you.charge >= RULES.burst.cost && (s.down > 0 || r() < 0.01)) inp.burst = true;
    if (s.pull && !inp.move) inp.move = -Math.sign(s.pull) * 0.8; return inp;
  };
}
