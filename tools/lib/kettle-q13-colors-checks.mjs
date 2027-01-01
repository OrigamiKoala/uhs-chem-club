/**
 * kettle-q13-colors-checks.mjs — what `verify:learn` holds Kettle's q13-colors to (loaded by `kettle-learn-checks.mjs`).
 *
 * Every expected value is a literal worked on paper or read from a data book, never the code under test.
 */

import { benchProblems } from './kettle-ion-bench.mjs';

export async function check({ near }) {
  const bad = [];
  const q = await import('../../src/learn/quests/unit07/q13-colors.js');
  const D = await import('../../src/learn/engine/reactdata-colors.js');
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: got ${JSON.stringify(got)}, worked by hand ${JSON.stringify(want)}`); };
  const close = (what, got, want, tol = 0.005) => { if (!near(got, want, Math.abs(want) * tol)) bad.push(`${what}: got ${got}, worked by hand ${want}`); };

  // E = hc/lambda by hand: 6.626e-34 x 2.998e8 = 1.98647e-25 J m, over 671 nm and 589 nm.
  close('lithium step', D.E_LI, 2.960e-19); close('sodium step', D.gapJ(589), 3.373e-19);
  // 3d electrons counted from argon's 18: V 23-3, Mn 25-3, Fe 26-2, Cu 29-1.
  same('3d counts', [[23, 3], [25, 3], [26, 2], [29, 1], [29, 2], [30, 2], [21, 3]].map(a => D.d3(...a)), [2, 4, 6, 10, 9, 10, 0]);
  same('colorless cards', D.D_CARDS.filter(c => D.colorless(c.Z, c.q)).map(c => c.id), ['Cu1']);
  for (const t of D.D_IONS) if ((t.d === 0 || t.d === 10) !== (t.tint === null)) bad.push(`${t.ion}: its color does not agree with its 3d count`);
  // The solubility rules at 0.10 M: silver sulfate's Q is 0.1^2 x 0.1 = 1e-3, over its Ksp of 1.2e-5.
  const grid = D.METALS5.map(m => D.ANIONS4.map(a => (D.solidOf(m.id, a.id) ? 1 : 0)).join('')).join(' ');
  same('solids, K Mg Ba Pb Ag against NO3 Cl SO4 OH', grid, '0000 0001 0010 0111 0111'); same('sulfate only', D.ONLY_SULFATE, ['Ba']);
  // 50.0 x 0.0600 = 3.00 mmol; / 0.100 = 30.0 mL. Readings: 6/50, 4/60 and 2/70 of the first.
  close('end of the run', D.V_EVEN, 30.0); D.RUN.stops.forEach((v, i) => close(`reading at ${v} mL`, D.runAt(v).reading, [1, 0.5556, 0.2381][i])); close('reading at the end', 1 + D.runAt(30).reading, 1);
  for (let i = 1; i < 4; i++) { if (!(D.GROUP2[i].so4 < D.GROUP2[i - 1].so4 && D.GROUP2[i].oh > D.GROUP2[i - 1].oh)) bad.push(`group 2: ${D.GROUP2[i].id} breaks the trend`); }
  // s = sqrt(Ksp) for BaSO4 (1.1e-10), cube root of Ksp/4 for Mg(OH)2 (5.6e-12).
  close('BaSO4 solubility', D.GROUP2[3].so4, 1.05e-5, 0.3); close('Mg(OH)2 solubility', D.GROUP2[0].oh, 1.12e-4, 0.1);
  same('least soluble chromate', Object.entries(D.CHROMATES).sort((a, b) => a[1] - b[1])[0][0], 'Ba');
  same('bottle', D.BOTTLE.f, 'BaCl2'); for (const t of D.TESTS) if (t.add) { const an = { so4: 'SO4', oh: 'OH' }[t.id], want = an ? D.solidOf(D.BOTTLE.cat, an) : D.solidOf('Ag', D.BOTTLE.an); if ((t.solid || null) !== want) bad.push(`bottle, ${t.name}: shows ${t.solid}, the mixing beaker says ${want}`); }
  bad.push(...benchProblems(q, { typed: [2, 6] }));
  return bad;
}
