/**
 * kits/ph-atoms.js — the molecules and ions of Verdigris drawn atom by atom, each sphere carrying its element.
 *
 * `drawSpecies(ctx, F, key, x, y, u)` draws one species centred at (x, y) in table units; `u` is the radius of its heavy atom. Every sphere goes
 * through `ball`, so at 3D On the same atoms stand up as solid spheres (`ph-3d.js`). `flip` mirrors a species left to right, so the atom that
 * gives or takes a proton can face its partner. `protonSite` says where that proton sits: on the right of a species, on the left of a flipped one.
 *
 * The names are printed under the species by `nameSpecies`, as typeset formulas.
 */

import { ball, put } from './ph-flask.js';
import { PLATE_COLORS } from '../../engine/plates.js';

export const EL = { H: '#efe8da', O: '#c45448', N: '#5c78a8', C: '#6c665e', Cl: '#78a142', F: '#96b562', S: '#c2a83e', Na: '#a3705f', K: '#9c86a8', Mg: '#b08d57', Ag: '#a9adb0' };
const HR = 0.5;
const D = 1.3;
const at = (deg, d = D) => [Math.cos((deg * Math.PI) / 180) * d, Math.sin((deg * Math.PI) / 180) * d];
const hs = (...degs) => degs.map(a => ['H', ...at(a), HR]);
const methyl = x => [['H', x - 0.55, -1.0, HR], ['H', x - 1.15, 0.15, HR], ['H', x - 0.35, 1.1, HR], ['C', x, 0, 0.85]];
const carboxyl = [['C', -0.35, -0.05, 0.8], ['O', 0.25, -1.4, 0.85], ['O', 0.8, 0.85, 0.85]];

const sulfite = [['O', 0, -1.6, 0.95], ['O', 1.5, 0.6, 0.95], ['O', -1.5, 0.6, 0.95], ['S', 0, 0, 1.05]];

/**
 * Atoms as [element, dx, dy, radius] in units of the heavy atom's radius; `proton`: the place of the proton this species gives (already among
 * the atoms of a donor) or takes. No hydrogen sits straight behind its heavy atom, where 3D would hide it.
 */
const SPECIES = {
  'H3O+': { tex: '\\ce{H3O+}', atoms: [...hs(105, -155), ['O', 0, 0, 1], ['H', D, 0, HR]], proton: [D, 0] },
  'H2O': { tex: '\\ce{H2O}', atoms: [...hs(105, -155), ['O', 0, 0, 1]], proton: [D, 0] },
  // Water made from OH⁻: its new proton on the side that faced the acid, its own on the near side.
  'H2O*': { tex: '\\ce{H2O}', atoms: [...hs(115), ['O', 0, 0, 1], ['H', D, 0, HR]], proton: [D, 0] },
  'OH-': { tex: '\\ce{OH-}', atoms: [...hs(115), ['O', 0, 0, 1]], proton: [D, 0] },
  'CH3COOH': { tex: '\\ce{CH3COOH}', atoms: [...methyl(-1.9), ...carboxyl, ['H', 2.05, 0.85, HR]], proton: [2.05, 0.85] },
  'CH3COO-': { tex: '\\ce{CH3COO-}', atoms: [...methyl(-1.9), ...carboxyl], proton: [2.05, 0.85] },
  'NH3': { tex: '\\ce{NH3}', atoms: [...hs(65, 135, -160), ['N', 0, 0, 1]], proton: [D, 0] },
  'NH4+': { tex: '\\ce{NH4+}', atoms: [...hs(65, 135, -160), ['N', 0, 0, 1], ['H', D, 0, HR]], proton: [D, 0] },
  'NO3-': { tex: '\\ce{NO3-}', atoms: [['O', ...at(-30, 1.45), 0.85], ['O', ...at(90, 1.45), 0.85], ['O', ...at(210, 1.45), 0.85], ['N', 0, 0, 0.8]] },
  'HF': { tex: '\\ce{HF}', atoms: [['F', 0, 0, 1], ['H', D, 0, HR]], proton: [D, 0] },
  'F-': { tex: '\\ce{F-}', atoms: [['F', 0, 0, 1]], proton: [D, 0] },
  'Na+': { tex: '\\ce{Na+}', atoms: [['Na', 0, 0, 0.85, 'Na⁺']] },
  'K+': { tex: '\\ce{K+}', atoms: [['K', 0, 0, 1.05, 'K⁺']] },
  'Mg+2': { tex: '\\ce{Mg^{2+}}', atoms: [['Mg', 0, 0, 1.05, 'Mg²⁺']] },
  'Ag+': { tex: '\\ce{Ag+}', atoms: [['Ag', 0, 0, 1.15, 'Ag⁺']] },
  'CO3-2': { tex: '\\ce{CO3^{2-}}', atoms: [['O', ...at(-30, 1.45), 0.85], ['O', ...at(90, 1.45), 0.85], ['O', ...at(210, 1.45), 0.85], ['C', 0, 0, 0.8]], proton: [2.4, -0.72] },
  'HCO3-': { tex: '\\ce{HCO3-}', atoms: [['O', ...at(-30, 1.45), 0.85], ['O', ...at(90, 1.45), 0.85], ['O', ...at(210, 1.45), 0.85], ['C', 0, 0, 0.8], ['H', 2.4, -0.72, HR]], proton: [2.4, -0.72] },
  'SO4-2': { tex: '\\ce{SO4^{2-}}', atoms: [['O', ...at(-45, 1.5), 0.95], ['O', ...at(45, 1.5), 0.95], ['O', ...at(135, 1.5), 0.95], ['O', ...at(-135, 1.5), 0.95], ['S', 0, 0, 1.05]] },
  // Sulfurous acid has an H on each side: `HSO3-` drawn flipped is what is left when the right-hand one has gone.
  'H2SO3': { tex: '\\ce{H2SO3}', atoms: [...sulfite, ['H', 2.55, 1.25, HR], ['H', -2.55, 1.25, HR]], proton: [2.55, 1.25] },
  'HSO3-': { tex: '\\ce{HSO3-}', atoms: [...sulfite, ['H', 2.55, 1.25, HR]], proton: [2.55, 1.25] },
  'SO3-2': { tex: '\\ce{SO3^{2-}}', atoms: [...sulfite] },
  'Cl-': { tex: '\\ce{Cl-}', atoms: [['Cl', 0, 0, 1.15, 'Cl⁻']] }
};
/** What a species is once its proton has gone, and once it has taken one. */
export const GIVES = { 'H3O+': 'H2O', 'CH3COOH': 'CH3COO-', 'NH4+': 'NH3', 'HF': 'F-' };
export const TAKES = { 'OH-': 'H2O*', 'CH3COO-': 'CH3COOH', 'NH3': 'NH4+', 'F-': 'HF', 'H2O': 'H3O+' };

export const speciesTex = key => `$${SPECIES[key].tex}$`;

export function drawSpecies(ctx, F, key, x, y, u, { flip = false } = {}) {
  const m = flip ? -1 : 1;
  for (const [el, dx, dy, r, label] of SPECIES[key].atoms) ball(ctx, F.x(x + m * dx * u), F.y(y + dy * u), F.len(r * u), EL[el], label || el);
}

export function protonSite(key, x, y, u, { flip = false } = {}) {
  const [dx, dy] = SPECIES[key].proton;
  return { x: x + (flip ? -1 : 1) * dx * u, y: y + dy * u };
}

/** A proton on its way between two species: an H sphere marked with its charge. */
export function drawProton(ctx, F, a, b, t, u) {
  ball(ctx, F.x(a.x + (b.x - a.x) * t), F.y(a.y + (b.y - a.y) * t), F.len(HR * u * 1.1), EL.H, 'H⁺');
}

export function nameSpecies(ctx, F, key, x, y, size, color = PLATE_COLORS.text) {
  put(ctx, speciesTex(key), F.x(x), F.y(y), F.size(size, 6.4), { color, weight: 700 });
}

/**
 * The end of an indicator molecule that holds its H⁺: a ring of carbons, then the O (phenolphthalein) or N (methyl orange) the H⁺ sits on.
 * `dye` is `{ pKa, on, held, bare }`: how tightly it holds, that atom, and the ring's ink with and without the H⁺. `turned` says the ring shows its second colour.
 */
export const INDICATOR_DYE = {
  'methyl orange': { pKa: 3.47, on: 'N', held: '#c0392b', bare: '#d8c43a' },
  phenolphthalein: { pKa: 9.4, on: 'O', held: '#7d766b', bare: '#e54894' }
};
const RING = [90, 150, 210, 270, 330, 30].map(a => at(a, 1.05));
const DYE_X = -1.3; const DYE_ON = [1.0, 0];
export function drawDye(ctx, F, dye, held, x, y, u, turned) {
  const ink = turned ? dye.bare : dye.held;
  for (const [dx, dy] of RING) ball(ctx, F.x(x + (DYE_X + dx) * u), F.y(y + dy * u), F.len(0.62 * u), ink, 'C');
  ball(ctx, F.x(x + DYE_ON[0] * u), F.y(y), F.len(0.9 * u), EL[dye.on], dye.on);
  if (held) { const q = dyeProton(x, y, u); ball(ctx, F.x(q.x), F.y(q.y), F.len(HR * u), EL.H, 'H'); }
}
export const dyeProton = (x, y, u) => ({ x: x + (DYE_ON[0] + 1.2) * u, y });
