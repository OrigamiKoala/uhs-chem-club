/**
 * kettle-q15-metals-checks.mjs — what `verify:learn` holds Kettle's q15-metals to (loaded by `kettle-learn-checks.mjs`).
 *
 * Every expected value is a literal worked on paper or read from a data book, never the code under test.
 */

import { benchProblems } from './kettle-ion-bench.mjs';

export async function check({ near }) {
  const bad = [];
  const q = await import('../../src/learn/quests/unit07/q15-metals.js');
  const D = await import('../../src/learn/engine/reactdata-metals.js');
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: got ${JSON.stringify(got)}, worked by hand ${JSON.stringify(want)}`); };
  const close = (what, got, want, tol = 0.005) => { if (!near(got, want, Math.abs(want) * tol)) bad.push(`${what}: got ${got}, worked by hand ${want}`); };

  if (!(D.ALKALI[0].ie > D.ALKALI[1].ie && D.ALKALI[1].ie > D.ALKALI[2].ie)) bad.push('the ionization energies do not fall down the group');
  same('cards easier to ionize than potassium', ['Mg', 'Ca', 'Rb'].filter(k => D.IE_CARDS[k] < D.ALKALI[2].ie), ['Rb']);
  // 0.0200 mol each: Li 0.139 -> 0.299, Na 0.460 -> 0.780, K 0.782 -> 1.422 g.
  same('masses', D.BURNED.map(b => [b.metal, b.after]), [[0.139, 0.299], [0.46, 0.78], [0.782, 1.422]]); D.BURNED.forEach((b, i) => close(`oxygen for each ${b.id}`, D.oxygenPer(b), [0.5, 1, 2][i]));
  // 0.729/24.31 = 0.0300 mol; /3 x 2 = 0.0200. 0.0200 x 3/2 = 0.0300.
  close('ammonia', D.N_NH3, 0.0200); close('hydrogen', D.N_H2, 0.0300); close('hydrogen from zinc', D.hydrogenFrom(0.02, 2), 0.0200);
  D.DIAG.forEach((d, i) => close(`charge over radius, ${d.id}`, D.density(d), [2.778, 5.556, 4.444][i]));
  same('carbonates', D.CARBONATES.map(D.bandOf), ['mid', 'mid', 'low', 'mid', 'high']); same('won', D.TO_WIN.map(D.wayOf), ['current', 'carbon', 'current', 'heat']);
  const two = D.CARBONATES.filter(c => c.q === 2).sort((a, b) => a.pm - b.pm); for (let i = 1; i < two.length; i++) if (!(two[i].T > two[i - 1].T)) bad.push(`${two[i].f}: larger ion, yet no more heat`);
  bad.push(...benchProblems(q, { typed: [3, 5], predict: [4, 6] }));
  return bad;
}
