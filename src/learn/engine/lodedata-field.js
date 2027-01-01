/**
 * engine/lodedata-field.js — the figures of Lodestone's optional bench q8-field (Reading the Field). Pure: no drawing, no state.
 *
 * WHERE THE NUMBERS COME FROM. Octahedral splittings in cm⁻¹ (standard tables): Cr(III) with F⁻ 15 060, H₂O 17 400, NH₃ 21 550, CN⁻ 26 600;
 * Co(III) with H₂O 18 200 (the band at 606 nm), NH₃ 475 nm, CN⁻ 311 nm (their own measured bands); the hexaammines of Co(III) 22 900,
 * Rh(III) 34 100 and Ir(III) 41 000. Metallic radii (12-coordinate) Ti 147, Zr 160, Hf 159 pm; six-coordinate radii of the 3+ ions of the
 * lanthanides after Shannon. Magnetic measurements of the tetrahalogeno and tetracyano ions are the textbook ones.
 */

export const nmOf = cm => 1e7 / cm;
export const kJOf = cm => (cm * 0.0119627);

export const CR = Object.freeze([
  { id: 'f', tex: '$\\ce{F-}$', nm: Math.round(nmOf(15060)), tint: '#6f9c6a', sp: 'CrF6 3-' }, { id: 'h2o', tex: '$\\ce{H2O}$', nm: Math.round(nmOf(17400)), tint: '#7b6a9c', sp: 'Cr(H2O)6 3+' },
  { id: 'nh3', tex: '$\\ce{NH3}$', nm: Math.round(nmOf(21550)), tint: '#cfa83e', sp: 'Cr(NH3)6 3+' }, { id: 'cn', tex: '$\\ce{CN-}$', nm: Math.round(nmOf(26600)), tint: '#ddd6a4', sp: 'Cr(CN)6 3-' }
]);
export const CO = Object.freeze([{ id: 'A', nm: 311, tint: '#dcd79c', sp: 'Co(CN)6 3-' }, { id: 'B', nm: 606, tint: '#5f86b8', sp: 'Co(H2O)6 3+' }, { id: 'C', nm: 475, tint: '#d9a03a', sp: 'Co(NH3)6 3+' }]);

/** The five d orbitals: where their main lobes point. */
const s = Math.SQRT1_2;
const plane = (u, v) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [0, 1, 2].map(i => a * s * u[i] + b * s * v[i]));
const X = [1, 0, 0]; const Y = [0, 1, 0]; const Z = [0, 0, 1];
export const ORB = Object.freeze([
  { id: 'x2y2', tex: '$d_{x^2-y^2}$', dirs: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] }, { id: 'z2', tex: '$d_{z^2}$', dirs: [[0, 0, 1], [0, 0, -1]] },
  { id: 'xy', tex: '$d_{xy}$', dirs: plane(X, Y) }, { id: 'xz', tex: '$d_{xz}$', dirs: plane(X, Z) }, { id: 'yz', tex: '$d_{yz}$', dirs: plane(Y, Z) }
]);
const t = 1 / Math.sqrt(3);
export const FRAMES = Object.freeze({ tet: [[t, t, t], [-t, -t, t], [-t, t, -t], [t, -t, -t]], sq: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] });
/** Degrees from a main lobe to the ligand nearest it. */
export const nearest = (orb, frame) => { let best = 180; for (const l of orb.dirs) for (const d of FRAMES[frame]) { const c = l[0] * d[0] + l[1] * d[1] + l[2] * d[2]; best = Math.min(best, (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI); } return best; };

/** Levels in arbitrary height (0 to 1) and how many orbitals share each. */
export const LEVELS = Object.freeze({
  sq: [{ y: 0.06, n: 2, name: '$d_{xz},\\,d_{yz}$' }, { y: 0.24, n: 1, name: '$d_{z^2}$' }, { y: 0.42, n: 1, name: '$d_{xy}$' }, { y: 0.98, n: 1, name: '$d_{x^2-y^2}$' }],
  tet: [{ y: 0.34, n: 2, name: '$d_{z^2},\\,d_{x^2-y^2}$' }, { y: 0.6, n: 3, name: '$d_{xy},\\,d_{xz},\\,d_{yz}$' }]
});
/** Lowest first; within a level one in each before any pair (the gaps here are either tiny or far wider than the cost of pairing). */
export function fill(levels, N) { const out = levels.map(l => new Array(l.n).fill(0)); let left = N; for (const row of out) for (const pass of [1, 2]) for (let i = 0; i < row.length && left; i++) if (row[i] < pass) { row[i] += 1; left -= 1; } return out; }
export const unpairedIn = occ => occ.flat().filter(o => o === 1).length;
export const NI_TET = unpairedIn(fill(LEVELS.tet, 8));

export const GROUP9 = Object.freeze([{ el: 'Co', cm: 22900 }, { el: 'Rh', cm: 34100 }, { el: 'Ir', cm: 41000 }]);
export const CHLORIDES = Object.freeze([{ el: 'Ni', shape: 'tetrahedron', un: 2 }, { el: 'Pd', shape: 'flat square', un: 0 }, { el: 'Pt', shape: '?', un: null }]);

export const CARBONYLS = Object.freeze([{ el: 'Cr', own: 6, co: 6 }, { el: 'Ni', own: 10, co: 4 }, { el: 'Fe', own: 8, co: 5 }]);

export const LN = Object.freeze([[57, 103.2, 'La'], [58, 101, 'Ce'], [59, 99, 'Pr'], [60, 98.3, 'Nd'], [61, 97, 'Pm'], [62, 95.8, 'Sm'], [63, 94.7, 'Eu'], [64, 93.8, 'Gd'], [65, 92.3, 'Tb'], [66, 91.2, 'Dy'], [67, 90.1, 'Ho'], [68, 89, 'Er'], [69, 88, 'Tm'], [70, 86.8, 'Yb'], [71, 86.1, 'Lu']]);
export const GROUP4 = Object.freeze([['Ti', 147], ['Zr', 160], ['Hf', 159]]);
