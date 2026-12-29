/**
 * hud.js — What is written on the glass in an assault. The things a hand needs at once (the sight, its heat, what is about to land) are drawn
 * on one canvas round the sight; the rest is DOM at the edges: the boss's health and strain above, the rig's integrity and charge below.
 * It shows what the rules say (`sim.js`) and decides nothing.
 */
import { esc } from '../../ui/layout.js';
import { COUNTER, threat, touches } from './sim.js';

const KEY = { move: ['Move', 'A D'], jump: ['Jump', 'Space'], parry: ['Parry', 'E'], shoot: ['Shoot it down', 'Hold the button'], burst: ['Release', 'F'] };
const THUMB = { move: 'Right pad', jump: 'Jump', parry: 'Parry', shoot: 'Blast', burst: 'Release' };
const RED = '#d8553f', AMBER = '#f0a637', PALE = '#f1e6d2', GREY = 'rgba(241,230,210,0.34)';
const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
const BOLT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>';
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class FightHud {
  /** @param {{ name: string, index: number, total: number, touch?: boolean, flat?: boolean, stage?: HTMLElement, onSkip: () => void, onPause: () => void }} o */
  constructor(o) {
    this.o = o; const r = this.root = document.createElement('div'); r.className = `bf${o.touch ? ' bf-touch' : ''}${o.flat ? ' bf-flat' : ''}`; r.setAttribute('role', 'application'); r.setAttribute('aria-label', `${o.name}: assault`);
    r.innerHTML = `${o.flat ? '<canvas class="bf-view" aria-hidden="true"></canvas>' : ''}<canvas class="bf-glass" aria-hidden="true"></canvas><div class="bf-red" aria-hidden="true"></div>
      <div class="bf-top"><div class="bf-line"><span class="bf-name">${esc(o.name)}</span></div><div class="bf-bar"><i class="bf-ghost"></i><i class="bf-hp"></i>${Array.from({ length: o.total - 1 }, (_, i) => `<b style="left:${((i + 1) / o.total) * 100}%"></b>`).join('')}</div><div class="bf-strain"><i></i><span>Strain</span></div></div>
      <div class="bf-word" role="status" aria-live="polite"></div><div class="bf-ask" hidden></div>
      <div class="bf-low"><div class="bf-pips" role="img"></div><div class="bf-charge" role="img" aria-label="Charge 0%"><span class="bf-ico bf-bolt" aria-hidden="true">${BOLT_SVG}</span><div class="bf-charge-track"><i></i></div>${o.touch ? '' : '<kbd class="bf-charge-key" aria-hidden="true">F</kbd>'}</div></div>
      <button type="button" class="bf-stop" aria-label="Pause"><span>II</span>${o.touch ? '' : '<kbd>K</kbd>'}</button>
      ${o.touch ? '<div class="bf-stick"><i></i></div><div class="bf-keys"><button type="button" data-key="dash">Dash</button><button type="button" data-key="parry">Parry</button><button type="button" data-key="jump">Jump</button><button type="button" data-key="burst">Release</button><button type="button" data-key="fire" class="big">Blast</button></div>' : ''}
      <div class="bf-card" hidden></div>`;
    document.body.appendChild(r); const $ = q => r.querySelector(q); this.el = { hp: $('.bf-hp'), ghost: $('.bf-ghost'), strain: $('.bf-strain i'), sbar: $('.bf-strain'), word: $('.bf-word'), ask: $('.bf-ask'), pips: $('.bf-pips'), charge: $('.bf-charge-track i'), cbar: $('.bf-charge'), red: $('.bf-red'), card: $('.bf-card'), top: $('.bf-top') };
    this.canvas = $('.bf-glass'); this.g = this.canvas.getContext('2d'); this.view = $('.bf-view'); $('.bf-stop').addEventListener('click', () => o.onPause()); this.marks = []; this.was = {}; this.t = 0; this.wordT = 0; this.spread = 0; this.parryT = 0; this.size();
  }
  size() { const w = this.root.clientWidth || innerWidth, h = this.root.clientHeight || innerHeight, d = Math.min(1.5, devicePixelRatio || 1); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.canvas.width = w * d; this.canvas.height = h * d; this.g.setTransform(d, 0, 0, d, 0, 0); }
  put(k, v, f) { if (this.was[k] === v) return; this.was[k] = v; f(v); }

  word(text, kind = '') { const w = this.el.word; w.textContent = text; w.className = `bf-word ${kind}`; void w.offsetWidth; w.classList.add('on'); this.wordT = 0.95; }
  ask(counter) { const a = this.el.ask; if (!counter) { a.hidden = true; return; } const [what, key] = KEY[counter] || KEY.move; a.innerHTML = this.o.touch ? `<strong>${esc(what)}</strong><kbd>${esc(THUMB[counter])}</kbd>` : `<strong>${esc(what)}</strong>${key.split(' ').length > 2 ? `<span>${esc(key)}</span>` : key.split(' ').map(k => `<kbd>${esc(k)}</kbd>`).join('')}`; a.hidden = false; }
  /** A card over the fight, with its keys. The first is what Enter does. */
  card(title, lines, keys) {
    const c = this.el.card; if (!title) { c.hidden = true; c.innerHTML = ''; this.root.classList.remove('is-card'); return; } this.root.classList.add('is-card');
    c.innerHTML = `<h2>${esc(title)}</h2>${lines.map(l => Array.isArray(l) ? `<div class="bf-row"><span>${esc(l[0])}</span><b>${esc(String(l[1]))}</b></div>` : `<p>${esc(l)}</p>`).join('')}<div class="bf-acts">${keys.map((k, i) => `<button type="button" class="${i ? 'btn-secondary' : 'btn-primary'}" data-i="${i}">${esc(k.label)}</button>`).join('')}</div>`; c.hidden = false; c.querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); keys[+b.dataset.i].run(); })); c.querySelector('button')?.focus({ preventScroll: true });
  }

  event(e, s) {
    switch (e.type) {
      case 'begin': this.word('Fight'); break;
      case 'shot': this.spread = Math.min(1, this.spread + 0.35); if (e.on) this.marks.push({ t: 0, weak: e.on === 'weak', seek: e.on === 'seeker' }); break;
      case 'jam': this.word('Overheated', 'bad'); break;
      case 'parry': this.word(e.h.kind === 'charge' ? 'Turned aside' : 'Parried', 'good'); break;
      case 'perfect': this.word('Slipped past', 'good'); break;
      case 'crack': this.word('Attack broken', 'good'); break;
      case 'down': this.word('It is down', 'good'); break;
      case 'rage': this.word('It is breaking up', 'bad'); break;
      case 'burst': this.word('Released', 'good'); break;
      case 'broken': this.word(s.last ? 'Finish it' : 'Core open', 'good'); this.ask(null); break;
      case 'lesson': this.ask(e.counter); break;
      case 'learned': this.ask(null); break;
      case 'hurt': this.el.red.classList.remove('on'); void this.el.red.offsetWidth; this.el.red.classList.add('on'); this.el.pips.classList.remove('kick'); void this.el.pips.offsetWidth; this.el.pips.classList.add('kick'); break;
      default:
    }
  }

  update(s, dt, view) {
    this.t += dt; const you = s.you, E = this.el; this.size(); if (this.wordT > 0) { this.wordT -= dt; if (this.wordT <= 0) E.word.classList.remove('on'); }
    const hp = (s.total - s.index - 1 + s.hp / s.max) / s.total; this.put('hp', Math.round(hp * 1000), v => { E.hp.style.width = `${v / 10}%`; if (!this.snapped) { this.snapped = true; E.ghost.style.transition = 'none'; void E.ghost.offsetWidth; requestAnimationFrame(() => { E.ghost.style.transition = ''; }); } E.ghost.style.width = `${v / 10}%`; });
    this.put('st', s.down > 0 ? 100 : Math.round(s.strain), v => { E.strain.style.width = `${v}%`; }); this.put('dn', s.down > 0, v => E.sbar.classList.toggle('full', v));
    this.put('pips', `${you.pips}/${you.maxPips}`, () => { E.pips.innerHTML = `<span class="bf-ico bf-heart" aria-hidden="true">${HEART_SVG}</span>` + Array.from({ length: you.maxPips }, (_, i) => `<i class="${i < you.pips ? 'on' : ''}"></i>`).join(''); E.pips.setAttribute('aria-label', `Integrity ${you.pips} of ${you.maxPips}`); E.pips.classList.toggle('low', you.pips <= 1); });
    this.put('ch', Math.round(you.charge), v => { E.charge.style.width = `${v}%`; E.cbar.setAttribute('aria-label', `Charge ${v}%`); }); this.put('cr', you.charge >= 100, v => { E.cbar.classList.toggle('full', v); }); this.put('last', you.pips <= 1 && s.state === 'fight', v => this.root.classList.toggle('is-low', v));
    this.draw(s, dt, view);
  }

  draw(s, dt, view) {
    const g = this.g, w = this.w, h = this.h; g.clearRect(0, 0, w, h); if (s.state === 'floored' || s.state === 'over' || view.left) return; const you = s.you, sx = (view.sight.x * 0.5 + 0.5) * w, sy = (0.5 - view.sight.y * 0.5) * h; this.spread = Math.max(0, this.spread - dt * 5); g.lineCap = 'butt';
    const arc = (x, y, r, a, b, c, l) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = l; g.stroke(); };
    // Where it can be hurt: four corners closing on the spot.
    for (const p of view.weakSpots(s)) { const x = p.x * w, y = p.y * h, r = 25 + 4 * Math.sin(this.t * 9), c = 9; g.strokeStyle = 'rgba(0,0,0,0.55)'; for (const [col, l] of [['rgba(10,8,7,0.6)', 5], [AMBER, 2.4]]) { g.strokeStyle = col; g.lineWidth = l; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + a * r, y + b * (r - c)); g.lineTo(x + a * r, y + b * r); g.lineTo(x + a * (r - c), y + b * r); } g.stroke(); } }
    // What is coming: a ring closing on the moment it lands. Amber can be parried; pale is jumped; red is got out of the way of.
    if (s.state === 'fight') {
      let n = 0; for (const d of s.haz) {
        if (d.gone || d.met) continue; const left = d.at - d.t, c = COUNTER[d.kind], col = c === 'parry' ? AMBER : c === 'jump' ? PALE : c === 'shoot' ? AMBER : RED; if (left < 0 || n > 5) continue;
        if (c === 'parry' && left < 0.75) { const u = left / 0.75, on = Math.abs(d.x - you.x) < d.r + 0.4; if (on) { n++; arc(sx, sy, 24 + 66 * u, 0, 6.283, 'rgba(10,8,7,0.45)', 5); arc(sx, sy, 24 + 66 * u, 0, 6.283, left < 0.2 ? '#fff4dc' : col, 2.6); } }
        if (c === 'shoot') { const p = view.spotOf(d); if (p) { const x = p.x * w, y = p.y * h, r = 20 + 16 * Math.max(0, left / d.at); g.strokeStyle = 'rgba(10,8,7,0.5)'; g.lineWidth = 4; g.strokeRect(x - r, y - r, r * 2, r * 2); g.strokeStyle = left < 0.7 ? RED : col; g.lineWidth = 2; g.strokeRect(x - r, y - r, r * 2, r * 2); } }
      }
      // What to do about it, in one sign under the sight.
      const t = threat(s); if (t && t.left > -0.05) { const c = COUNTER[t.h.kind], on = touches(s, t.h, you.x, c === 'jump' ? 0 : you.y); if (on && t.left < 1.0) this.sign(g, sx, sy + 58, c, t.left, t.h, you); }
    }
    // The sight: four ticks that spread as it fires, its heat round it.
    const gap = 7 + this.spread * 8, hot = you.jam > 0, tick = hot ? RED : PALE; for (const [col, l] of [['rgba(10,8,7,0.6)', 5], [tick, 2.2]]) { g.strokeStyle = col; g.lineWidth = l; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(sx + a * gap, sy + b * gap); g.lineTo(sx + a * (gap + 8), sy + b * (gap + 8)); } g.stroke(); } g.fillStyle = tick; g.fillRect(sx - 1, sy - 1, 2, 2);
    if (you.heat > 0.02) { const a0 = 0.8 * Math.PI, a1 = 0.2 * Math.PI; arc(sx, sy, 30, a1, a0, 'rgba(10,8,7,0.5)', 5); arc(sx, sy, 30, a0 - (a0 - a1) * you.heat, a0, hot ? RED : you.heat > 0.7 ? AMBER : GREY.replace('0.34', '0.8'), 3); }
    if (you.parryT > 0) arc(sx, sy, 20, 0, 6.283, '#fff4dc', 3);
    for (const m of this.marks) { m.t += dt; const u = m.t / (m.weak ? 0.22 : 0.14); if (u > 1) continue; const a = (m.weak ? 10 : 7) + u * 5, b = a + (m.weak ? 9 : 5); g.strokeStyle = m.weak ? `rgba(255,190,80,${1 - u})` : `rgba(241,230,210,${0.75 * (1 - u)})`; g.lineWidth = m.weak ? 3 : 1.8; g.beginPath(); for (const [p, q] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(sx + p * a, sy + q * a); g.lineTo(sx + p * b, sy + q * b); } g.stroke(); } this.marks = this.marks.filter(m => m.t < 0.25);
    // The slow moment after a clean slip past: the edges close in.
    if (s.slow > 0) { const k = Math.min(1, s.slow * 3), q = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.62); q.addColorStop(0, 'rgba(20,14,8,0)'); q.addColorStop(1, `rgba(20,14,8,${0.62 * k})`); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  }
  /** Which way out: arrows to the side that is clear, an arrow up, or a bar that says to hold it off. */
  sign(g, x, y, c, left, h, you) { const pulse = left < 0.4 ? 1 : 0.75, col = c === 'jump' ? PALE : c === 'move' ? RED : AMBER; g.globalAlpha = pulse; const shape = f => { for (const [k, l] of [['rgba(10,8,7,0.7)', 8], [col, 4]]) { g.strokeStyle = k; g.lineWidth = l; g.beginPath(); f(); g.stroke(); } }; g.lineJoin = 'miter';
    if (c === 'jump') shape(() => { for (const d of [0, 11]) { g.moveTo(x - 14, y + 8 + d); g.lineTo(x, y - 5 + d); g.lineTo(x + 14, y + 8 + d); } });
    else if (c === 'move') { const dir = h.kind === 'wall' ? Math.sign(h.x - you.x) || 1 : h.kind === 'beam' ? Math.sign(you.x - h.x) || 1 : (Math.sign(you.x - h.x) || 1); shape(() => { for (const d of [0, 11]) { g.moveTo(x + dir * (d - 6), y - 13); g.lineTo(x + dir * (d + 7), y); g.lineTo(x + dir * (d - 6), y + 13); } }); }
    g.globalAlpha = 1; }

  /** The stretch is won: how it went, for as long as it takes to breathe out. */
  tally(s) { const d = s.tally; const r = [['Time', clock(d.time)], ['Parried', d.parry], ['Slipped past', d.perfect], ['Blows taken', d.hurt]]; this.el.word.className = 'bf-word'; const t = document.createElement('div'); t.className = 'bf-tally'; t.innerHTML = `<strong>${s.last ? 'Dispersed' : `Phase ${s.index + 1} broken`}</strong>${r.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('')}`; this.root.appendChild(t); }
  dispose() { this.root.remove(); }
}
