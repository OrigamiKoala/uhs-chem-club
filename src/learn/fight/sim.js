/**
 * sim.js — The rules of an assault: the stretch of a boss fight that follows a solved phase.
 *
 * PURE. No DOM, no three.js, so `verify:fights` can play every boss in plain Node with a player that has human reactions.
 *
 * THE FLOOR. The boss stands at the middle of its ground and the player runs from side to side along a line in front of it: `x` in
 * metres, 0 in the middle, `half` the end of the open ground either side, `y` the height of a jump. Everything the boss does arrives
 * on that line at a stated moment, and is on show for `tell` seconds first. A view draws it in depth; nothing here knows how.
 *
 * WHAT COUNTERS WHAT (one answer each, and always the same one)
 *   zone, wall ........ be somewhere else
 *   wave, sweep ....... jump it (or dash through)
 *   bolt, charge ...... parry it, or be somewhere else
 *   seeker ............ shoot it down, or parry it
 *   beam .............. keep moving
 * A dash passes through anything. Passing through at the last moment slows the boss down.
 *
 * THE CHEMISTRY IS NOT IN HERE. The phase is solved and recorded before an assault begins, and nothing in an assault can take it back.
 */

export const RULES = {
  run: 7.4, accel: 70,
  dash: { speed: 17, dur: 0.19, safe: 0.30, again: 0.52 },
  jump: { speed: 7.0, fall: 20.5 },
  parry: { open: 0.24, again: 0.55 },
  blast: { every: 0.115, heat: 0.058, cool: 0.62, wait: 0.28, jam: 1.25, body: 1, weak: 2.6 },
  burst: { cost: 100, dmg: 26, strain: 34 },
  strain: { max: 100, parry: 30, perfect: 14, weak: 1.5, body: 0.32, crack: 38, fall: 2.2 },
  down: 4.6, downGain: 1.75,
  hurt: { safe: 1.35, throw: 5 },
  slow: { dur: 0.95, boss: 0.28, you: 0.86 },
  pips: 5, floored: 1.7,
  hp: 178,
  rage: 0.38,
  enter: 1.5, finish: 2.8, over: 1.5
};

/** The counter a player has to learn for each kind of danger. */
export const COUNTER = { zone: 'move', wall: 'move', beam: 'move', wave: 'jump', sweep: 'jump', bolt: 'parry', charge: 'parry', seeker: 'shoot' };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Small seeded dice, so a fight can be played again exactly. */
export function dice(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * @param {object} boss an entry of `BOSSES` (bosses.js)
 * @param {{ index?: number, total?: number, half?: number, ease?: number, clean?: boolean, seed?: number, teach?: string[] }} opts
 *   `index` of `total`: which phase was solved. `ease`: how often the player has been floored in this fight. `clean`: solved without a miss.
 *   `teach`: the counters this player has never used; the first of each comes in slow motion until it is answered.
 */
export function newAssault(boss, { index = 0, total = 5, half = 5, ease = 0, clean = false, seed = 1, teach = [] } = {}) {
  const level = total > 1 ? index / (total - 1) : 1;
  const hp = Math.round(RULES.hp * (0.82 + 0.42 * level) * (boss.hp || 1) * (1 - 0.1 * Math.min(ease, 3)));
  return {
    boss, index, total, level, half, ease, rnd: dice(seed * 7919 + index * 101 + ease),
    last: index >= total - 1, t: 0, state: 'enter', st: 0, over: null,
    tempo: (1.14 - 0.24 * level) * (boss.tempo || 1) * (1 + 0.14 * Math.min(ease, 3)),
    hp, max: hp, strain: 0, down: 0, reel: 0, rage: false,
    act: null, rest: 0.5, recent: [], open: {},
    you: { x: 0, vx: 0, y: 0, vy: 0, face: 1, dashT: 0, dashDir: 0, dashCd: 0, safe: 0, parryT: 0, parryCd: 0, shotT: 0, heat: 0, heatWait: 0, jam: 0, charge: clean ? 100 : 35, pips: RULES.pips + (ease > 0 ? 1 : 0), maxPips: RULES.pips + (ease > 0 ? 1 : 0), hurtT: 0 },
    flow: 0, slow: 0, pull: 0, haz: [], nextId: 1, ev: [],
    teach: new Set(teach), lesson: null,
    tally: { time: 0, hurt: 0, perfect: 0, parry: 0, shots: 0, hits: 0, weak: 0, crack: 0, floored: 0 }
  };
}

const say = (s, type, more) => { s.ev.push({ type, ...more }); };

/** The attacks this assault may use: the ones it has grown into, the newest first in line. */
export function pool(boss, level) {
  const got = boss.attacks.filter(a => (a.from || 0) <= level + 1e-6);
  return got.length ? got : boss.attacks.slice(0, 2);
}

function pick(s) {
  const all = pool(s.boss, s.level), fresh = all.filter(a => !s.recent.includes(a.id)), from = fresh.length ? fresh : all;
  // What it has just learned opens the assault, so each phase is seen to be a new fight.
  let a = null;
  if (!s.recent.length) a = from.reduce((m, b) => ((b.from || 0) > (m.from || 0) ? b : m), from[0]);
  if (!a) { let sum = 0; for (const b of from) sum += b.w || 1; let r = s.rnd() * sum; a = from[0]; for (const b of from) { r -= b.w || 1; if (r <= 0) { a = b; break; } } }
  s.recent.push(a.id); if (s.recent.length > Math.min(2, all.length - 1)) s.recent.shift();
  return a;
}

/** Where a beat of an attack is aimed, read when it is first shown and never after. */
function place(s, b, tell) {
  const h = s.half, you = s.you, r = b.r || 1;
  let x = 0;
  if (typeof b.at === 'number') x = b.at * h;
  else if (b.at === 'lead') x = you.x + clamp(you.vx, -RULES.run, RULES.run) * Math.min(tell, 0.55);
  else if (b.at === 'side') x = you.x + (s.rnd() < 0.5 ? -1 : 1) * r * 1.6;
  else if (b.at === 'any') x = (s.rnd() * 2 - 1) * (h - r * 0.4);
  else if (b.at === 'mid') x = 0;
  else x = you.x;
  return clamp(x + (b.off || 0), -h, h);
}

function spawn(s, a, b, k) {
  let tell = b.tell * s.tempo * (s.rage ? 0.88 : 1);
  const h = { id: s.nextId++, kind: b.kind, limb: b.limb || a.limb || 'head', act: a.id, r: b.r || 1, t: 0, at: tell, stay: b.stay || 0, look: b.look || a.look || null, parry: b.kind === 'bolt' || b.kind === 'charge' || b.kind === 'seeker', hit: false, met: false };
  if (b.kind === 'wall') {
    // The way out is always within reach of a player who runs for it.
    const reach = Math.min(s.half - b.r * 0.6, 3.6), side = s.rnd() < 0.5 ? -1 : 1; let x = s.you.x + side * (1.4 + s.rnd() * (reach - 1.4)); if (Math.abs(x) > s.half - b.r * 0.6) x = s.you.x - side * (1.4 + s.rnd() * 0.8);
    h.x = clamp(b.at === 'mid' ? 0 : x, -(s.half - b.r * 0.6), s.half - b.r * 0.6); h.at = Math.max(tell, 0.5 + (Math.abs(h.x - s.you.x) - b.r) / RULES.run * 1.35);
  } else h.x = place(s, b, tell);
  if (b.kind === 'sweep') { h.dir = b.dir === 'rand' || !b.dir ? (s.rnd() < 0.5 ? -1 : 1) : b.dir; h.span = b.span || 0.5; h.stay = h.span; }
  if (b.kind === 'beam') { h.v = (b.v || 3.4) * 0.92 / Math.max(0.9, s.tempo); h.x = clamp(s.you.x + (s.you.x > 0 ? -1 : 1) * 3.4, -s.half - 1, s.half + 1); }
  if (b.kind === 'seeker') { h.hp = b.hp || 3; h.x0 = b.off || 0; h.x = h.x0; h.v = b.v || 3.6; }
  if (b.kind === 'charge') h.lock = Math.max(0.34, 0.42 * s.tempo);
  if (k && b.kind !== 'wall') h.at = Math.max(h.at, 0.2);
  s.haz.push(h); say(s, 'tell', { h }); return h;
}

/** Whether a danger is on the player at this moment; also how close it came, for the near miss. */
export function touches(s, h, x = s.you.x, y = s.you.y) {
  const d = Math.abs(x - h.x);
  switch (h.kind) {
    case 'zone': case 'bolt': case 'charge': return d < h.r;
    case 'seeker': return d < 0.95;
    case 'wall': return d > h.r;
    case 'wave': return y < 0.42;
    case 'sweep': return y < 0.5 && Math.abs(x - sweepAt(s, h)) < 0.75;
    case 'beam': return d < h.r;
    default: return false;
  }
}

export function sweepAt(s, h) { const u = clamp((h.t - h.at) / h.span, 0, 1), w = s.half + 1.2; return h.dir * (-w + 2 * w * u); }

function hurt(s, h) {
  const you = s.you, d = s.tally;
  you.pips--; you.safe = RULES.hurt.safe; you.hurtT = 0.4; you.vx += (you.x >= h.x ? 1 : -1) * RULES.hurt.throw; s.flow = 0; d.hurt++; you.charge = Math.min(100, you.charge + 8);
  say(s, 'hurt', { h, pips: you.pips });
  if (you.pips <= 0) { d.floored++; s.state = 'floored'; s.st = 0; s.haz.length = 0; s.act = null; s.slow = 0; s.lesson = null; say(s, 'floored'); }
}

function strain(s, n) {
  if (s.down > 0 || s.state !== 'fight') return;
  s.strain = Math.min(RULES.strain.max, s.strain + n);
  if (s.strain >= RULES.strain.max) { s.strain = 0; s.down = RULES.down; stopAct(s); s.open = { weak1: true, weak2: true }; say(s, 'down'); }
}

function stopAct(s) { s.act = null; s.pull = 0; for (const h of s.haz) h.gone = true; s.haz = []; s.open = {}; s.rest = 0.7; }

function wound(s, n, where) {
  if (s.state !== 'fight') return 0;
  const k = n * (1 + 0.5 * s.flow) * (s.down > 0 ? RULES.downGain : 1);
  s.hp = Math.max(0, s.hp - k);
  if (!s.rage && s.hp < s.max * RULES.rage && s.hp > 0) { s.rage = true; say(s, 'rage'); }
  if (s.hp <= 0) { stopAct(s); s.down = 0; s.state = 'finish'; s.st = 0; s.slow = 0; s.lesson = null; s.open = { weak1: true, weak2: true }; say(s, 'broken'); }
  return k;
}

function learned(s, k) { if (s.teach.delete(k)) say(s, 'learned', { counter: k }); if (s.lesson?.counter === k) s.lesson = null; }

function meet(s, h) {   // a danger's moment: hit, parried, passed through or avoided
  const you = s.you, d = s.tally;
  if (h.met || h.gone) return;
  const on = touches(s, h);
  if (on && you.parryT > 0 && h.parry) {
    h.met = h.gone = true; d.parry++; you.parryCd = 0.06; you.charge = Math.min(100, you.charge + 20); s.flow = Math.min(1, s.flow + 0.22); learned(s, 'parry'); say(s, 'parry', { h });
    if (h.kind === 'charge') { strain(s, RULES.strain.parry * 1.4); wound(s, 12, 'body'); } else { strain(s, RULES.strain.parry * (h.kind === 'seeker' ? 0.6 : 1)); wound(s, 7, 'body'); }
    return;
  }
  if (on && you.safe > 0) {
    if (you.dashT > 0 || s.dashAge < RULES.dash.safe) { h.met = true; d.perfect++; s.slow = RULES.slow.dur; you.charge = Math.min(100, you.charge + 16); s.flow = Math.min(1, s.flow + 0.25); strain(s, RULES.strain.perfect); learned(s, 'dash'); say(s, 'perfect', { h }); }
    return;
  }
  if (on) { h.met = h.hit = true; hurt(s, h); return; }
  if (h.kind !== 'beam' && h.kind !== 'sweep' && !h.stay) { h.met = true; if (COUNTER[h.kind] === 'jump') learned(s, 'jump'); if (COUNTER[h.kind] === 'move') learned(s, 'move'); you.charge = Math.min(100, you.charge + 3); say(s, 'clear', { h }); }
}

function shoot(s, aim) {
  const g = RULES.blast, you = s.you, d = s.tally; d.shots++;
  you.shotT = g.every; you.heat += g.heat; you.heatWait = g.wait;
  if (you.heat >= 1) { you.heat = 1; you.jam = g.jam; say(s, 'jam'); }
  const seek = aim?.seeker && s.haz.find(h => h.id === aim.seeker && h.kind === 'seeker' && !h.gone);
  if (seek) { d.hits++; seek.hp--; say(s, 'shot', { on: 'seeker', id: seek.id }); if (seek.hp <= 0) { seek.gone = true; you.charge = Math.min(100, you.charge + 5); s.flow = Math.min(1, s.flow + 0.05); learned(s, 'shoot'); say(s, 'popped', { h: seek }); } return; }
  const w = aim?.weak && s.open[aim.weak] ? aim.weak : null;
  if (w) {
    d.hits++; d.weak++; const k = wound(s, g.weak); you.charge = Math.min(100, you.charge + 1.1); s.flow = Math.min(1, s.flow + 0.022); say(s, 'shot', { on: 'weak', weak: w, dmg: k });
    if (s.act?.crack > 0 && s.act.weak === w && !s.act.struck) { s.act.crack -= g.weak; if (s.act.crack <= 0) { d.crack++; const id = s.act.id; stopAct(s); s.reel = 1.5; strain(s, RULES.strain.crack); say(s, 'crack', { act: id, weak: w }); return; } }
    strain(s, RULES.strain.weak); return;
  }
  if (aim?.body || aim?.weak) { d.hits++; const k = wound(s, g.body); you.charge = Math.min(100, you.charge + 0.45); s.flow = Math.min(1, s.flow + 0.008); strain(s, RULES.strain.body); say(s, 'shot', { on: 'body', dmg: k }); return; }
  say(s, 'shot', { on: null });
}

function burst(s) {
  const you = s.you; if (you.charge < RULES.burst.cost || s.state !== 'fight') return;
  you.charge = 0; for (const h of s.haz) if (h.kind === 'bolt' || h.kind === 'seeker' || h.kind === 'zone') h.gone = true;
  learned(s, 'burst'); say(s, 'burst'); wound(s, RULES.burst.dmg); strain(s, RULES.burst.strain);
}

function player(s, dt, inp) {
  const you = s.you, R = RULES, W = s.half;
  for (const k of ['dashCd', 'safe', 'parryT', 'parryCd', 'shotT', 'heatWait', 'hurtT']) you[k] = Math.max(0, you[k] - dt);
  s.dashAge = (s.dashAge ?? 9) + dt;
  const m = clamp(inp.move || 0, -1, 1); if (m) you.face = Math.sign(m);
  if (inp.dash && you.dashCd <= 0) { you.dashT = R.dash.dur; you.dashDir = m ? Math.sign(m) : (Math.abs(you.x) > 1 ? -Math.sign(you.x) : you.face); you.dashCd = R.dash.again; you.safe = Math.max(you.safe, R.dash.safe); s.dashAge = 0; say(s, 'dash', { dir: you.dashDir }); }
  if (inp.jump && you.y <= 0) { you.vy = R.jump.speed; you.y = 0.001; say(s, 'jump'); }
  if (inp.parry && you.parryCd <= 0) { you.parryT = R.parry.open; you.parryCd = R.parry.again; say(s, 'guard'); }
  if (you.dashT > 0) { you.dashT = Math.max(0, you.dashT - dt); you.vx = you.dashDir * R.dash.speed; if (you.dashT === 0) you.vx = you.dashDir * R.run; }
  else { const want = m * R.run, a = R.accel * dt; you.vx += clamp(want - you.vx, -a, a); }
  you.x += (you.vx + s.pull) * dt; if (Math.abs(you.x) > W) { you.x = clamp(you.x, -W, W); if (you.vx * you.x > 0) you.vx = 0; }
  if (you.y > 0) { you.vy -= R.jump.fall * dt; you.y += you.vy * dt; if (you.y <= 0) { you.y = 0; you.vy = 0; say(s, 'land'); } }
  if (you.jam > 0) { you.jam = Math.max(0, you.jam - dt); you.heat = you.jam / R.blast.jam; if (you.jam === 0) say(s, 'cool'); }
  else if (you.heatWait <= 0) you.heat = Math.max(0, you.heat - R.blast.cool * dt);
  if (s.state === 'finish') { if ((inp.fire && s.st > 0.45) || inp.burst || s.st > R.finish) { s.state = 'over'; s.st = 0; s.over = 'won'; say(s, 'finisher', { last: s.last }); } return; }
  if (s.state === 'fight') { if (inp.fire && you.shotT <= 0 && you.jam <= 0) shoot(s, inp.aim); if (inp.burst) burst(s); }
}

function foe(s, dt) {
  s.st += 0;
  if (s.down > 0) { s.down -= dt; if (s.down <= 0) { s.down = 0; s.open = {}; s.rest = 0.55; say(s, 'up'); } return; }
  if (s.reel > 0) { s.reel -= dt; if (s.reel <= 0) { s.reel = 0; s.rest = 0.3; } return; }
  s.strain = Math.max(0, s.strain - RULES.strain.fall * dt);
  const a = s.act;
  if (!a) {
    s.rest -= dt; if (s.rest > 0) return;
    const d = pick(s), beats = d.beats.map(b => ({ ...b })), f = s.tempo * (s.rage ? 0.88 : 1);
    s.act = { id: d.id, def: d, t: 0, beats, next: 0, end: null, weak: d.weak || null, crack: d.crack || 0, f, struck: false };
    if (d.crack && d.weak) s.open = { [d.weak]: true };
    say(s, 'act', { act: d }); return;
  }
  a.t += dt; const d = a.def;
  while (a.next < a.beats.length && a.t >= a.beats[a.next].t * a.f) { const b = a.beats[a.next++]; if (b.kind === 'pull') { s.pull = 0; a.pull = { v: b.v, until: a.t + b.dur * a.f, to: b.to }; say(s, 'pull', { v: b.v, dur: b.dur * a.f }); } else { const h = spawn(s, d, b, a.next); a.end = Math.max(a.end || 0, a.t + h.at + (h.kind === 'zone' ? 0 : h.stay)); if (a.first == null) a.first = a.t + h.at; } }
  if (a.pull) { s.pull = a.t < a.pull.until ? (a.pull.to === 'mid' ? -Math.sign(Math.abs(s.you.x) < 0.15 ? 0 : s.you.x) * a.pull.v : a.pull.v) : 0; }
  if (!a.struck && a.first != null && a.t >= a.first - 0.12) { a.struck = true; if (a.crack > 0) s.open = {}; }
  if (a.next >= a.beats.length && a.t >= (a.end || 0) + 0.1) {
    if (!a.opened) { a.opened = true; s.pull = 0; a.shut = a.t + (d.open || 0) * Math.max(0.85, s.tempo); if (d.open) { s.open = { [d.weak || 'weak1']: true }; say(s, 'open', { weak: d.weak || 'weak1', dur: d.open }); } }
    if (a.t >= a.shut) { s.open = {}; s.act = null; s.rest = (d.rest ?? 0.35) * s.tempo * (s.rage ? 0.6 : 1); if (d.open) say(s, 'shut'); }
  }
}

function hazards(s, dt) {
  for (const h of s.haz) {
    if (h.gone) continue; h.t += dt;
    if (h.kind === 'charge' && h.t < h.at - h.lock) h.x = clamp(s.you.x, -s.half, s.half);
    if (h.kind === 'beam') { const k = clamp(s.you.x - h.x, -1, 1); if (h.t > h.at * 0.6) h.x += k * h.v * (h.t < h.at ? 0.5 : 1) * dt; }
    if (h.kind === 'seeker') { const u = clamp(h.t / h.at, 0, 1); h.x += clamp(s.you.x - h.x, -1, 1) * h.v * dt * (0.4 + u); }
    if (h.t >= h.at) {
      if (!h.landed) { h.landed = true; say(s, 'land_' + (h.kind === 'bolt' || h.kind === 'seeker' ? 'shot' : 'blow'), { h }); }
      meet(s, h); if (s.state !== 'fight') return;
      if (h.t >= h.at + h.stay) { if (!h.met) { if (COUNTER[h.kind] === 'jump' && !h.hit) learned(s, 'jump'); if (COUNTER[h.kind] === 'move') learned(s, 'move'); } h.gone = true; }
      else if (h.met && h.hit && (h.kind === 'beam' || h.kind === 'zone')) h.met = false;   // it is still there: safe time is what protects
    }
  }
  if (s.haz.some(h => h.gone)) s.haz = s.haz.filter(h => !h.gone);
}

/** The danger the player should be answering now, soonest first. */
export function threat(s) { let b = null; for (const h of s.haz) { if (h.gone || h.met) continue; const left = h.at - h.t; if (left < -h.stay) continue; if (!b || left < b.left) b = { h, left }; } return b; }

function lesson(s, dt, inp) {
  if (s.lesson) { s.lesson.t += dt; const c = s.lesson.counter, did = (c === 'move' && inp.move) || (c === 'jump' && inp.jump) || (c === 'parry' && (inp.parry || inp.dash)) || (c === 'shoot' && inp.fire && inp.aim?.seeker); if (did || s.lesson.t > 6 || s.lesson.h.gone || s.lesson.h.met) { if (did) { s.lesson.did = true; learned(s, c); } s.lesson = null; } return; }
  if (!s.teach.size) return; const n = threat(s); if (!n) return; const c = COUNTER[n.h.kind];
  if (!s.teach.has(c) || s.taught?.has(n.h.id)) return;
  const when = { move: 0.62, jump: 0.24, parry: 0.17, shoot: n.h.at * 0.55 }[c];
  if (n.left < when && n.left > 0 && (c !== 'move' || touches(s, n.h) || n.h.kind === 'beam') ) { (s.taught ||= new Set()).add(n.h.id); s.lesson = { counter: c, h: n.h, t: 0 }; say(s, 'lesson', { counter: c }); }
}

/**
 * One step. `inp`: { move: -1..1, fire: held, jump, dash, parry, burst: pressed this step, aim: { weak, seeker, body } }.
 * The view works out what the sight is on, because only it knows where things are drawn.
 */
export function step(s, dt, inp = {}) {
  dt = Math.min(dt, 0.05); s.t += dt; s.st += dt; if (s.state === 'fight') s.tally.time += dt;
  if (s.state === 'enter') { player(s, dt, { move: inp.move }); if (s.st >= RULES.enter) { s.state = 'fight'; s.st = 0; say(s, 'begin'); } return s; }
  if (s.state === 'floored') { if (s.st >= RULES.floored) s.over = 'floored'; return s; }
  if (s.state === 'over') { if (s.st >= RULES.over) s.done = true; return s; }
  if (s.state === 'fight') lesson(s, dt, inp);
  let kb = 1, ky = 1; if (s.slow > 0) { s.slow = Math.max(0, s.slow - dt); kb = RULES.slow.boss; ky = RULES.slow.you; } if (s.lesson) { kb = 0.06; ky = 0.5; }
  player(s, dt * ky, inp); if (s.state !== 'fight') return s;
  s.scale = kb; foe(s, dt * kb); hazards(s, dt * kb); return s;
}

/** Floored: the same assault again, eased; what was worn off the boss mostly stays off. */
export function again(s, opts) { const n = newAssault(s.boss, { index: s.index, total: s.total, half: s.half, ease: s.ease + 1, clean: true, seed: Math.floor(s.rnd() * 1e6), teach: [...s.teach], ...opts }); n.hp = Math.min(n.max, n.max * Math.min(1, s.hp / s.max + 0.2)); for (const k in n.tally) n.tally[k] = s.tally[k]; return n; }

export const drain = s => s.ev.splice(0, s.ev.length);
