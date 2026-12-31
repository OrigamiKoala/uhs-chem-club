/**
 * kits/pot-predict.js — a vessel that holds any set of particles before and after a change (benches `q12-predict`, `q11-leftover`).
 *
 * THE MIXING VESSEL (fixture `mixpot`): a list of `cases`, each the particles in the vessel before the key and after it, written out
 * (`before`, `after`: `[[species, how many, phase], ...]`, a species as `molecules3d.js` writes it: `Cu 2+`, `CH3COOH`, `CaCO3`). The
 * planners that name a solid from two ions cannot hold a whole weak acid, a strip of metal or a burning fuel, so the case says what is
 * there; `caseProblems` checks that every case keeps its atoms and its charge, and `verify:learn` runs it over every bench. Unlike a
 * scripted answer the lists are the particles themselves: the flat view and the 3D glass both draw them, and the checks count them.
 *
 *   gate    what must stand on the table before the key works (`commit-gate.js`): a prediction first, the test second
 *   read    `[before, after]`: a gauge reading printed in each panel, the second once the key has been pressed
 *   hide    keep the BEFORE panel empty until the key is pressed (the bottles are named in words only)
 *
 * THE SPECIES CARD (piece `species`): one species with its charge and state, `CH₃COO⁻(aq)`, for building a net ionic equation.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { addTourDemo, stageDemo } from '../tour-demo.js';
import { registerFixture, registerPiece } from './pot-registry.js';
import { frameOf, topOf, say, slab } from './pot-draw.js';
import { dialAt } from './pot-read.js';
import { contentTop } from './heat-draw.js';
import { splitCharge, countsOf } from '../../engine/molecules3d.js';
import { speciesText, inkOf, layoutPanel } from './particle-panel.js';
import { gateRun } from './commit-gate.js';
import { vesselDress } from './vessel-dress.js';
import { playClock, paintRegroup, regroupScene } from './regroup-flat.js';

const { amber: AMBER, dust: DUST, steel: STEEL } = PLATE_COLORS;
/** The small labels beside a reading: `PLATE_COLORS.dim` is too dark to read at this size. */
const DIM = '#8f8778';

export { speciesText, inkOf, layoutPanel };

/** What is wrong with a case: atoms or charge that do not match before and after. Empty when it is sound. */
export function caseProblems(c) {
  const total = side => {
    const t = { charge: 0 };
    for (const [f, n] of side) {
      const s = splitCharge(f);
      t.charge += n * s.q;
      for (const [el, k] of Object.entries(countsOf(s.f))) t[el] = (t[el] || 0) + n * k;
    }
    return t;
  };
  const a = total(c.before); const b = total(c.after);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => (a[k] || 0) !== (b[k] || 0)).map(k => `${c.name}: ${k} ${a[k] || 0} before, ${b[k] || 0} after`);
}

/** The particles that changed: what a case used up and what it made, spectators left out. `{ used: {species: n}, made: {species: n} }`. */
export function netOf(c) {
  const count = side => side.reduce((m, [f, n]) => ({ ...m, [f]: (m[f] || 0) + n }), {});
  const a = count(c.before); const b = count(c.after);
  const diff = (x, y) => Object.fromEntries(Object.entries(x).map(([f, n]) => [f, n - (y[f] || 0)]).filter(([, n]) => n > 0));
  return { used: diff(a, b), made: diff(b, a) };
}

/* ------------------------------------------------------------------
   THE SPECIES CARD
   ------------------------------------------------------------------ */

export const SPECIES_RECT = Object.freeze({ hw: 9.5, hh: 4.2 });
export const speciesCard = (id, f, state, at, extra = {}) => ({ id, kind: 'species', label: `${speciesText(f)}${state ? `(${state})` : ''}`, at, props: { f, state }, ...extra });

registerPiece('species', {
  kind: { r: 6.7, rect: SPECIES_RECT, nojoin: true },
  paint(ctx, p, state, o) {
    const box = slab(ctx, o, SPECIES_RECT, '#1d1a16');
    say(ctx, p.label, o.x, o.y, Math.max(6.4, 2.0 * o.sc), { align: 'center', weight: 700, maxW: box.w - 1.6 * o.sc });
  },
  faceKey: p => `species|${p.label}`,
  printed: p => String(p.label)
});

/* ------------------------------------------------------------------
   THE VESSEL
   ------------------------------------------------------------------ */

export function mixpotFixture(id, at, { cases, dialLabel = 'Mixture', title = 'Reaction vessel', runLabel = 'Mix', w = 92, picture = 32, gate = null, gateMsg = '', hide = false } = {}) {
  const dials = cases.length > 1 ? { pick: { min: 1, max: cases.length, step: 1, value: 1, label: dialLabel, labels: cases.map(c => c.name) } } : {};
  const top = cases.length > 1 ? 16.0 : contentTop(0);
  const words = cases.some(c => c.words);
  const h = Math.round((top + (words ? 4.4 : 0) + picture + 7.5) * 10) / 10;
  return {
    id, kind: 'mixpot', label: title, at: { ...at }, size: { w, h }, dials, runLabel,
    props: {
      backdrop: true, live: true, cases, picture, ctop: top, hide, words,
      ...(gate ? { gate, gateMsg } : {}), ...(cases.length > 1 ? { grab: { pick: 3.4 }, dialIndent: 5 } : {})
    }
  };
}

export function mixpotRead(state, fid) {
  const f = state.fixtures[fid];
  const idx = f.dials.pick ? dialAt(state, fid, 'pick') - 1 : 0;
  const sig = `${fid}|${idx}`;
  return { f, idx, c: f.props.cases[idx], sig, ran: state.recorder.rows.some(r => r.label === sig) };
}
/** Which cases have been run. */
export const casesRun = (state, fid) => state.fixtures[fid].props.cases.map((_, i) => state.recorder.rows.some(r => r.label === `${fid}|${i}`));

function runMixpot(state, fid) {
  const r = mixpotRead(state, fid);
  return gateRun(state, r.f) || { x: r.idx + 1, y: 1, label: r.sig };
}

const panels = f => {
  const pw = (f.size.w - 5 - 3) / 2; const y = f.props.ctop + (f.props.words ? 4.4 : 0);
  return { left: { x: 2.5, y, w: pw, h: f.props.picture }, right: { x: 2.5 + pw + 3, y, w: pw, h: f.props.picture } };
};

function paintMixpot(ctx, f, state, b) {
  const F = frameOf(b);
  const r = mixpotRead(state, f.id);
  const P = panels(f);
  if (r.c.words) say(ctx, r.c.words, F.x(3), F.y(f.props.ctop + 1.4), F.size(2.2, 6.4), { color: DUST, weight: 700, maxW: F.len(f.size.w - 6) });
  for (const [k, p] of Object.entries(P)) {
    ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(p.x), F.y(p.y), F.len(p.w), F.len(p.h));
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1; ctx.strokeRect(Math.round(F.x(p.x)) + 0.5, Math.round(F.y(p.y)) + 0.5, Math.round(F.len(p.w)), Math.round(F.len(p.h)));
    say(ctx, k === 'left' ? 'BEFORE' : 'AFTER', F.x(p.x + 1.4), F.y(p.y + 2.1), F.size(2, 6), { color: DIM });
  }
  (r.c.read || []).forEach((v, i) => { const p = i ? P.right : P.left; if (v && (!i || r.ran)) say(ctx, v, F.x(p.x + p.w - 1.4), F.y(p.y + 2.3), F.size(2.5, 6.6), { align: 'right', color: AMBER, weight: 700 }); });
  if (f.props.hide && !r.ran) return;
  const place = (list, p) => {
    const L = layoutPanel(list, p.w, p.h - 4.2);
    const X = v => F.x(p.x + v); const Y = v => F.y(p.y + 4 + v);
    return { names: L.names.map(n => ({ ...n, x: X(n.x), y: Y(n.y) })), mols: L.mols.map(m => ({ ...m, atoms: m.atoms.map(a => ({ ...a, x: X(a.x), y: Y(a.y), r: F.len(a.r) })) })) };
  };
  const paint = scene => paintRegroup(ctx, scene, { X: v => v, Y: v => v, L: v => v, ink: inkOf, ring: AMBER, edge: '#2e2a26' });
  const label = L => { for (const n of L.names) say(ctx, n.text, n.x, n.y, F.size(2.0, 6), { align: 'center', color: DUST, weight: 600, maxW: F.len(n.w) }); };
  const left = place(r.c.before, P.left);
  if (!r.ran) { paint({ atoms: left.mols.flatMap(m => m.atoms), hollows: [] }); label(left); return; }
  const right = place(r.c.after, P.right);
  // The left picture stays as a record of what was there; its twin's atoms cross over and build the right one.
  paint({ atoms: left.mols.flatMap(m => m.atoms), hollows: [] });
  paint(regroupScene(left.mols, right.mols, playClock(`mixpot|${f.id}`, r.sig, b.clock)));
  label(left); label(right);
}

/** The same particles in glass at 3D On: a flask of what was there, and beside it one that plays the change. */
function mixpotVessels(f, state) {
  const r = mixpotRead(state, f.id);
  const P = panels(f);
  const gas = r.c.before.every(e => e[2] === 'g');
  const list = side => side.map(([sp, n, phase]) => ({ f: sp, phase, n, label: speciesText(sp), ...(phase === 'g' && !gas && side === r.c.after ? { escape: true } : {}) }));
  // Particles are drawn as large as the flask allows: a crowd needs them smaller, and so does a solid of several units, which must lie on the floor and not stack up the neck.
  const sides = [r.c.before, r.c.after];
  const scaleMul = sides.some(side => side.some(e => e[2] === 's' && e[1] > 1)) ? 0.75 : sides.some(side => side.reduce((n, e) => n + e[1], 0) > 12) ? 1 : 1.5;
  const glass = (key, p) => ({ key, shape: 'flask', x: p.x + p.w / 2, y: p.y + p.h * 0.55, w: Math.min(24, p.w - 4), h: Math.min(21, p.h - 6), labels: true, scaleMul, solvent: false });
  const wet = side => (side.some(e => e[2] === 'aq' || e[2] === 'l') ? { liquid: { level: 0.66 } } : {});
  const hidden = f.props.hide && !r.ran;
  return [
    { ...glass('before', P.left), ...wet(r.c.before), contents: hidden ? [] : list(r.c.before), sig: `${r.sig}|b${hidden ? 0 : 1}` },
    r.ran
      ? { ...glass('after', P.right), ...wet([...r.c.before, ...r.c.after]), play: true, before: list(r.c.before), contents: list(r.c.after), sig: `${r.sig}|a1` }
      : { ...glass('after', P.right), contents: [], sig: `${r.sig}|a0` }
  ];
}

registerFixture('mixpot', { paint: paintMixpot, run: runMixpot, dress3d: vesselDress(mixpotVessels) });

addTourDemo('pot:fx_mixpot', () => stageDemo(() => import('../../quests/unit05/q3-enthalpy.js'), 4, { max: 2, keep: a => a.run === 'mix' }));
addTourText({
  'pot:mixpot': {
    title: 'Reaction vessel', dials: false,
    text: f => `${f.dials.pick ? `Choose with the "${f.dials.pick.label}" dial, then press` : 'Press'} "${f.runLabel}" to compare the particles before and after.`
  }
}, { 'pot:species': ['Species cards', 'Drag each card to where it belongs. The letters show its state: (s) solid, (l) liquid, (g) gas, or (aq) dissolved.'] });
