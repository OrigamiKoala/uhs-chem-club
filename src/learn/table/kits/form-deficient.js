/**
 * kits/form-deficient.js — the instruments of Ligar's q11-deficient.
 *
 *   SHORT OF EIGHT (`fdshort`)     boron trifluoride and three candidates to join it
 *   TWO LENGTHS (`fdlength`)       BF3 and BF4- with their B-F lengths, boron's empty p orbital drawn
 *   HALIDES (`fdhalide`)           a halogen's filled p orbital beside boron's empty one, for F, Cl and Br
 *   DIBORANE (`fddiborane`)        two BH3 apart with what is known, then the molecule itself and its lengths
 *   ALUMINUM CHLORIDE (`fdalcl`)   one AlCl3 and the vapor's molar mass
 *   CAGE (`fdcage`)                a carborane cage whose second carbon can be moved from corner to corner
 */

import { defineForm, TURN_CELLS, turnRow, yawAt, tx, mol, lone, lookOf } from './form-parts.js';
import { instrumentFixture, column } from './instrument.js';
import { INKS, dialAt } from './graph-draw.js';
import { B2H6, AL2CL6 } from '../../engine/structdata-shapes.js';
import { tripod, tetra, trigonal, icosa, unit } from '../../engine/structdata-solids.js';
import { addTourText } from '../tour.js';

const star = (hub, el, dirs, o) => mol([[hub, [0, 0, 0]], ...dirs.map(d => [el, d])], dirs.map((_, i) => [0, i + 1]), o);
const UP = [0, 1, 0]; const DOWN = [0, -1, 0];
const EMPTY = '#8e9aa5'; const FULL = '#c98a34';
/** Both halves of a p orbital through `p`. */
const pOrbital = (p, { long = 0.34, wide = 0.2, color = EMPTY } = {}) => [UP, DOWN].map(d => ({ p: p.map((v, i) => v + d[i] * long * 1.02), d, long, wide, color }));

/* ------------------------------------------------------------------ what joins boron trifluoride */

const BF3 = (reach = 1.34, o = {}) => star('B', 'F', trigonal, { reach, lobes: pOrbital([0, 0, 0], o) });
export const fdshortFixture = (id, at, title = 'Boron trifluoride') => instrumentFixture('fdshort', id, at, { title, cells: { ...TURN_CELLS } });
defineForm('fdshort', {
  rows: () => [turnRow(36, 84, 57.6, 9)],
  models: f => [
    { key: 'bf3', x: 2, y: 9, w: 31, h: 33, model: BF3(), yaw: yawAt(f) },
    { key: 'nh3', x: 36, y: 11, w: 26, h: 29, model: star('N', 'H', tripod(107), { reach: 1.24, lobes: [lone([0, 0, 0], UP, { long: 0.4, wide: 0.27 })] }), yaw: yawAt(f) },
    { key: 'ch4', x: 64, y: 11, w: 26, h: 29, model: star('C', 'H', tetra, { reach: 1.24 }), yaw: yawAt(f) },
    { key: 'nh4', x: 92, y: 11, w: 26, h: 29, model: star('N', 'H', tetra, { reach: 1.24 }), yaw: yawAt(f) }
  ],
  draw(ctx, F) {
    [['$\\ce{BF3}$', 17.5, '6 electrons round B'], ['$\\ce{NH3}$', 49, '1 lone pair'], ['$\\ce{CH4}$', 77, 'no lone pair'], ['$\\ce{NH4+}$', 105, 'no lone pair']].forEach(([n, x, t], i) => { tx(ctx, F, n, x, 6, 3.1, INKS.amber); tx(ctx, F, t, x, 46, 2.2, INKS.text, 'center', i ? 27 : 32); });
    tx(ctx, F, 'Gray: boron\'s empty p orbital', 17.5, 52, 1.9, INKS.dust, 'center', 34);
  }
});

/* ------------------------------------------------------------------ two lengths */

export const fdlengthFixture = (id, at, title = 'Two B–F bonds') => instrumentFixture('fdlength', id, at, { title, cells: { ...TURN_CELLS } });
defineForm('fdlength', {
  rows: () => [turnRow(36, 84, 57.6, 9)],
  models: f => [
    { key: 'bf3', x: 8, y: 9, w: 42, h: 32, model: star('B', 'F', trigonal, { reach: 1.34, lobes: [...pOrbital([0, 0, 0]), ...trigonal.flatMap(d => pOrbital(d, { long: 0.27, wide: 0.15, color: FULL }))] }), yaw: yawAt(f) },
    { key: 'bf4', x: 70, y: 9, w: 42, h: 32, model: star('B', 'F', tetra, { reach: 1.28 }), yaw: yawAt(f) }
  ],
  draw(ctx, F) {
    tx(ctx, F, '$\\ce{BF3}$', 29, 5, 3.1, INKS.amber); tx(ctx, F, '$\\ce{BF4-}$', 91, 5, 3.1, INKS.amber); tx(ctx, F, 'B–F bond: 131 pm', 29, 44.6, 2.6); tx(ctx, F, 'B–F bond: 140 pm', 91, 44.6, 2.6);
    tx(ctx, F, 'Gray: empty p orbital.  Amber: F lone pairs', 29, 51.4, 1.9, INKS.dust, 'center', 56); tx(ctx, F, 'Boron has four bonds and no empty orbital', 91, 51.4, 1.9, INKS.dust, 'center', 56);
  }
});

/* ------------------------------------------------------------------ three halides */

export const fdhalideFixture = (id, at, title = 'Boron and a halogen') => instrumentFixture('fdhalide', id, at, { title });
const HAL = [['F', '2p', 0.3, 0.19, 1.0], ['Cl', '3p', 0.43, 0.29, 1.34], ['Br', '4p', 0.52, 0.36, 1.48]];
defineForm('fdhalide', {
  models: () => HAL.map(([el, , long, wide, d], i) => ({ key: el, x: 3 + i * 39, y: 9, w: 36, h: 34, model: mol([['B', [-d / 2, 0, 0]], [el, [d / 2, 0, 0]]], [[0, 1]], { reach: 1.34, lobes: [...pOrbital([-d / 2, 0, 0], { long: 0.3, wide: 0.19 }), ...pOrbital([d / 2, 0, 0], { long, wide, color: FULL })] }), yaw: 0.16 })),
  draw(ctx, F) {
    HAL.forEach(([el, sub], i) => { const x = 21 + i * 39; tx(ctx, F, `$\\ce{B${el}3}$`, x, 5.4, 3.1, INKS.amber); tx(ctx, F, `B 2p beside ${el} ${sub}`, x, 47, 2.3); });
    tx(ctx, F, 'One bond of each is shown. Gray is boron\'s empty orbital, amber the halogen\'s filled one.', 60, 56, 2.1, INKS.dust, 'center', 114);
  }
});

/* ------------------------------------------------------------------ diborane */

/** Diborane: the two borons 1.5 apart, terminal H's in the page's own plane, the two bridging ones above and below it. */
const DIB = (() => {
  const b = 0.76; const h = 0.86; const B1 = [-b, 0, 0]; const B2 = [b, 0, 0]; const t = 0.52;
  const atoms = [['B', B1], ['B', B2], ['H', [-b - t, 0, h]], ['H', [-b - t, 0, -h]], ['H', [b + t, 0, h]], ['H', [b + t, 0, -h]], ['H', [0, 0.84, 0]], ['H', [0, -0.84, 0]]];
  return mol(atoms, [[0, 2], [0, 3], [1, 4], [1, 5], [0, 6], [1, 6], [0, 7], [1, 7]], { reach: 1.72 });
})();
const HALF = star('B', 'H', trigonal, { reach: 1.28 });
export const fddiboraneFixture = (id, at, mode, title = 'Diborane') => instrumentFixture('fddiborane', id, at, { title, mode, cells: { ...TURN_CELLS } });
defineForm('fddiborane', {
  rows: () => [turnRow(8, 50, 57.4, 9)],
  models: f => (f.props.mode === 'known'
    ? [0, 1].map(i => ({ key: `h${i}`, x: 2 + i * 27, y: 15, w: 26, h: 30, model: HALF, yaw: yawAt(f) + i }))
    : [{ key: 'dib', x: 3, y: 8, w: 52, h: 44, model: DIB, yaw: yawAt(f) - 0.42 }]),
  draw(ctx, F, f) {
    const m = f.props.mode;
    if (m === 'known') { tx(ctx, F, 'Two $\\ce{BH3}$, before they join', 29, 7.4, 2.4, INKS.dust); tx(ctx, F, '$\\ce{2 BH3 -> B2H6}$', 29, 51, 2.6); } else tx(ctx, F, '$\\ce{B2H6}$', 29, 5, 3, INKS.amber);
    column(ctx, F, 89, 58, m === 'known'
      ? [['Measured in $\\ce{B2H6}$', 12, INKS.dust, 2.3], ['6 H atoms', 23, INKS.amber, 3], ['Each B touches 4 H atoms', 34, INKS.text, 2.5], ['The H atoms are of two kinds', 44, INKS.text, 2.5], ['B does not touch B', 54, INKS.text, 2.3]]
      : m === 'count'
        ? [['Valence electrons', 13, INKS.dust, 2.3], ['B: 3     H: 1', 22, INKS.text, 2.9], ['The 4 outer B–H bonds are', 36, INKS.text, 2.4], ['ordinary single bonds', 42, INKS.text, 2.4], ['2 H atoms lie between', 53, INKS.text, 2.4]]
        : [['Each bridge: 2 electrons', 15, INKS.amber, 2.7], ['holding B, H and B', 21.5, INKS.amber, 2.7], [`Outer B–H: ${B2H6.end} pm`, 37, INKS.text, 2.6], [`Bridge B–H: ${B2H6.bridge} pm`, 47, INKS.text, 2.6]]);
  }
});

/* ------------------------------------------------------------------ aluminum chloride */

export const fdalclFixture = (id, at, title = 'Aluminum chloride') => instrumentFixture('fdalcl', id, at, { title, cells: { ...TURN_CELLS } });
const ALCL3 = star('Al', 'Cl', trigonal, { reach: 1.38, lobes: trigonal.map(d => lone(d, UP, { long: 0.26, wide: 0.17 })) });
defineForm('fdalcl', {
  rows: () => [turnRow(8, 50, 57.4, 9)],
  models: f => [{ key: 'alcl3', x: 5, y: 9, w: 48, h: 41, model: ALCL3, yaw: yawAt(f) }],
  draw(ctx, F) {
    tx(ctx, F, '$\\ce{AlCl3}$ on its own', 29, 5.4, 2.6, INKS.dust); tx(ctx, F, 'One lone pair on each Cl is shown', 29, 53.2, 2, INKS.dust);
    column(ctx, F, 89, 58, [[`$\\ce{AlCl3}$: $${AL2CL6.single}\\,\\frac{\\text{g}}{\\text{mol}}$`, 15, INKS.text, 2.6], ['The vapor just above its solid', 29, INKS.text, 2.4], [`weighs $${AL2CL6.vapour}\\,\\frac{\\text{g}}{\\text{mol}}$`, 37.5, INKS.amber, 2.9], ['Both Al atoms in its molecule', 50, INKS.text, 2.3], ['are alike', 55.5, INKS.text, 2.3]]);
  }
});

/* ------------------------------------------------------------------ the cage */

const SPOTS = Array.from({ length: 11 }, (_, i) => String(i + 2));
export const fdcageFixture = (id, at, title = 'Cage of twelve') => instrumentFixture('fdcage', id, at, { title, cells: { second: ['Second carbon', SPOTS], ...TURN_CELLS } });
const cage = second => {
  const near = Math.min(...icosa.slice(1).map(p => Math.hypot(...p.map((v, i) => v - icosa[0][i])))); const rods = []; const balls = [];
  icosa.forEach((p, i) => {
    const el = i === 0 || i === second ? 'C' : 'B'; balls.push({ p, r: 0.2, color: lookOf(el).color }, { p: p.map(v => v * 1.42), r: 0.1, color: lookOf('H').color }); rods.push({ a: p, b: p.map(v => v * 1.42), r: 0.035, color: '#9ba0a2' });
    for (let j = i + 1; j < 12; j++) if (Math.hypot(...p.map((v, k) => v - icosa[j][k])) < near * 1.05) rods.push({ a: p, b: icosa[j], r: 0.045, color: '#9ba0a2' });
  });
  return { balls, rods, lobes: [], box: null, reach: 1.56 };
};
defineForm('fdcage', {
  rows: () => [{ dial: 'second', label: 'Second C', lead: 14, labels: SPOTS, x0: 3, x1: 117, y: 2, h: 6.6 }, turnRow(8, 50, 57.4, 9)],
  models: f => [{ key: 'cage', x: 4, y: 10.5, w: 50, h: 45, model: cage(dialAt(f, 'second')), yaw: yawAt(f) }],
  draw(ctx, F, f) {
    column(ctx, F, 88, 60, [['$\\ce{C2B10H12}$', 18, INKS.amber, 3.4], ['First carbon: at the top', 30, INKS.text, 2.4], [`Second carbon: corner ${dialAt(f, 'second') + 1}`, 37, INKS.text, 2.4], ['Before this one, a cage of six:', 48, INKS.dust, 2.2], ['$\\ce{C2B4H6}$ has 2 isomers', 54, INKS.text, 2.3]]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'form:fdshort': T('Boron trifluoride', 'Boron trifluoride on the left, and three molecules it might join.'),
  'form:fdlength': T('Two B–F bonds', 'Tap a number to turn both and see boron\'s empty orbital from the side.'),
  'form:fdhalide': T('Boron and a halogen', 'One bond from each halide, with the two orbitals that stand side by side.'),
  'form:fddiborane': T('Diborane', 'Tap a number to turn it, and use the figures beside it.'),
  'form:fdalcl': T('Aluminum chloride', 'One unit of aluminum chloride, and how heavy the vapor\'s molecule is.'),
  'form:fdcage': T('Cage of twelve', 'Tap a corner to put the second carbon there, and turn the cage to compare.')
});
export { unit };
