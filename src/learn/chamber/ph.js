/**
 * chamber/ph.js — A kind of answer: set the pH of the water a molecule is in. The drawing on the glass is always the form there is most of at
 * that pH. A site that uses it imports this file in its `index.js`, which registers the grading and the controls.
 *
 *   kind: 'ph'     the stage's one molecule, `view: 'drawing'`, written with every group holding its proton
 *   ph      { groups: [{ atom: 'a.O2', pka: 2.2 }, ...], start: 7, range?: [0, 14] }      `atom` is the one that gives the proton up
 *   answer  { charge: -1, share: 0.8, ph: 7 }                        at least this share of the molecules carries this charge
 *           { average: 0, tol: 0.25, ph: 6 }                         the charges of all the molecules average to this, within `tol` of a pH unit
 *           { holds: ['a.O2'], bare: ['a.O4'], share: 0.7, ph: 5 }   at least this share holds the first protons and has lost the second
 *           `ph` is one that works, for the checks. payload { ph }
 *   A lead card shows the scale with `panel: 'ph', ph: {...}`, and there it can be moved.
 *
 * Each group follows the Henderson-Hasselbalch equation on its own: the share that has lost its proton is 1 / (1 + 10^(pKa - pH)). The scale
 * marks every pKa. The shares of each charge are drawn only once the stage is answered, as the check.
 */
import { addKind } from './grade.js';
import { addPanel } from './chamber.js';
import { buildDrawing, molecule } from './scene.js';
import { indexOf, neighbours } from './chem.js';

/** The share of molecules in which a group has lost its proton. */
export const lost = (pka, ph) => 1 / (1 + 10 ** (pka - ph));
/** The charge with every proton on. */
export const fullCharge = spec => Object.values(spec.mols || {}).reduce((s, m) => s + molecule(m).g.atoms.reduce((q, A) => q + A.q, 0), 0);
/** The share of molecules with each net charge at a pH: Map(charge -> share). `full` is the charge with every proton on. */
export function chargesAt(groups, full, ph) { let m = new Map([[full, 1]]); for (const { pka } of groups) { const f = lost(pka, ph); const n = new Map(); for (const [q, s] of m) { n.set(q, (n.get(q) || 0) + s * (1 - f)); n.set(q - 1, (n.get(q - 1) || 0) + s * f); } m = n; } return m; }
export const averageAt = (groups, full, ph) => full - groups.reduce((s, x) => s + lost(x.pka, ph), 0);
/** The pH at which the charges average to `q`. */
export function phFor(groups, full, q = 0) { let [lo, hi] = [-2, 16]; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (averageAt(groups, full, m) > q) lo = m; else hi = m; } return (lo + hi) / 2; }
/** The share that holds every proton in `holds` and has lost every one in `bare`. */
export const stateAt = (groups, { holds = [], bare = [] }, ph) => groups.reduce((s, x) => s * (holds.includes(x.atom) ? 1 - lost(x.pka, ph) : bare.includes(x.atom) ? lost(x.pka, ph) : 1), 1);

/** The scene with the protons that have gone by this pH taken off. `scene` is the drawing with every one on. */
export function formAt(scene, groups, ph) {
  const g = scene.graph; const off = new Set(); const atoms = g.atoms.map(A => ({ ...A }));
  for (const { atom, pka } of groups) if (ph > pka) { const n = indexOf(g, atom); const h = neighbours(g, n).find(k => g.atoms[k].el === 'H' && !off.has(k)); if (n < 0 || h === undefined) throw new Error(`ph: "${atom}" holds no proton`); off.add(h); atoms[n].q -= 1; }
  const to = new Map(); atoms.forEach((_, n) => { if (!off.has(n)) to.set(n, to.size); }); const kept = b => !off.has(b.a) && !off.has(b.b); const move = b => ({ ...b, a: to.get(b.a), b: to.get(b.b) });
  const graph = { ...g, atoms: atoms.filter((_, n) => !off.has(n)).map(A => ({ ...A, order: A.order?.filter(k => !off.has(k)).map(k => to.get(k)) })), bonds: g.bonds.filter(kept).map(move) };
  return buildDrawing.from(graph, new Map([...scene.place].filter(([n]) => !off.has(n)).map(([n, q]) => [to.get(n), q])), scene.bonds.filter(kept).map(move), scene.wedges.map(move), scene.shared);
}

addKind('ph', {
  ask: 'Set the pH first.',
  blank: p => !Number.isFinite(p?.ph),
  solution: stage => ({ ph: stage.answer.ph }),
  grade(stage, scene, { ph }) {
    const { groups } = stage.ph; const A = stage.answer; const full = fullCharge(stage); const no = msg => ({ ok: false, msg, generic: false });
    if (A.average !== undefined) {
      const want = phFor(groups, full, A.average); if (Math.abs(ph - want) <= (A.tol ?? 0.25)) return { ok: true };
      return no(`At this pH the molecules ${ph < want ? 'still hold too many protons, so their charges average too positive' : 'have lost too many protons, so their charges average too negative'}.`);
    }
    if (A.charge !== undefined) {
      const m = chargesAt(groups, full, ph); if ((m.get(A.charge) || 0) >= (A.share || 0.8)) return { ok: true };
      const most = [...m].sort((x, y) => y[1] - x[1])[0][0]; if (most === A.charge) return no('This form is the commonest here, but a pKa is so close that many molecules are in the form beside it.');
      return no(most > A.charge ? 'Most molecules still hold too many protons at this pH. Add up the charges in the drawing.' : 'Most molecules have lost too many protons at this pH. Add up the charges in the drawing.');
    }
    if (stateAt(groups, A, ph) >= (A.share || 0.7)) return { ok: true };
    const early = (A.holds || []).some(a => lost(groups.find(x => x.atom === a).pka, ph) > 0.5); const late = (A.bare || []).some(a => lost(groups.find(x => x.atom === a).pka, ph) < 0.5);
    return no(early ? 'At this pH the group that must hold its proton has mostly lost it.' : late ? 'At this pH the group that must be without its proton mostly still holds it.' : 'A pKa is so close to this pH that many molecules are in another form.');
  }
});

const sign = q => (q === 0 ? '0' : q > 0 ? `+${q}` : `\u2212${-q}`);
addPanel('ph', (host, stage, onChange, glass) => {
  const T = stage.ph; const [lo, hi] = T.range || [0, 14]; const lead = !stage.kind; let ph = null; let shown = lead; let base = glass.scene(); if (!base?.graph) base = null; const full = fullCharge(stage);
  host.innerHTML = `<div class="ch-ph${lead ? ' is-lead' : ''}"><div class="ch-twist"><button type="button" class="btn-secondary quest-btn-sm" data-by="-0.1" aria-label="Lower the pH by 0.1">\u2212</button><input type="range" min="${lo}" max="${hi}" step="0.1" aria-label="pH of the water"><button type="button" class="btn-secondary quest-btn-sm" data-by="0.1" aria-label="Raise the pH by 0.1">+</button><output></output></div><canvas role="img" aria-label="${T.groups.map(x => `pKa ${x.pka}`).join(', ')}"></canvas></div>`;
  const bar = host.querySelector('input'); const out = host.querySelector('output'); const canvas = host.querySelector('canvas'); let form = '';
  const draw = () => paintScale(canvas, { ...T, full }, [lo, hi], Number(bar.value), shown);
  const put = (v, told = true) => {
    const x = Math.round(Math.min(hi, Math.max(lo, v)) * 10) / 10; bar.value = String(x); out.textContent = `pH ${x.toFixed(1)}`; const now = T.groups.map(k => (x > k.pka ? '1' : '0')).join('');
    const s = glass.scene(); if (base && s?.graph && now !== form) { form = now; const f = formAt(base, T.groups, x); Object.assign(s, { graph: f.graph, place: f.place, bonds: f.bonds, wedges: f.wedges, sites: f.sites, lone: f.lone, charges: f.charges }); glass.redraw(); }
    if (told) { ph = x; onChange(); } draw();
  };
  base = base && { ...base }; bar.addEventListener('input', () => put(Number(bar.value))); const keys = [...host.querySelectorAll('[data-by]')]; for (const b of keys) b.addEventListener('click', () => put(Number(bar.value) + Number(b.dataset.by)));
  put(T.start ?? 7, false);
  return {
    payload: () => ({ ph: ph === null ? NaN : ph }), set: p => put(p.ph), clear() { ph = null; put(T.start ?? 7, false); },
    lock(on) { if (lead) return; bar.disabled = on; for (const b of keys) b.disabled = on; if (on && !shown) { shown = true; host.querySelector('.ch-ph').classList.add('is-shown'); draw(); } }
  };
});

/** The pH scale with every pKa marked on it and, once `shares`, how many of every hundred molecules carry each charge. */
function paintScale(canvas, T, [lo, hi], ph, shares) {
  const W = Math.max(200, canvas.getBoundingClientRect().width || 300); const H = shares ? 168 : 52; const d = Math.min(2, window.devicePixelRatio || 1); canvas.style.height = `${H}px`; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  const x = canvas.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); const [L, R] = [14, 14]; const X = v => L + (W - L - R) * (v - lo) / (hi - lo); const Y = 34;
  x.font = '600 11px Quantico, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.strokeStyle = 'rgba(251, 249, 245, 0.4)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(lo), Y); x.lineTo(X(hi), Y); x.stroke(); x.fillStyle = '#c9c4ba';
  for (let v = Math.ceil(lo); v <= hi; v++) { x.beginPath(); x.moveTo(X(v), Y); x.lineTo(X(v), Y + 4); x.stroke(); if (v % 2 === 0) x.fillText(String(v), X(v), Y + 12); }
  // Two close pKa values stand on either side of their marks, so neither is printed over the other.
  const ks = [...new Set(T.groups.map(g => g.pka))].sort((a, b) => a - b); x.fillStyle = '#fbf9f5'; x.strokeStyle = '#fbf9f5'; x.lineWidth = 2; let last = -99;
  ks.forEach((k, i) => { const at = X(k); const word = i === 0 && at > 40 ? `pKa ${k.toFixed(1)}` : k.toFixed(1); const wide = x.measureText(word).width || 24; const tight = ks[i + 1] !== undefined && X(ks[i + 1]) - at < 34; let c = tight ? at - wide / 2 + 6 : at; c = Math.min(W - wide / 2 - 2, Math.max(last + 5 + wide / 2, wide / 2 + 2, c)); x.fillText(word, c, 10); last = c + wide / 2; x.beginPath(); x.moveTo(at, 19); x.lineTo(at, Y); x.stroke(); });
  x.fillStyle = '#f5b742'; x.beginPath(); x.moveTo(X(ph), Y - 2); x.lineTo(X(ph) - 5, Y - 11); x.lineTo(X(ph) + 5, Y - 11); x.fill();
  if (!shares) return;
  const m = [...chargesAt(T.groups, T.full, ph)].sort((a, b) => b[0] - a[0]); const step = (W - L - R) / m.length; const [top, foot] = [82, H - 18]; x.textAlign = 'left'; x.fillStyle = '#c9c4ba'; x.fillText('Share of molecules by net charge', L, 62); x.textAlign = 'center';
  m.forEach(([q, s], i) => { const c = L + step * (i + 0.5); const w = Math.min(46, step * 0.6); const h = (foot - top) * s; x.fillStyle = 'rgba(251, 249, 245, 0.12)'; x.fillRect(c - w / 2, top, w, foot - top); x.fillStyle = s > 0.5 ? '#f5b742' : '#fbf9f5'; x.fillRect(c - w / 2, foot - h, w, h); x.fillStyle = '#fbf9f5'; x.fillText(sign(q), c, H - 7); if (s >= 0.005) x.fillText(`${Math.round(s * 100)}%`, c, Math.max(top + 7, foot - h) - 7 < top ? top - 7 : foot - h - 7); });
}
