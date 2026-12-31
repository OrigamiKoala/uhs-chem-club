/**
 * kits/ph-solids.js — the instruments of Verdigris's q11-solids (Solids That Answer to pH), on the ph kit (`instrument.js`).
 *
 *   THREE SOLIDS (`psthree`)      three salts about to have acid added, and the acid each anion comes from
 *   FLUORITE BEAKER (`psfluor`)   calcium fluoride in a buffer, with a pH electrode
 *   SULFIDE BEAKER (`pssulf`)     metal ions under hydrogen sulfide: 'zinc' (one metal, one pH) or 'window' (two metals, four pH values)
 *   SILVER BEAKER (`psback`)      silver held by ammonia, with chloride waiting beside it
 *   ZINC HYDROXIDE (`pszinc`)     'look' (five pH values) or 'graph' (its solubility against pH)
 *   COPPER BUFFER (`pscopper`)    copper(II) hydroxide in an ammonia buffer
 *
 * Every figure is `engine/phdata-solids.js`'s.
 */

import { registerFixture } from './ph-registry.js';
import { say } from './matter-draw.js';
import { INKS, dialAt, paintGraph, sample } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, table, keyOf, standAt } from './instrument.js';
import { rigWith, flatProbe } from './instrument-rigs.js';
import { FLUORITE, SULFIDE, PH_ZN, PH_STEPS, metalLeft, ZINC, ZN_PH, zincAt, znMost, COPPER } from '../../engine/phdata-solids.js';
import { ACIDS } from '../../engine/phdata.js';
import { KSP } from '../../engine/eqdata.js';
import { KF_AMMINE } from '../../engine/eqdata-select.js';
import { sciTex } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

const GLASS = { x: 7, y: 13, w: 34, h: 34 };
const base = standAt;
const K = (name, v) => `$${name} = ${sciTex(v, 2)}$`;

/* ------------------------------------------------------------------ three solids */

const SOLIDS = [['CaF2', 'F-', '$\\ce{CaF2}$', '$\\ce{HF}$', `$${sciTex(ACIDS.hf.Ka, 2)}$`], ['AgBr', 'Br-', '$\\ce{AgBr}$', '$\\ce{HBr}$', 'strong'], ['PbI2', 'I-', '$\\ce{PbI2}$', '$\\ce{HI}$', 'strong']];
export const psthreeFixture = (id, at, title = 'Three solids and an acid') => instrumentFixture('psthree', id, at, { title });
defineInstrument(registerFixture, 'psthree', {
  glass: () => SOLIDS.map(([f, , name], i) => ({ key: f, shape: 'beaker', x: 4 + i * 22, y: 14, w: 19, h: 30, fit: 0.85, water: 4, contents: [{ f, phase: 's', n: 9 }], liquid: { level: 0.72 }, name, nameY: 4, nameW: 21 })),
  draw(ctx, F) {
    say(ctx, 'Nitric acid goes into each', F.x(35), F.y(56.6), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700 });
    table(ctx, F, { cols: [['Acid of the anion', 84], ['$K_a$', 108]], y: 12, step: 9.6, x0: 72, x1: 118, u: 2.4, rows: SOLIDS.map(s => [s[3], s[4]]) });
  }
});

/* ------------------------------------------------------------------ fluorite */

export const psfluorFixture = (id, at, title = 'Calcium fluoride in acid') => instrumentFixture('psfluor', id, at, { title });
defineInstrument(registerFixture, 'psfluor', {
  glass: () => [{ key: 'b', shape: 'beaker', ...GLASS, fit: 0.72, water: 4, contents: [{ f: 'CaF2', phase: 's', n: 9 }, { f: 'Ca 2+', phase: 'aq', n: 2 }, { f: 'HF', phase: 'aq', n: 4 }], liquid: { level: 0.74 }, name: `Buffer held at pH ${FLUORITE.pH.toFixed(2)}`, nameW: 46 }],
  rig: rigWith(() => ({ probe: { x: GLASS.x + 26, y: base(GLASS) - 4, h: 26 } })),
  draw(ctx, F, f, b) {
    if (!b.bodies) flatProbe(ctx, F, { x: GLASS.x + 26, y0: 8, y1: 34 });
    keyOf(ctx, F, b, [['Ca 2+', '$\\ce{Ca^2+}$'], ['HF', '$\\ce{HF}$']], 9, 57.6, 30);
    column(ctx, F, 82, 72, [
      ['$\\ce{CaF2(s) <=> Ca^2+ + 2 F-}$', 10, INKS.text, 2.4], [K('K_{sp}', FLUORITE.ksp), 18, INKS.amber, 2.7],
      ['$\\ce{HF + H2O <=> H3O+ + F-}$', 31, INKS.text, 2.4], [K('K_a', FLUORITE.Ka), 39, INKS.amber, 2.7], ['$[\\ce{H3O+}] = 0.010$ M', 52, INKS.text, 2.5]
    ]);
  }
});

/* ------------------------------------------------------------------ sulfides */

const STEPS = PH_STEPS.map(v => v.toFixed(1));
export const pssulfFixture = (id, at, mode, title = 'Metals under hydrogen sulfide') => instrumentFixture('pssulf', id, at, { title, mode, cells: mode === 'window' ? { pH: ['pH', STEPS] } : {} });
const sulfPH = f => (f.props.mode === 'window' ? PH_STEPS[dialAt(f, 'pH') - 1] : PH_ZN);
defineInstrument(registerFixture, 'pssulf', {
  rows: f => (f.props.mode === 'window' ? [{ dial: 'pH', label: 'pH', lead: 8, labels: STEPS, x0: 46, x1: 117, y: 2, h: 6.6 }] : []),
  glass(f) {
    const both = f.props.mode === 'window';
    return [{ key: 'b', shape: 'flask', ...GLASS, sealed: true, fit: 0.72, water: 4, sig: `h2s${both ? 2 : 1}`, contents: [{ f: 'ZnS', phase: 's', n: 9 }, { f: 'H2S', phase: 'aq', n: 5 }, ...(both ? [{ f: 'Fe 2+', phase: 'aq', n: 6 }] : [])], liquid: { level: 0.52, tint: both ? '#8fae8c' : undefined } }];
  },
  draw(ctx, F, f, b) {
    const both = f.props.mode === 'window'; const pH = sulfPH(f);
    keyOf(ctx, F, b, [['H2S', '$\\ce{H2S}$'], ...(both ? [['Fe 2+', '$\\ce{Fe^2+}$']] : [['ZnS', '$\\ce{ZnS}$']])], 9, 53, 30);
    say(ctx, `$[\\ce{H2S}] = ${SULFIDE.h2s.toFixed(2)}$ M`, F.x(24), F.y(59.6), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700 });
    if (!both) { column(ctx, F, 82, 72, [['$\\ce{ZnS(s) + 2 H3O+ <=> Zn^2+ + H2S + 2 H2O}$', 16, INKS.text, 2.2], [K('K', SULFIDE.zn), 27, INKS.amber, 2.8], [`pH ${PH_ZN.toFixed(2)}, held by a strong acid`, 44, INKS.text, 2.5]]); return; }
    column(ctx, F, 82, 72, [
      ['$\\ce{ZnS(s) + 2 H3O+ <=> Zn^2+ + H2S + 2 H2O}$', 15, INKS.text, 2], [K('K', SULFIDE.zn), 22, INKS.amber, 2.3], ['$\\ce{FeS(s) + 2 H3O+ <=> Fe^2+ + H2S + 2 H2O}$', 31, INKS.text, 2], [K('K', SULFIDE.fe), 38, INKS.amber, 2.3],
      [`$[\\ce{Zn^2+}]$ left: $${sciTex(metalLeft(SULFIDE.zn, pH), 1)}$ M`, 49, INKS.amber, 2.4], [`$[\\ce{Fe^2+}]$ left: ${metalLeft(SULFIDE.fe, pH).toFixed(3)} M, all of it`, 58, INKS.amber, 2.4]
    ]);
  }
});

/* ------------------------------------------------------------------ silver given back */

export const psbackFixture = (id, at, title = 'Silver held by ammonia') => instrumentFixture('psback', id, at, { title });
defineInstrument(registerFixture, 'psback', {
  glass: () => [{ key: 'b', shape: 'beaker', ...GLASS, fit: 0.72, water: 4, contents: [{ f: 'Ag(NH3)2+', phase: 'aq', n: 5 }, { f: 'Cl-', phase: 'aq', n: 5 }, { f: 'NH3', phase: 'aq', n: 4 }], liquid: { level: 0.72 }, name: 'Clear, no solid', nameW: 40 }],
  draw(ctx, F, f, b) {
    keyOf(ctx, F, b, [['Ag(NH3)2+', '$\\ce{Ag(NH3)2+}$'], ['Cl-', '$\\ce{Cl-}$']], 6, 57.6, 38);
    column(ctx, F, 82, 72, [
      ['$\\ce{Ag+ + 2 NH3 <=> Ag(NH3)2+}$', 9, INKS.text, 2.3], [K('K_f', KF_AMMINE), 17, INKS.amber, 2.5], ['$\\ce{AgCl(s) <=> Ag+ + Cl-}$', 28, INKS.text, 2.3], [K('K_{sp}', KSP.AgCl.ksp), 36, INKS.amber, 2.5],
      ['$\\ce{NH3 + H3O+ -> NH4+ + H2O}$', 47, INKS.text, 2.3], ['runs nearly to the end', 55, INKS.amber, 2.3]
    ]);
  }
});

/* ------------------------------------------------------------------ zinc hydroxide */

const ZNS = ZN_PH.map(String);
export const pszincFixture = (id, at, mode, title = 'Zinc hydroxide') => instrumentFixture('pszinc', id, at, { title, mode, cells: mode === 'look' ? { pH: ['pH', ZNS] } : {} });
defineInstrument(registerFixture, 'pszinc', {
  rows: f => (f.props.mode === 'look' ? [{ dial: 'pH', label: 'pH', lead: 8, labels: ZNS, x0: 46, x1: 117, y: 2, h: 6.6 }] : []),
  glass(f) {
    if (f.props.mode === 'graph') return [{ key: 'b', shape: 'beaker', x: 4, y: 12, w: 24, h: 34, fit: 0.8, water: 4, contents: [{ f: 'Zn(OH)2', phase: 's', n: 9 }], liquid: { level: 0.72 }, name: '$\\ce{Zn(OH)2}$', nameY: 4 }];
    const pH = ZN_PH[dialAt(f, 'pH') - 1]; const r = zincAt(pH); const solid = Math.round(r.solid * 12);
    return [{ key: 'b', shape: 'beaker', ...GLASS, fit: 0.72, water: 5, sig: `z${pH}`, contents: [{ f: 'Zn(OH)2', phase: 's', n: solid }, { f: r.form, phase: 'aq', n: Math.round((1 - r.solid) * 7) }, { f: 'OH-', phase: 'aq', n: pH > 12 ? 6 : 0 }], liquid: { level: 0.74, cloudy: solid > 4 } }];
  },
  draw(ctx, F, f) {
    if (f.props.mode === 'graph') {
      const L = Math.log10;
      paintGraph(ctx, F, {
        x: 44, y: 9, w: 72, h: 32, xr: [6, 14], yr: [-10, 0], xTicks: [6, 8, 10, 12, 14], yTicks: [-10, -8, -6, -4, -2, 0].map(e => [e, e ? `$10^{${e}}$` : '1']), xLabel: 'pH', yLabel: 'Dissolved zinc, M (log scale)', yLabelY: 6,
        curves: [{ pts: sample(x => Math.min(0, L(znMost(x))), 6.4, 14, 90), color: INKS.blue }],
        points: [{ x: 8, y: L(znMost(8)), color: INKS.amber, r: 1.3, label: `$${sciTex(znMost(8), 2)}$ M`, dx: 2.4, dy: -1.6 }, { x: 14, y: L(znMost(14)), color: INKS.amber, r: 1.3, label: `${znMost(14).toFixed(3)} M`, dx: -2.4, dy: -1.4, align: 'right' }]
      });
      say(ctx, 'Left: $\\ce{Zn(OH)2(s) <=> Zn^2+ + 2 OH-}$', F.x(34), F.y(54), F.size(2.1, 5.2), { color: INKS.text, weight: 700, maxW: F.len(84) });
      say(ctx, 'Right: $\\ce{Zn(OH)2(s) + 2 OH- <=> Zn(OH)4^2-}$', F.x(34), F.y(60.4), F.size(2.1, 5.2), { color: INKS.text, weight: 700, maxW: F.len(84) });
      return;
    }
    const pH = ZN_PH[dialAt(f, 'pH') - 1]; const r = zincAt(pH);
    say(ctx, `${ZINC.c.toFixed(3)} M of zinc in all`, F.x(24), F.y(53.6), F.size(2.2, 5.3), { align: 'center', color: INKS.text, weight: 700 });
    column(ctx, F, 82, 72, [
      ['$\\ce{Zn(OH)2(s) <=> Zn^2+ + 2 OH-}$', 16, INKS.text, 2.3], [K('K_{sp}', ZINC.ksp), 24, INKS.amber, 2.4], ['$\\ce{Zn^2+ + 4 OH- <=> Zn(OH)4^2-}$', 35, INKS.text, 2.3], [K('K_f', ZINC.kf), 43, INKS.amber, 2.4],
      [r.solid > 0.5 ? 'Seen: a white solid' : r.solid > 0.02 ? 'Seen: slightly cloudy' : 'Seen: clear', 57, INKS.amber, 2.8]
    ]);
  }
});

/* ------------------------------------------------------------------ copper in a buffer */

export const pscopperFixture = (id, at, title = 'Copper in an ammonia buffer') => instrumentFixture('pscopper', id, at, { title });
defineInstrument(registerFixture, 'pscopper', {
  glass: () => [{ key: 'b', shape: 'beaker', ...GLASS, fit: 0.66, water: 3, contents: [{ f: 'Cu(OH)2', phase: 's', n: 7 }, { f: 'Cu(NH3)4 2+', phase: 'aq', n: 4 }, { f: 'NH3', phase: 'aq', n: 3 }, { f: 'NH4+', phase: 'aq', n: 3 }], liquid: { level: 0.74, tint: '#2f58b0', deep: false }, name: 'Solid still lying there', nameW: 44 }],
  draw(ctx, F, f, b) {
    keyOf(ctx, F, b, [['Cu(NH3)4 2+', '$\\ce{Cu(NH3)4^2+}$'], ['Cu(OH)2', '$\\ce{Cu(OH)2}$']], 5, 57.6, 40);
    column(ctx, F, 83, 72, [
      ['$\\ce{NH3 + H2O <=> NH4+ + OH-}$', 7, INKS.text, 2.1], [K('K_b', COPPER.Kb), 14, INKS.amber, 2.3], ['$\\ce{Cu(OH)2(s) <=> Cu^2+ + 2 OH-}$', 24, INKS.text, 2.1], [K('K_{sp}', COPPER.ksp), 31, INKS.amber, 2.3],
      ['$\\ce{Cu^2+ + 4 NH3 <=> Cu(NH3)4^2+}$', 41, INKS.text, 2.1], [K('K_f', COPPER.kf), 48, INKS.amber, 2.3], [`$[\\ce{NH3}] = [\\ce{NH4+}] = ${COPPER.nh3.toFixed(2)}$ M`, 58, INKS.text, 2.4]
    ]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'ph:psthree': T('Three solids and an acid', 'Three salts that barely dissolve, and the acid behind each negative ion.'),
  'ph:psfluor': T('Calcium fluoride in acid', 'A solid in a buffer that keeps the pH where the electrode reads it.'),
  'ph:pssulf': T('Metals under hydrogen sulfide', f => (f.props?.mode === 'window' ? 'Tap a pH to read how much of each metal is still dissolved.' : 'Zinc sulfide in acid, with hydrogen sulfide kept at one concentration.')),
  'ph:psback': T('Silver held by ammonia', 'Silver, ammonia and chloride in one clear solution, before any acid goes in.'),
  'ph:pszinc': T('Zinc hydroxide', f => (f.props?.mode === 'graph' ? 'How much zinc can be dissolved at each pH. Two points are marked with their values.' : 'Tap a pH to see what the same amount of zinc looks like there.')),
  'ph:pscopper': T('Copper in an ammonia buffer', 'A solid, a base and a ligand together, with a constant for each.')
});
