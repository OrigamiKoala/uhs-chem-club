/**
 * kits/pans-select.js — the instruments of Teeter's q11-select (Which Solid Forms First), on the pans kit (`instrument.js`).
 *
 *   SATURATED BEAKER (`slsalt`)    a salt of two and three ions lying in its own saturated solution
 *   SILVER BURETTE (`sldrip`)      silver ions let into chloride and chromate: 'which' (before the first drop) or 'drip' (six stops)
 *   SCALE BEAKER (`slswap`)        calcium sulfate scale in a carbonate wash
 *   AMMONIA BEAKER (`slligand`)    'free' (silver and ammonia), 'three' (three silver solids in ammonia), 'dose' (one solid to clear)
 *   SILVER GRAPH (`slleast`)       what holds the silver against the chloride, both scales logarithms
 *
 * Every figure is `engine/eqdata-select.js`'s.
 */

import { registerFixture } from './pans-registry.js';
import { say } from './matter-draw.js';
import { INKS, dialAt, paintGraph } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, table, keyOf, standAt } from './instrument.js';
import { rigWith, flatBurette } from './instrument-rigs.js';
import { OXALATE, PAIR, DRIP, ASK_STEP, SCALE, KF_AMMINE, SILVER, HALIDES, DOSE, KF_CHLORO, agIn, agcl2In } from '../../engine/eqdata-select.js';
import { sciTex } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

const tex = (v, sig = 2) => `$${sciTex(v, sig)}$`;
const AMMINE = '$\\ce{Ag+ + 2 NH3 <=> Ag(NH3)2+}$';

/* ------------------------------------------------------------------ one salt */

export const slsaltFixture = (id, at, title = 'Saturated beaker') => instrumentFixture('slsalt', id, at, { title });
defineInstrument(registerFixture, 'slsalt', {
  glass: () => [{ key: 'b', shape: 'beaker', x: 7, y: 12, w: 34, h: 36, fit: 0.44, contents: [{ f: 'La2(C2O4)3', phase: 's', n: 2 }, { f: 'La 3+', phase: 'aq', n: 2 }, { f: 'C2O4 2-', phase: 'aq', n: 3 }], liquid: { level: 0.72 }, name: 'Lanthanum oxalate in water', nameW: 46 }],
  draw(ctx, F, f, b) {
    keyOf(ctx, F, b, [['La 3+', '$\\ce{La^3+}$'], ['C2O4 2-', '$\\ce{C2O4^2-}$']], 8, 57.6, 34);
    column(ctx, F, 82, 72, [['$\\ce{La2(C2O4)3(s) <=> 2 La^3+(aq) + 3 C2O4^2-(aq)}$', 18, INKS.text, 2.2], [`$K_{sp} = ${sciTex(OXALATE.ksp, 2)}$ at $25\\,^\\circ\\text{C}$`, 34, INKS.amber, 2.9], ['Saturated, with solid left over', 48, INKS.text, 2.4]]);
  }
});

/* ------------------------------------------------------------------ silver into two ions */

const GLASS = { x: 6, y: 27, w: 30, h: 26 };
const STOPS = DRIP.map((_, i) => String(i + 1));
export const sldripFixture = (id, at, mode, title = 'Silver nitrate burette') => instrumentFixture('sldrip', id, at, { title, mode, cells: mode === 'drip' ? { stop: ['Stop', STOPS] } : {} });
const dripNow = f => (f.props.mode === 'drip' ? DRIP[dialAt(f, 'stop') - 1] : DRIP[0]);
const dripped = f => (f.props.mode === 'drip' ? dialAt(f, 'stop') - 1 : 0);
defineInstrument(registerFixture, 'sldrip', {
  rows: f => (f.props.mode === 'drip' ? [{ dial: 'stop', label: 'Stop', lead: 11, labels: STOPS, x0: 42, x1: 117, y: 2, h: 6.4 }] : []),
  glass(f) {
    const r = dripNow(f); const i = dripped(f); const white = Math.round((1 - r.cl / PAIR.cl) * 12); const red = Math.round((1 - r.cro4 / PAIR.cro4) * 6);
    return [{
      key: 'b', shape: 'beaker', ...GLASS, tall: 24, sig: `drip${i}`, fit: 0.72, water: 4, liquid: { level: 0.7, tint: '#c9a236', deep: false },
      contents: [{ f: 'AgCl', phase: 's', n: white }, { f: 'Ag2CrO4', phase: 's', n: i === ASK_STEP - 1 ? 1 : red }, { f: 'Cl-', phase: 'aq', n: Math.max(white ? 0 : 8, Math.round((r.cl / PAIR.cl) * 8)) }, { f: 'CrO4 2-', phase: 'aq', n: Math.max(1, 5 - red) }]
    }];
  },
  rig: rigWith(f => ({ burettes: [{ x: GLASS.x + GLASS.w / 2, y: standAt(GLASS), h: 30, lift: 24, level: 0.86 - dripped(f) * 0.1, tint: '#9fb4bd' }] })),
  draw(ctx, F, f, b) {
    if (!b.bodies) flatBurette(ctx, F, { x: GLASS.x + GLASS.w / 2, y0: 2, y1: 26, level: 0.86 - dripped(f) * 0.1, tint: '#9fb4bd' });
    keyOf(ctx, F, b, [['Cl-', '$\\ce{Cl-}$'], ['CrO4 2-', '$\\ce{CrO4^2-}$']], 7, 57.4, 28);
    if (f.props.mode === 'which') {
      column(ctx, F, 81, 74, [
        [`$[\\ce{Cl-}] = ${PAIR.cl.toFixed(2)}$ M`, 10, INKS.text, 2.6], [`$[\\ce{CrO4^2-}] = ${PAIR.cro4.toFixed(3)}$ M`, 18.6, INKS.text, 2.6],
        [`$\\ce{AgCl}$: $K_{sp} = ${sciTex(PAIR.kCl, 2)}$`, 33, INKS.amber, 2.6], [`$\\ce{Ag2CrO4}$: $K_{sp} = ${sciTex(PAIR.kCro4, 2)}$`, 42, INKS.amber, 2.6], ['No silver has gone in yet', 55, INKS.dust, 2.2]
      ]);
      return;
    }
    const at = dialAt(f, 'stop') - 1;
    table(ctx, F, {
      cols: [['Stop', 46], ['$[\\ce{Ag+}]$', 63], ['$[\\ce{Cl-}]$', 84], ['$[\\ce{CrO4^2-}]$', 105]], y: 13, step: 7, x0: 41, x1: 117, lit: at, u: 2.1,
      rows: DRIP.map((d, i) => (i > at ? [String(i + 1), '', '', ''] : [String(i + 1), tex(d.ag), i === ASK_STEP - 1 ? '?' : tex(d.cl), tex(d.cro4)]))
    });
    say(ctx, at === ASK_STEP - 1 ? 'The first red solid has just appeared' : 'Concentrations in M', F.x(79), F.y(60.4), F.size(2, 5), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(76) });
  }
});

/* ------------------------------------------------------------------ scale in a wash */

export const slswapFixture = (id, at, title = 'Scale in a carbonate wash') => instrumentFixture('slswap', id, at, { title });
defineInstrument(registerFixture, 'slswap', {
  glass: () => [{ key: 'b', shape: 'beaker', x: 7, y: 12, w: 34, h: 36, fit: 0.52, contents: [{ f: 'CaSO4', phase: 's', n: 4 }, { f: 'CaCO3', phase: 's', n: 4 }, { f: 'CO3 2-', phase: 'aq', n: 4 }, { f: 'SO4 2-', phase: 'aq', n: 5 }], liquid: { level: 0.72 }, water: 4, name: 'Boiler scale in washing soda', nameW: 46 }],
  draw(ctx, F, f, b) {
    keyOf(ctx, F, b, [['CO3 2-', '$\\ce{CO3^2-}$'], ['SO4 2-', '$\\ce{SO4^2-}$']], 8, 57.6, 34);
    column(ctx, F, 82, 72, [
      ['$\\ce{CaSO4(s) + CO3^2- <=> CaCO3(s) + SO4^2-}$', 14, INKS.text, 2.3], ['$K = \\,?$', 23, INKS.amber, 2.7],
      [`$\\ce{CaSO4}$: $K_{sp} = ${sciTex(SCALE.caso4, 2)}$`, 38, INKS.amber, 2.6], [`$\\ce{CaCO3}$: $K_{sp} = ${sciTex(SCALE.caco3, 2)}$`, 48, INKS.amber, 2.6]
    ]);
  }
});

/* ------------------------------------------------------------------ silver and ammonia */

export const slligandFixture = (id, at, mode, title = 'Silver in ammonia') => instrumentFixture('slligand', id, at, { title, mode });
const THREE_AT = [4, 25, 46];
defineInstrument(registerFixture, 'slligand', {
  glass(f) {
    if (f.props.mode === 'three') return HALIDES.map((h, i) => ({ key: h.f, shape: 'beaker', x: THREE_AT[i], y: 14, w: 18, h: 30, fit: 0.8, contents: [{ f: h.f, phase: 's', n: 9 }], liquid: { level: 0.7 }, water: 3, name: `$\\ce{${h.f}}$`, nameY: 4 }));
    const solid = f.props.mode === 'dose';
    return [{ key: 'b', shape: 'beaker', x: 7, y: 12, w: 34, h: 36, fit: 0.72, contents: solid ? [{ f: 'AgCl', phase: 's', n: 14 }, { f: 'NH3', phase: 'aq', n: 4 }] : [{ f: 'Ag(NH3)2+', phase: 'aq', n: 5 }, { f: 'NH3', phase: 'aq', n: 9 }], liquid: { level: 0.72 }, water: 4 }];
  },
  draw(ctx, F, f, b) {
    const m = f.props.mode; const kf = `$K_f = ${sciTex(KF_AMMINE, 2)}$`;
    if (m === 'three') {
      say(ctx, `${DOSE.n.toFixed(3)} mol of each in 1 L of ammonia`, F.x(34), F.y(57), F.size(2, 5), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(62) });
      column(ctx, F, 93, 50, [[AMMINE, 9, INKS.text, 2.1], [kf, 17, INKS.amber, 2.5], ...HALIDES.map((h, i) => [`$\\ce{${h.f}}$: $K_{sp} = ${sciTex(h.ksp, 2)}$`, 29 + i * 8, INKS.amber, 2.3]), [`$[\\ce{NH3}] = ${SILVER.nh3.toFixed(1)}$ M at the start`, 56, INKS.text, 2.1]]);
      return;
    }
    keyOf(ctx, F, b, m === 'dose' ? [['NH3', '$\\ce{NH3}$'], ['AgCl', '$\\ce{AgCl}$']] : [['Ag(NH3)2+', '$\\ce{Ag(NH3)2+}$'], ['NH3', '$\\ce{NH3}$']], 8, 55, 34);
    if (m === 'dose') column(ctx, F, 82, 72, [['$\\ce{AgCl(s) + 2 NH3 <=> Ag(NH3)2+ + Cl-}$', 12, INKS.text, 2.3], [`$K = ${sciTex(HALIDES[0].K, 2)}$`, 22, INKS.amber, 2.8], [`${DOSE.n.toFixed(3)} mol of $\\ce{AgCl}$`, 37, INKS.text, 2.6], ['1.0 L of solution', 47, INKS.text, 2.6]]);
    else column(ctx, F, 82, 72, [[AMMINE, 12, INKS.text, 2.5], [kf, 22, INKS.amber, 2.8], [`Silver in all: ${SILVER.total.toFixed(3)} M`, 37, INKS.text, 2.6], [`$[\\ce{NH3}] = ${SILVER.nh3.toFixed(1)}$ M once settled`, 47, INKS.text, 2.6]]);
  }
});

/* ------------------------------------------------------------------ the graph with a minimum */

export const slleastFixture = (id, at, title = 'Silver against chloride') => instrumentFixture('slleast', id, at, { title });
const L10 = Math.log10;
const tens = list => list.map(e => [e, e ? `$10^{${e}}$` : '1']);
defineInstrument(registerFixture, 'slleast', {
  glass: () => [{ key: 'b', shape: 'beaker', x: 4, y: 12, w: 24, h: 34, fit: 0.72, contents: [{ f: 'AgCl', phase: 's', n: 9 }, { f: 'Cl-', phase: 'aq', n: 6 }, { f: 'Ag(Cl)2-', phase: 'aq', n: 2 }], liquid: { level: 0.72 }, water: 3, name: '$\\ce{AgCl}$ in brine', nameY: 4 }],
  draw(ctx, F) {
    const line = fn => [[-5, L10(fn(1e-5))], [0, L10(fn(1))]];
    paintGraph(ctx, F, {
      x: 44, y: 8, w: 72, h: 32, xr: [-5, 0], yr: [-10, -4], xTicks: tens([-5, -4, -3, -2, -1, 0]), yTicks: tens([-10, -8, -6, -4]), xLabel: '$[\\ce{Cl-}]$, M (log scale)', yLabel: 'Dissolved silver, M (log scale)', yLabelY: 5,
      curves: [{ pts: line(agIn), color: INKS.blue, label: '$\\ce{Ag+}$', labelAt: [-4.6, -4.85], align: 'left' }, { pts: line(agcl2In), color: INKS.rust, label: '$\\ce{AgCl2-}$', labelAt: [-0.9, -5.05], align: 'right' }]
    });
    say(ctx, `$\\ce{AgCl}$: $K_{sp} = ${sciTex(PAIR.kCl, 2)}$`, F.x(34), F.y(54), F.size(2.2, 5.3), { color: INKS.amber, weight: 700, maxW: F.len(40) });
    say(ctx, `$\\ce{Ag+ + 2 Cl- <=> AgCl2-}$: $K_f = ${sciTex(KF_CHLORO, 2)}$`, F.x(34), F.y(60.6), F.size(2.2, 5.3), { color: INKS.amber, weight: 700, maxW: F.len(84) });
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'pans:slsalt': T('Saturated beaker', 'A salt lying in its own saturated solution, with its $K_{sp}$.'),
  'pans:sldrip': T('Silver nitrate burette', f => (f.props?.mode === 'drip' ? 'Tap a stop to let in more silver, then read the table.' : 'Silver nitrate over two ions that both form solids with silver.')),
  'pans:slswap': T('Scale in a carbonate wash', 'One calcium solid in a solution that can turn it into another.'),
  'pans:slligand': T('Silver in ammonia', f => (f.props?.mode === 'three' ? 'Three silver solids, each in the same ammonia solution.' : 'Silver and ammonia in one beaker, with their constant.')),
  'pans:slleast': T('Silver against chloride', 'Each line is one dissolved form. Both scales are powers of ten.')
});
