/**
 * chamber/energy.js — One start, two ways on, two products: a flat graph of energies with the molecules on it, and a flask with a thermometer.
 * For kinetic and thermodynamic control (sites 4 and 5). A site that uses it imports this file in its `index.js`.
 *
 *   kind: 'energy'
 *   energy  { start: { mols }, paths: [{ id: 'A', barrier: 55, product: -28, mols }, { id: 'B', barrier: 61, product: -38, mols }],
 *             ask: 'mark' | 'set', kinds?: ['well', 'peak'], temp?: 20, range?: [-80, 80], hours?: 1 }
 *           energies in kJ/mol, with the start at 0. `mols` as in any scene; each is drawn under its own level.
 *
 *   ask: 'mark'   tap places on the graph in order. Ids: 'start', a product 'A', the top of a way 'peak:A'. `kinds` says which can be tapped.
 *                 answer { marks: ['A', 'B'] }        payload { marks }
 *   ask: 'set'    choose a temperature, press Run, and watch the molecules for `hours` of the flask's time. A run starts from a fresh flask.
 *                 answer { most: 'B', share: 0.8, temp: 40 }     payload { temp, ran: true }     `temp` is one that works, for the checks
 *   A lead card shows the graph with `panel: 'energy', energy: {...}`; with `run: 20` in its `energy` it also runs, at that temperature.
 *
 * Nothing here says which product wins. The dots cross a barrier as often as its height and the temperature allow (the Eyring equation), on
 * and back, and the shares are worked out from that (`mixAt`). The energies of a stage are a model of its reaction, chosen by the stage.
 */
import { addKind } from './grade.js';
import { addPanel } from './chamber.js';
import { buildDrawing } from './scene.js';
import { Eye } from './eye.js';
import { paintDrawing } from './view2d.js';
import { paintCharges } from './touch.js';

const R = 8.314e-3; // kJ/mol/K
const DOTS = 40;
/** How many times a second a molecule crosses a barrier of `h` kJ/mol at `c` degrees Celsius: k = (kB T / h) exp(-barrier / RT). */
export const crossings = (h, c) => 2.083662e10 * (c + 273.15) * Math.exp(-h / (R * (c + 273.15)));
/** The shares after each of `n` moments up to `seconds`, evenly spread on a log scale: [{ t, start, A, B }]. Each step is worked backward, so no speed is too fast for it. */
export function mixAt({ paths }, c, seconds, n = 160) {
  const f = paths.map(p => crossings(p.barrier, c)); const r = paths.map(p => crossings(p.barrier - p.product, c)); let s = 1; let x = paths.map(() => 0); let t = 0; const out = []; const first = 1e-2;
  for (let k = 0; k < n; k++) {
    const next = first * (seconds / first) ** (k / (n - 1)); const dt = next - t; t = next; const keep = r.map(v => 1 + v * dt);
    s = (s + x.reduce((a, v, i) => a + r[i] * dt * v / keep[i], 0)) / (1 + f.reduce((a, v, i) => a + v * dt * (1 - r[i] * dt / keep[i]), 0)); x = x.map((v, i) => (v + f[i] * dt * s) / keep[i]);
    out.push({ t, start: s, ...Object.fromEntries(paths.map((p, i) => [p.id, x[i]])) });
  }
  return out;
}
export const endMix = (energy, c) => mixAt(energy, c, (energy.hours || 1) * 3600).pop();
/** Every place on a graph that can be tapped. */
export const placesOf = e => [...((e.kinds || ['well']).includes('well') ? ['start', ...e.paths.map(p => p.id)] : []), ...((e.kinds || []).includes('peak') ? e.paths.map(p => `peak:${p.id}`) : [])];

addKind('energy', {
  ask: 'Give your answer on the graph first.',
  blank: p => !(p?.marks?.length || p?.ran),
  solution: stage => (stage.energy.ask === 'set' ? { temp: stage.answer.temp, ran: true } : { marks: [...stage.answer.marks] }),
  grade(stage, scene, p) {
    if (stage.energy.ask === 'set') {
      const m = endMix(stage.energy, p.temp); if (m[stage.answer.most] >= (stage.answer.share || 0.8)) return { ok: true };
      return { ok: false, msg: m.start > 0.5 ? 'Most molecules have not crossed either barrier yet. The flask was too cold for the time it had.' : 'The flask holds too little of the product you were asked for. Watch which way the molecules cross as you change the temperature.', generic: false };
    }
    const want = stage.answer.marks; if (p.marks.length < want.length) return { ok: false, notYet: true, msg: 'There is another place to mark.' };
    return p.marks.length === want.length && want.every((k, i) => k === p.marks[i]) ? { ok: true } : { ok: false, generic: true, msg: 'That is not what the graph shows. Read the heights again.' };
  }
});

const clockOf = s => (s < 60 ? `${Math.max(1, Math.round(s))} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.round(s / 360) / 10} h`);
const RUN_SECONDS = 5;

/** The graph with its flask, for a panel of its own (below) or for a place in another one (`route.js`). */
export function flask(host, stage, onChange) {
  const E = stage.energy; const [lo, hi] = E.range || [-80, 80]; const set = E.ask === 'set'; const live = set || E.run !== undefined; const at0 = E.temp ?? E.run ?? 20; const names = [E.paths[0].id, 'start', E.paths[1].id]; const molsOf = id => (id === 'start' ? E.start : E.paths.find(p => p.id === id))?.mols;
  host.innerHTML = `<div class="ch-energy">
    <div class="ch-energy-graph"><canvas role="img" aria-label="Graph of energy"></canvas><div class="ch-energy-spots"></div></div>
    <div class="ch-energy-row">${names.map(n => `<div class="ch-energy-mol"><canvas role="img" aria-label="${n === 'start' ? 'What the reaction starts from' : `Product ${n}`}"></canvas><span>${n === 'start' ? 'Start' : n}${live ? ` <strong data-share="${n}"></strong>` : ''}</span></div>`).join('')}</div>
    ${set ? `<div class="ch-energy-keys"><label><span>Temperature</span><input type="range" min="${lo}" max="${hi}" step="5" aria-label="Temperature in degrees Celsius"></label><output data-temp></output><button type="button" class="btn-secondary quest-btn-sm" data-run>Run</button><output data-clock></output></div>` : live ? `<div class="ch-energy-keys"><output data-temp></output><output data-clock></output></div>` : ''}
  </div>`;
  const q = s => host.querySelector(s); const graph = q('.ch-energy-graph canvas'); const spots = q('.ch-energy-spots'); const bar = q('input');
  let temp = at0; let ran = false; let marks = []; let locked = false; let dead = false; let raf = 0; let last = 0; let run = null; let mix = null; let W = 0; let H = 0;
  const dots = live ? Array.from({ length: DOTS }, () => ({ home: 'start', way: null, k: 0 })) : [];

  /* The graph: the start in the middle, a way to each side. */
  const highs = E.paths.map(p => p.barrier); const lows = E.paths.map(p => p.product); const span = [Math.floor((Math.min(0, ...lows) - 6) / 20) * 20, Math.ceil((Math.max(...highs) + 8) / 20) * 20];
  const L = 40; const Y = e => H - 14 - (H - 28) * (e - span[0]) / (span[1] - span[0]); const X = u => L + (W - L - 12) * (u + 1) / 2;
  const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
  /** The height of the way at u, from -1 (the first product) through 0 (the start) to 1. */
  const heightAt = u => { const p = E.paths[u < 0 ? 0 : 1]; const a = Math.abs(u); return a < 0.16 ? 0 : a < 0.45 ? p.barrier * ease((a - 0.16) / 0.29) : a < 0.74 ? p.barrier + (p.product - p.barrier) * ease((a - 0.45) / 0.29) : p.product; };
  const placeU = id => (id === 'start' ? 0 : id.startsWith('peak:') ? (E.paths[0].id === id.slice(5) ? -0.45 : 0.45) : E.paths[0].id === id ? -0.87 : 0.87);

  const spotKeys = !set && E.ask === 'mark' ? placesOf(E) : [];
  spots.innerHTML = spotKeys.map(id => `<button type="button" class="ch-energy-spot" data-spot="${id}" aria-label="${id === 'start' ? 'The start' : id.startsWith('peak:') ? `The top of the way to ${id.slice(5)}` : `Product ${id}`}"></button>`).join('');
  for (const b of spots.querySelectorAll('[data-spot]')) b.addEventListener('click', () => { if (locked) return; const id = b.dataset.spot; const k = marks.indexOf(id); if (k >= 0) marks.splice(k, 1); else marks.push(id); show(); onChange(); });

  function size() {
    const r = graph.parentNode.getBoundingClientRect(); W = Math.max(220, r.width || 0); H = Math.max(110, Math.min(r.height || 0, 520)); const d = Math.min(2, window.devicePixelRatio || 1); graph.width = Math.round(W * d); graph.height = Math.round(H * d); graph.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
    for (const b of spots.querySelectorAll('[data-spot]')) { const u = placeU(b.dataset.spot); b.style.left = `${X(u)}px`; b.style.top = `${Y(heightAt(u))}px`; }
    show();
  }
  /** The molecules under their levels, all drawn at one scale. */
  function thumbs() {
    const list = [...host.querySelectorAll('.ch-energy-mol canvas')]; const scenes = names.map(n => (molsOf(n) ? buildDrawing({ mols: molsOf(n) }) : null)); const all = scenes.filter(Boolean); const d = Math.min(2, window.devicePixelRatio || 1); const w = 160; const h = 84;
    list.forEach((c, k) => { c.width = w * d; c.height = h * d; if (!scenes[k]) return; const eye = new Eye(); eye.setGlass(w, h, { x: 0, y: 0, w, h }); eye.frame(all, { fixed: true }); const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); paintDrawing(x, eye, scenes[k]); paintCharges(x, eye, scenes[k]); });
  }

  function show() {
    if (!W) return; const x = graph.getContext('2d'); x.clearRect(0, 0, W, H); x.font = '600 12px Quantico, sans-serif'; x.textBaseline = 'middle'; x.lineWidth = 1;
    for (let e = span[0]; e <= span[1]; e += 20) { x.strokeStyle = e ? 'rgba(251, 249, 245, 0.10)' : 'rgba(251, 249, 245, 0.28)'; x.beginPath(); x.moveTo(L, Y(e)); x.lineTo(W - 12, Y(e)); x.stroke(); x.fillStyle = '#c9c4ba'; x.textAlign = 'right'; x.fillText(String(e).replace('-', '\u2212'), L - 6, Y(e)); }
    x.textAlign = 'left'; x.fillStyle = '#c9c4ba'; x.fillText('Energy, kJ/mol', L + 4, 9);
    x.strokeStyle = '#fbf9f5'; x.lineWidth = 2.4; x.lineJoin = 'round'; x.beginPath(); for (let k = 0; k <= 160; k++) { const u = -1 + k / 80; x[k ? 'lineTo' : 'moveTo'](X(u), Y(heightAt(u))); } x.stroke();
    x.textAlign = 'center'; x.font = '700 14px Quantico, sans-serif'; x.fillStyle = '#fbf9f5'; for (const p of E.paths) x.fillText(p.id, X(placeU(p.id)), Y(p.product) + (Y(p.product) > H - 26 ? -30 : 15));
    // Molecules, standing on their level or on their way over.
    const stood = {}; const gap = Math.max(5.5, Math.min(9, W * 0.13 / 8));
    for (const o of dots) { let px; let py; if (o.way) { const u = o.way.from + (o.way.to - o.way.from) * o.k; px = X(u); py = Y(heightAt(u)) - 5; } else { const n = stood[o.home] = (stood[o.home] ?? -1) + 1; const wide = o.home === 'start' ? 8 : 7; px = X(placeU(o.home)) + ((n % wide) - (wide - 1) / 2) * gap; py = Y(heightAt(placeU(o.home))) - 6 - Math.floor(n / wide) * gap; } x.fillStyle = '#f2ead6'; x.beginPath(); x.arc(px, py, gap * 0.36, 0, Math.PI * 2); x.fill(); }
    marks.forEach((id, k) => { const u = placeU(id); const cx = X(u); const cy = Y(heightAt(u)); x.strokeStyle = '#f5b742'; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, 13, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#f5b742'; x.beginPath(); x.arc(cx + 14, cy - 14, 9, 0, Math.PI * 2); x.fill(); x.fillStyle = '#080708'; x.font = '700 12px Quantico, sans-serif'; x.textAlign = 'center'; x.fillText(String(k + 1), cx + 14, cy - 13); });
    if (live) { const m = mix || { start: 1, [names[0]]: 0, [names[2]]: 0 }; for (const n of names) q(`[data-share="${n}"]`).textContent = `${Math.round(100 * m[n])}%`; q('[data-temp]').textContent = `${String(temp).replace('-', '\u2212')} \u00b0C`; q('[data-clock]').textContent = run || ran ? `After ${clockOf(mix.t)}` : ''; }
  }
  /** Move dots until each level holds its share. A dot that goes from one product to the other goes by way of the start, over both barriers. */
  function shift(dt) {
    let busy = false; for (const o of dots) if (o.way) { o.k += dt / 0.45; busy = true; if (o.k >= 1) { o.home = o.way.id; o.way = null; } }
    const now = {}; for (const o of dots) { const h = o.way ? o.way.id : o.home; now[h] = (now[h] || 0) + 1; } const want = { [names[0]]: Math.round(DOTS * mix[names[0]]), [names[2]]: Math.round(DOTS * mix[names[2]]) };
    const go = (from, to) => { const o = [...dots].reverse().find(d => !d.way && d.home === from); if (o) { o.way = { from: placeU(from), to: placeU(to), id: to }; o.k = 0; busy = true; } return Boolean(o); };
    for (const n of [names[0], names[2]]) { if ((now[n] || 0) > want[n]) go(n, 'start'); else if ((now[n] || 0) < want[n]) go('start', n); if (now[n] !== undefined ? now[n] !== want[n] : want[n]) busy = true; }
    return busy;
  }
  function settleDots() { let k = 0; for (const n of names) { const c = n === 'start' ? 0 : Math.round(DOTS * mix[n]); for (let i = 0; i < c && k < DOTS; i++, k++) Object.assign(dots[k], { home: n, way: null }); } for (; k < DOTS; k++) Object.assign(dots[k], { home: 'start', way: null }); }
  function start(c) { temp = c; ran = false; mix = null; dots.forEach(o => Object.assign(o, { home: 'start', way: null })); run = { t: 0, list: mixAt(E, c, (E.hours || 1) * 3600) }; mix = run.list[0]; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  function frame(now) {
    if (dead) return; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; let busy = false;
    if (run) { run.t += dt / RUN_SECONDS; const k = Math.min(run.list.length - 1, Math.floor(run.t * run.list.length)); mix = run.list[k]; if (run.t >= 1) { run = null; ran = true; onChange(); } busy = true; }
    if (mix && shift(dt)) busy = true; show(); if (busy) raf = requestAnimationFrame(frame);
  }
  function fresh(c) { temp = c; ran = false; run = null; mix = null; dots.forEach(o => Object.assign(o, { home: 'start', way: null })); if (bar) bar.value = String(c); show(); onChange(); }
  if (bar) { bar.value = String(at0); bar.addEventListener('input', () => { if (!locked) fresh(Number(bar.value)); }); q('[data-run]').addEventListener('click', () => { if (!locked) start(temp); }); }
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null; watch?.observe(graph.parentNode); size(); thumbs(); if (E.run !== undefined) start(E.run);

  return {
    payload: () => (set ? { temp, ran } : { marks: [...marks] }),
    set(p) { if (p.marks) marks = [...p.marks]; else { fresh(p.temp); mix = endMix(E, p.temp); ran = true; settleDots(); } show(); onChange(); },
    clear() { marks = []; if (set) fresh(at0); show(); },
    lock(on) { locked = on; for (const k of host.querySelectorAll('button, input')) k.disabled = on; },
    dispose() { dead = true; cancelAnimationFrame(raf); watch?.disconnect(); }
  };
}
addPanel('energy', flask, { area: 'glass' });
