/**
 * chamber/sketch.js — A kind of answer: draw the molecule. The student builds a skeletal drawing on the glass, atom by atom, and it is laid out
 * afresh by the chamber after each change. A site that uses it imports this file in its `index.js`.
 *
 *   kind: 'sketch'
 *   answer  { smiles: 'CCOC(C)=O' }      payload { smiles }      any way of writing or drawing the same molecule is the same answer
 *   given   { formula: true }            the prompt states the formula, so a drawing with another one is told so first
 *   extra   ['S']                        elements beyond the usual ones that this stage's tools offer (sulfur)
 *   spectrum                             a wrong drawing is told the first thing on the sheets it disagrees with (`spectra.js` `disagree`)
 *
 * A stage of this kind has no `mols`: the glass holds the student's drawing, which starts as one carbon. `after: { mols }` shows the molecule
 * once it is right. With no `spectrum` (a molecule drawn from its name, or from `from`: what a reaction starts with), a wrong drawing is
 * told what it has too many or too few of (`unlike`). Atoms are C, N, O, Cl and Br with their usual number of bonds; hydrogens fill the places left.
 */
import { addKind } from './grade.js';
import { addPanel } from './chamber.js';
import { parseSmiles, formulaTex } from './chem.js';
import { buildDrawing } from './scene.js';
import { nominalMass, disagree, alike } from './spectra.js';
import { renderMath } from '../../ui/math.js';

export const ROOM = { C: 4, N: 3, O: 2, S: 2, Cl: 1, Br: 1 }; const NAME = { C: 'carbon', N: 'nitrogen', O: 'oxygen', S: 'sulfur', Cl: 'chlorine', Br: 'bromine' };
const MOST = 16;
/** A drawing: { atoms: [{ key, el }], bonds: [{ a, b, order }] }, a and b being keys that never change. */
export const fresh = () => ({ atoms: [{ key: 1, el: 'C' }], bonds: [], next: 2 });
const used = (s, key) => s.bonds.reduce((n, b) => n + (b.a === key || b.b === key ? b.order : 0), 0);
const elOf = (s, key) => s.atoms.find(A => A.key === key)?.el;
const free = (s, key) => ROOM[elOf(s, key)] - used(s, key);
const full = (s, key) => ({ error: `That ${NAME[elOf(s, key)]} already has all the bonds it can make.` });

/**
 * One change: `tool` is an element, 'ring', 'join' or 'erase'; `on` an atom's key or a bond's [key, key]; for 'join', `from` is the first atom.
 * With any tool but 'erase', a tap on a bond makes it double, then triple, then single again. Returns the new drawing, or { error }.
 */
export function change(s, tool, on, from = null) {
  const n = { atoms: s.atoms.map(A => ({ ...A })), bonds: s.bonds.map(b => ({ ...b })), next: s.next };
  if (Array.isArray(on)) {
    const k = n.bonds.findIndex(b => (b.a === on[0] && b.b === on[1]) || (b.a === on[1] && b.b === on[0])); if (k < 0) return { error: 'There is no bond there.' };
    if (tool === 'erase') { n.bonds.splice(k, 1); return whole(n); }
    const b = n.bonds[k]; if (b.order < 3 && free(s, b.a) && free(s, b.b)) b.order++; else if (b.order > 1) b.order = 1; else return full(s, free(s, b.a) ? b.b : b.a); return n;
  }
  if (tool === 'erase') { if (s.atoms.length === 1) return { error: 'That is the last atom.' }; n.atoms = n.atoms.filter(A => A.key !== on); n.bonds = n.bonds.filter(b => b.a !== on && b.b !== on); return whole(n); }
  if (tool === 'join') { if (from === null || from === on) return { error: 'Tap two different atoms to join them.' }; if (n.bonds.some(b => (b.a === from && b.b === on) || (b.a === on && b.b === from))) return { error: 'Those two are joined already. Tap the bond to change it.' }; if (!free(s, from)) return full(s, from); if (!free(s, on)) return full(s, on); n.bonds.push({ a: from, b: on, order: 1 }); return n; }
  if (!free(s, on)) return full(s, on);
  if (s.atoms.length + (tool === 'ring' ? 6 : 1) > MOST) return { error: 'That is more atoms than any unknown here has.' };
  if (tool === 'ring') { const keys = Array.from({ length: 6 }, () => { n.atoms.push({ key: n.next, el: 'C' }); return n.next++; }); keys.forEach((k, i) => n.bonds.push({ a: k, b: keys[(i + 1) % 6], order: i % 2 ? 1 : 2 })); n.bonds.push({ a: on, b: keys[0], order: 1 }); return n; }
  n.atoms.push({ key: n.next, el: tool }); n.bonds.push({ a: on, b: n.next, order: 1 }); n.next++; return n;
}
/** What is left after something is erased: the largest piece still in one. */
function whole(n) {
  if (!n.atoms.length) return fresh(); const seen = new Map(); let id = 0;
  for (const A of n.atoms) { if (seen.has(A.key)) continue; const q = [A.key]; seen.set(A.key, ++id); while (q.length) { const k = q.pop(); for (const b of n.bonds) for (const [x, y] of [[b.a, b.b], [b.b, b.a]]) if (x === k && !seen.has(y)) { seen.set(y, id); q.push(y); } } }
  const size = k => n.atoms.filter(A => seen.get(A.key) === k).length; let best = 1; for (let k = 2; k <= id; k++) if (size(k) > size(best)) best = k; n.atoms = n.atoms.filter(A => seen.get(A.key) === best); n.bonds = n.bonds.filter(b => seen.get(b.a) === best); return n;
}
/** The drawing as SMILES, and the keys in the order it writes them. */
export function smilesOf(s) {
  const order = []; const seen = new Set(); const closing = new Map(); const tree = new Set(); const next = k => s.bonds.filter(b => b.a === k || b.b === k); let digit = 0; const mark = o => ['', '', '=', '#'][o];
  (function walk(k) { seen.add(k); for (const b of next(k)) { const to = b.a === k ? b.b : b.a; if (!seen.has(to)) { tree.add(b); walk(to); } } })(s.atoms[0].key); // which bonds close rings
  for (const b of s.bonds) if (!tree.has(b)) { digit++; for (const k of [b.a, b.b]) closing.set(k, [...(closing.get(k) || []), [digit > 9 ? `%${digit}` : String(digit), b.order]]); } const opened = new Set();
  const write = (k, from) => { order.push(k); let t = elOf(s, k); for (const [d, o] of closing.get(k) || []) { t += opened.has(d) ? d : `${mark(o)}${d}`; opened.add(d); } const on = next(k).filter(b => tree.has(b) && b !== from && !order.includes(b.a === k ? b.b : b.a)).map(b => `${mark(b.order)}${write(b.a === k ? b.b : b.a, b)}`); return t + on.map((x, i) => (i < on.length - 1 ? `(${x})` : x)).join(''); };
  return { smiles: write(s.atoms[0].key, null), order };
}
/** A SMILES read into a drawing (the checks answer with one, and Clear comes back to the first carbon). */
export function drawingOf(smiles) { const g = parseSmiles(smiles); const heavy = g.atoms.map((A, k) => k).filter(k => g.atoms[k].el !== 'H'); return { atoms: heavy.map(k => ({ key: k + 1, el: g.atoms[k].el })), bonds: g.bonds.filter(b => heavy.includes(b.a) && heavy.includes(b.b)).map(b => ({ a: b.a + 1, b: b.b + 1, order: b.order })), next: g.atoms.length + 2 }; }

/** The taps that build a molecule from the first carbon: [{ tool, on, from? }] with keys as `change` gives them out. For the checks. */
export function tapsFor(smiles) {
  const goal = drawingOf(smiles); const start = goal.atoms.find(A => A.el === 'C'); const key = new Map([[start.key, 1]]); const taps = []; let s = fresh(); const act = (tool, on, from) => { const n = change(s, tool, on, from); if (n.error) throw new Error(`${smiles}: ${n.error}`); taps.push({ tool, on, from }); s = n; };
  const queue = [start.key]; while (queue.length) { const k = queue.shift(); for (const b of goal.bonds) for (const [x, y] of [[b.a, b.b], [b.b, b.a]]) if (x === k && !key.has(y)) { act(elOf(goal, y), key.get(k)); key.set(y, s.next - 1); queue.push(y); } }
  for (const b of goal.bonds) { const a = key.get(b.a); const c = key.get(b.b); if (!s.bonds.some(x => (x.a === a && x.b === c) || (x.a === c && x.b === a))) act('join', c, a); } for (const b of goal.bonds) for (let k = 1; k < b.order; k++) act('C', [key.get(b.a), key.get(b.b)]);
  return { taps, end: s };
}

/** Where a drawing differs from the molecule asked for by name, in words that do not give the molecule away. */
export function unlike(g, want, from = 'the name') {
  const named = from === 'the name';
  const n = (G, el) => G.atoms.filter(A => A.el === el).length; const say = el => `${n(g, el) || 'no'} ${NAME[el]}${n(g, el) === 1 ? '' : 's'}`;
  if (n(g, 'C') !== n(want, 'C')) return `Your drawing has ${say('C')}. ${named ? 'Count the carbons in each part of the name, and add them.' : `Count the carbons of ${from} again.`}`;
  const other = ['O', 'N', 'S', 'Cl', 'Br'].find(el => n(g, el) !== n(want, el)); if (other) return `Your drawing has ${say(other)}. ${named ? 'Check that against the groups in the name.' : `Follow each of them from ${from}.`}`;
  if (n(g, 'H') !== n(want, 'H')) return `Your drawing is $${formulaTex(g)}$, which has too ${n(g, 'H') > n(want, 'H') ? 'many' : 'few'} hydrogens. Check its double bonds and rings against ${from}.`;
  return `Every atom is there, but they are joined in another order. ${named ? 'Number the chain from the end the name uses, and check each number.' : `Number the carbons of ${from}, and check which one holds each group.`}`;
}

addKind('sketch', {
  ask: 'Draw a molecule first.',
  blank: p => !p?.smiles || p.smiles === 'C',
  solution: stage => ({ smiles: stage.answer.smiles }),
  grade(stage, scene, p) {
    const g = parseSmiles(p.smiles); if ([stage.answer.smiles, ...(stage.answer.also || [])].some(s => alike(g, parseSmiles(s)))) return { ok: true };
    if (!stage.spectrum) return { ok: false, generic: false, msg: unlike(g, parseSmiles(stage.answer.smiles), stage.from) };
    return { ok: false, generic: false, msg: disagree(g, stage.spectrum, stage.given?.formula ? formulaTex : null) };
  }
});

const TOOLS = [['C', 'C', 'Add a carbon'], ['N', 'N', 'Add a nitrogen'], ['O', 'O', 'Add an oxygen'], ['S', 'S', 'Add a sulfur'], ['Cl', 'Cl', 'Add a chlorine'], ['Br', 'Br', 'Add a bromine'], ['ring', 'Ring', 'Add a benzene ring'], ['join', 'Join', 'Join two atoms'], ['erase', 'Erase', 'Erase an atom or a bond']];
addPanel('sketch', (host, stage, onChange, glass) => {
  let tool = 'C'; let now = fresh(); let past = []; let locked = false; let from = null; let ids = new Map(); let place = null; let smiles = 'C';
  host.innerHTML = `<div class="ch-sketch"><div class="ch-sketch-tools" role="radiogroup" aria-label="What a tap adds">${TOOLS.filter(([id]) => id !== 'S' || stage.extra?.includes('S')).map(([id, face, name]) => `<button type="button" role="radio" class="btn-secondary quest-btn-sm" data-tool="${id}" aria-label="${name}">${face}</button>`).join('')}<button type="button" class="btn-secondary quest-btn-sm" data-undo>Undo</button></div><div class="ch-sketch-line"><output></output><span class="ch-sketch-say" aria-live="polite"></span></div></div>`;
  const out = host.querySelector('output'); const say = host.querySelector('.ch-sketch-say'); const undo = host.querySelector('[data-undo]');
  const pick = t => { tool = t; from = null; glass.arm(null); for (const b of host.querySelectorAll('[data-tool]')) { const on = b.dataset.tool === t; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); } };
  /** Lay the drawing out again, turned to lie as near as it can to where it was. */
  function draw() {
    const { smiles: s, order } = smilesOf(now); smiles = s; let d = buildDrawing({ mols: { s } }); const spots = new Map(order.map((k, i) => [k, d.place.get(i)]));
    if (place) { const both = order.filter(k => place.has(k)); if (both.length > 1) { const mean = m => [0, 1].map(i => both.reduce((t, k) => t + m.get(k)[i], 0) / both.length); const c = mean(spots); const o = mean(place); let best = null;
      for (const flip of [1, -1]) { let A = 0; let B = 0; for (const k of both) { const x = (spots.get(k)[0] - c[0]) * flip; const y = spots.get(k)[1] - c[1]; const u = place.get(k)[0] - o[0]; const v = place.get(k)[1] - o[1]; A += x * u + y * v; B += x * v - y * u; } const fit = Math.hypot(A, B); if (!best || fit > best.fit + 1e-6) best = { fit, flip, t: Math.atan2(B, A) }; }
      const cs = Math.cos(best.t); const sn = Math.sin(best.t); const turned = new Map([...d.place].map(([n, v]) => { const x = v[0] * best.flip; return [n, [x * cs - v[1] * sn, x * sn + v[1] * cs, 0]]; })); const xs = [...turned.values()]; const mid = [0, 1].map(i => (Math.min(...xs.map(v => v[i])) + Math.max(...xs.map(v => v[i]))) / 2); for (const v of xs) { v[0] -= mid[0]; v[1] -= mid[1]; } d = buildDrawing.from(d.graph, turned, d.bonds, [], []); } }
    place = new Map(order.map((k, i) => [k, d.place.get(i)])); ids = new Map(order.map((k, i) => [d.graph.atoms[i].id, k])); glass.put(d, tap);
    out.innerHTML = renderMath(`$${formulaTex(d.graph)}$, mass ${nominalMass(d.graph)}`); undo.disabled = locked || !past.length;
  }
  function tap(id) {
    if (locked) return; const on = id.includes('-') ? id.split('-').map(x => ids.get(x)) : ids.get(id); say.textContent = '';
    if (tool === 'join' && !Array.isArray(on)) { if (from === null) { from = on; glass.arm(id); return; } const a = from; from = null; glass.arm(null); if (a === on) return; act('join', on, a); return; }
    act(tool, on);
  }
  function act(t, on, a = null) { const n = change(now, t, on, a); if (n.error) { say.textContent = n.error; return; } past.push(now); if (past.length > 60) past.shift(); now = n; draw(); onChange(); }
  for (const b of host.querySelectorAll('[data-tool]')) b.addEventListener('click', () => { if (!locked) { pick(b.dataset.tool); say.textContent = ''; } });
  undo.addEventListener('click', () => { if (locked || !past.length) return; now = past.pop(); say.textContent = ''; draw(); onChange(); });
  pick('C'); draw();
  return {
    payload: () => ({ smiles }), set(p) { past.push(now); now = drawingOf(p.smiles); place = null; draw(); onChange(); },
    clear() { if (now.atoms.length > 1) past.push(now); now = fresh(); place = null; pick('C'); draw(); },
    lock(v) { locked = v; for (const b of host.querySelectorAll('button')) b.disabled = v; if (!v) undo.disabled = !past.length; },
    /** For the checks: the glass's name for an atom's key. */
    idOf: k => (Array.isArray(k) ? k.map(x => [...ids].find(([, v]) => v === x)[0]).join('-') : [...ids].find(([, v]) => v === k)?.[0])
  };
});
