/**
 * kettle-q14-tests-checks.mjs — what `verify:learn` holds Kettle's q14-tests to (loaded by `kettle-learn-checks.mjs`).
 *
 * Every expected value is a literal worked on paper or read from a data book, never the code under test.
 */

import { benchProblems } from './kettle-ion-bench.mjs';

export async function check({ near }) {
  const bad = [];
  const q = await import('../../src/learn/quests/unit07/q14-tests.js');
  const D = await import('../../src/learn/engine/reactdata-tests.js');
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: got ${JSON.stringify(got)}, worked by hand ${JSON.stringify(want)}`); };
  const close = (what, got, want, tol = 0.005) => { if (!near(got, want, Math.abs(want) * tol)) bad.push(`${what}: got ${got}, worked by hand ${want}`); };

  // 3.00e-3 x 143.3 = 0.430 g; 2.00e-3 x 278.1 = 0.556 g.
  close('dry solid', D.M_TOTAL, 0.986); close('after hot water', D.M_AFTER_HOT, 0.430); close('lead', D.N_PB, 2.00e-3);
  same('falls with chloride', D.CHLORIDE.filter(c => c.solid).map(c => c.id), ['Ag', 'Pb']);
  same('sulfide', [D.SULFIDE.Cu.acid, D.SULFIDE.Zn.acid, D.SULFIDE.Zn.base], ['CuS', null, 'ZnS']);
  // 20.0 x 0.100 = 2.00 mmol: most solid at 6.00/0.500 = 12.0 mL, clear at 8.00/0.500 = 16.0 mL.
  close('most solid', D.V_MOST, 12.0); close('clear again', D.V_CLEAR, 16.0);
  close('solid at 6 mL', D.alAt(6).solid, 1.00); close('solid at 12 mL', D.alAt(12).solid, 2.00); close('solid at 14 mL', D.alAt(14).solid, 1.00); close('solid at 16 mL', 1 + D.alAt(16).solid, 1);
  same('soft and hard', D.NEW_IONS.map(i => i.id + D.fallsWith(i)), ['HgS', 'ScOH', 'CdS', 'BeOH']); for (const i of D.SEEN) if (D.fallsWith(i) !== i.with) bad.push(`${i.id}: the rule and the table disagree`);
  // Outermost electrons: Mg 2+ and Al 3+ as neon's 8, Sc 3+ as argon's 8, Be 2+ as helium's 2; Ag+, Cd 2+ and Hg 2+ are d10 over s2p6, 18; Pb 2+ two more.
  same('outermost electrons', [...D.SEEN, ...D.NEW_IONS].map(i => i.outer), [8, 8, 18, 20, 18, 8, 18, 2]);
  same('what each reagent takes, in order', D.train(['HCl', 'acid', 'base', 'CO3']), [['Ag'], ['Cd'], ['Mn'], ['Ba']]);
  // Of the 24 orders of four reagents only one takes one ion at a time.
  const all = (left, got = []) => (left.length ? left.flatMap(r => all(left.filter(x => x !== r), [...got, r])) : [got]); same('orders that work', all(['HCl', 'acid', 'base', 'CO3']).filter(D.onePer).length, 1);
  bad.push(...benchProblems(q, { typed: [2, 4] }));
  return bad;
}
