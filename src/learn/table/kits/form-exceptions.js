/**
 * kits/form-exceptions.js — the instruments of Lanternfall's q12-exceptions.
 *
 *   DISTANCE (`feradial`)     how likely a 2s electron is at each distance from the nucleus
 *   INNER SHELL (`fereach`)   3s, 3p and 3d on one graph, with the region the inner electrons fill
 *   OXYGEN (`feoxygen`)       the boxes of nitrogen and oxygen, and the first ionization energies of their row
 *   GALLIUM (`fezeff`)        an aluminum and a gallium atom to one scale
 *   ONE MORE (`feaffinity`)   the outer boxes of three metals, with three halogens measured
 *   LEAD (`felead`)           a bottle of lead(IV) chloride, the same bottle after a warm day, and lead's outer boxes
 *   SAME COUNT (`fesame`)     four ions with 18 electrons, to be put in order
 *   NEON (`feneon`)           a neon lamp and the boxes of one of its atoms, filled by the player
 */

import { defineForm, boxes, spread, bars, tx } from './form-parts.js';
import { lampRig, flatLamp, LAMP_X } from './form-hydrogen.js';
import { instrumentFixture, column } from './instrument.js';
import { INKS, dialAt, paintGraph, sample } from './graph-draw.js';
import { chanceAt, IE_ROW, HALOGENS, METALS, SAME, LEAD_IE, NEON } from '../../engine/structdata-exceptions.js';
import { addTourText } from '../tour.js';

const CM = 100;

/* ------------------------------------------------------------------ one curve */

export const feradialFixture = (id, at, title = 'Where a 2s electron is') => instrumentFixture('feradial', id, at, { title });
defineForm('feradial', {
  draw(ctx, F) {
    paintGraph(ctx, F, { x: 14, y: 9, w: 98, h: 41, xr: [0, 600], yr: [0, 0.21], xTicks: [0, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600], yTicks: [], xLabel: 'Distance from the nucleus, pm', yLabel: 'Chance of finding the electron', curves: [{ pts: sample(r => chanceAt(2, 0, r), 0, 600, 150), color: INKS.amber, lw: 0.5 }] });
    tx(ctx, F, '2s electron of a hydrogen atom', 108, 13, 2.2, INKS.text, 'right');
  }
});

/* ------------------------------------------------------------------ three curves */

const THREE = [['3s', 0, INKS.amber], ['3p', 1, '#8fb0cf'], ['3d', 2, '#9db866']];
export const fereachFixture = (id, at, title = 'Three orbitals of the third shell') => instrumentFixture('fereach', id, at, { title, cells: { far: ['View', ['Whole curves', 'Near the nucleus']] } });
defineForm('fereach', {
  rows: () => [{ dial: 'far', labels: ['Whole curves', 'Near the nucleus'], x0: 14, x1: 82, y: 1.6, h: 6.6 }],
  draw(ctx, F, f) {
    const near = dialAt(f, 'far') === 2; const max = near ? 200 : 1200; const top = near ? 0.03 : 0.118;
    const g = { x: 14, y: 14, w: 98, h: 36, xr: [0, max], yr: [0, top] }; const wide = (80 / max) * g.w;
    paintGraph(ctx, F, { ...g, xTicks: near ? [0, 50, 100, 150, 200] : [0, 200, 400, 600, 800, 1000, 1200], yTicks: [], xLabel: 'Distance from the nucleus, pm', yLabel: 'Chance of finding the electron', curves: THREE.map(([, l, color]) => ({ pts: sample(r => chanceAt(3, l, r), 0, max, 160), color, lw: 0.46 })) });
    // After the graph, whose own ground would cover it.
    ctx.fillStyle = 'rgba(170,182,198,0.3)'; ctx.fillRect(F.x(g.x), F.y(g.y), F.len(wide), F.len(g.h));
    THREE.forEach(([n, , c], i) => tx(ctx, F, n, 92 + i * 9, 5, 3, c)); tx(ctx, F, 'Inner electrons', g.x + (near ? wide / 2 : wide + 1.5), g.y + 3, 2, INKS.text, near ? 'center' : 'left');
  }
});

/* ------------------------------------------------------------------ nitrogen and oxygen */

export const feoxygenFixture = (id, at, title = 'Nitrogen and oxygen') => instrumentFixture('feoxygen', id, at, { title });
defineForm('feoxygen', {
  draw(ctx, F) {
    [['Nitrogen', 3, 14], ['Oxygen', 4, 42]].forEach(([name, p, y]) => { tx(ctx, F, name, 5, y - 7, 2.7, INKS.amber, 'left'); boxes(ctx, F, 14, y + 4, ['ud'], { s: 8, label: '2s', labelX: 8 }); boxes(ctx, F, 42, y + 1, spread(p, 3), { s: 8, label: '2p', labelX: 27 }); });
    tx(ctx, F, 'First ionization energy', 91, 7, 2.3, INKS.dust); bars(ctx, F, { x: 74, y: 17, w: 26, step: 10, h: 5, max: 1700, lead: 6 }, IE_ROW.map(([el, v]) => [el, v, `${v}`, el === 'O' ? INKS.amber : undefined]));
    tx(ctx, F, '$\\frac{\\text{kJ}}{\\text{mol}}$', 91, 58, 2.2, INKS.dust);
  }
});

/* ------------------------------------------------------------------ gallium */

export const fezeffFixture = (id, at, title = 'Aluminum and gallium') => instrumentFixture('fezeff', id, at, { title });
const sphere = (r, color) => ({ balls: [{ p: [0, 0, 0], r: r / 100, color }], rods: [], lobes: [], box: null, reach: 1.26 });
defineForm('fezeff', {
  models: () => [['Al', '#a9adb0', 2], ['Ga', '#8fa0b4', 33]].map(([el, color, x]) => ({ key: el, x, y: 9, w: 28, h: 28, model: sphere(METALS[el].r, color), yaw: 0 })),
  draw(ctx, F) {
    [['Al', 'Aluminum', 16], ['Ga', 'Gallium', 47]].forEach(([el, name, x]) => { tx(ctx, F, name, x, 5, 2.7, el === 'Ga' ? INKS.amber : INKS.text); tx(ctx, F, `${METALS[el].Z} protons`, x, 42, 2.3); tx(ctx, F, `Radius ${METALS[el].r} pm`, x, 48, 2.3); tx(ctx, F, `Outer shell n = ${METALS[el].n}`, x, 54, 2.3); });
    column(ctx, F, 92, 54, [['$Z_{\\text{eff}} = n\\,\\sqrt{\\frac{IE}{IE_{\\ce{H}}}}$', 13, INKS.text, 3], ['First ionization energy', 29, INKS.dust, 2.2], ['H: $1312\\,\\frac{\\text{kJ}}{\\text{mol}}$', 38, INKS.text, 2.5], ['Ga: $578.8\\,\\frac{\\text{kJ}}{\\text{mol}}$', 50, INKS.amber, 2.5]]);
  }
});

/* ------------------------------------------------------------------ one more electron */

export const feaffinityFixture = (id, at, title = 'One more electron') => instrumentFixture('feaffinity', id, at, { title });
defineForm('feaffinity', {
  draw(ctx, F) {
    [['Na', ['u'], ['', '', '']], ['Mg', ['ud'], ['', '', '']], ['Al', ['ud'], ['u', '', '']]].forEach(([el, s, p], i) => { const y = 15 + i * 16; tx(ctx, F, el, 6, y, 3.2, INKS.amber); boxes(ctx, F, 22, y + 2.4, s, { s: 7, label: '3s', labelX: 17 }); boxes(ctx, F, 49, y - 1.2, p, { s: 7, label: '3p', labelX: 35 }); });
    tx(ctx, F, 'Outer electrons of three atoms', 32, 5, 2.2, INKS.dust); tx(ctx, F, 'Energy released when a', 94, 8, 2.2, INKS.dust); tx(ctx, F, 'halogen gains an electron', 94, 13.4, 2.2, INKS.dust);
    bars(ctx, F, { x: 77, y: 24, w: 25, step: 10, h: 5, max: 360, lead: 6 }, HALOGENS.map(([el, v]) => [el, v, `${v}`])); tx(ctx, F, '$\\frac{\\text{kJ}}{\\text{mol}}$', 94, 56, 2.2, INKS.dust);
  }
});

/* ------------------------------------------------------------------ lead */

export const feleadFixture = (id, at, title = 'Lead(IV) chloride') => instrumentFixture('felead', id, at, { title });
const OIL = '#c98f1e'; const GREEN = '#b9c46a';
defineForm('felead', {
  /** Two stoppered bottles: the heavy yellow liquid, and the white solid it turned into under greenish gas. */
  rig: ({ L, M, piece, std }) => {
    const oil = std({ color: '#a86a08', roughness: 0.12, transparent: true, opacity: 0.86 }); const salt = std({ color: '#aaa599', roughness: 0.95 }); const gas = std({ color: GREEN, roughness: 1, transparent: true, opacity: 0.3, depthWrite: false });
    piece(15, 0, 36, CM, () => L.bottle({ h: 0.21, r: 0.046, of: oil, full: 0.5, stop: 'glass' }));
    piece(42, 0, 36, CM, () => { L.bottle({ h: 0.21, r: 0.046, of: salt, powder: true, full: 0.24, stop: 'glass' }); L.lathe(gas, L.soft([[0, 0.05], [0.04, 0.05], [0.04, 0.128], [0.024, 0.146], [0, 0.15]], 0.004), 0, 0, 0, { n: 28 }); });
    return { sync() {} };
  },
  draw(ctx, F, f, b) {
    if (!b.bodies) for (const [x, h, c, air] of [[15, 13, OIL, null], [42, 5, '#dcd8cf', GREEN]]) {
      if (air) { ctx.globalAlpha = 0.4; ctx.fillStyle = air; ctx.fillRect(F.x(x - 7), F.y(20), F.len(14), F.len(24 - h)); ctx.globalAlpha = 1; } ctx.fillStyle = c; ctx.fillRect(F.x(x - 7), F.y(44 - h), F.len(14), F.len(h));
      ctx.strokeStyle = INKS.steel; ctx.lineWidth = 1.4; ctx.strokeRect(F.x(x - 7), F.y(20), F.len(14), F.len(24)); ctx.strokeRect(F.x(x - 3), F.y(14), F.len(6), F.len(6)); ctx.fillStyle = '#8a96a6'; ctx.fillRect(F.x(x - 4), F.y(10), F.len(8), F.len(4)); ctx.lineWidth = 1;
    }
    tx(ctx, F, '$\\ce{PbCl4}$, cold', 15, 50, 2.3); tx(ctx, F, 'After a warm day', 42, 50, 2.3); tx(ctx, F, '$\\ce{PbCl4 -> PbCl2 + Cl2}$', 29, 58, 2.5, INKS.amber);
    tx(ctx, F, 'Outer electrons of a lead atom', 90, 5, 2.2, INKS.dust); boxes(ctx, F, 103, 13, ['u', 'u', ''], { s: 6.4, label: '6p', labelX: 90 }); boxes(ctx, F, 84, 22, ['ud'], { s: 6.4, label: '6s', labelX: 79 });
    tx(ctx, F, 'To take away each electron in turn', 90, 31, 2.1, INKS.dust); bars(ctx, F, { x: 68, y: 37, w: 32, step: 6.2, h: 3.6, max: 4100, lead: 6 }, LEAD_IE.map((v, i) => [`${i + 1}`, v, `${v}`])); tx(ctx, F, '$\\frac{\\text{kJ}}{\\text{mol}}$', 64, 60.4, 1.9, INKS.dust, 'left');
  }
});

/* ------------------------------------------------------------------ four ions */

const PLACE = ['1', '2', '3', '4'];
export const fesameFixture = (id, at, title = 'Eighteen electrons each') => instrumentFixture('fesame', id, at, { title, cells: { s: ['Sulfide', PLACE, 1], cl: ['Chloride', PLACE, 1], k: ['Potassium ion', PLACE, 1], ca: ['Calcium ion', PLACE, 1] } });
export const placesInOrder = f => ['s', 'cl', 'k', 'ca'].map(k => dialAt(f, k));
const ROWS = [['k', 2], ['s', 0], ['ca', 3], ['cl', 1]];   // not in order of size
defineForm('fesame', {
  rows: () => ROWS.map(([dial], i) => ({ dial, labels: PLACE, x0: 74, x1: 116, y: 13 + i * 11.4, h: 7.6 })),
  draw(ctx, F) {
    tx(ctx, F, 'Ion', 12, 6, 2.2, INKS.dust); tx(ctx, F, 'Protons', 34, 6, 2.2, INKS.dust); tx(ctx, F, 'Electrons', 56, 6, 2.2, INKS.dust); tx(ctx, F, 'Place, 1 = largest', 95, 6, 2.2, INKS.dust);
    ROWS.forEach(([, j], i) => { const y = 16.8 + i * 11.4; const [ion, z] = SAME[j]; tx(ctx, F, `$\\ce{${ion}}$`, 12, y, 3.4, INKS.amber); tx(ctx, F, String(z), 34, y, 2.8); tx(ctx, F, '18', 56, y, 2.8); });
  }
});

/* ------------------------------------------------------------------ neon */

const COUNTS = { a: ['0', '1', '2'], b: ['0', '1', '2', '3', '4', '5', '6'], c: ['0', '1', '2'] };
export const feneonFixture = (id, at, title = 'Neon lamp') => instrumentFixture('feneon', id, at, { title, cells: { s2: ['2s', COUNTS.a, 3], p2: ['2p', COUNTS.b, 7], s3: ['3s', COUNTS.c, 1] } });
export const neonOf = f => ({ s2: dialAt(f, 's2') - 1, p2: dialAt(f, 'p2') - 1, s3: dialAt(f, 's3') - 1 });
defineForm('feneon', {
  rig: lampRig(LAMP_X, 40, '#ff7a3c', '#b8482a'),
  rows: () => [{ dial: 's3', label: '3s', lead: 7, labels: COUNTS.c, x0: 74, x1: 102, y: 7, h: 7 }, { dial: 'p2', label: '2p', lead: 7, labels: COUNTS.b, x0: 74, x1: 118, y: 24, h: 7 }, { dial: 's2', label: '2s', lead: 7, labels: COUNTS.a, x0: 74, x1: 102, y: 38, h: 7 }],
  draw(ctx, F, f, b) {
    if (!b.bodies) flatLamp(ctx, F, LAMP_X, '#ff7a3c', '#b8482a'); const n = neonOf(f); const all = 2 + n.s2 + n.p2 + n.s3; tx(ctx, F, 'Neon', LAMP_X, 57, 2.4);
    boxes(ctx, F, 42, 10.5, spread(n.s3, 1), { s: 7.4, label: '3s', labelX: 35 }); boxes(ctx, F, 55, 27.5, spread(n.p2, 3), { s: 7.4, label: '2p', labelX: 35 }); boxes(ctx, F, 42, 41.5, spread(n.s2, 1), { s: 7.4, label: '2s', labelX: 35 }); boxes(ctx, F, 42, 53.5, ['ud'], { s: 7.4, label: '1s', labelX: 35 });
    tx(ctx, F, `Electrons: ${all} of ${NEON}`, 96, 53.5, 2.8, all === NEON ? INKS.amber : INKS.text); tx(ctx, F, 'Electrons in each subshell', 96, 3.4, 2, INKS.dust);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'form:feradial': T('Where a 2s electron is', 'The higher the curve, the more likely the electron is at that distance.'),
  'form:fereach': T('Three orbitals of the third shell', 'Tap to look closer at the nucleus. The gray band is where the inner electrons are.'),
  'form:feoxygen': T('Nitrogen and oxygen', 'The outer boxes of two neighbors, and what it costs to take one electron from each atom of the row.'),
  'form:fezeff': T('Aluminum and gallium', 'Two atoms to one scale, and the formula for the charge an outer electron feels.'),
  'form:feaffinity': T('One more electron', 'The outer boxes of three atoms, and what was measured for the halogens.'),
  'form:felead': T('Lead(IV) chloride', 'The bottle before and after a warm day, with the outer electrons of lead.'),
  'form:fesame': T('Eighteen electrons each', 'Tap a place for each ion, from 1 for the largest to 4 for the smallest.'),
  'form:feneon': T('Neon lamp', 'Tap how many electrons each subshell holds.')
});
