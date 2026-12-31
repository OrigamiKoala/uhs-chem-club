/**
 * kits/ph-forms.js — the instruments of Verdigris's q10-polyprotic (More Than One Proton), on the ph kit (`instrument.js`).
 *
 *   CARBONATE BEAKER (`pfcarb`)   'acid' (carbonic acid with a pH electrode in it) or 'salt' (sodium hydrogen carbonate)
 *   PHOSPHATE BEAKER (`pfphos`)   'forms' (three pH values, each with two forms in equal amounts) or 'mix' (two forms poured together)
 *   ACID BURETTE (`pftitr`)       base run into a strong and a weak acid at once, with its curve
 *   AMMONIUM SALTS (`pfsalts`)    three salts of a weak base with three weak acids
 *   BALANCE SHEET (`pfsheet`)     a tally of one sample, and the numbers in its charge and carbon sums
 *   TRACE FLASK (`pftrace`)       pure water with almost no acid in it
 *
 * Every figure is `engine/phdata-forms.js`'s.
 */

import { registerFixture } from './ph-registry.js';
import { say } from './matter-draw.js';
import { INKS, dialAt, paintGraph, sample } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, table, keyOf, standAt } from './instrument.js';
import { rigWith, flatBurette, flatProbe } from './instrument-rigs.js';
import { CARBONIC, H_FIZZ, PKA_P, MIXED, BOTH, V_STRONG, V_BOTH, bothPH, KB_NH3, SALTS, TALLY, TRACE } from '../../engine/phdata-forms.js';
import { sciTex } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

const GLASS = { x: 7, y: 13, w: 34, h: 34 };
const base = standAt;

/* ------------------------------------------------------------------ carbonate */

export const pfcarbFixture = (id, at, mode, title = 'Carbonate beaker') => instrumentFixture('pfcarb', id, at, { title, mode });
defineInstrument(registerFixture, 'pfcarb', {
  glass: f => [{
    key: 'b', shape: 'beaker', ...GLASS, fit: 0.72, water: 5, liquid: { level: 0.72 }, name: f.props.mode === 'acid' ? 'Carbonic acid, 0.040 M' : 'Sodium hydrogen carbonate, 0.10 M', nameW: 48,
    contents: f.props.mode === 'acid' ? [{ f: 'H2CO3', phase: 'aq', n: 9 }, { f: 'HCO3-', phase: 'aq', n: 1 }, { f: 'H3O+', phase: 'aq', n: 1 }] : [{ f: 'Na+', phase: 'aq', n: 6 }, { f: 'HCO3-', phase: 'aq', n: 6 }]
  }],
  rig: rigWith(f => (f.props.mode === 'acid' ? { probe: { x: GLASS.x + 25, y: base(GLASS) - 3, h: 26 } } : {})),
  draw(ctx, F, f, b) {
    const acid = f.props.mode === 'acid';
    if (acid && !b.bodies) flatProbe(ctx, F, { x: GLASS.x + 25, y0: 8, y1: 38 });
    keyOf(ctx, F, b, acid ? [['H2CO3', '$\\ce{H2CO3}$'], ['HCO3-', '$\\ce{HCO3-}$'], ['H3O+', '$\\ce{H3O+}$']] : [['Na+', '$\\ce{Na+}$'], ['HCO3-', '$\\ce{HCO3-}$']], 5, 57.6, acid ? 40 : 30);
    const two = [
      ['$\\ce{H2CO3 + H2O <=> H3O+ + HCO3-}$', 9, INKS.text, 2.2], [`$K_{a1} = ${sciTex(CARBONIC.Ka[0], 2)}$`, 17, INKS.amber, 2.6],
      ['$\\ce{HCO3- + H2O <=> H3O+ + CO3^2-}$', 28, INKS.text, 2.2], [`$K_{a2} = ${sciTex(CARBONIC.Ka[1], 2)}$`, 36, INKS.amber, 2.6]
    ];
    column(ctx, F, 82, 72, [...two, ...(acid ? [[`$[\\ce{H3O+}] = ${sciTex(H_FIZZ, 2)}$ M`, 48, INKS.amber, 2.6], [`$[\\ce{HCO3-}] = ${sciTex(H_FIZZ, 2)}$ M`, 56, INKS.amber, 2.6]] : [['Only the salt was put in', 52, INKS.text, 2.4]])]);
  }
});

/* ------------------------------------------------------------------ phosphate */

const TEX = { H3PO4: '$\\ce{H3PO4}$', 'H2PO4-': '$\\ce{H2PO4-}$', 'HPO4 2-': '$\\ce{HPO4^2-}$', 'PO4 3-': '$\\ce{PO4^3-}$' };
const PAIRS = [['H3PO4', 'H2PO4-'], ['H2PO4-', 'HPO4 2-'], ['HPO4 2-', 'PO4 3-']];
const HALVES = PKA_P.map(v => `pH ${v.toFixed(2)}`);
export const pfphosFixture = (id, at, mode, title = 'Phosphate beaker') => instrumentFixture('pfphos', id, at, { title, mode, cells: mode === 'forms' ? { at: ['pH', HALVES] } : {} });
defineInstrument(registerFixture, 'pfphos', {
  rows: f => (f.props.mode === 'forms' ? [{ dial: 'at', labels: HALVES, x0: 46, x1: 117, y: 2, h: 6.6 }] : []),
  glass(f) {
    if (f.props.mode === 'forms') { const [p, q] = PAIRS[dialAt(f, 'at') - 1]; return [{ key: 'b', shape: 'beaker', ...GLASS, fit: 0.72, water: 3, sig: `half${dialAt(f, 'at')}`, contents: [{ f: p, phase: 'aq', n: 7 }, { f: q, phase: 'aq', n: 7 }], liquid: { level: 0.74 } }]; }
    return [
      { key: 'acid', shape: 'beaker', x: 4, y: 14, w: 22, h: 30, fit: 0.8, water: 3, contents: [{ f: 'H3PO4', phase: 'aq', n: 4 }], liquid: { level: 0.6 }, name: `${MIXED.acid.toFixed(3)} mol`, nameY: 9 },
      { key: 'base', shape: 'beaker', x: 31, y: 14, w: 22, h: 30, fit: 0.8, water: 3, contents: [{ f: 'HPO4 2-', phase: 'aq', n: 10 }], liquid: { level: 0.6 }, name: `${MIXED.base.toFixed(3)} mol`, nameY: 9 }
    ];
  },
  draw(ctx, F, f, b) {
    if (f.props.mode === 'forms') {
      const pair = PAIRS[dialAt(f, 'at') - 1];
      keyOf(ctx, F, b, pair.map(s => [s, TEX[s]]), 8, 54, 34);
      column(ctx, F, 82, 72, [[`${TEX[pair[0]]} and ${TEX[pair[1]]}`, 22, INKS.amber, 3], ['in equal amounts', 31, INKS.text, 2.5], [`$\\text{p}K_a$ values: ${PKA_P.map(v => v.toFixed(2)).join(', ')}`, 48, INKS.text, 2.4]]);
      return;
    }
    say(ctx, TEX.H3PO4, F.x(15), F.y(47.6), F.size(2.2, 5.3), { align: 'center', color: INKS.text, weight: 700 }); say(ctx, TEX['HPO4 2-'], F.x(42), F.y(47.6), F.size(2.2, 5.3), { align: 'center', color: INKS.text, weight: 700 });
    say(ctx, 'Poured together', F.x(28.5), F.y(60), F.size(2.2, 5.3), { align: 'center', color: INKS.text, weight: 700 });
    column(ctx, F, 87, 62, PKA_P.map((v, i) => [`$\\text{p}K_{a${i + 1}} = ${v.toFixed(2)}$`, 20 + i * 12, INKS.amber, 2.8]));
  }
});

/* ------------------------------------------------------------------ two acids, one burette */

const FLASK = { x: 5, y: 30, w: 24, h: 24 };
const STOPS = [0, 10, V_STRONG, 30, V_BOTH, 50];
export const pftitrFixture = (id, at, title = 'Two acids, one burette') => instrumentFixture('pftitr', id, at, { title, cells: { v: ['Base added, mL', STOPS.map(v => v.toFixed(0))] } });
defineInstrument(registerFixture, 'pftitr', {
  rows: () => [{ dial: 'v', label: 'mL in', lead: 12, labels: STOPS.map(v => v.toFixed(0)), x0: 34, x1: 117, y: 2, h: 6.4 }],
  glass(f) {
    const v = STOPS[dialAt(f, 'v') - 1]; const k = x => Math.round(x * 6); const hcl = Math.max(0, 1.5 - 0.1 * v); const hac = Math.max(0, Math.min(2.5, 4 - 0.1 * v));
    return [{ key: 'b', shape: 'beaker', ...FLASK, tall: 23, fit: 0.72, water: 3, sig: `t${v}`, contents: [{ f: 'H3O+', phase: 'aq', n: k(hcl) }, { f: 'CH3COOH', phase: 'aq', n: k(hac) / 2 | 0 }, { f: 'CH3COO-', phase: 'aq', n: k(2.5 - hac) / 2 | 0 }, { f: 'OH-', phase: 'aq', n: v > V_BOTH ? 4 : 0 }], liquid: { level: 0.45 + v * 0.006 } }];
  },
  rig: rigWith(f => ({ burettes: [{ x: FLASK.x + 12, y: base(FLASK), h: 30, lift: 23, level: 0.9 - 0.014 * STOPS[dialAt(f, 'v') - 1], tint: '#9fb4bd' }] })),
  draw(ctx, F, f, b) {
    const v = STOPS[dialAt(f, 'v') - 1];
    if (!b.bodies) flatBurette(ctx, F, { x: FLASK.x + 12, y0: 3, y1: 28.6, level: 0.9 - 0.014 * v, tint: '#9fb4bd' });
    keyOf(ctx, F, b, [['H3O+', '$\\ce{H3O+}$'], ['CH3COOH', 'HA'], ['CH3COO-', '$\\ce{A-}$']], 2, 59.4, 34);
    paintGraph(ctx, F, {
      x: 48, y: 15, w: 68, h: 34, xr: [0, 50], yr: [0, 14], xTicks: [0, 10, 20, 30, 40, 50], yTicks: [0, 4, 8, 12], xLabel: `${BOTH.naoh.toFixed(3)} M $\\ce{NaOH}$ added, mL`, yLabel: 'pH', yLabelY: 12.6,
      curves: [{ pts: sample(bothPH, 0, 50, 160), color: INKS.blue }],
      vlines: [{ x: V_STRONG, color: INKS.text, label: '$\\ce{HCl}$ used up', at: 3 }, { x: V_BOTH, color: INKS.text, label: 'all acid used up', align: 'right', at: 3 }],
      points: [{ x: v, y: bothPH(v), color: INKS.amber, r: 1.3 }]
    });
    say(ctx, `Sample: ${BOTH.mL.toFixed(1)} mL of $\\ce{HCl}$ and acetic acid`, F.x(82), F.y(60.6), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(72) });
  }
});

/* ------------------------------------------------------------------ three salts */

export const pfsaltsFixture = (id, at, title = 'Three ammonium salts') => instrumentFixture('pfsalts', id, at, { title });
const SALT_TEX = { f: '$\\ce{NH4F}$', ac: '$\\ce{NH4CH3COO}$', cn: '$\\ce{NH4CN}$' };
const ACID_TEX = { f: '$\\ce{HF}$', ac: '$\\ce{CH3COOH}$', cn: '$\\ce{HCN}$' };
defineInstrument(registerFixture, 'pfsalts', {
  glass: () => SALTS.map((s, i) => ({ key: s.id, shape: 'beaker', x: 4 + i * 22, y: 14, w: 19, h: 30, fit: 0.85, water: 3, contents: [{ f: 'NH4+', phase: 'aq', n: 5 }, { f: s.anion, phase: 'aq', n: 5 }], liquid: { level: 0.72 }, name: SALT_TEX[s.id], nameY: 4, nameW: 21 })),
  draw(ctx, F) {
    say(ctx, '0.10 M each', F.x(35), F.y(56.6), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700 });
    table(ctx, F, { cols: [['Weak acid', 83], ['$K_a$', 105]], y: 10, step: 8.6, x0: 72, x1: 117, u: 2.3, rows: SALTS.map(s => [ACID_TEX[s.id], `$${sciTex(s.Ka, 2)}$`]) });
    column(ctx, F, 94, 46, [[`$\\ce{NH3}$: $K_b = ${sciTex(KB_NH3, 2)}$`, 48, INKS.amber, 2.4]]);
  }
});

/* ------------------------------------------------------------------ the balance sheet */

const SUM = ['0', '1', '2'];
const SHEET = { hco3: ['Charge: hydrogen carbonate', SUM], co3: ['Charge: carbonate', SUM], oh: ['Charge: hydroxide', SUM], c0: ['Carbon: carbonic acid', SUM], c1: ['Carbon: hydrogen carbonate', SUM], c2: ['Carbon: carbonate', SUM] };
export const pfsheetFixture = (id, at, title = 'Balance sheet') => instrumentFixture('pfsheet', id, at, { title, cells: SHEET });
export const sheetNow = f => Object.fromEntries(Object.keys(SHEET).map(k => [k, dialAt(f, k) - 1]));
const COLS = [44, 70, 96]; const wide = 20;
const sheetRows = () => [['hco3', 'co3', 'oh'], ['c0', 'c1', 'c2']].flatMap((r, j) => r.map((dial, i) => ({ dial, labels: SUM, x0: COLS[i], x1: COLS[i] + wide, y: 22 + j * 27, h: 6.6, gap: 0.8 })));
defineInstrument(registerFixture, 'pfsheet', {
  rows: sheetRows,
  glass: () => [{ key: 'b', shape: 'beaker', x: 4, y: 12, w: 30, h: 32, fit: 0.72, water: 2, contents: [{ f: 'Na+', phase: 'aq', n: TALLY.na }, { f: 'H2CO3', phase: 'aq', n: TALLY.h2co3 }, { f: 'HCO3-', phase: 'aq', n: TALLY.hco3 }, { f: 'CO3 2-', phase: 'aq', n: TALLY.co3 }], liquid: { level: 0.74 }, name: 'One small sample', nameW: 34 }],
  draw(ctx, F, f) {
    const line = (t, x, y, color = INKS.text, u = 2.3, align = 'center') => say(ctx, t, F.x(x), F.y(y), F.size(u, 5.4), { align, color, weight: 700 });
    line(`${TALLY.na} $\\ce{Na+}$   ${TALLY.h2co3} $\\ce{H2CO3}$`, 19, 54, INKS.text, 2); line(`${TALLY.hco3} $\\ce{HCO3-}$   ${TALLY.co3} $\\ce{CO3^2-}$`, 19, 60, INKS.text, 2);
    line('Charge: $[\\ce{Na+}] + [\\ce{H3O+}] =$', 44, 6, INKS.dust, 2.4, 'left'); line('Carbon: $0.10\\text{ M} =$', 44, 33.5, INKS.dust, 2.4, 'left');
    ['$[\\ce{HCO3-}]$', '$[\\ce{CO3^2-}]$', '$[\\ce{OH-}]$'].forEach((t, i) => line(t, COLS[i] + wide / 2, 16.4));
    ['$[\\ce{H2CO3}]$', '$[\\ce{HCO3-}]$', '$[\\ce{CO3^2-}]$'].forEach((t, i) => line(t, COLS[i] + wide / 2, 43.4));
    for (const y of [16.4, 43.4]) for (const i of [0, 1]) line('+', COLS[i] + wide + 3, y, INKS.dust, 2.8);
  }
});

/* ------------------------------------------------------------------ almost no acid */

export const pftraceFixture = (id, at, title = 'Trace flask') => instrumentFixture('pftrace', id, at, { title });
defineInstrument(registerFixture, 'pftrace', {
  glass: () => [{ key: 'b', shape: 'flask', x: 7, y: 10, w: 34, h: 38, fit: 0.72, water: 16, contents: [{ f: 'H3O+', phase: 'aq', n: 1 }], liquid: { level: 0.5 } }],
  draw(ctx, F) {
    say(ctx, 'Pure water, one trace of acid', F.x(24), F.y(55), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(44) });
    column(ctx, F, 82, 72, [[`$[\\ce{HCl}] = ${sciTex(TRACE.c, 2)}$ M`, 16, INKS.amber, 3.1], ['$\\ce{2 H2O <=> H3O+ + OH-}$', 32, INKS.text, 2.6], ['$K_w = 1.0 \\times 10^{-14}$ at $25\\,^\\circ\\text{C}$', 44, INKS.text, 2.6]]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'ph:pfcarb': T('Carbonate beaker', f => (f.props?.mode === 'acid' ? 'Carbonic acid in water, with what the electrode found and the constant of each step.' : 'A salt whose ion can give one proton away and can also take one.')),
  'ph:pfphos': T('Phosphate beaker', f => (f.props?.mode === 'forms' ? 'Tap a pH. At each of the three, two forms are present in equal amounts.' : 'Two forms of phosphate, about to be poured into one beaker.')),
  'ph:pftitr': T('Two acids, one burette', 'Tap a volume of base to see the flask and the curve there.'),
  'ph:pfsalts': T('Three ammonium salts', 'Three salts of ammonia, each with a different weak acid.'),
  'ph:pfsheet': T('Balance sheet', 'Tap a number under each species. Two lines add up charge and carbon.'),
  'ph:pftrace': T('Trace flask', 'Very pure water with almost no acid in it.')
});
