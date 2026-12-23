/**
 * chamber/energy-panel.js — The graph of `energy.js` beside the molecule: a start with one product on each side, a temperature to set, and the
 * mixture as it changes over the time it is held. A graph is flat at 3D On too.
 */
import { esc } from '../../ui/layout.js';
import { history } from './energy.js';

const W = 420; const H = 190; const FLOOR = 158; const RUN = 2600;
const INK = ['#d8c08a', '#8fa3b8']; const START = '#8a867e';

/** The curve: product one on the left, the start in the middle, product two on the right. Heights are to one scale. */
export function curveOf(E) {
  const [a, b] = E.paths; const top = Math.max(a.barrier, b.barrier); const low = Math.min(-a.depth, -b.depth); const y = v => 22 + (top - v) / (top - low) * (FLOOR - 22);
  const spots = [[14, y(-a.depth)], [92, y(-a.depth)], [150, y(a.barrier)], [180, y(0)], [240, y(0)], [270, y(b.barrier)], [328, y(-b.depth)], [406, y(-b.depth)]];
  const line = (i, j) => { const [x0, y0] = spots[i]; const [x1, y1] = spots[j]; const m = (x0 + x1) / 2; return `C${m} ${y0.toFixed(1)} ${m} ${y1.toFixed(1)} ${x1} ${y1.toFixed(1)}`; };
  return { d: `M${spots[0].join(' ')} L${spots[1].join(' ')} ${line(1, 2)} ${line(2, 3)} L${spots[4].join(' ')} ${line(4, 5)} ${line(5, 6)} L${spots[7].join(' ')}`, y: { a: spots[0][1], b: spots[7][1], s: spots[3][1] } };
}

export function energyPanel(host, spec, onChange = () => {}) {
  const E = spec.energy; const [lo, hi] = E.range; const { d, y } = curveOf(E); let temp = E.at ?? lo; let raf = 0; let begun = null; let run = null; let touched = false; const hours = E.hold === 1 ? '1 hour' : `${E.hold} hours`;
  const text = (x, at, t, anchor = 'middle') => `<text x="${x}" y="${at}" text-anchor="${anchor}">${esc(t)}</text>`;
  host.innerHTML = `
    <div class="ch-energy">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Energy of the starting mixture, of the two products, and of the hills between them">
        ${text(4, 12, 'Energy', 'start')}<path d="${d}" class="ch-energy-line"/>
        ${text(53, y.a + 18, E.paths[0].label)}${text(210, y.s + 18, 'Start')}${text(367, y.b + 18, E.paths[1].label)}
      </svg>
      <label class="ch-energy-temp"><span>Temperature</span><input type="range" min="${lo}" max="${hi}" step="1" value="${temp}" aria-label="Temperature in degrees Celsius"><output data-temp></output></label>
      <div class="ch-energy-bars">${[['start', 'Start', START], ...E.paths.map((p, k) => [p.id, p.label, INK[k]])].map(([id, name, ink]) => `<div class="ch-energy-row"><span>${esc(name)}</span><div class="ch-energy-track"><div data-bar="${esc(id)}" style="background: ${ink}"></div></div><output data-share="${esc(id)}"></output></div>`).join('')}</div>
      <div class="ch-energy-time"><span data-time></span><button type="button" class="btn-secondary quest-btn-sm" data-energy-run>Run again</button></div>
    </div>`;
  const q = s => host.querySelector(s); const slide = q('input'); const again = q('[data-energy-run]');
  const paint = k => {
    const m = run[Math.round(k * (run.length - 1))]; q('[data-temp]').textContent = `${temp} \u00b0C`;
    for (const [id, v] of [['start', m.start], ...Object.entries(m.parts)]) { q(`[data-bar="${id}"]`).style.width = `${(v * 100).toFixed(1)}%`; q(`[data-share="${id}"]`).textContent = `${Math.round(v * 100)}%`; }
    q('[data-time]').textContent = k >= 1 ? `After ${hours}` : `${(E.hold * k).toFixed(1)} of ${hours}`;
  };
  const step = t => { if (begun === null) begun = t; const k = Math.min(1, (t - begun) / RUN); paint(k); if (k < 1) raf = requestAnimationFrame(step); };
  const go = () => { cancelAnimationFrame(raf); run = history(E, temp); begun = null; paint(0); raf = requestAnimationFrame(step); };
  const moved = () => { temp = Number(slide.value); touched = true; go(); onChange(); }; slide.addEventListener('input', moved); again.addEventListener('click', go); go();
  return {
    payload: () => ({ temp: touched ? temp : NaN }), set(p) { slide.value = String(p.temp); moved(); },
    clear() { temp = E.at ?? lo; touched = false; slide.value = String(temp); go(); }, lock(on) { slide.disabled = on; }, dispose() { cancelAnimationFrame(raf); }
  };
}
