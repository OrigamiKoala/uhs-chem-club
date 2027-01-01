/**
 * kits/pot-metals.js — the instruments of Kettle's q15-metals (Reactions of Metals), on the pot kit (`instrument.js`).
 *
 *   WATER BASIN (`pmwater`)     an alkali metal on water, with its first ionization energy
 *   BURNED IN OXYGEN (`pmoxide`)  the mass of each alkali metal before and after it burns
 *   NITRIDE (`pmnitride`)       magnesium heated in nitrogen, then given water
 *   COLD AMMONIA (`pmammonia`)  three metals and one salt in liquid ammonia
 *   ACID AND BASE (`pmalum`)    zinc in acid and in base, and aluminum in base
 *   HYDROXIDE TEST (`pmdiag`)   magnesium and aluminum hydroxide in acid and in base
 *   CARBONATE HEATER (`pmcarb`) two carbonates with the temperature at which each breaks down
 *   ORE TABLE (`pmwin`)         the activity series, and how five of its metals are won
 *
 * Every figure is `engine/reactdata-metals.js`'s.
 */

import { registerFixture } from './pot-registry.js';
import { INKS, dialAt } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, keyOf, table } from './instrument.js';
import { GLASS, WHITE, TUBE, ce, line, tube, rackOf } from './desc-parts.js';
import { rigs, rackRig, troughRig, burnerRig, crucibleRig, basinRig } from './lab-rigs.js';
import { flatBurner } from './flame3d.js';
import { ALKALI, BURNED, M_O, M_MG, NITRIDE, ALUM, DIAG, density, CARBONATES, SERIES, WON, TO_WIN } from '../../engine/reactdata-metals.js';
import { addTourText } from '../tour.js';

/* ------------------------------------------------------------------ on water */

const names = ALKALI.map(a => a.name);
const METAL_INK = '#b9bcbe';
export const pmwaterFixture = (id, at, title = 'Water basin') => instrumentFixture('pmwater', id, at, { title, cells: { metal: ['Metal', names] } });
const alk = f => ALKALI[dialAt(f, 'metal') - 1];
defineInstrument(registerFixture, 'pmwater', {
  rows: () => [{ dial: 'metal', label: 'Metal', lead: 12, labels: names, x0: 46, x1: 117, y: 2, h: 7 }],
  rig: troughRig(f => ({ x: 29, y: 37, r: 19, speed: alk(f).speed, flame: alk(f).flame, melt: alk(f).id !== 'Li', color: METAL_INK })),
  live: () => true,
  draw(ctx, F, f, b) {
    const a = alk(f);
    if (!b.bodies) {
      const t = (b.clock || 0) * a.speed, x = 29 + Math.cos(t) * 11;
      ctx.fillStyle = '#5f86a0'; ctx.globalAlpha = 0.34; ctx.fillRect(F.x(10), F.y(36), F.len(38), F.len(14)); ctx.globalAlpha = 1; ctx.strokeStyle = INKS.axis; ctx.lineWidth = Math.max(1, F.len(0.4)); ctx.beginPath(); ctx.moveTo(F.x(10), F.y(30)); ctx.lineTo(F.x(10), F.y(50)); ctx.lineTo(F.x(48), F.y(50)); ctx.lineTo(F.x(48), F.y(30)); ctx.stroke();
      if (a.flame) { ctx.fillStyle = a.flame; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(F.x(x - 2), F.y(35)); ctx.quadraticCurveTo(F.x(x - 2.4), F.y(29), F.x(x), F.y(23 + Math.sin((b.clock || 0) * 8))); ctx.quadraticCurveTo(F.x(x + 2.4), F.y(29), F.x(x + 2), F.y(35)); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.fillStyle = METAL_INK; if (a.id === 'Li') ctx.fillRect(F.x(x - 1.9), F.y(33.8), F.len(3.8), F.len(2.8)); else { ctx.beginPath(); ctx.arc(F.x(x), F.y(35.2), F.len(1.7), 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#dcd6c8'; for (let i = 0; i < 7; i++) { const u = ((b.clock || 0) * (0.6 + a.speed * 0.5) + i * 0.31) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(F.x(x + (i - 3) * 1.2), F.y(36 - u * 4), Math.max(1, F.len(0.5)), 0, Math.PI * 2); ctx.stroke(); } ctx.globalAlpha = 1;
    }
    column(ctx, F, 84, 64, [[a.seen, 20, INKS.amber, 3], ['First ionization energy', 32, INKS.dust, 2.2], [`${a.ie} kJ/mol`, 39, INKS.text, 3.4], [`$\\ce{2 ${a.id} + 2 H2O -> 2 ${a.id}+ + 2 OH- + H2}$`, 52, INKS.text, 2.4]]);
  }
});

/* ------------------------------------------------------------------ burned in oxygen */

export const pmoxideFixture = (id, at, title = 'Burned in oxygen') => instrumentFixture('pmoxide', id, at, { title, cells: { metal: ['Metal', names] } });
const burned = f => BURNED[dialAt(f, 'metal') - 1];
defineInstrument(registerFixture, 'pmoxide', {
  rows: () => [{ dial: 'metal', label: 'Metal', lead: 12, labels: names, x0: 46, x1: 117, y: 2, h: 7 }],
  rig: basinRig(f => [{ x: 15, y: 36, r: 8.5, color: burned(f).ink }]),
  glass(f) { const b = burned(f); return b.holds ? [{ key: 'g', shape: 'beaker', x: 29, y: 17, w: 26, h: 30, tall: 24, fit: 0.9, water: 0, sig: b.id, contents: b.holds.map(([s, n]) => ({ f: s, phase: 's', n })) }] : []; },
  draw(ctx, F, f, b) {
    const r = burned(f);
    if (!b.bodies) { ctx.fillStyle = r.ink; ctx.beginPath(); ctx.moveTo(F.x(8), F.y(40)); ctx.quadraticCurveTo(F.x(15), F.y(26), F.x(22), F.y(40)); ctx.fill(); ctx.strokeStyle = '#d8d5cc'; ctx.lineWidth = Math.max(2, F.len(0.7)); ctx.beginPath(); ctx.moveTo(F.x(5.5), F.y(38)); ctx.quadraticCurveTo(F.x(15), F.y(52), F.x(24.5), F.y(38)); ctx.stroke(); }
    line(ctx, F, 'The solid', 15, 53, 2.1, INKS.dust, 24); if (r.holds) keyOf(ctx, F, b, r.holds.map(([s]) => [s, `$\\ce{${s.replace(' ', '^')}}$`]), 31, 53, 24); else line(ctx, F, 'Ions not shown', 42, 33, 2.1, INKS.dust, 26);
    column(ctx, F, 89, 58, [[`${r.metal.toFixed(3)} g of $\\ce{${r.id}}$`, 18, INKS.text, 2.8], ['burns in plenty of oxygen to', 25, INKS.dust, 2.1], [`${r.after.toFixed(3)} g of solid`, 32, INKS.text, 2.8], [r.id === 'K' ? 'Formula: ?' : `Formula: ${ce(r.f)}`, 43, INKS.amber, 3.4], [`$\\ce{${r.id}}$ ${r.M.toFixed(2)}, $\\ce{O}$ ${M_O.toFixed(2)} g/mol`, 56, INKS.text, 2.2]]);
  }
});

/* ------------------------------------------------------------------ magnesium in nitrogen */

const STEPS = ['Heated in nitrogen', 'Water added'];
export const pmnitrideFixture = (id, at, title = 'Magnesium nitride') => instrumentFixture('pmnitride', id, at, { title, cells: { step: ['Step', STEPS] } });
const wetStep = f => dialAt(f, 'step') === 2;
defineInstrument(registerFixture, 'pmnitride', {
  rows: () => [{ dial: 'step', labels: STEPS, x0: 46, x1: 117, y: 2, h: 7 }],
  rig: rigs(burnerRig(f => (wetStep(f) ? null : { x: 25, y: 39, wire: false, hose: false, k: 0.9 })), crucibleRig(f => (wetStep(f) ? null : { x: 25, y: 39, color: '#c8c48c', k: 0.9 }))),
  live: f => !wetStep(f),
  glass: f => (wetStep(f) ? [{ key: 'w', shape: 'flask', ...GLASS, y: 14, fit: 0.72, water: 3, sealed: true, sig: 'wet', contents: [{ f: 'Mg(OH)2', phase: 's', n: 3 }, { f: 'NH3', phase: 'g', n: 2 }], liquid: { level: 0.5, cloudy: true, tint: WHITE } }] : []),
  draw(ctx, F, f, b) {
    if (!wetStep(f) && !b.bodies) { flatBurner(ctx, F, { x: 25, y0: 27, y1: 57, clock: b.clock || 0, wire: false }); ctx.strokeStyle = '#8b8d8e'; ctx.lineWidth = Math.max(1, F.len(0.5)); ctx.beginPath(); ctx.moveTo(F.x(12), F.y(57)); ctx.lineTo(F.x(15), F.y(26)); ctx.lineTo(F.x(35), F.y(26)); ctx.lineTo(F.x(38), F.y(57)); ctx.stroke(); ctx.fillStyle = '#dcd8cf'; ctx.beginPath(); ctx.moveTo(F.x(20), F.y(15)); ctx.lineTo(F.x(30), F.y(15)); ctx.lineTo(F.x(28), F.y(25.4)); ctx.lineTo(F.x(22), F.y(25.4)); ctx.fill(); }
    if (wetStep(f)) keyOf(ctx, F, b, [['NH3', '$\\ce{NH3}$'], ['Mg(OH)2', '$\\ce{Mg(OH)2}$']], 8, 55, 34);
    column(ctx, F, 83, 70, [[`${NITRIDE.g.toFixed(3)} g of magnesium ($${M_MG.toFixed(2)}$ g/mol)`, 20, INKS.amber, 2.6], ['$\\ce{3 Mg + N2 -> Mg3N2}$', 34, INKS.text, 3], ['$\\ce{Mg3N2 + 6 H2O -> 3 Mg(OH)2 + 2 NH3}$', 46, INKS.text, 2.6], ['Water was added until the solid stopped changing', 58, INKS.dust, 2.1]]);
  }
});

/* ------------------------------------------------------------------ in liquid ammonia */

const BLUE = '#1c3f9a', AMM = [{ id: 'Li', label: '$\\ce{Li}$', tint: BLUE, ions: [['Li+', 2], ['NH3', 6]] }, { id: 'Na', label: '$\\ce{Na}$', tint: BLUE, ions: [['Na+', 2], ['NH3', 6]] }, { id: 'K', label: '$\\ce{K}$', tint: BLUE, ions: [['K+', 2], ['NH3', 6]] }, { id: 'NaBr', label: '$\\ce{NaBr}$', tint: null, ions: [['Na+', 2], ['Br-', 2], ['NH3', 5]] }];
const AX = i => 12 + i * 28.4;
export const pmammoniaFixture = (id, at, title = 'Cold ammonia') => instrumentFixture('pmammonia', id, at, { title });
defineInstrument(registerFixture, 'pmammonia', {
  glass: () => AMM.map((t, i) => tube(t.id, AX(i), t.tint, t.ions, { water: 0 })),
  rig: rackRig(() => rackOf(AMM.map((t, i) => ({ x: AX(i), y: TUBE.y })), 4)),
  draw(ctx, F) {
    AMM.forEach((t, i) => { const x = AX(i) + TUBE.w / 2; line(ctx, F, t.label, x, 47.2, 2.8, INKS.text, 24); line(ctx, F, t.tint ? 'Blue' : 'No color', x, 52, 2.4, INKS.amber, 24); line(ctx, F, t.tint ? 'Carries current well' : 'Carries current', x, 56.2, 2, INKS.text, 27); });
    line(ctx, F, 'A little of each in liquid ammonia at $-40$ °C, with no water and no air', 60, 61.2, 2.1, INKS.dust, 114);
  }
});

/* ------------------------------------------------------------------ zinc and aluminum */

const RUNS = [{ id: 'Zn-a', name: 'Zinc in acid', metal: 'Zn', ion: 'Zn 2+', eq: '$\\ce{Zn + 2 H+ -> Zn^2+ + H2}$', h2: ALUM.n }, { id: 'Zn-b', name: 'Zinc in base', metal: 'Zn', ion: 'Zn(OH)4 2-', eq: '$\\ce{Zn -> Zn(OH)4^2-}$, $\\ce{H2O -> H2}$', h2: ALUM.n }, { id: 'Al-b', name: 'Aluminum in base', metal: 'Al', ion: 'Al(OH)4-', eq: '$\\ce{Al -> Al(OH)4-}$, $\\ce{H2O -> H2}$', h2: null }];
export const pmalumFixture = (id, at, title = 'Metal in acid and base') => instrumentFixture('pmalum', id, at, { title, cells: { run: ['Run', RUNS.map(r => r.name)] } });
const runNow = f => RUNS[dialAt(f, 'run') - 1];
defineInstrument(registerFixture, 'pmalum', {
  rows: () => [{ dial: 'run', labels: RUNS.map(r => r.name), x0: 46, x1: 117, y: 2, h: 7 }],
  glass(f) { const r = runNow(f); return [{ key: 'b', shape: 'beaker', ...GLASS, y: 14, fit: 0.72, water: 4, sig: r.id, contents: [{ f: r.metal, phase: 's', n: 6 }, { f: r.ion, phase: 'aq', n: 2 }, { f: 'H2', phase: 'g', n: r.metal === 'Al' ? 3 : 2 }], liquid: { level: 0.66 } }]; },
  draw(ctx, F, f, b) {
    const r = runNow(f);
    keyOf(ctx, F, b, [['H2', '$\\ce{H2}$'], [r.ion, `$\\ce{${r.ion.replace(' ', '^')}}$`]], 8, 55, 36);
    column(ctx, F, 82, 72, [[`${ALUM.n.toFixed(4)} mol of ${r.metal === 'Al' ? 'aluminum' : 'zinc'} dissolves`, 20, INKS.text, 2.7], [r.eq, 31, INKS.text, 2.6], ['Hydrogen collected', 43, INKS.dust, 2.2], [r.h2 ? `${r.h2.toFixed(4)} mol` : '?', 51, INKS.amber, 4]]);
  }
});

/* ------------------------------------------------------------------ two hydroxides */

const HYD = ['Mg', 'Al'], LIQ = ['acid', 'base'];
export const pmdiagFixture = (id, at, title = 'Hydroxide test') => instrumentFixture('pmdiag', id, at, { title, cells: { solid: ['Hydroxide', ['magnesium', 'aluminum']], liquid: ['Liquid', ['Acid', 'Strong base']] } });
defineInstrument(registerFixture, 'pmdiag', {
  rows: () => [{ dial: 'solid', label: '', lead: 0, labels: ['$\\ce{Mg(OH)2}$', '$\\ce{Al(OH)3}$'], x0: 46, x1: 80, y: 2, h: 7 }, { dial: 'liquid', label: '', lead: 0, labels: ['Acid', 'Strong base'], x0: 84, x1: 117, y: 2, h: 7 }],
  glass(f) {
    const m = HYD[dialAt(f, 'solid') - 1], q = LIQ[dialAt(f, 'liquid') - 1], d = DIAG.find(i => i.id === m), gone = d[q], solid = m === 'Mg' ? 'Mg(OH)2' : 'Al(OH)3', ion = q === 'acid' ? (m === 'Mg' ? 'Mg 2+' : 'Al 3+') : 'Al(OH)4-';
    return [{ key: 'b', shape: 'beaker', ...GLASS, y: 14, fit: 0.72, water: 4, sig: m + q, contents: gone ? [{ f: ion, phase: 'aq', n: 4 }] : [{ f: solid, phase: 's', n: 4 }, { f: 'OH-', phase: 'aq', n: 4 }], liquid: gone ? { level: 0.7 } : { level: 0.7, cloudy: true, tint: WHITE } }];
  },
  draw(ctx, F, f) {
    const d = DIAG.find(i => i.id === HYD[dialAt(f, 'solid') - 1]), gone = d[LIQ[dialAt(f, 'liquid') - 1]];
    line(ctx, F, gone ? 'The solid dissolves' : 'The solid stays', 24, 55, 2.8, INKS.amber, 44);
    table(ctx, F, { cols: [['Ion', 52], ['Charge', 64], ['Radius, pm', 79], ['Charge over radius', 101.5]], rows: DIAG.map(i => [`$${i.tex}$`, `$${i.q}+$`, String(i.pm), density(i).toFixed(1)]), y: 18, step: 9, lit: DIAG.indexOf(d), x0: 49, x1: 118, u: 2.8 });
    line(ctx, F, 'Charge over radius is in units of $10^{-2}$ per pm', 84, 55, 2, INKS.dust, 68);
  }
});

/* ------------------------------------------------------------------ carbonates */

const HOT = CARBONATES.filter(c => c.shown);
export const pmcarbFixture = (id, at, title = 'Carbonate heater') => instrumentFixture('pmcarb', id, at, { title, w: 86, h: 62, cells: { solid: ['Carbonate', HOT.map(c => c.f)] } });
defineInstrument(registerFixture, 'pmcarb', {
  rows: () => [{ dial: 'solid', labels: HOT.map(c => ce(c.f)), x0: 36, x1: 83, y: 2, h: 7 }],
  rig: rigs(burnerRig(() => ({ x: 18, y: 38, wire: false, hose: false, k: 0.86 })), crucibleRig(() => ({ x: 18, y: 38, color: '#efece4', k: 0.86 }))),
  live: () => true,
  draw(ctx, F, f, b) {
    const c = HOT[dialAt(f, 'solid') - 1];
    if (!b.bodies) { flatBurner(ctx, F, { x: 18, y0: 27, y1: 55, clock: b.clock || 0, wire: false }); ctx.strokeStyle = '#8b8d8e'; ctx.lineWidth = Math.max(1, F.len(0.5)); ctx.beginPath(); ctx.moveTo(F.x(7), F.y(55)); ctx.lineTo(F.x(9), F.y(26)); ctx.lineTo(F.x(27), F.y(26)); ctx.lineTo(F.x(29), F.y(55)); ctx.stroke(); ctx.fillStyle = '#dcd8cf'; ctx.beginPath(); ctx.moveTo(F.x(13), F.y(15.5)); ctx.lineTo(F.x(23), F.y(15.5)); ctx.lineTo(F.x(21), F.y(25.4)); ctx.lineTo(F.x(15), F.y(25.4)); ctx.fill(); }
    line(ctx, F, `$\\ce{${c.f} -> ${c.id}O + CO2}$ at ${c.T} °C`, 60, 15, 2.5, INKS.amber, 50);
    table(ctx, F, { cols: [['Ion', 44], ['Charge', 60], ['Radius, pm', 76]], rows: CARBONATES.map(i => [`$${i.tex}$`, `$${i.q}+$`, String(i.pm)]), y: 23, step: 6.6, lit: CARBONATES.indexOf(c), x0: 38, x1: 84, u: 2.4 });
  }
});

/* ------------------------------------------------------------------ ores */

const ORE = { K: '#d8a08c', Al: '#a8623e', Zn: '#4a3a30', Pb: '#5b6068', Hg: '#a3261c' }, ORE_X = { K: 9, Al: 25, Zn: 41, Pb: 57, Hg: 73 };
const SAYS = { current: 'Current through the molten salt', carbon: 'Oxide heated with carbon', heat: 'Compound heated alone' };
export const pmwinFixture = (id, at, title = 'Ore table') => instrumentFixture('pmwin', id, at, { title, w: 82, h: 62 });
defineInstrument(registerFixture, 'pmwin', {
  rig: basinRig(() => Object.keys(ORE).map(id => ({ x: ORE_X[id], y: 12, r: 5.4, color: ORE[id], metal: id === 'Pb' }))),
  draw(ctx, F, f, b) {
    for (const id of Object.keys(ORE)) {
      const x = ORE_X[id];
      if (!b.bodies) { ctx.fillStyle = ORE[id]; for (const [dx, dy, r] of [[-2.4, 11, 2.2], [2.2, 11.2, 2.4], [0, 8.4, 2.3]]) { ctx.beginPath(); ctx.moveTo(F.x(x + dx - r), F.y(dy + r * 0.7)); ctx.lineTo(F.x(x + dx - r * 0.5), F.y(dy - r * 0.8)); ctx.lineTo(F.x(x + dx + r * 0.7), F.y(dy - r * 0.6)); ctx.lineTo(F.x(x + dx + r), F.y(dy + r * 0.7)); ctx.fill(); } }
      line(ctx, F, `$\\ce{${id}}$ ore`, x, 20.4, 2.3, INKS.text, 15);
    }
    const y0 = 30;
    line(ctx, F, 'Most ready to lose electrons', 20, y0 - 4, 2, INKS.dust, 38); line(ctx, F, 'Least ready', 71, y0 - 4, 2, INKS.dust, 20);
    SERIES.forEach((id, i) => { const x = 5.5 + i * 7.1; line(ctx, F, `$\\ce{${id}}$`, x, y0 + 1, 2.5, TO_WIN.includes(id) ? INKS.amber : INKS.text, 7); });
    Object.entries({ current: ['K', 'Al'], carbon: ['Zn', 'Pb'], heat: ['Hg'] }).forEach(([way, ids], i) => line(ctx, F, `${ids.map(id => `$\\ce{${id}}$`).join(' and ')}: ${SAYS[way].toLowerCase()}`, 41, 41 + i * 6.6, 2.5, INKS.text, 78));
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'pot:pmwater': T('Water basin', 'Tap a metal to drop a small piece of it on water.'),
  'pot:pmoxide': T('Burned in oxygen', 'Tap a metal to see its mass before and after it burned.'),
  'pot:pmnitride': T('Magnesium nitride', 'Tap a step: magnesium heated in nitrogen, then water added to the solid.'),
  'pot:pmammonia': T('Cold ammonia', 'Three metals and one salt, each dissolved in liquid ammonia.'),
  'pot:pmalum': T('Metal in acid and base', 'Tap a run to see the metal, the liquid and the gas.'),
  'pot:pmdiag': T('Hydroxide test', 'Tap a hydroxide, and acid or strong base. The table gives each metal ion\'s size and charge.'),
  'pot:pmcarb': T('Carbonate heater', 'Tap a carbonate to see the temperature that breaks it down.'),
  'pot:pmwin': T('Ore table', 'Five ores, the activity series, and how each of the five metals is won.')
});
