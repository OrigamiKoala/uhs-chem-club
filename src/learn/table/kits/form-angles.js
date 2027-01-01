/**
 * kits/form-angles.js — the instruments of Ligar's q10-angles.
 *
 *   NITROGEN'S ELECTRONS (`fanitro`)   three ions and molecules of nitrogen and oxygen, each nitrogen with the electrons it keeps to itself
 *   BONDING PAIRS (`fapairs`)          two measured pyramids and where their bonding pairs lie, and a third to predict
 *   FIVE PLACES (`faplaces`)           chlorine with five places round it: two lone pairs to set, the crowding counted
 *   ORDER OF ATOMS (`faorder`)         three ways to join S, C and N, drawn with every dot and no charge
 *   STRUCTURE (`falewis`)              one Lewis structure with one atom picked out
 *   FLAT NITROGEN (`faflat`)           formamide and ammonia side by side, with what was measured
 *   SOLID (`fasolid`)                  the two clusters in solid phosphorus pentachloride, built chlorine by chlorine
 *   SEALED SALT (`fasalt`)             a stoppered bottle and what is known of what is in it
 */

import { defineForm, TURN_CELLS, turnRow, yawAt, tx, mol, lone, lookOf, lewis } from './form-parts.js';
import { instrumentFixture, column } from './instrument.js';
import { INKS, dialAt } from './graph-draw.js';
import { ANGLE, PLACES, crowding, ORDERS } from '../../engine/structdata-shapes.js';
import { tripod, tetra, octa, bipyramid, trigonal, unit } from '../../engine/structdata-solids.js';
import { addTourText } from '../tour.js';

const CM = 100;
const star = (hub, el, dirs, o) => mol([[hub, [0, 0, 0]], ...dirs.map(d => [el, d])], dirs.map((_, i) => [0, i + 1]), o);

/* ------------------------------------------------------------------ nitrogen's own electrons */

export const fanitroFixture = (id, at, title = 'Nitrogen and two oxygens') => instrumentFixture('fanitro', id, at, { title });
const UP = [0, 1, 0];
const ownPair = n => mol([['N', [0, -0.35, 0]]], [], { reach: 0.82, lobes: n ? [lone([0, -0.35, 0], UP, n === 2 ? { long: 0.42, wide: 0.3 } : { long: 0.36, wide: 0.15 })] : [] });
const NITRO = [['$\\ce{NO2+}$', 0, 'nothing'], ['$\\ce{NO2}$', 1, '1 electron'], ['$\\ce{NO2-}$', 2, 'a lone pair']];
defineForm('fanitro', {
  models: () => NITRO.map(([, n], i) => ({ key: `n${n}`, x: 4 + i * 39, y: 12, w: 34, h: 28, model: ownPair(n), yaw: 0.3 })),
  draw(ctx, F) {
    NITRO.forEach(([name, , kept], i) => { const x = 21 + i * 39; tx(ctx, F, name, x, 7, 3.4, INKS.amber); tx(ctx, F, 'Bonded to 2 oxygens', x, 46, 2.2); tx(ctx, F, `Left on N: ${kept}`, x, 53, 2.2); });
    tx(ctx, F, 'The oxygen atoms are not shown', 60, 60.4, 2.1, INKS.dust);
  }
});

/* ------------------------------------------------------------------ where the bonding pairs lie */

export const fapairsFixture = (id, at, title = 'Bonding pairs') => instrumentFixture('fapairs', id, at, { title, cells: { ...TURN_CELLS } });
/** A pyramid with its lone pair and, on each bond, the bonding pair `near` or far from the middle atom. */
function pyramid(hub, el, angle, at) {
  const dirs = tripod(angle); const m = star(hub, el, dirs, { lobes: [lone([0, 0.02, 0], UP, { long: 0.36, wide: 0.24 }), ...dirs.map(d => ({ p: d.map(v => v * at), d, long: 0.17, wide: 0.13, color: '#c98a34' }))], reach: 1.24 }); return m;
}
const PAIRS = [['$\\ce{NH3}$', 'N', 'H', ANGLE.NH3, 0.42, `${ANGLE.NH3}°`], ['$\\ce{PH3}$', 'P', 'H', ANGLE.PH3, 0.6, `${ANGLE.PH3}°`]];
defineForm('fapairs', {
  rows: () => [turnRow(36, 84, 57.6, 9)],
  models: f => [...PAIRS.map(([, hub, el, angle, near], i) => ({ key: hub, x: 3 + i * 38, y: 10, w: 36, h: 31, model: pyramid(hub, el, angle, near), yaw: yawAt(f) })),
    { key: 'NF3', x: 81, y: 10, w: 36, h: 31, model: mol([['N', [0, 0, 0]]], [], { lobes: [lone([0, 0.02, 0], UP, { long: 0.36, wide: 0.24 })], reach: 1.24 }), yaw: yawAt(f) }],
  draw(ctx, F) {
    PAIRS.forEach(([name, , el, , , a], i) => { const x = 21 + i * 38; tx(ctx, F, name, x, 6, 3.2, INKS.amber); tx(ctx, F, `${el}–${i ? 'P' : 'N'}–${el} angle: ${a}`, x, 46, 2.4); tx(ctx, F, i ? 'Pairs far from P' : 'Pairs close to N', x, 52, 2.1, INKS.dust); });
    tx(ctx, F, '$\\ce{NF3}$', 99, 6, 3.2, INKS.amber); tx(ctx, F, 'F–N–F angle: ?', 99, 46, 2.4); tx(ctx, F, 'F attracts more than N', 99, 52, 2.1, INKS.dust);
  }
});

/* ------------------------------------------------------------------ five places */

const NAMES = PLACES.map(p => p[0]);
export const faplacesFixture = (id, at, title = 'Five places round chlorine') => instrumentFixture('faplaces', id, at, { title, cells: { a: ['First pair', NAMES, 1], b: ['Second pair', NAMES, 2], ...TURN_CELLS } });
export const placesOf = f => [dialAt(f, 'a') - 1, dialAt(f, 'b') - 1];
defineForm('faplaces', {
  rows: () => [{ dial: 'a', label: 'Lone pair 1', lead: 17, labels: NAMES, x0: 46, x1: 118, y: 4, h: 7.4 }, { dial: 'b', label: 'Lone pair 2', lead: 17, labels: NAMES, x0: 46, x1: 118, y: 14, h: 7.4 }, turnRow(4, 44, 57.4, 9)],
  models(f) {
    const held = placesOf(f); const free = PLACES.filter((_, i) => !held.includes(i)).map(p => p[1]);
    return [{ key: 'clf3', x: 2, y: 6, w: 44, h: 46, model: star('Cl', 'F', free, { lobes: [...new Set(held)].map(i => lone([0, 0, 0], PLACES[i][1], { p: PLACES[i][1].map(v => v * 0.52), long: 0.42, wide: 0.27 })), reach: 1.27 }), yaw: yawAt(f) - 0.42 }];
  },
  draw(ctx, F, f) {
    const [i, j] = placesOf(f); const c = crowding(i, j); const same = i === j;
    const row = (t, v, y) => { tx(ctx, F, t, 49, y, 2.3, INKS.text, 'left'); tx(ctx, F, v, 115, y, 3, INKS.amber, 'right'); };
    tx(ctx, F, 'Right angles (90°) in this arrangement', 82, 30, 2.2, INKS.dust);
    row('Lone pair to lone pair', same ? '–' : String(c.ll), 39); row('Lone pair to bond', same ? '–' : String(c.lb), 48); tx(ctx, F, 'Five places: 3 F, 2 lone pairs', 82, 57.6, 2.2);
  }
});

/* ------------------------------------------------------------------ the order of atoms */

const SEEN = ['S in the middle', 'C in the middle', 'N in the middle']; const SHOW = ['S', 'C', 'N'];
export const faorderFixture = (id, at, title = 'Three orders') => instrumentFixture('faorder', id, at, { title, cells: { mid: ['Middle', SEEN] } });
defineForm('faorder', {
  rows: () => [{ dial: 'mid', labels: SEEN, x0: 6, x1: 114, y: 3, h: 7.4 }],
  models(f) { const o = ORDERS.find(q => q.id === SHOW[dialAt(f, 'mid') - 1]); return [{ key: 'chain', x: 2, y: 15, w: 46, h: 36, model: mol(o.atoms.map(([el], i) => [el, [(i - 1) * 1.06, 0, 0]]), [[0, 1, 2], [1, 2, 2]], { reach: 1.5 }), yaw: 0.25 }]; },
  draw(ctx, F, f) {
    const o = ORDERS.find(q => q.id === SHOW[dialAt(f, 'mid') - 1]); const [a, m, b] = o.atoms.map(q => q[0]);
    lewis(ctx, F, { atoms: [[a, -14, 0, [1.4, 2.6]], [m, 0, 0], [b, 14, 0, [0.6, -0.6]]], bonds: [[0, 1, 2], [1, 2, 2]], charge: '−', box: [-21, 21, -7, 7] }, 84, 29, 1, { size: 4.2 });
    tx(ctx, F, 'Valence electrons', 84, 45, 2.1, INKS.dust); tx(ctx, F, 'S: 6     C: 4     N: 5', 84, 51, 2.6); tx(ctx, F, 'Every atom has 8 around it in all three', 84, 58.4, 2.1);
  }
});

/* ------------------------------------------------------------------ one structure, one atom */

export const falewisFixture = (id, at, title = 'Fulminate ion') => instrumentFixture('falewis', id, at, { title });
defineForm('falewis', {
  models: () => [{ key: 'cno', x: 3, y: 10, w: 48, h: 38, model: mol([['C', [-1, 0, 0]], ['N', [0, 0, 0]], ['O', [1.05, 0, 0]]], [[0, 1, 3], [1, 2, 1]], { reach: 1.42, lobes: [lone([-1, 0, 0], [-1, 0, 0])] }), yaw: 0.3 }],
  draw(ctx, F) {
    lewis(ctx, F, { atoms: [['C', -14, 0, [2]], ['N', 0, 0], ['O', 14, 0, [0, 1, 3]]], bonds: [[0, 1, 3], [1, 2, 1]], charge: '−', box: [-21, 21, -7.5, 7.5] }, 84, 24, 1, { size: 4.4, lit: 0 });
    tx(ctx, F, 'Valence electrons', 84, 42, 2.1, INKS.dust); tx(ctx, F, 'C: 4     N: 5     O: 6', 84, 48.5, 2.6); tx(ctx, F, 'The fulminate ion, $\\ce{CNO-}$', 27, 54.5, 2.3);
  }
});

/* ------------------------------------------------------------------ a flat nitrogen */

/** Formamide, HC(=O)NH2, every atom in one plane standing up; bonds of length 1. */
const plane = d => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180), 0];
const sum = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const FORMAMIDE = (() => {
  const C = [-0.55, 0.1, 0]; const N = sum(C, plane(-30), 1.1); const O = sum(C, plane(90)); const H = sum(C, plane(210), 0.92); const H1 = sum(N, plane(30), 0.92); const H2 = sum(N, plane(-90), 0.92);
  return mol([['C', C], ['N', N], ['O', O], ['H', H], ['H', H1], ['H', H2]], [[0, 1, 1], [0, 2, 2], [0, 3, 1], [1, 4, 1], [1, 5, 1]], { reach: 1.7 });
})();
const AMMONIA = star('N', 'H', tripod(ANGLE.NH3), { reach: 1.34 });
export const faflatFixture = (id, at, title = 'Formamide and ammonia') => instrumentFixture('faflat', id, at, { title, cells: { ...TURN_CELLS } });
defineForm('faflat', {
  rows: () => [turnRow(36, 84, 57.6, 9)],
  models: f => [{ key: 'amide', x: 6, y: 9, w: 46, h: 30, model: FORMAMIDE, yaw: yawAt(f) - 0.42 }, { key: 'ammonia', x: 68, y: 9, w: 46, h: 30, model: AMMONIA, yaw: yawAt(f) - 0.42 }],
  draw(ctx, F) {
    tx(ctx, F, 'Formamide, $\\ce{HCONH2}$', 29, 5, 2.7, INKS.amber); tx(ctx, F, 'Ammonia, $\\ce{NH3}$', 91, 5, 2.7, INKS.amber);
    tx(ctx, F, 'Angles at N add up to 360°', 29, 43.4, 2.3); tx(ctx, F, 'C–N bond: 135 pm', 29, 49.4, 2.3); tx(ctx, F, 'Angles at N add up to 321°', 91, 43.4, 2.3); tx(ctx, F, 'A plain C–N single bond: 147 pm', 91, 49.4, 2.1, INKS.dust);
  }
});

/* ------------------------------------------------------------------ the solid */

export const SOLID_COUNTS = Object.freeze([3, 4, 5, 6]);
const SHAPE = { 3: [tripod(100), 'about 100°'], 4: [tetra, 'all 109.5°'], 5: [bipyramid, '90° and 120°'], 6: [octa, 'all 90°'] };
export const fasolidFixture = (id, at, title = 'Inside the solid') => instrumentFixture('fasolid', id, at, { title, cells: { a: ['Cluster A', SOLID_COUNTS.map(String), 3], b: ['Cluster B', SOLID_COUNTS.map(String), 3], ...TURN_CELLS } });
export const clustersOf = f => [SOLID_COUNTS[dialAt(f, 'a') - 1], SOLID_COUNTS[dialAt(f, 'b') - 1]];
defineForm('fasolid', {
  rows: () => [{ dial: 'a', label: 'Cl on A', lead: 13, labels: SOLID_COUNTS.map(String), x0: 3, x1: 56, y: 12, h: 6.6 }, { dial: 'b', label: 'Cl on B', lead: 13, labels: SOLID_COUNTS.map(String), x0: 64, x1: 117, y: 12, h: 6.6 }, turnRow(36, 84, 57.6, 9)],
  models: f => clustersOf(f).map((n, i) => ({ key: i ? 'b' : 'a', x: 12 + i * 61, y: 20.5, w: 36, h: 29, model: star('P', 'Cl', SHAPE[n][0], { reach: 1.36 }), yaw: yawAt(f) })),
  draw(ctx, F, f) {
    const c = clustersOf(f); tx(ctx, F, 'X-rays: every Cl–P–Cl angle is 109.5°', 30, 6, 2.2, INKS.amber, 'center', 56); tx(ctx, F, 'X-rays: neighboring angles are all 90°', 90.5, 6, 2.2, INKS.amber, 'center', 56);
    c.forEach((n, i) => tx(ctx, F, `This model: ${SHAPE[n][1]}`, 30 + i * 60.5, 53.4, 2.2));
  }
});

/* ------------------------------------------------------------------ the sealed salt */

export const fasaltFixture = (id, at, title = 'Sealed salt') => instrumentFixture('fasalt', id, at, { title });
defineForm('fasalt', {
  /** A stoppered bottle of white salt and a watch glass with a little of it tipped out. */
  rig: ({ L, M, piece, std }) => {
    const salt = std({ color: '#aaa599', roughness: 0.95 });
    piece(20, 0, 36, CM, () => L.bottle({ h: 0.24, r: 0.058, of: salt, powder: true, full: 0.5, stop: 'glass' }));
    piece(39, 0, 43, CM, () => { L.lathe(M.glass, L.soft([[0, 0.001], [0.03, 0.003], [0.052, 0.011], [0.054, 0.011], [0.031, 0.0015], [0, 0]], 0.001), 0, 0, 0, { n: 30 }); L.lathe(salt, L.soft([[0.028, 0.0035], [0.016, 0.01], [0.006, 0.0145], [0, 0.0155]], 0.003), 0, 0, 0, { n: 26 }); });
    return { sync() {} };
  },
  draw(ctx, F, f, b) {
    if (!b.bodies) {
      ctx.fillStyle = '#d9d6cc'; ctx.fillRect(F.x(14), F.y(32), F.len(18), F.len(15)); ctx.strokeStyle = INKS.steel; ctx.lineWidth = 1.4; ctx.strokeRect(F.x(14), F.y(20), F.len(18), F.len(27)); ctx.strokeRect(F.x(19), F.y(13), F.len(8), F.len(7)); ctx.fillStyle = '#8a96a6'; ctx.fillRect(F.x(18), F.y(9), F.len(10), F.len(4)); ctx.lineWidth = 1;
    }
    tx(ctx, F, 'A white salt', 28, 55, 2.4);
    column(ctx, F, 86, 64, [['$\\ce{NPF10}$', 12, INKS.amber, 3.8], ['One cation and one anion', 24, INKS.text, 2.4], ['Each F is bonded to N or to P', 33, INKS.text, 2.4], ['N holds at most 8 electrons', 42, INKS.text, 2.4], ['P can hold 12', 51, INKS.text, 2.4]]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'form:fanitro': T('Nitrogen and two oxygens', 'Each nitrogen with the electrons it does not share.'),
  'form:fapairs': T('Bonding pairs', 'The small amber shapes on the bonds are bonding pairs; the one on top is a lone pair.'),
  'form:faplaces': T('Five places round chlorine', 'Tap a place for each lone pair. Fluorine takes the three that are left.'),
  'form:faorder': T('Three orders', 'Tap to see each way of joining the three atoms.'),
  'form:falewis': T('Fulminate ion', 'The atom asked about is in amber.'),
  'form:faflat': T('Formamide and ammonia', 'Tap a number to turn both molecules and see them edge on.'),
  'form:fasolid': T('Inside the solid', 'Tap a number to change how many chlorines each phosphorus holds.'),
  'form:fasalt': T('Sealed salt', 'The bottle, and what is known about the salt in it.')
});
export { lookOf, trigonal, unit };
