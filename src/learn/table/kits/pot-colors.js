/**
 * kits/pot-colors.js — the instruments of Kettle's q13-colors (Colors of Ions), on the pot kit (`instrument.js`).
 *
 *   FLAME WIRE (`pcflame`)      a salt on a wire in a burner's flame: 'seven' (seven salts and one with no label) or 'line' (lithium's light and its figures)
 *   SALT TUBES (`pctubes`)      four labeled solutions in a rack, and four with no label
 *   SUBLEVEL RACK (`pcdcount`)  six ions in water, with the number of 3d electrons each one has
 *   MIXING BEAKER (`pcgrid`)    one metal ion and one negative ion, both 0.10 M
 *   CONDUCTIVITY RUN (`pcrun`)  barium hydroxide run into copper(II) sulfate under a meter
 *   GROUP 2 GRAPH (`pctrend`)   how much of each sulfate and hydroxide dissolves, and the ions drawn to one scale
 *   NO LABEL (`pcbottle`)       five tests on one solution
 *
 * Every figure is `engine/reactdata-colors.js`'s.
 */

import { registerFixture } from './pot-registry.js';
import { INKS, dialAt, paintGraph } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, keyOf, standAt, inkOfSpecies } from './instrument.js';
import { rigWith, flatBurette, flatProbe } from './instrument-rigs.js';
import { GLASS, WHITE, TUBE, ce, line, tube, rackOf } from './desc-parts.js';
import { rigs, burnerRig, rackRig } from './lab-rigs.js';
import { flatBurner } from './flame3d.js';
import { FLAMES, flameOf, MYSTERY, KNOWN, UNKNOWN, D_IONS, METALS5, ANIONS4, solidOf, RUN, runAt, GROUP2, ANION_PM, TESTS, BOTTLE, H_PLANCK, C_LIGHT } from '../../engine/reactdata-colors.js';
import { sciTex } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

/* ------------------------------------------------------------------ flames */

const SALTS = [...FLAMES.map(f => f.id), '?'];
const BURN = { x: 25, y: 47 };
export const pcflameFixture = (id, at, mode, title = 'Flame wire') => instrumentFixture('pcflame', id, at, { title, mode, cells: mode === 'seven' ? { salt: ['Salt on the wire', SALTS.map(s => (s === '?' ? '?' : `${s} salt`))] } : {} });
const saltNow = f => (f.props.mode === 'seven' ? SALTS[dialAt(f, 'salt') - 1] : 'Li');
const inkNow = f => flameOf(saltNow(f) === '?' ? MYSTERY : saltNow(f)).ink;
defineInstrument(registerFixture, 'pcflame', {
  rows: f => (f.props.mode === 'seven' ? [{ dial: 'salt', label: 'Salt', lead: 11, labels: SALTS, x0: 8, x1: 117, y: 2, h: 6.6 }] : []),
  rig: burnerRig(f => ({ x: BURN.x, y: BURN.y, color: inkNow(f), k: 1.25 })),
  live: () => true,
  draw(ctx, F, f, b) {
    if (!b.bodies) flatBurner(ctx, F, { x: BURN.x, y0: 13, y1: 57, color: inkNow(f), clock: b.clock || 0 });
    const s = saltNow(f);
    if (f.props.mode === 'seven') {
      line(ctx, F, s === '?' ? 'Salt with no label' : `A salt of ${NAMES[s]}`, 82, 25, 3.2, INKS.text, 68);
      line(ctx, F, s === '?' ? 'Yellow-green' : flameOf(s).seen, 82, 38, 3.8, INKS.amber, 68);
      line(ctx, F, 'Each salt was made clean and dry before its turn', 82, 53, 2, INKS.dust, 70);
      return;
    }
    // Two levels of the atom and the light between them: notation, flat at both.
    const x0 = 60, x1 = 76; ctx.strokeStyle = INKS.axis; ctx.lineWidth = Math.max(2, F.len(0.4)); for (const y of [14, 48]) { ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(y)); ctx.lineTo(F.x(x1), F.y(y)); ctx.stroke(); }
    ctx.strokeStyle = inkNow(f); ctx.lineWidth = Math.max(2, F.len(0.5)); ctx.beginPath(); ctx.moveTo(F.x(68), F.y(15)); ctx.lineTo(F.x(68), F.y(46)); ctx.moveTo(F.x(66.4), F.y(42.6)); ctx.lineTo(F.x(68), F.y(46.6)); ctx.lineTo(F.x(69.6), F.y(42.6)); ctx.stroke(); ctx.lineWidth = 1;
    line(ctx, F, '$2p$', 56, 14, 2.5); line(ctx, F, '$2s$', 56, 48, 2.5); line(ctx, F, 'Lithium', 68, 56, 2.4, INKS.dust, 24);
    column(ctx, F, 99, 38, [['Light given out', 13, INKS.text, 2.3], [`$\\lambda = ${flameOf('Li').nm}$ nm`, 22, INKS.amber, 3], [`$h = ${sciTex(H_PLANCK, 4)}$ J s`, 37, INKS.text, 2.1], [`$c = ${sciTex(C_LIGHT, 4)}$ m/s`, 46, INKS.text, 2.1]]);
  }
});
const NAMES = { Li: 'lithium', Na: 'sodium', K: 'potassium', Ca: 'calcium', Sr: 'strontium', Ba: 'barium', Cu: 'copper' };

/* ------------------------------------------------------------------ tubes in a rack */

export const KNOWN_X = i => 4 + i * 15.5;
export const UNKNOWN_X = i => 76 + i * 15.5;
export const pctubesFixture = (id, at, title = 'Salt tubes') => instrumentFixture('pctubes', id, at, { title, w: 138, h: 54 });
const TUBES = { known: KNOWN.map((t, i) => tube(t.f, KNOWN_X(i), t.tint, t.ions)), unknown: UNKNOWN.map((t, i) => tube(t.id, UNKNOWN_X(i), t.tint, t.ions)) };
defineInstrument(registerFixture, 'pctubes', {
  glass: () => [...TUBES.known, ...TUBES.unknown],
  rig: rigs(rackRig(() => rackOf(TUBES.known)), rackRig(() => rackOf(TUBES.unknown))),
  draw(ctx, F) {
    line(ctx, F, 'Labeled', 32.5, 5, 2.4, INKS.dust, 40); line(ctx, F, 'No label', 104.5, 5, 2.4, INKS.dust, 40);
    KNOWN.forEach((t, i) => line(ctx, F, ce(t.f), KNOWN_X(i) + TUBE.w / 2, 48.6, 2.1, INKS.text, 15)); UNKNOWN.forEach((t, i) => line(ctx, F, t.id, UNKNOWN_X(i) + TUBE.w / 2, 48.6, 2.8, INKS.amber, 12));
  }
});

const D_X = i => 9.5 + i * 18.1;
const D_TUBES = D_IONS.map((t, i) => tube(t.ion, D_X(i), t.tint, [[t.ion, 4]]));
export const pcdcountFixture = (id, at, title = 'Sublevel rack') => instrumentFixture('pcdcount', id, at, { title });
defineInstrument(registerFixture, 'pcdcount', {
  glass: () => D_TUBES,
  rig: rackRig(() => rackOf(D_TUBES, 3)),
  draw(ctx, F) {
    D_IONS.forEach((t, i) => { const x = D_X(i) + TUBE.w / 2; line(ctx, F, `$${t.tex}$`, x, 47.6, 2.7, INKS.text, 17); line(ctx, F, String(t.d), x, 54, 3.4, INKS.amber, 12); });
    line(ctx, F, 'Electrons in the $3d$ sublevel, above. Atomic numbers: V 23, Mn 25, Fe 26, Cu 29', 60, 60.6, 2.1, INKS.dust, 114);
  }
});

/* ------------------------------------------------------------------ one metal ion, one negative ion */

export const pcgridFixture = (id, at, title = 'Mixing beaker') => instrumentFixture('pcgrid', id, at, { title, cells: { metal: ['Metal ion', METALS5.map(m => m.ion), 2], with: ['Mixed with', ANIONS4.map(a => a.ion)] } });
const pairNow = f => ({ m: METALS5[dialAt(f, 'metal') - 1], a: ANIONS4[dialAt(f, 'with') - 1] });
defineInstrument(registerFixture, 'pcgrid', {
  rows: () => [{ dial: 'metal', label: 'Metal ion', lead: 20, labels: METALS5.map(m => `$${m.tex}$`), x0: 46, x1: 117, y: 3, h: 7.4 }, { dial: 'with', label: 'Mixed with', lead: 20, labels: ANIONS4.map(a => `$${a.tex}$`), x0: 46, x1: 117, y: 13, h: 7.4 }],
  glass(f) {
    const { m, a } = pairNow(f), s = solidOf(m.id, a.id);
    const before = [{ f: m.ion, phase: 'aq', n: 4 }, { f: a.ion, phase: 'aq', n: a.id === 'SO4' || a.id === 'NO3' || m.id === 'Ag' ? 4 : 6 }];
    return [{ key: 'b', shape: 'beaker', ...GLASS, y: 8, fit: 0.72, water: 4, sig: `${m.id}${a.id}`, before, play: Boolean(s), contents: s ? [{ f: s, phase: 's', n: s === 'Ag2O' || s === 'Ag2SO4' ? 2 : 4 }] : before, liquid: { level: 0.72, cloudy: Boolean(s), tint: s ? (s === 'Ag2O' ? '#8a6f58' : WHITE) : undefined } }];
  },
  draw(ctx, F, f, b) {
    const { m, a } = pairNow(f), s = solidOf(m.id, a.id);
    keyOf(ctx, F, b, [[m.ion, `$${m.tex}$`], [a.ion, `$${a.tex}$`]], 9, 49.6, 32); line(ctx, F, 'Each ion at 0.10 M', 24, 58, 2.1, INKS.dust, 44);
    column(ctx, F, 82, 70, [[`$${m.tex}$ with $${a.tex}$`, 31, INKS.text, 3], [s ? ce(s) : 'Everything stays dissolved', 42, INKS.amber, s ? 3.6 : 2.8], [s ? (s === 'Ag2O' ? 'A brown solid' : 'A white solid') : 'The beaker stays clear', 53, INKS.text, 2.5]]);
  }
});

/* ------------------------------------------------------------------ the conductivity run */

const STOPS = RUN.stops.map(String), RG = { x: 6, y: 27, w: 30, h: 26 };
export const pcrunFixture = (id, at, title = 'Conductivity run') => instrumentFixture('pcrun', id, at, { title, cells: { v: ['Volume added', STOPS] } });
const vNow = f => RUN.stops[dialAt(f, 'v') - 1];
defineInstrument(registerFixture, 'pcrun', {
  rows: () => [{ dial: 'v', label: '$\\ce{Ba(OH)2}$ added, mL', lead: 34, labels: STOPS, x0: 42, x1: 117, y: 2, h: 7 }],
  glass(f) {
    const v = vNow(f), i = dialAt(f, 'v') - 1, left = 6 - i * 2;
    return [{ key: 'b', shape: 'beaker', ...RG, tall: 24, fit: 0.66, water: 4, sig: `run${v}`, contents: [{ f: 'BaSO4', phase: 's', n: i * 2 }, { f: 'Cu(OH)2', phase: 's', n: i * 2 }, { f: 'Cu 2+', phase: 'aq', n: left }, { f: 'SO4 2-', phase: 'aq', n: left }], liquid: { level: 0.6 + i * 0.05, tint: ['#1560b4', '#5c97c4', '#8db4cc'][i], deep: i < 2 } }];
  },
  rig: rigWith(f => ({ burettes: [{ x: RG.x + 10, y: standAt(RG), h: 30, lift: 24, level: 0.9 - (dialAt(f, 'v') - 1) * 0.2, tint: '#b9c7c6' }], probe: { x: RG.x + 23, y: standAt(RG) - 2, h: 24 } })),
  draw(ctx, F, f, b) {
    if (!b.bodies) { flatBurette(ctx, F, { x: RG.x + 10, y0: 2, y1: 26, level: 0.9 - (dialAt(f, 'v') - 1) * 0.2, tint: '#b9c7c6' }); flatProbe(ctx, F, { x: RG.x + 23, y0: 20, y1: 44 }); }
    keyOf(ctx, F, b, [['Cu 2+', '$\\ce{Cu^2+}$'], ['SO4 2-', '$\\ce{SO4^2-}$']], 6, 57.6, 30);
    const r = runAt(vNow(f));
    column(ctx, F, 80, 74, [['Meter reading', 17, INKS.dust, 2.2], [`${Math.round(r.reading * 100)}`, 25, INKS.amber, 4.4], ['$\\ce{Cu^2+ + SO4^2- + Ba^2+ + 2 OH-}$', 37, INKS.text, 2.3], ['$\\ce{-> Cu(OH)2(s) + BaSO4(s)}$', 43.6, INKS.text, 2.3], [`In the beaker: ${RUN.vCu.toFixed(1)} mL of ${RUN.cCu.toFixed(4)} M $\\ce{CuSO4}$`, 53, INKS.text, 2.1], [`In the burette: ${RUN.cBa.toFixed(3)} M $\\ce{Ba(OH)2}$`, 60, INKS.text, 2.1]]);
  }
});

/* ------------------------------------------------------------------ group 2 */

const L10 = Math.log10;
export const pctrendFixture = (id, at, title = 'Group 2 graph') => instrumentFixture('pctrend', id, at, { title });
const disc = (ctx, F, x, y, pm, ink, label) => { const r = pm / 46; ctx.fillStyle = ink; ctx.globalAlpha = 0.82; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), F.len(r), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; line(ctx, F, label, x, y + 8.2, 2.1, INKS.text, 14); };
defineInstrument(registerFixture, 'pctrend', {
  draw(ctx, F) {
    const tens = [-5, -4, -3, -2, -1, 0].map(e => [e, e ? `$10^{${e}}$` : '1']), pts = k => GROUP2.map((m, i) => [i + 1, L10(m[k])]);
    paintGraph(ctx, F, {
      x: 15, y: 8, w: 56, h: 41, xr: [0.5, 4.5], yr: [-5.4, 1], xTicks: GROUP2.map((m, i) => [i + 1, `$\\ce{${m.id}^2+}$`]), yTicks: tens, yLabel: 'Dissolved, mol/L (log scale)', yLabelX: 15, yLabelY: 4,
      curves: [{ pts: pts('so4'), color: INKS.amber }, { pts: pts('oh'), color: INKS.blue }],
      points: [...pts('so4').map(([x, y]) => ({ x, y, color: INKS.amber, r: 1 })), ...pts('oh').map(([x, y]) => ({ x, y, color: INKS.blue, r: 1 }))]
    });
    line(ctx, F, 'Sulfates', 46, 59, 2.4, INKS.amber, 20); line(ctx, F, 'Hydroxides', 63, 59, 2.4, INKS.blue, 20);
    line(ctx, F, 'Ions to one scale', 97, 4, 2.2, INKS.dust, 42);
    GROUP2.forEach((m, i) => disc(ctx, F, 82 + i * 10.4, 14, m.pm, inkOfSpecies(`${m.id} 2+`), `$\\ce{${m.id}^2+}$`));
    disc(ctx, F, 82, 39, ANION_PM['OH-'], '#b8705a', '$\\ce{OH-}$'); disc(ctx, F, 96, 39, ANION_PM['SO4 2-'], '#c9b04a', '$\\ce{SO4^2-}$'); disc(ctx, F, 111, 39, ANION_PM['CrO4 2-'], '#d8b13a', '$\\ce{CrO4^2-}$');
  }
});

/* ------------------------------------------------------------------ no label */

const TEST_NAMES = TESTS.map(t => t.name);
export const pcbottleFixture = (id, at, title = 'Solution with no label') => instrumentFixture('pcbottle', id, at, { title, cells: { test: ['Test', TEST_NAMES] } });
const testNow = f => TESTS[dialAt(f, 'test') - 1];
defineInstrument(registerFixture, 'pcbottle', {
  rows: () => [{ dial: 'test', labels: TEST_NAMES, x0: 42, x1: 117, y: 2, h: 7 }],
  glass(f) {
    const t = testNow(f); if (t.id === 'flame') return [];
    return [{ key: 'b', shape: 'beaker', ...GLASS, y: 14, fit: 0.72, water: 7, sig: t.id, contents: t.solid ? [{ f: t.solid, phase: 's', n: 5 }] : [], liquid: { level: 0.7, cloudy: Boolean(t.solid), tint: t.solid ? WHITE : undefined } }];
  },
  rig: rigs(burnerRig(f => (testNow(f).id === 'flame' ? { x: 24, y: 47, color: flameOf(BOTTLE.cat).ink, k: 1.15, hose: false } : null))),
  live: () => true,
  draw(ctx, F, f, b) {
    const t = testNow(f);
    if (t.id === 'flame' && !b.bodies) flatBurner(ctx, F, { x: 24, y0: 14, y1: 56, color: flameOf(BOTTLE.cat).ink, clock: b.clock || 0 });
    column(ctx, F, 82, 70, [[t.add ? `A little $${t.add}$ goes in` : t.id === 'flame' ? 'A drop on the wire' : 'Fresh from the bottle', 25, INKS.text, 2.8], [t.seen, 38, INKS.amber, 3.6], ['A fresh sample for every test', 54, INKS.dust, 2.1]]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'pot:pcflame': T('Flame wire', f => (f.props?.mode === 'seven' ? 'Tap a salt to hold it in the flame. The last one has no label.' : 'Lithium in the flame, with the wavelength of its light.')),
  'pot:pctubes': T('Salt tubes', 'Four solutions with their formulas, and four without.'),
  'pot:pcdcount': T('Sublevel rack', 'Six ions in water. Under each is its number of 3d electrons.'),
  'pot:pcgrid': T('Mixing beaker', 'Tap one metal ion and one negative ion to mix them.'),
  'pot:pcrun': T('Conductivity run', 'Tap a volume to add that much from the burette, then read the meter.'),
  'pot:pctrend': T('Group 2 graph', 'How much of each solid dissolves. The ions on the right are drawn to one scale.'),
  'pot:pcbottle': T('Solution with no label', 'Tap a test to run it on a fresh sample.')
});
