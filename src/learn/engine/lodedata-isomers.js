/**
 * engine/lodedata-isomers.js — the figures of Lodestone's optional bench q7-isomers (Isomers of Complexes). Pure: no drawing, no state.
 *
 * Places are `OCT_DIRS` of `lodedata.js`: +x, −x, +y, −y, +z, −z. A chelate is a pair of places joined by its own atoms. Two arrangements are
 * the same when one of the 24 turns of an octahedron lays every ligand, and every joined pair, on its like. The masses are for the salts named:
 * CrCl₃·6H₂O 266.4 g/mol and AgCl 143.3 g/mol.
 */

import { OCT_DIRS, OCT_TURNS } from './lodedata.js';

const apply = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const at = d => OCT_DIRS.findIndex(o => o.every((x, i) => Math.abs(x - d[i]) < 1e-6));
const pair = ([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** Where each place goes under a turn. */
const MOVES = OCT_TURNS.map(m => OCT_DIRS.map(d => at(apply(m, d))));
export const moved = (g, map) => { const lig = []; g.lig.forEach((l, i) => { lig[map[i]] = l; }); return { lig, links: (g.links || []).map(([a, b]) => [map[a], map[b]]) }; };
/** The mirror image, in a mirror standing across x. */
export const mirrored = g => moved(g, [1, 0, 2, 3, 4, 5]);
/** How a turned arrangement lies on another: ligands on their like, and joined pairs on joined pairs. */
export function overlay(a, b) { const has = new Set((a.links || []).map(pair)); return { atoms: a.lig.filter((l, i) => l === b.lig[i]).length, links: (b.links || []).filter(l => has.has(pair(l))).length }; }
export function bestTurn(a, b) {
  let best = null; let fits = 0; const full = 6 + (a.links || []).length;
  for (const map of MOVES) { const t = moved(b, map); const o = overlay(a, t); const score = o.atoms + o.links; if (score === full) fits += 1; if (!best || score > best.score) best = { score, ...o, turned: t }; }
  return { ...best, fits, same: best.score === full };
}
export const hasTwin = g => !bestTurn(g, mirrored(g)).same;

export const NAMED = Object.freeze([
  { ce: '[Co(NH3)6]Cl3', metal: 'Co', q: 3, lig: ['nh3', 'nh3', 'nh3', 'nh3', 'nh3', 'nh3'], out: '3 $\\ce{Cl-}$', name: 'hexaamminecobalt(III) chloride' },
  { ce: '[Cr(H2O)4Cl2]Br', metal: 'Cr', q: 3, lig: ['h2o', 'h2o', 'h2o', 'h2o', 'cl', 'cl'], out: '1 $\\ce{Br-}$', name: 'tetraaquadichloridochromium(III) bromide' },
  { ce: 'K3[Fe(CN)6]', metal: 'Fe', q: 3, lig: ['cn', 'cn', 'cn', 'cn', 'cn', 'cn'], out: '3 $\\ce{K+}$', name: 'potassium hexacyanidoferrate(III)' },
  { ce: '[Co(NH3)4Cl2]Cl', metal: 'Co', q: 3, lig: ['nh3', 'nh3', 'nh3', 'nh3', 'cl', 'cl'], out: '1 $\\ce{Cl-}$', name: null }
]);

/** Which places a count of ligands fills, so like ligands stay together. */
export function buildLigands(nh3, cl) { const l = [...new Array(cl).fill('cl'), ...new Array(nh3).fill('nh3')].slice(0, 6); const order = [4, 5, 0, 1, 2, 3]; const out = new Array(6).fill(''); l.forEach((x, i) => { out[order[i]] = x; }); return out; }
export const PT_CHARGE = 4;

export const HYDRATES = Object.freeze([{ name: 'Violet', g: 2.664, agcl: 4.299, tint: '#7b6a9c', f: 'Cr(H2O)6 3+' }, { name: 'Pale green', g: 2.664, agcl: 2.866, tint: '#8fb08a', f: 'Cr(H2O)6 3+' }]);
export const M_SALT = 266.4; export const M_AGCL = 143.3;
export const inside = h => 3 - Math.round((h.agcl / M_AGCL) / (h.g / M_SALT));

export const FAC = Object.freeze(['cl', 'nh3', 'cl', 'nh3', 'cl', 'nh3']);

const EN = 'en';
export const PAIRS = Object.freeze([
  { id: 'trans', tex: 'trans, two en', metal: 'Co', q: 3, lig: [EN, EN, EN, EN, 'cl', 'cl'], links: [[0, 2], [1, 3]] },
  { id: 'four', tex: 'cis, four $\\ce{NH3}$', metal: 'Co', q: 3, lig: ['cl', 'nh3', 'cl', 'nh3', 'nh3', 'nh3'], links: [] },
  { id: 'cis', tex: 'cis, two en', metal: 'Co', q: 3, lig: ['cl', EN, 'cl', EN, EN, EN], links: [[1, 4], [3, 5]] }
]);

/** One form of M(NH₃)₂(H₂O)₂Cl₂ from which pairs stand opposite; null where the last pair has no choice. */
export function formOf(a, b, c) {
  const n = a + b + c; if (n === 2) return null;
  const set = (list) => { const l = new Array(6).fill(''); list.forEach(([i, k]) => { l[i] = k; }); return { lig: l, links: [] }; };
  if (n === 3) return set([[0, 'nh3'], [1, 'nh3'], [2, 'h2o'], [3, 'h2o'], [4, 'cl'], [5, 'cl']]);
  if (n === 0) return set([[0, 'nh3'], [2, 'nh3'], [1, 'h2o'], [4, 'h2o'], [3, 'cl'], [5, 'cl']]);
  const [top, p, q] = a ? ['nh3', 'h2o', 'cl'] : b ? ['h2o', 'nh3', 'cl'] : ['cl', 'nh3', 'h2o'];
  return set([[4, top], [5, top], [0, p], [2, p], [1, q], [3, q]]);
}
export const FORMS = (() => { let n = 0; for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) { const g = formOf(a, b, c); if (g) n += hasTwin(g) ? 2 : 1; } return n; })();
