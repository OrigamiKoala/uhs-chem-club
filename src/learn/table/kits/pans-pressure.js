/**
 * kits/pans-pressure.js — the instruments of Teeter's q10-pressure (Equilibrium in Pressures), on the pans kit (`instrument.js`).
 *
 *   PRESSURE FLASK (`kpflask`)   one sealed flask of gas with its gauges: 'predict', 'kc', 'split', and 'solid' (a solid that breaks into gas)
 *   WALL AND PISTON (`kpwalls`)  the same gas behind fixed walls and under a piston: 'split' (start, settled) and 'argon' (before, argon in)
 *   SOLID UNDER A PISTON (`kpsolid`)  five volumes over the same solid
 *   TWO REACTIONS (`kpsum`)      two reactions with their K and a third made from them
 *
 * Every figure is `engine/eqdata-pressure.js`'s.
 */

import { registerFixture } from './pans-registry.js';
import { say } from './matter-draw.js';
import { INKS, dialAt } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, keyOf } from './instrument.js';
import { PCL, P_START, FIXED, PISTON, ARGON, NHS, VOLUMES, overSolid, SHIFT } from '../../engine/eqdata-pressure.js';
import { sciTex } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

const PCL_EQ = '$\\ce{PCl5(g) <=> PCl3(g) + Cl2(g)}$';
const NHS_EQ = '$\\ce{NH4HS(s) <=> NH3(g) + H2S(g)}$';
const PCL_KEY = [['PCl5', '$\\ce{PCl5}$'], ['PCl3', '$\\ce{PCl3}$'], ['Cl2', '$\\ce{Cl2}$']];
const NHS_KEY = [['NH3', '$\\ce{NH3}$'], ['H2S', '$\\ce{H2S}$']];
/** Eight molecules to an atmosphere in the starting volume, so every vessel is to one scale. */
const count = (P, V = 1) => Math.max(P > 0 ? 1 : 0, Math.round(P * V * 8));
const gasOf = (g, V = g.V ?? 1) => [{ f: 'PCl5', phase: 'g', n: count(g.pcl5, V) }, { f: 'PCl3', phase: 'g', n: count(g.pcl3, V) }, { f: 'Cl2', phase: 'g', n: count(g.cl2, V) }, ...(g.ar ? [{ f: 'Ar', phase: 'g', n: count(g.ar, V) }] : [])];

/* ------------------------------------------------------------------ one flask */

const FLASK = { x: 6, y: 9, w: 36, h: 38 };
export const kpflaskFixture = (id, at, mode, title = 'Sealed flask') => instrumentFixture('kpflask', id, at, { title, mode });
defineInstrument(registerFixture, 'kpflask', {
  glass: f => [f.props.mode === 'solid'
    ? { key: 'solid', shape: 'round', ...FLASK, sealed: true, tempC: 25, fit: 0.46, contents: [{ f: 'NH4HS', phase: 's', n: 5 }, { f: 'NH3', phase: 'g', n: 5 }, { f: 'H2S', phase: 'g', n: 5 }] }
    : { key: 'gas', shape: 'round', ...FLASK, sealed: true, tempC: 250, contents: gasOf(FIXED) }],
  draw(ctx, F, f, b) {
    const m = f.props.mode; const solid = m === 'solid';
    keyOf(ctx, F, b, solid ? NHS_KEY : PCL_KEY, 6, 52.6, solid ? 26 : 38);
    say(ctx, solid ? '298 K, settled' : '523 K, settled', F.x(24), F.y(58.6), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700 });
    const cx = 82; const head = [solid ? NHS_EQ : PCL_EQ, 11, INKS.text, 2.6];
    if (m === 'predict') {
      const row = (t, v, y) => { say(ctx, t, F.x(cx - 4), F.y(y), F.size(2.6, 6), { align: 'right', color: INKS.dust, weight: 700 }); say(ctx, v, F.x(cx + 2), F.y(y), F.size(2.6, 6), { color: INKS.amber, weight: 700 }); };
      column(ctx, F, cx, 70, [head]);
      row('$P_{\\ce{PCl5}}$', `${FIXED.pcl5.toFixed(2)} atm`, 24); row('$P_{\\ce{PCl3}}$', `${FIXED.pcl3.toFixed(2)} atm`, 34); row('$P_{\\ce{Cl2}}$', `${FIXED.cl2.toFixed(2)} atm`, 44);
    } else if (m === 'kc') column(ctx, F, cx, 70, [head, [`$K_P = ${PCL.KP.toFixed(2)}$ at ${PCL.T} K`, 27, INKS.amber, 3], ['$R = 0.08206\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$', 44, INKS.text, 2.5]]);
    else if (m === 'split') column(ctx, F, cx, 70, [head, [`Put in: ${P_START.toFixed(2)} atm of $\\ce{PCl5}$ only`, 26, INKS.text], [`Gauge now: ${FIXED.total.toFixed(2)} atm in all`, 39, INKS.amber, 2.8]]);
    else column(ctx, F, cx, 70, [head, ['Put in: solid only, then sealed', 25, INKS.text], [`Gauge now: ${NHS.total.toFixed(3)} atm in all`, 38, INKS.amber, 2.8], ['Some solid is still there', 50, INKS.dust, 2.3]]);
  }
});

/* ------------------------------------------------------------------ wall and piston */

export const kpwallsFixture = (id, at, mode, title = 'Fixed walls and a piston') => instrumentFixture('kpwalls', id, at, { title, mode, cells: { step: ['When', mode === 'argon' ? ['Before', 'Argon in'] : ['Start', 'Settled']] } });
const LEFT = { x: 7, y: 13, w: 26, h: 35 }; const RIGHT = { x: 41, y: 13, w: 26, h: 35 };
function wallsNow(f) {
  const late = dialAt(f, 'step') === 2;
  if (f.props.mode === 'argon') return late ? ARGON : { fixed: FIXED, piston: PISTON };
  const start = { pcl5: P_START, pcl3: 0, cl2: 0, total: P_START, V: 1 };
  return late ? { fixed: FIXED, piston: PISTON } : { fixed: start, piston: start };
}
/** The tallest gas column this bench shows fills the cylinder. */
const reach = (f, V) => 0.94 * (V / (f.props.mode === 'argon' ? ARGON.piston.V : 1.9));
defineInstrument(registerFixture, 'kpwalls', {
  rows: f => [{ dial: 'step', labels: f.dials.step.labels, x0: 7, x1: 67, y: 2, h: 6.4 }],
  glass(f) {
    const s = wallsNow(f); const tag = `${f.props.mode}${dialAt(f, 'step')}`; const half = f.props.mode === 'argon' ? 0.5 : 1;
    const thin = list => list.map(e => ({ ...e, n: Math.max(1, Math.round(e.n * half)) }));
    return [
      { key: 'fixed', shape: 'jar', ...LEFT, piston: reach(f, 1), rod: false, sig: `f${tag}`, tempC: 250, fit: 0.8, contents: thin(gasOf(s.fixed).filter(e => e.n)), name: 'Fixed walls' },
      { key: 'piston', shape: 'jar', ...RIGHT, piston: reach(f, s.piston.V), sig: `p${tag}`, tempC: 250, fit: 0.8, contents: thin(gasOf(s.piston).filter(e => e.n)), name: 'Piston' }
    ];
  },
  draw(ctx, F, f, b) {
    const s = wallsNow(f); const argon = f.props.mode === 'argon'; const late = dialAt(f, 'step') === 2;
    keyOf(ctx, F, b, [...PCL_KEY, ...(argon ? [['Ar', 'Ar']] : [])], 8, 58.4, 60);
    const x = [84, 97.5, 111];
    const row = (cells, y, inks = []) => cells.forEach((t, i) => say(ctx, t, F.x(i ? x[i] : 71), F.y(y), F.size(i ? 2.4 : 2.1, 5.3), { align: i ? 'center' : 'left', color: inks[i] || (i ? INKS.amber : INKS.dust), weight: 700 }));
    row(['', 'Fixed', 'Piston'], 6, [0, INKS.text, INKS.text]);
    const two = v => v.toFixed(argon ? 3 : 2);
    if (argon) {
      const g = s.fixed; const h = s.piston;
      row(['$P_{\\ce{PCl5}}$', two(g.pcl5), two(h.pcl5)], 15); row(['$P_{\\ce{PCl3}}$', two(g.pcl3), two(h.pcl3)], 24); row(['$P_{\\ce{Cl2}}$', two(g.cl2), two(h.cl2)], 33); row(['$P_{\\ce{Ar}}$', two(g.ar || 0), two(h.ar || 0)], 42);
      column(ctx, F, 95, 48, [['Pressures in atm', 50, INKS.text, 2.1], [late ? 'The moment the argon is in' : `$K_P = ${PCL.KP.toFixed(2)}$`, 58, late ? INKS.text : INKS.amber, 2.2]]);
    } else {
      row(['Total, atm', s.fixed.total.toFixed(2), s.piston.total.toFixed(2)], 19); row(['Volume, L', '1.00', s.piston.V.toFixed(2)], 31);
      column(ctx, F, 95, 48, [[PCL_EQ, 46, INKS.text, 2.1], ['523 K in both', 56, INKS.text, 2.1]]);
    }
  }
});

/* ------------------------------------------------------------------ solid under a piston */

export const kpsolidFixture = (id, at, title = 'Solid under a piston') => instrumentFixture('kpsolid', id, at, { title, cells: { V: ['Volume, L', VOLUMES.map(String)] } });
const CYL = { x: 10, y: 14, w: 28, h: 38 };
defineInstrument(registerFixture, 'kpsolid', {
  rows: () => [{ dial: 'V', label: '$V$, L', lead: 11, labels: VOLUMES.map(String), x0: 44, x1: 117, y: 2, h: 6.6 }],
  glass(f) {
    const r = overSolid(VOLUMES[dialAt(f, 'V') - 1]);
    return [{ key: 'cyl', shape: 'jar', ...CYL, piston: 0.24 + 0.115 * r.V, sig: `v${r.V}`, tempC: 25, fit: 0.62, contents: [{ f: 'NH4HS', phase: 's', n: Math.round(r.solid * 320) }, { f: 'NH3', phase: 'g', n: Math.round(r.each * 320) }, { f: 'H2S', phase: 'g', n: Math.round(r.each * 320) }] }];
  },
  draw(ctx, F, f, b) {
    const r = overSolid(VOLUMES[dialAt(f, 'V') - 1]);
    keyOf(ctx, F, b, NHS_KEY, 11, 57.4, 26);
    column(ctx, F, 82, 70, [[NHS_EQ, 17, INKS.text, 2.5], [`Put in: ${NHS.n0.toFixed(4)} mol of solid, ${NHS.T} K`, 27, INKS.text, 2.3], [`Total pressure: ${r.total.toFixed(3)} atm`, 39, INKS.amber, 2.7], [r.solid > 1e-6 ? `Solid left: ${r.solid.toFixed(4)} mol` : 'Solid left: none', 50, INKS.amber, 2.7]]);
  }
});

/* ------------------------------------------------------------------ two reactions and a third */

export const kpsumFixture = (id, at, title = 'Shift reactor') => instrumentFixture('kpsum', id, at, { title });
defineInstrument(registerFixture, 'kpsum', {
  glass: () => [{ key: 'reactor', shape: 'round', x: 5, y: 10, w: 32, h: 36, sealed: true, tempC: 727, contents: [{ f: 'CO', phase: 'g', n: 5 }, { f: 'H2O', phase: 'g', n: 5 }, { f: 'CO2', phase: 'g', n: 6 }, { f: 'H2', phase: 'g', n: 6 }] }],
  draw(ctx, F, f, b) {
    keyOf(ctx, F, b, [['CO', '$\\ce{CO}$'], ['H2O', '$\\ce{H2O}$'], ['CO2', '$\\ce{CO2}$'], ['H2', '$\\ce{H2}$']], 3, 51.6, 38);
    say(ctx, `${SHIFT.T} K, settled`, F.x(21), F.y(58), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700 });
    column(ctx, F, 80, 76, [
      ['$\\ce{2 H2O(g) <=> 2 H2(g) + O2(g)}$', 9, INKS.text, 2.4], [`$K = ${sciTex(SHIFT.water, 2)}$`, 17, INKS.amber, 2.5],
      ['$\\ce{2 CO2(g) <=> 2 CO(g) + O2(g)}$', 28, INKS.text, 2.4], [`$K = ${sciTex(SHIFT.dioxide, 2)}$`, 36, INKS.amber, 2.5],
      ['$\\ce{CO(g) + H2O(g) <=> CO2(g) + H2(g)}$', 48, INKS.text, 2.4], ['$K = \\,?$', 57, INKS.amber, 2.6]
    ]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'pans:kpflask': T('Sealed flask', f => (f.props?.mode === 'solid' ? 'A solid sealed in a flask, with the gases that came off it.' : 'A sealed flask of gas at equilibrium, with its pressures beside it.')),
  'pans:kpwalls': T('Fixed walls and a piston', f => (f.props?.mode === 'argon' ? 'Tap a time to read every partial pressure in both vessels.' : 'Tap a time to see both vessels then.')),
  'pans:kpsolid': T('Solid under a piston', 'Tap a volume to move the piston, then read the pressure.'),
  'pans:kpsum': T('Shift reactor', 'Two reactions with a known $K$, and the one running in the reactor.')
});
