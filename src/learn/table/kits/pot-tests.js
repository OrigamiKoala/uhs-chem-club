/**
 * kits/pot-tests.js — the instruments of Kettle's q14-tests (Naming an Unknown), on the pot kit (`instrument.js`).
 *
 *   CHLORIDE RACK (`ptchlor`)   five ions, one to a tube, before and after hydrochloric acid
 *   SOLID ON THE BALANCE (`ptweigh`)  the chloride solid's mass dry, after hot water and after ammonia
 *   SULFIDE BEAKER (`ptsulf`)   copper(II) or zinc with hydrogen sulfide, in acid or in base
 *   BASE RUN (`ptbase`)         sodium hydroxide run into aluminum ion, past the solid
 *   ION TABLE (`pthard`)        radius and outermost electrons of four ions, and what each falls with
 *   ANION TUBE (`ptanion`)      four tests on three known negative ions and one unknown
 *   REPORT (`ptreport`)         four results from one solution
 *   SEPARATION FLASK (`pttrain`) four ions in one flask
 *
 * Every figure is `engine/reactdata-tests.js`'s.
 */

import { registerFixture } from './pot-registry.js';
import { INKS, dialAt } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, keyOf, table, standAt } from './instrument.js';
import { rigWith, flatBurette } from './instrument-rigs.js';
import { GLASS, WHITE, TUBE, ce, line, tube, rackOf } from './desc-parts.js';
import { rackRig, balanceRig, bottleRig } from './lab-rigs.js';
import { CHLORIDE, M_TOTAL, M_AFTER_HOT, M_AGCL, M_PBCL2, SULFIDE, AL, alAt, SEEN, NEW_IONS, ANIONS, REPORT } from '../../engine/reactdata-tests.js';
import { addTourText } from '../tour.js';

/* ------------------------------------------------------------------ hydrochloric acid on five ions */

const CX = i => 10 + i * 22;
export const ptchlorFixture = (id, at, title = 'Chloride rack') => instrumentFixture('ptchlor', id, at, { title, cells: { acid: ['Hydrochloric acid', ['Before', 'HCl added']] } });
const acidIn = f => dialAt(f, 'acid') === 2;
defineInstrument(registerFixture, 'ptchlor', {
  rows: () => [{ dial: 'acid', label: 'Each tube', lead: 20, labels: ['Before', '$\\ce{HCl}$ added'], x0: 32, x1: 104, y: 55, h: 7.4 }],
  glass(f) {
    const on = acidIn(f);
    return CHLORIDE.map((t, i) => {
      const first = [[t.ion, 3]], after = t.solid ? [[t.solid, 3, 's']] : [[t.ion, 3], ['Cl-', 3]];
      return tube(t.ion, CX(i), t.tint, on ? after : first, { y: 5, sig: `${t.id}${on}`, ...(on && t.solid ? { before: [{ f: t.ion, phase: 'aq', n: 3 }, { f: 'Cl-', phase: 'aq', n: t.id === 'Pb' ? 6 : 3 }], play: true, liquid: { level: 0.66, cloudy: true, tint: WHITE } } : {}) });
    });
  },
  rig: rackRig(() => rackOf(CHLORIDE.map((t, i) => ({ x: CX(i), y: 5 })), 4)),
  draw(ctx, F, f) { CHLORIDE.forEach((t, i) => { const x = CX(i) + TUBE.w / 2; line(ctx, F, `$${t.tex}$`, x, 43, 2.7, INKS.text, 20); line(ctx, F, acidIn(f) ? (t.solid ? 'White solid' : 'No solid') : 'Dissolved', x, 49.5, 2.2, acidIn(f) && t.solid ? INKS.amber : INKS.dust, 21); }); }
});

/* ------------------------------------------------------------------ the chloride solid on the balance */

const WEIGH = [{ name: 'Dry solid', g: M_TOTAL, heap: 1, was: 'Both chlorides, filtered and dried' }, { name: 'After hot water', g: M_AFTER_HOT, heap: 0.5, was: 'What hot water could not dissolve' }, { name: 'After ammonia', g: 0, heap: 0, was: 'Nothing is left on the filter' }];
export const ptweighFixture = (id, at, title = 'Solid on the balance') => instrumentFixture('ptweigh', id, at, { title, cells: { step: ['Solid after', WEIGH.map(w => w.name)] } });
defineInstrument(registerFixture, 'ptweigh', {
  rows: () => [{ dial: 'step', labels: WEIGH.map(w => w.name), x0: 46, x1: 117, y: 2, h: 7 }],
  rig: balanceRig(f => ({ x: 25, y: 47, color: '#ece9e2', heap: WEIGH[dialAt(f, 'step') - 1].heap, k: 0.56, tilt: 0 })),
  draw(ctx, F, f, b) {
    const w = WEIGH[dialAt(f, 'step') - 1];
    if (!b.bodies) {
      // The flat balance: a case, a beam on its post, two pans, the solid on the left one.
      ctx.strokeStyle = INKS.axis; ctx.lineWidth = Math.max(1, F.len(0.3)); ctx.strokeRect(F.x(6), F.y(15), F.len(44), F.len(38)); ctx.fillStyle = '#9a7c3e'; ctx.fillRect(F.x(27.2), F.y(21), F.len(1.6), F.len(30)); ctx.fillRect(F.x(13), F.y(21), F.len(30), F.len(1.1));
      for (const x of [13, 43]) { ctx.strokeStyle = '#b69a58'; ctx.beginPath(); ctx.moveTo(F.x(x), F.y(22)); ctx.lineTo(F.x(x - 5), F.y(43)); ctx.moveTo(F.x(x), F.y(22)); ctx.lineTo(F.x(x + 5), F.y(43)); ctx.stroke(); ctx.fillStyle = '#b69a58'; ctx.fillRect(F.x(x - 5.6), F.y(43), F.len(11.2), F.len(1)); }
      if (w.heap) { ctx.fillStyle = '#ece9e2'; ctx.beginPath(); ctx.moveTo(F.x(13 - 4.4 * w.heap), F.y(43)); ctx.lineTo(F.x(13), F.y(43 - 5.4 * w.heap)); ctx.lineTo(F.x(13 + 4.4 * w.heap), F.y(43)); ctx.fill(); }
    }
    column(ctx, F, 85, 64, [['Mass of solid', 15, INKS.dust, 2.2], [`${w.g.toFixed(3)} g`, 23, INKS.amber, 4.4], [w.was, 32, INKS.text, 2.3], ['$\\ce{AgCl + 2 NH3 -> Ag(NH3)2+ + Cl-}$', 42, INKS.text, 2.3], [`$\\ce{AgCl}$: ${M_AGCL.toFixed(1)} g/mol`, 51, INKS.text, 2.2], [`$\\ce{PbCl2}$: ${M_PBCL2.toFixed(1)} g/mol`, 58, INKS.text, 2.2]]);
  }
});

/* ------------------------------------------------------------------ sulfide, in acid and in base */

const MET = ['Cu', 'Zn'], MED = ['acid', 'base'];
export const ptsulfFixture = (id, at, title = 'Sulfide beaker') => instrumentFixture('ptsulf', id, at, { title, cells: { metal: ['Metal ion', ['copper(II)', 'zinc']], water: ['Solution', ['Acid', 'Base']] } });
defineInstrument(registerFixture, 'ptsulf', {
  rows: () => [{ dial: 'metal', label: '', lead: 0, labels: ['$\\ce{Cu^2+}$', '$\\ce{Zn^2+}$'], x0: 46, x1: 80, y: 2, h: 7 }, { dial: 'water', label: '', lead: 0, labels: ['Acid', 'Base'], x0: 84, x1: 117, y: 2, h: 7 }],
  glass(f) {
    const m = MET[dialAt(f, 'metal') - 1], w = MED[dialAt(f, 'water') - 1], s = SULFIDE[m][w], ion = `${m} 2+`;
    const contents = [...(s ? [{ f: s, phase: 's', n: 3 }] : [{ f: ion, phase: 'aq', n: 3 }]), ...(w === 'acid' ? [{ f: 'H2S', phase: 'aq', n: s ? 2 : 4 }, { f: 'H+', phase: 'aq', n: s ? 6 : 4 }] : [{ f: 'HS-', phase: 'aq', n: 3 }, { f: 'S 2-', phase: 'aq', n: 1 }, { f: 'OH-', phase: 'aq', n: 2 }])];
    return [{ key: 'b', shape: 'beaker', ...GLASS, y: 14, fit: 0.72, water: 3, sig: `${m}${w}`, contents, liquid: s ? { level: 0.72, cloudy: true, tint: s === 'CuS' ? '#3a332e' : WHITE, deep: s === 'CuS' } : { level: 0.72 } }];
  },
  draw(ctx, F, f, b) {
    const m = MET[dialAt(f, 'metal') - 1], w = MED[dialAt(f, 'water') - 1], s = SULFIDE[m][w];
    keyOf(ctx, F, b, w === 'acid' ? [['H2S', '$\\ce{H2S}$'], ['H+', '$\\ce{H+}$']] : [['HS-', '$\\ce{HS-}$'], ['S 2-', '$\\ce{S^2-}$']], 9, 56, 32);
    column(ctx, F, 82, 72, [[s ? `${ce(s)} falls, ${s === 'CuS' ? 'black' : 'white'}` : '$\\ce{Zn^2+}$ stays dissolved', 22, INKS.amber, 3.2], ['$\\ce{H2S <=> H+ + HS-}$', 36, INKS.text, 2.6], ['$\\ce{HS- <=> H+ + S^2-}$', 44, INKS.text, 2.6], [`$\\ce{H2S}$ bubbled in, with ${w === 'acid' ? '0.3 M $\\ce{H+}$' : 'ammonia'} present`, 56, INKS.dust, 2.1]]);
  }
});

/* ------------------------------------------------------------------ hydroxide past the solid */

const STOPS = AL.stops.map(String), RG = { x: 6, y: 27, w: 30, h: 26 };
export const ptbaseFixture = (id, at, title = 'Base run') => instrumentFixture('ptbase', id, at, { title, cells: { v: ['Volume added', STOPS] } });
const vNow = f => AL.stops[dialAt(f, 'v') - 1];
defineInstrument(registerFixture, 'ptbase', {
  rows: () => [{ dial: 'v', label: '$\\ce{NaOH}$ added, mL', lead: 30, labels: STOPS, x0: 38, x1: 117, y: 2, h: 7 }],
  glass(f) { const v = vNow(f), a = alAt(v), i = dialAt(f, 'v') - 1; return [{ key: 'b', shape: 'beaker', ...RG, tall: 24, fit: 0.66, water: 5, sig: `al${v}`, contents: [{ f: 'Al(OH)3', phase: 's', n: Math.round(a.solid * 2) }, { f: 'Al 3+', phase: 'aq', n: Math.round(a.free * 2) }], liquid: { level: 0.56 + i * 0.07, cloudy: a.solid > 0, tint: a.solid > 0 ? WHITE : undefined } }]; },
  rig: rigWith(f => ({ burettes: [{ x: RG.x + 14, y: standAt(RG), h: 30, lift: 24, level: 0.92 - (dialAt(f, 'v') - 1) * 0.24, tint: '#b9c7c6' }] })),
  draw(ctx, F, f, b) {
    if (!b.bodies) flatBurette(ctx, F, { x: RG.x + 14, y0: 2, y1: 26, level: 0.92 - (dialAt(f, 'v') - 1) * 0.24, tint: '#b9c7c6' });
    const a = alAt(vNow(f));
    column(ctx, F, 79, 76, [['$\\ce{Al(OH)3}$ in the beaker', 17, INKS.dust, 2.2], [`${a.solid.toFixed(2)} mmol`, 25, INKS.amber, 4], ['$\\ce{Al^3+ + 3 OH- -> Al(OH)3(s)}$', 37, INKS.text, 2.4], ['$\\ce{Al(OH)3(s) + OH- -> Al(OH)4-}$', 44, INKS.text, 2.4], [`In the beaker: ${AL.v.toFixed(1)} mL of ${AL.c.toFixed(3)} M $\\ce{Al^3+}$`, 53.5, INKS.text, 2.1], [`In the burette: ${AL.cOH.toFixed(3)} M $\\ce{NaOH}$`, 60, INKS.text, 2.1]]);
  }
});

/* ------------------------------------------------------------------ radius and outermost electrons */

export const pthardFixture = (id, at, title = 'Ion table') => instrumentFixture('pthard', id, at, { title, w: 78, h: 62 });
defineInstrument(registerFixture, 'pthard', {
  draw(ctx, F) {
    const row = i => [`$${i.tex}$`, String(i.pm), String(i.outer)];
    table(ctx, F, { cols: [['Ion', 10], ['Radius, pm', 29], ['Outermost $e^-$', 48], ['Falls with', 67]], rows: [...SEEN.map(i => [...row(i), i.with === 'S' ? '$\\ce{S^2-}$ in acid' : '$\\ce{OH-}$ only']), ...NEW_IONS.map(i => [...row(i), '?'])], y: 6, step: 6.4, x0: 3, x1: 75, u: 2.2 });
  }
});

/* ------------------------------------------------------------------ tests on a negative ion */

const TESTS4 = [['ba', '$\\ce{Ba^2+}$'], ['acid', 'then acid'], ['ag', '$\\ce{Ag+}$'], ['nh3', 'then $\\ce{NH3}$']];
export const ptanionFixture = (id, at, title = 'Anion tube') => instrumentFixture('ptanion', id, at, { title, cells: { ion: ['Negative ion', ['sulfate', 'carbonate', 'chloride', 'unknown']], test: ['Test', ['barium ion', 'then acid', 'silver ion', 'then ammonia']] } });
const anionNow = f => ({ a: ANIONS[dialAt(f, 'ion') - 1], t: TESTS4[dialAt(f, 'test') - 1][0] });
defineInstrument(registerFixture, 'ptanion', {
  rows: () => [{ dial: 'ion', label: 'Ion', lead: 12, labels: ANIONS.map(a => (a.tex === '?' ? '?' : `$${a.tex}$`)), x0: 18, x1: 117, y: 2, h: 7 }, { dial: 'test', label: 'Add', lead: 12, labels: TESTS4.map(t => t[1]), x0: 18, x1: 117, y: 11.4, h: 7 }],
  glass(f) {
    const { a, t } = anionNow(f), seen = a[t], yellow = a.id === 'X', solid = /^(White|Yellow) solid|stays$/.test(seen), gas = /gas/.test(seen);
    return [{ key: 'b', shape: 'beaker', x: 8, y: 25, w: 32, h: 27, fit: 0.72, water: 4, sig: `${a.id}${t}`, contents: gas ? [{ f: 'CO2', phase: 'g', n: 4 }] : [], liquid: solid ? { level: 0.72, cloudy: true, tint: yellow ? '#d9cf86' : WHITE } : { level: 0.72 } }];
  },
  draw(ctx, F, f) {
    const { a, t } = anionNow(f), name = a.tex === '?' ? 'the unknown' : `$${a.tex}$`, add = { ba: '$\\ce{Ba^2+}$ into ', acid: '$\\ce{Ba^2+}$, then acid, into ', ag: '$\\ce{Ag+}$ into ', nh3: '$\\ce{Ag+}$, then ammonia, into ' }[t];
    column(ctx, F, 82, 70, [[add + name, 29, INKS.text, 2.6], [a[t], 41, INKS.amber, 3.4], ['Every ion at 0.010 M', 55, INKS.dust, 2.1]]);
  }
});

/* ------------------------------------------------------------------ a report */

export const ptreportFixture = (id, at, title = 'Report on one solution') => instrumentFixture('ptreport', id, at, { title, w: 62, h: 62 });
defineInstrument(registerFixture, 'ptreport', {
  draw(ctx, F) {
    REPORT.forEach(([k, v], i) => { line(ctx, F, k, 31, 7 + i * 11.4, 2.2, INKS.dust, 56); line(ctx, F, v, 31, 12 + i * 11.4, 2.9, INKS.amber, 56); });
    line(ctx, F, 'No other metal ions were used', 31, 53, 2.1, INKS.text, 58); line(ctx, F, 'in making it up', 31, 57.4, 2.1, INKS.text, 58);
  }
});

/* ------------------------------------------------------------------ four ions in one flask */

export const pttrainFixture = (id, at, title = 'Separation flask') => instrumentFixture('pttrain', id, at, { title, w: 62, h: 62 });
defineInstrument(registerFixture, 'pttrain', {
  glass: () => [{ key: 'f', shape: 'flask', x: 5, y: 7, w: 30, h: 33, fit: 0.72, water: 3, contents: ['Ag+', 'Cd 2+', 'Mn 2+', 'Ba 2+'].map(f => ({ f, phase: 'aq', n: 2 })), liquid: { level: 0.55 } }],
  rig: bottleRig(() => [{ x: 44, y: 22, h: 14, of: '#cfd8d6', full: 0.6 }, { x: 54, y: 24, h: 12, glass: 'amber' }]),
  draw(ctx, F, f, b) {
    if (!b.bodies) for (const [x, h, c] of [[44, 15, '#aebcba'], [54, 13, '#8a5a2c']]) { ctx.fillStyle = c; ctx.globalAlpha = 0.7; ctx.fillRect(F.x(x - 3.4), F.y(33 - h * 0.72), F.len(6.8), F.len(h * 0.72)); ctx.fillRect(F.x(x - 1.4), F.y(33 - h), F.len(2.8), F.len(h * 0.3)); ctx.globalAlpha = 1; }
    keyOf(ctx, F, b, [['Ag+', '$\\ce{Ag+}$'], ['Cd 2+', '$\\ce{Cd^2+}$'], ['Mn 2+', '$\\ce{Mn^2+}$'], ['Ba 2+', '$\\ce{Ba^2+}$']], 3, 46, 58);
    line(ctx, F, 'With sulfide, $\\ce{Mn^2+}$ does as $\\ce{Zn^2+}$ did', 31, 53, 2.1, INKS.text, 58); line(ctx, F, 'Each solid is filtered off before the next step', 31, 58.6, 2, INKS.dust, 58);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'pot:ptchlor': T('Chloride rack', 'Tap to add hydrochloric acid to all five tubes, or to see them before it.'),
  'pot:ptweigh': T('Solid on the balance', 'Tap a step to see what is left of the solid and its mass.'),
  'pot:ptsulf': T('Sulfide beaker', 'Tap a metal ion, and acid or base. Hydrogen sulfide goes into each.'),
  'pot:ptbase': T('Base run', 'Tap a volume of sodium hydroxide to add that much from the burette.'),
  'pot:pthard': T('Ion table', 'Four ions with what they fall with, and four ions still to be placed.'),
  'pot:ptanion': T('Anion tube', 'Tap an ion and a test. The last ion is the unknown.'),
  'pot:ptreport': T('Report on one solution', 'Four results, all from the same solution.'),
  'pot:pttrain': T('Separation flask', 'Four metal ions dissolved together.')
});
