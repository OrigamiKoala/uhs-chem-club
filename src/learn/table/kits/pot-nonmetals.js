/**
 * kits/pot-nonmetals.js — the instruments of Kettle's q16-nonmetals (Reactions of Nonmetals), on the pot kit (`instrument.js`).
 *
 *   OXIDE RACK (`pnoxide`)      five oxides in water with indicator, and what else dissolves each
 *   HALOGEN BEAKER (`pnhalogen`)  chlorine or iodine added to a halide
 *   CHLORINE IN BASE (`pnbleach`) the two products, cold and hot
 *   HALIDE IN WATER (`pnhalide`)  phosphorus and sulfur chlorides
 *   COPPER IN ACID (`pnnitric`)   hydrochloric, concentrated and dilute nitric acid
 *   SULFURIC ACID (`pnsulfuric`)  the concentrated acid on two sodium halides
 *   BLEACH SHELF (`pnstore`)      bleach with an acid and with ammonia
 *   RED POWDER (`pnpowder`)       four tests on one element
 *
 * Every figure is `engine/reactdata-nonmetals.js`'s.
 */

import { registerFixture } from './pot-registry.js';
import { INKS, dialAt } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, keyOf } from './instrument.js';
import { GLASS, TUBE, ce, line, tube, rackOf } from './desc-parts.js';
import { rigs, rackRig, bottleRig, basinRig } from './lab-rigs.js';
import { OXIDES, HALIDES, N_CU, N_NO2, POWDER, MOLAR, displaces } from '../../engine/reactdata-nonmetals.js';
import { addTourText } from '../tour.js';

/** What each colored gas looks like in a flask, and how dense it is drawn. */
const GAS = { Cl2: { tint: '#b9c43a', k: 0.62 }, Br2: { tint: '#9a3c12', k: 0.74 }, NO2: { tint: '#a8481a', k: 0.76 }, fume: { tint: '#e4e6e4', k: 0.2 }, smoke: { tint: '#eef0f0', k: 0.62 } };
const FLASK = { shape: 'flask', x: 7, y: 13, w: 34, h: 35, fit: 0.72 };

/* ------------------------------------------------------------------ oxides */

const OX = i => 9 + i * 22.4;
const OX_TUBES = OXIDES.map((o, i) => tube(o.id, OX(i), o.tint, []));
export const pnoxideFixture = (id, at, title = 'Oxide rack') => instrumentFixture('pnoxide', id, at, { title });
defineInstrument(registerFixture, 'pnoxide', {
  glass: () => OX_TUBES,
  rig: rackRig(() => rackOf(OX_TUBES, 4)),
  draw(ctx, F) {
    OXIDES.forEach((o, i) => { const x = OX(i) + TUBE.w / 2; line(ctx, F, ce(o.f), x, 47.2, 2.8, INKS.text, 21); line(ctx, F, o.seen, x, 52, 2.2, INKS.amber, 21.6); line(ctx, F, { acid: 'Acid dissolves it', base: 'Base dissolves it', both: 'Either dissolves it' }[o.eats], x, 56.2, 2, INKS.text, 21.6); });
    line(ctx, F, 'Each oxide in water with universal indicator', 60, 61.2, 2.1, INKS.dust, 114);
  }
});

/* ------------------------------------------------------------------ halogens */

const ADDS = ['Cl', 'I'], HOLDS = ['Cl', 'Br', 'I'], IN_WATER = { Cl: '#c9cf8a', Br: '#c8641a', I: '#7a3d17' }, NAMES = { Cl: 'Chlorine', Br: 'Bromine', I: 'Iodine' };
export const pnhalogenFixture = (id, at, title = 'Halogen beaker') => instrumentFixture('pnhalogen', id, at, { title, cells: { add: ['Halogen added', ADDS.map(a => NAMES[a])], ion: ['Halide ion', ['chloride', 'bromide', 'iodide']] } });
const halo = f => { const a = ADDS[dialAt(f, 'add') - 1], h = HOLDS[dialAt(f, 'ion') - 1]; return { a, h, goes: displaces(a, h) }; };
defineInstrument(registerFixture, 'pnhalogen', {
  rows: () => [{ dial: 'add', label: 'Halogen added', lead: 24, labels: ADDS.map(a => `$\\ce{${a}2}$`), x0: 50, x1: 117, y: 3, h: 7.4 }, { dial: 'ion', label: 'Halide ion', lead: 24, labels: HOLDS.map(h => `$\\ce{${h}-}$`), x0: 50, x1: 117, y: 13, h: 7.4 }],
  glass(f) {
    const { a, h, goes } = halo(f);
    return [{ key: 'b', shape: 'beaker', ...GLASS, y: 8, fit: 0.72, water: 3, sig: a + h, contents: goes ? [{ f: `${h}2`, phase: 'aq', n: 3 }, { f: `${a}-`, phase: 'aq', n: 6 }] : [{ f: `${a}2`, phase: 'aq', n: 3 }, { f: `${h}-`, phase: 'aq', n: 6 }], liquid: { level: 0.72, tint: IN_WATER[goes ? h : a], deep: true } }];
  },
  draw(ctx, F, f, b) {
    const { a, h, goes } = halo(f);
    keyOf(ctx, F, b, goes ? [[`${h}2`, `$\\ce{${h}2}$`], [`${a}-`, `$\\ce{${a}-}$`]] : [[`${a}2`, `$\\ce{${a}2}$`], [`${h}-`, `$\\ce{${h}-}$`]], 9, 50, 32);
    column(ctx, F, 82, 72, [[goes ? `$\\ce{${a}2 + 2 ${h}- -> ${h}2 + 2 ${a}-}$` : 'No reaction', 33, INKS.amber, 3.2], [goes ? `${NAMES[h]} colors the water` : `${NAMES[a]} is still ${NAMES[a].toLowerCase()}`, 45, INKS.text, 2.6], ['Bromine itself has not been tried', 57, INKS.dust, 2.1]]);
  }
});

/* ------------------------------------------------------------------ chlorine in base */

const BASE = ['Cold base', 'Hot base'];
export const pnbleachFixture = (id, at, title = 'Chlorine in base') => instrumentFixture('pnbleach', id, at, { title, cells: { temp: ['Base', BASE] } });
defineInstrument(registerFixture, 'pnbleach', {
  rows: () => [{ dial: 'temp', labels: BASE, x0: 46, x1: 117, y: 2, h: 7 }],
  glass(f) { const hot = dialAt(f, 'temp') === 2; return [{ key: 'f', ...FLASK, y: 14, water: 3, sig: `t${hot}`, tempC: hot ? 80 : 15, contents: [{ f: 'Cl2', phase: 'g', n: 4 }, { f: 'OH-', phase: 'aq', n: 5 }], haze: GAS.Cl2, liquid: { level: 0.42 } }]; },
  draw(ctx, F, f, b) {
    const hot = dialAt(f, 'temp') === 2, up = hot ? 5 : 1, ion = hot ? 'ClO3-' : 'ClO-';
    keyOf(ctx, F, b, [['Cl2', '$\\ce{Cl2}$'], ['OH-', '$\\ce{OH-}$']], 9, 56, 32);
    column(ctx, F, 82, 72, [[`Products: $\\ce{Cl-}$ and $\\ce{${ion}}$`, 20, INKS.amber, 3.2], ['Chlorine starts at oxidation number $0$', 32, INKS.text, 2.4], [`In $\\ce{Cl-}$ it is $-1$; in $\\ce{${ion}}$ it is $+${up}$`, 39.5, INKS.text, 2.4], [hot ? '$\\ce{Cl-}$ for each $\\ce{ClO3-}$: ?' : '$\\ce{Cl2 + 2 OH- -> Cl- + ClO- + H2O}$', 52, hot ? INKS.amber : INKS.text, hot ? 3 : 2.6]]);
  }
});

/* ------------------------------------------------------------------ halides in water */

const TRIED = HALIDES.slice(0, 2);
export const pnhalideFixture = (id, at, title = 'Halide in water') => instrumentFixture('pnhalide', id, at, { title, cells: { salt: ['Halide', TRIED.map(h => h.id)] } });
defineInstrument(registerFixture, 'pnhalide', {
  rows: () => [{ dial: 'salt', labels: TRIED.map(h => ce(h.id)), x0: 46, x1: 117, y: 2, h: 7 }],
  glass(f) { const h = TRIED[dialAt(f, 'salt') - 1]; return [{ key: 'f', ...FLASK, y: 14, water: 3, sig: h.id, contents: [{ f: h.acid, phase: 'aq', n: 2 }, { f: 'HCl', phase: 'g', n: h.hcl * 2 > 4 ? 4 : h.hcl * 2 }], haze: GAS.fume, liquid: { level: 0.44 } }]; },
  draw(ctx, F, f, b) {
    const h = TRIED[dialAt(f, 'salt') - 1], el = h.id === 'SOCl2' ? 'S' : 'P', name = el === 'S' ? 'Sulfur' : 'Phosphorus';
    keyOf(ctx, F, b, [[h.acid, ce(h.acid)], ['HCl', '$\\ce{HCl}$']], 7, 56, 36);
    column(ctx, F, 82, 72, [[`$\\ce{${h.id} + ${h.id === 'SOCl2' ? '2' : '3'} H2O -> ${h.acid} + ${h.hcl} HCl}$`, 20, INKS.amber, 2.9], [`${name} in $\\ce{${h.id}}$: $+${h.ox}$`, 33, INKS.text, 2.6], [`${name} in $\\ce{${h.acid}}$: $+${h.ox}$`, 41, INKS.text, 2.6], ['$\\ce{PCl5 + H2O -> ? + HCl}$', 54, INKS.text, 2.8]]);
  }
});

/* ------------------------------------------------------------------ copper in acid */

const ACIDS = ['Hydrochloric', 'Concentrated nitric', 'Dilute nitric'];
export const pnnitricFixture = (id, at, title = 'Copper in acid') => instrumentFixture('pnnitric', id, at, { title, cells: { acid: ['Acid', ACIDS] } });
defineInstrument(registerFixture, 'pnnitric', {
  rows: () => [{ dial: 'acid', labels: ACIDS, x0: 44, x1: 117, y: 2, h: 7 }],
  glass(f) {
    const i = dialAt(f, 'acid') - 1;
    return [{ key: 'f', ...FLASK, y: 14, water: 3, sig: `a${i}`, contents: [[{ f: 'Cu', phase: 's', n: 7 }, { f: 'H3O+', phase: 'aq', n: 3 }, { f: 'Cl-', phase: 'aq', n: 3 }], [{ f: 'Cu 2+', phase: 'aq', n: 3 }, { f: 'NO2', phase: 'g', n: 6 }], [{ f: 'Cu 2+', phase: 'aq', n: 3 }, { f: 'NO', phase: 'g', n: 3 }]][i], haze: i === 1 ? GAS.NO2 : null, liquid: i ? { level: 0.44, tint: i === 1 ? '#2f8f86' : '#1560b4', deep: true } : { level: 0.44 } }];
  },
  draw(ctx, F, f) {
    const i = dialAt(f, 'acid') - 1;
    line(ctx, F, ['No reaction', 'Brown gas', 'Gas with no color'][i], 24, 56, 2.6, INKS.amber, 42);
    column(ctx, F, 82, 72, [[`${N_CU.toFixed(4)} mol of copper`, 20, INKS.text, 2.8], [['Copper stays as it is', '$\\ce{Cu -> Cu^2+}$, $\\ce{NO3- -> NO2}$', '$\\ce{Cu -> Cu^2+}$, $\\ce{NO3- -> NO}$'][i], 31, INKS.text, 2.8], [['Gas collected', '$\\ce{NO2}$ collected', '$\\ce{NO}$ collected'][i], 43, INKS.dust, 2.3], [['None', `${N_NO2.toFixed(4)} mol`, '?'][i], 51, INKS.amber, 4]]);
  }
});

/* ------------------------------------------------------------------ concentrated sulfuric acid */

const SALTS = ['NaCl', 'NaBr'];
export const pnsulfuricFixture = (id, at, title = 'Sulfuric acid on a salt') => instrumentFixture('pnsulfuric', id, at, { title, cells: { salt: ['Salt', SALTS] } });
defineInstrument(registerFixture, 'pnsulfuric', {
  rows: () => [{ dial: 'salt', labels: SALTS.map(ce), x0: 46, x1: 117, y: 2, h: 7 }],
  glass(f) { const br = dialAt(f, 'salt') === 2; return [{ key: 'f', ...FLASK, y: 14, water: 0, sig: `s${br}`, contents: br ? [{ f: 'NaBr', phase: 's', n: 3 }, { f: 'Br2', phase: 'g', n: 3 }, { f: 'SO2', phase: 'g', n: 3 }] : [{ f: 'NaCl', phase: 's', n: 3 }, { f: 'HCl', phase: 'g', n: 6 }], haze: br ? GAS.Br2 : GAS.fume, liquid: { level: 0.3, tint: br ? '#8c4a1e' : '#c9c6ae', deep: br } }]; },
  draw(ctx, F, f, b) {
    const br = dialAt(f, 'salt') === 2;
    keyOf(ctx, F, b, br ? [['Br2', '$\\ce{Br2}$'], ['SO2', '$\\ce{SO2}$']] : [['HCl', '$\\ce{HCl}$']], 9, 56, 32);
    column(ctx, F, 82, 72, [[br ? 'Brown gas: $\\ce{Br2}$ and $\\ce{SO2}$' : 'Colorless fumes: $\\ce{HCl}$', 20, INKS.amber, 3], [br ? '$\\ce{2 HBr + H2SO4 -> Br2 + SO2 + 2 H2O}$' : '$\\ce{NaCl + H2SO4 -> NaHSO4 + HCl}$', 31, INKS.text, 2.5], ['Oxidation number of sulfur', 42, INKS.dust, 2.2], [br ? '$+6$ in $\\ce{H2SO4}$, $+4$ in $\\ce{SO2}$' : 'Stays at $+6$', 49, INKS.text, 2.7], ['Sulfur can go as low as $-2$', 58, INKS.dust, 2.1]]);
  }
});

/* ------------------------------------------------------------------ beside bleach */

const BESIDE = ['An acid', 'Ammonia'];
export const pnstoreFixture = (id, at, title = 'Bleach shelf') => instrumentFixture('pnstore', id, at, { title, cells: { with: ['Spilled into bleach', BESIDE] } });
defineInstrument(registerFixture, 'pnstore', {
  rows: () => [{ dial: 'with', label: 'Into bleach', lead: 20, labels: BESIDE, x0: 54, x1: 117, y: 2, h: 7 }],
  rig: bottleRig(() => [{ x: 9, y: 24, h: 21, r: 5.4, glass: 'white' }, { x: 21, y: 21, h: 15, of: '#d2d9d6', full: 0.7 }]),
  glass(f) { const nh = dialAt(f, 'with') === 2; return [{ key: 'b', shape: 'flask', x: 26, y: 20, w: 27, h: 30, tall: 24, fit: 0.8, water: 2, sig: `w${nh}`, contents: nh ? [{ f: 'NH2Cl', phase: 'g', n: 4 }] : [{ f: 'Cl2', phase: 'g', n: 4 }], haze: nh ? GAS.fume : GAS.Cl2, liquid: { level: 0.4, tint: '#c8cf9a' } }]; },
  draw(ctx, F, f, b) {
    const nh = dialAt(f, 'with') === 2;
    if (!b.bodies) for (const [x, y, h, w, c] of [[8.4, 45, 24, 9, '#d8d6cf'], [20, 45, 16, 6.6, '#a9b6b3']]) { ctx.fillStyle = c; ctx.globalAlpha = 0.8; ctx.fillRect(F.x(x - w / 2), F.y(y - h * 0.74), F.len(w), F.len(h * 0.74)); ctx.fillRect(F.x(x - w * 0.2), F.y(y - h), F.len(w * 0.4), F.len(h * 0.3)); ctx.globalAlpha = 1; }
    line(ctx, F, 'Bleach', 9, 53, 2.2, INKS.text, 16); keyOf(ctx, F, b, [nh ? ['NH2Cl', '$\\ce{NH2Cl}$'] : ['Cl2', '$\\ce{Cl2}$']], 30, 57, 20);
    column(ctx, F, 88, 60, [['Toxic gas', 20, INKS.amber, 3.4], [nh ? '$\\ce{NH3 + ClO- -> NH2Cl + OH-}$' : '$\\ce{ClO- + Cl- + 2 H+ -> Cl2 + H2O}$', 32, INKS.text, 2.5], ['Bleach is $\\ce{NaClO}$ and $\\ce{NaCl}$', 44, INKS.text, 2.4], ['in water, kept basic', 50, INKS.text, 2.4]]);
  }
});

/* ------------------------------------------------------------------ the red powder */

const LOOKS = ['Look', 'Burn it', 'Find the mass', 'Oxide in water'];
export const pnpowderFixture = (id, at, title = 'Red powder') => instrumentFixture('pnpowder', id, at, { title, cells: { test: ['Test', LOOKS] } });
const RED = '#5a120e', at4 = f => dialAt(f, 'test') - 1;
defineInstrument(registerFixture, 'pnpowder', {
  rows: () => [{ dial: 'test', labels: LOOKS, x0: 42, x1: 117, y: 2, h: 7 }],
  rig: rigs(bottleRig(f => (at4(f) === 0 ? [{ x: 17, y: 34, h: 24, r: 7.4, of: RED, powder: true, full: 0.55 }] : [])), basinRig(f => (at4(f) === 0 ? [] : at4(f) === 2 ? [{ x: 24, y: 36, r: 9, color: '#eceeee' }] : []))),
  glass(f) {
    const i = at4(f);
    if (i === 1) return [{ key: 'burn', ...FLASK, y: 14, water: 0, sig: 'burn', sealed: true, contents: [], haze: GAS.smoke, liquid: null }];
    if (i === 3) return [{ key: 'wet', shape: 'beaker', ...GLASS, y: 14, fit: 0.72, water: 5, sig: 'wet', contents: [], liquid: { level: 0.7, tint: '#c23526', deep: true } }];
    return [];
  },
  draw(ctx, F, f, b) {
    const i = at4(f);
    if (!b.bodies && i === 0) { ctx.fillStyle = RED; ctx.fillRect(F.x(15), F.y(33), F.len(18), F.len(17)); ctx.strokeStyle = INKS.axis; ctx.lineWidth = Math.max(1, F.len(0.5)); ctx.strokeRect(F.x(15), F.y(20), F.len(18), F.len(30)); ctx.fillStyle = '#8a8f92'; ctx.fillRect(F.x(19), F.y(15), F.len(10), F.len(5)); }
    if (!b.bodies && i === 2) { ctx.fillStyle = '#eceeee'; ctx.beginPath(); ctx.moveTo(F.x(15), F.y(40)); ctx.quadraticCurveTo(F.x(24), F.y(26), F.x(33), F.y(40)); ctx.fill(); ctx.strokeStyle = '#d8d5cc'; ctx.lineWidth = Math.max(2, F.len(0.7)); ctx.beginPath(); ctx.moveTo(F.x(13), F.y(38)); ctx.quadraticCurveTo(F.x(24), F.y(53), F.x(35), F.y(38)); ctx.stroke(); }
    const rows = [[['A dark red powder', 24, INKS.amber, 3.4], ['No metal shine, and it carries no current', 36, INKS.text, 2.5]], [['Burns to a thick white smoke', 24, INKS.amber, 3.2], ['The smoke settles as a white solid', 36, INKS.text, 2.5]], [[`${POWDER.g.toFixed(3)} g of powder`, 22, INKS.text, 3], [`${POWDER.oxide.toFixed(3)} g of white oxide`, 31, INKS.amber, 3]], [['Red with universal indicator', 24, INKS.amber, 3.2], ['The solution is strongly acidic', 36, INKS.text, 2.5]]][i];
    column(ctx, F, 82, 72, [...rows, [`$\\ce{P}$ ${MOLAR.P.toFixed(2)}, $\\ce{S}$ ${MOLAR.S.toFixed(2)}, $\\ce{O}$ ${MOLAR.O.toFixed(2)} g/mol`, 50, INKS.text, 2.3], [`$\\ce{Cu}$ ${MOLAR.Cu.toFixed(2)}, $\\ce{I}$ ${MOLAR.I.toFixed(1)} g/mol`, 57, INKS.text, 2.3]]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'pot:pnoxide': T('Oxide rack', 'Five oxides in water with indicator. Under each is what else dissolves it.'),
  'pot:pnhalogen': T('Halogen beaker', 'Tap a halogen and a halide ion to mix them in water.'),
  'pot:pnbleach': T('Chlorine in base', 'Tap cold or hot base to see what chlorine turns into.'),
  'pot:pnhalide': T('Halide in water', 'Tap a halide to add water to it.'),
  'pot:pnnitric': T('Copper in acid', 'Tap an acid to put copper in it.'),
  'pot:pnsulfuric': T('Sulfuric acid on a salt', 'Tap a salt to add concentrated sulfuric acid to it.'),
  'pot:pnstore': T('Bleach shelf', 'Tap what is spilled into the bleach to see the gas it makes.'),
  'pot:pnpowder': T('Red powder', 'Tap a test to run it on a little of the powder.')
});
