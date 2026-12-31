/**
 * engine/phdata-forms.js — the figures of Verdigris's optional bench q10-polyprotic (More Than One Proton). Pure: no drawing, no state.
 *
 * Carbonic acid Ka 4.3e-7 and 4.7e-11, phosphoric acid Ka 7.5e-3, 6.2e-8 and 4.8e-13 (textbook values at 25 °C; the carbonate step is
 * `phdata.js`'s). Every pKa is worked out from its Ka. Activities are taken as concentrations.
 */

import { ACIDS, BASES, KW25 } from './phdata.js';

const p = v => -Math.log10(v);

/* ---- carbonic acid */
export const CARBONIC = Object.freeze({ Ka: [4.3e-7, 4.7e-11], c: 0.040, salt: 0.10 });
export const PKA_C = CARBONIC.Ka.map(p);
export const H_FIZZ = (-CARBONIC.Ka[0] + Math.sqrt(CARBONIC.Ka[0] ** 2 + 4 * CARBONIC.Ka[0] * CARBONIC.c)) / 2;
export const CO3_FIZZ = (CARBONIC.Ka[1] * H_FIZZ) / H_FIZZ;
export const PH_MIDDLE = (PKA_C[0] + PKA_C[1]) / 2;

/* ---- phosphoric acid */
export const PHOSPHORIC = Object.freeze({ Ka: [7.5e-3, 6.2e-8, 4.8e-13] });
export const PKA_P = PHOSPHORIC.Ka.map(p);
export const FORMS_P = Object.freeze(['H3PO4', 'H2PO4-', 'HPO4 2-', 'PO4 3-']);
/** The share of each form of an acid with these Ka at a pH, most protons first. */
export function shares(Ka, pH) {
  const h = 10 ** -pH; const w = [1]; for (const k of Ka) w.push((w[w.length - 1] * k) / h);
  const sum = w.reduce((a, b) => a + b, 0); return w.map(v => v / sum);
}
/** Phosphoric acid poured into its salt with one proton left: each pair makes two of the form between them. */
export const MIXED = Object.freeze({ acid: 0.020, base: 0.050 });
export const AFTER_MIX = Object.freeze({ h2po4: 2 * MIXED.acid, hpo4: MIXED.base - MIXED.acid });
export const PH_MIX = PKA_P[1] + Math.log10(AFTER_MIX.hpo4 / AFTER_MIX.h2po4);

/* ---- a strong and a weak acid under one burette */
export const BOTH = Object.freeze({ mL: 25.0, hcl: 0.060, acetic: 0.100, naoh: 0.100, Ka: ACIDS.acetic.Ka });
export const V_STRONG = (BOTH.hcl * BOTH.mL) / BOTH.naoh;
export const V_BOTH = V_STRONG + (BOTH.acetic * BOTH.mL) / BOTH.naoh;
/** The pH once `v` mL of base is in: the charges balance. */
export function bothPH(v) {
  const V = BOTH.mL + v; const cl = (BOTH.hcl * BOTH.mL) / V; const ac = (BOTH.acetic * BOTH.mL) / V; const na = (BOTH.naoh * v) / V;
  let lo = 0; let hi = 14;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; const h = 10 ** -m; if (na + h - KW25 / h - cl - (ac * BOTH.Ka) / (BOTH.Ka + h) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/* ---- ammonium salts of three weak acids */
export const KB_NH3 = BASES.nh3.Kb;
export const SALTS = Object.freeze([
  { id: 'f', salt: 'NH4F', anion: 'F-', acid: 'HF', Ka: ACIDS.hf.Ka },
  { id: 'ac', salt: 'CH3COONH4', anion: 'CH3COO-', acid: 'CH3COOH', Ka: ACIDS.acetic.Ka },
  { id: 'cn', salt: 'NH4CN', anion: 'CN-', acid: 'HCN', Ka: ACIDS.hcn.Ka }
].map(s => Object.freeze({ ...s, side: Math.abs(s.Ka / KB_NH3 - 1) < 0.01 ? 'neutral' : s.Ka > KB_NH3 ? 'acidic' : 'basic', pH: 7 + (p(s.Ka) - p(KB_NH3)) / 2 })));

/* ---- a tally of one small sample of sodium hydrogen carbonate solution */
export const TALLY = Object.freeze({ na: 10, h2co3: 2, hco3: 6, co3: 2 });

/* ---- almost no acid */
export const TRACE = Object.freeze({ c: 1.0e-8 });
export const H_TRACE = (TRACE.c + Math.sqrt(TRACE.c ** 2 + 4 * KW25)) / 2;
export const PH_TRACE = p(H_TRACE);
