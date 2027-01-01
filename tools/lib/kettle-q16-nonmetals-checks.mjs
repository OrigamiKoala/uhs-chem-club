/**
 * kettle-q16-nonmetals-checks.mjs — what `verify:learn` holds Kettle's q16-nonmetals to (loaded by `kettle-learn-checks.mjs`).
 *
 * Every expected value is a literal worked on paper or read from a data book, never the code under test.
 */

import { benchProblems } from './kettle-ion-bench.mjs';

export async function check({ near }) {
  const bad = [];
  const q = await import('../../src/learn/quests/unit07/q16-nonmetals.js');
  const D = await import('../../src/learn/engine/reactdata-nonmetals.js');
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: got ${JSON.stringify(got)}, worked by hand ${JSON.stringify(want)}`); };
  const close = (what, got, want, tol = 0.005) => { if (!near(got, want, Math.abs(want) * tol)) bad.push(`${what}: got ${got}, worked by hand ${want}`); };

  same('new oxides', D.NEW_OXIDES.map(o => o.id + D.eatsLike(o)), ['Gaboth', 'Sebase', 'Sracid']); same('bromine sets free', D.MADE2, ['I']);
  same('displacement', [D.displaces('Cl', 'Br'), D.displaces('Cl', 'I'), D.displaces('I', 'Br'), D.displaces('Br', 'Cl')], [true, true, false, false]);
  // 3 Cl2 + 6 OH- -> 5 Cl- + ClO3- + 3 H2O.
  same('chloride for each chlorate', D.CL_PER_CLO3, 5); same('oxidation number kept', D.HALIDES.map(h => h.acid), ['H3PO3', 'H2SO3', 'H3PO4']); same('phosphorus acids', D.ACID_OX, { H3PO4: 5, H3PO3: 3, H3PO2: 1, PH3: -3 });
  for (const h of D.HALIDES) if (h.id !== 'SOCl2' && D.ACID_OX[h.acid] !== h.ox) bad.push(`${h.id}: its acid does not keep the oxidation number`);
  // 0.0300 x 2 = 0.0600 mol of electrons: 0.0600 NO2, 0.0200 NO.
  close('NO2', D.N_NO2, 0.0600); close('NO', D.N_NO, 0.0200);
  // 0.400/16.00 = 0.0250 mol O over 0.310/30.97 = 0.0100 mol P; no other card comes within 1% of a whole or half number.
  close('oxygen for each phosphorus', D.oxygenEach('P'), 2.5); for (const id of ['S', 'I', 'Cu']) { const r = D.oxygenEach(id) * 2; if (Math.abs(r - Math.round(r)) < 0.02 * r) bad.push(`the powder's masses would fit ${id} as well`); }
  bad.push(...benchProblems(q, { typed: [3, 5] }));
  return bad;
}
