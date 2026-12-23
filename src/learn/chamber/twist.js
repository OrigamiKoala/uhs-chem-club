/**
 * chamber/twist.js — A kind of answer: turn a single bond and leave it at the shape the question asks for. A site that uses it imports this
 * file in its `index.js`, which registers the grading and the controls.
 *
 *   kind: 'twist'
 *   twist   { bond: ['a.C1', 'a.C2'], ends: ['a.C0', 'a.C3'], start: 20, curve?: [[deg, kJ/mol], ...] }
 *           `ends` are the two groups the angle is read between, seen along the bond; the first atom's half stays and the other turns
 *   answer  { angles: [60, 180, 300], tol?: 14 }       any of these, in degrees
 *   payload { angle }
 *
 * `curve` is how the energy changes over one turn, at the highs and lows, from 0 to 360 degrees. It is a measured or calculated result, so it
 * is shown only once the stage is answered, as the check. Give a stage `aim: { down: bond }` so the bond is looked along.
 */
import { addKind } from './grade.js';
import { addPanel } from './chamber.js';
import { twistOf, twistTo } from './scene.js';

const turn = d => ((Math.round(d) % 360) + 360) % 360;
export const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
/** The energy at an angle: a smooth way between the curve's highs and lows. */
export function energyAt(curve, deg) {
  const d = ((deg % 360) + 360) % 360; const k = Math.max(1, curve.findIndex(c => c[0] >= d)); const [a, ea] = curve[k - 1]; const [b, eb] = curve[k];
  return ea + (eb - ea) * (1 - Math.cos(Math.PI * (d - a) / (b - a))) / 2;
}

addKind('twist', {
  ask: 'Turn the bond first.',
  blank: p => !Number.isFinite(p?.angle),
  solution: stage => ({ angle: stage.answer.angles[0] }),
  grade: (stage, scene, p) => (stage.answer.angles.some(a => apart(a, p.angle) <= (stage.answer.tol ?? 14)) ? { ok: true } : { ok: false, generic: true, msg: 'Another shape fits the question better. Turn the bond all the way round and compare.' })
});

addPanel('twist', (host, stage, onChange, glass) => {
  const T = stage.twist; let angle = null; let shown = false;
  host.innerHTML = `<div class="ch-twist"><button type="button" class="btn-secondary quest-btn-sm" data-by="-10" aria-label="Turn back 10 degrees">\u2212</button><input type="range" min="0" max="359" step="1" aria-label="Turn of the bond, in degrees"><button type="button" class="btn-secondary quest-btn-sm" data-by="10" aria-label="Turn on 10 degrees">+</button><output></output></div><canvas class="ch-curve hidden" role="img" aria-label="Energy over one full turn"></canvas>`;
  const bar = host.querySelector('input'); const out = host.querySelector('output'); const canvas = host.querySelector('canvas');
  const put = (d, told = true) => { const v = turn(d); bar.value = String(v); out.textContent = `${v}\u00b0`; const s = glass.scene(); if (s?.graph) { twistTo(s, T, v); glass.redraw(); } if (told) { angle = v; onChange(); } };
  bar.addEventListener('input', () => put(Number(bar.value)));
  for (const b of host.querySelectorAll('[data-by]')) b.addEventListener('click', () => put(Number(bar.value) + Number(b.dataset.by)));
  const s0 = glass.scene(); put(T.start ?? (s0?.graph ? twistOf(s0, T) : 0), false);
  return {
    payload: () => ({ angle: angle === null ? NaN : angle }), set: p => put(p.angle), clear() { angle = null; put(T.start ?? 0, false); },
    lock(on) { bar.disabled = on; for (const b of host.querySelectorAll('[data-by]')) b.disabled = on; if (on && T.curve && !shown) { shown = true; canvas.classList.remove('hidden'); paintCurve(canvas, T.curve, angle ?? Number(bar.value)); } }
  };
});

/** The energy over one turn, with the student's shape marked on it. */
function paintCurve(canvas, curve, mark) {
  const W = Math.max(200, canvas.getBoundingClientRect().width || 300); const H = 128; const d = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  const x = canvas.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); const top = Math.ceil((Math.max(...curve.map(c => c[1])) + 2) / 5) * 5; const L = 40; const B = 24; const X = a => L + (W - L - 10) * a / 360; const Y = e => H - B - (H - B - 18) * e / top;
  x.font = '600 11px Quantico, sans-serif'; x.textBaseline = 'middle'; x.lineWidth = 1;
  for (const e of [0, top / 2, top]) { x.strokeStyle = 'rgba(251, 249, 245, 0.14)'; x.beginPath(); x.moveTo(L, Y(e)); x.lineTo(W - 10, Y(e)); x.stroke(); x.fillStyle = '#c9c4ba'; x.textAlign = 'right'; x.fillText(String(e), L - 6, Y(e)); }
  x.textAlign = 'center'; for (const a of [0, 60, 120, 180, 240, 300, 360]) x.fillText(`${a}\u00b0`, Math.min(W - 14, X(a)), H - 9); x.textAlign = 'left'; x.fillText('Energy, kJ/mol', L, 7);
  x.strokeStyle = '#fbf9f5'; x.lineWidth = 2; x.beginPath(); for (let a = 0; a <= 360; a += 3) x[a ? 'lineTo' : 'moveTo'](X(a), Y(energyAt(curve, Math.min(a, 359.9)))); x.stroke();
  x.fillStyle = '#f5b742'; x.beginPath(); x.arc(X(mark), Y(energyAt(curve, mark)), 5, 0, Math.PI * 2); x.fill();
}
