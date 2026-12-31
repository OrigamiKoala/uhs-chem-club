/**
 * q11-measure — every graded figure re-derived here by hand, with no code from the bench. NaCl 58.44 and Cu 63.55 g/mol from the periodic
 * table; the glassware's tolerances are class A values (ASTM E288, E969, E287); the acid's heats are the integral heats of solution of
 * sulfuric acid (about 73 kJ/mol fully diluted, about 35 kJ/mol with 1.5 mol of water per mole of acid).
 */

/** Refusals may not carry the rule a stage is asking for (1-based stages). */
export const LEAKS = {
  2: [/\btolerance\b/i, /\bexact glass/i],
  3: [/\bdissolve (it )?first\b/i, /\bmolar mass\b/i, /\bmultiply\b/i],
  4: [/\bM_?1\b/, /\bmoles\b/i, /\bdivide\b/i],
  5: [/\bmore liquid\b/i, /\bmass of liquid\b/i],
  6: [/\bfewest\b/i, /\bsignificant\b/i],
  7: [/\bfewer moles\b/i, /\bvolume\b/i],
  8: [/\bten times\b/i, /\bmultiply\b/i, /\bdilution factor\b/i],
  9: [/\bmove\b/i, /\bmissing\b/i]
};

export async function check({ q, mod, near, same, holds }) {
  const C = mod.CHECKS; const L = await import('../../../src/learn/engine/labdata.js');

  // Stage 1: the levels, and one digit past marks of 1 mL, 0.1 mL and 1 degree.
  same(C.GAUGES.map(g => g.level).join(), '36.5,12.64,23.7', `${q} stage 1 (the levels)`);
  same(C.READS.filter(r => r.at).map(r => `${r.at}:${r.label}`).join(), 'cyl:36.5 mL,bur:12.64 mL,thm:23.7 °C', `${q} stage 1 (the cards)`);
  for (const g of C.GAUGES) { const tenths = g.level / (g.minor / 10); near(tenths, Math.round(tenths), 1e-6, `${q} stage 1: ${g.title} stands on a tenth of its marks`); }

  // Stage 2: ±0.12, ±0.03, ±0.05, ±0.3 and about ±2.5 mL.
  same(['volflask', 'pipet', 'buret', 'cylinder', 'beaker'].map(id => L.GLASS[id].off).join(), '0.12,0.03,0.05,0.3,2.5', `${q} stage 2 (tolerances)`);
  for (const id of Object.keys(L.GLASS)) { const f = L.fillings(id); holds(f.length === 5 && Math.max(...f.map(Math.abs)) === L.GLASS[id].off, `${q} stage 2: a filling of the ${id} is outside its tolerance`); }
  same(C.JOBS.map(j => j.glass).join(), 'volflask,pipet,buret,cylinder,beaker', `${q} stage 2 (the jobs)`);

  // Stage 3: 0.200 x 0.2500 x 58.44 = 2.922 g; 250 mL of water on dissolved salt overshoots; filling before dissolving falls short.
  near(C.S3_G, 2.922, 1e-9, `${q} stage 3 (mass)`);
  const O = C.S3_OPS; const made = (...ids) => L.carryOut(ids.map(i => O[i]), 250);
  near(made('right', 'half', 'mark', 'turn').conc, 0.19986, 1e-4, `${q} stage 3 (molarity made)`);
  holds(made('right', 'half', 'mark', 'turn').mL === 250, `${q} stage 3: the right order does not end on the mark`);
  holds(made('right', 'half', 'pour', 'turn').over, `${q} stage 3: 125 mL and then 250 mL of water still fits the flask`);
  holds(made('right', 'mark', 'turn', 'half').under, `${q} stage 3: filling before dissolving does not leave the level below the mark`);
  holds(made('right', 'half', 'turn', 'mark').conc === null, `${q} stage 3: a flask filled last and not mixed reads as mixed`);
  near(made('heavy', 'half', 'mark', 'turn').conc, 0.8008, 1e-3, `${q} stage 3 (the heavy card)`);

  // Stage 4: 0.300 x 250.0 / 6.00 = 12.5 mL.
  near(C.ACID_ML, 12.5, 1e-9, `${q} stage 4`);

  // Stage 5: 13100 / (118 x 4.0) = 27.8 above 22; 6300 / (23 x 2.5) = 110 above 22.
  same([L.acidPour('water').T, L.acidPour('acid').T].join(), '50,132', `${q} stage 5 (temperatures)`);
  holds(!L.acidPour('water').boils && L.acidPour('acid').boils, `${q} stage 5: the wrong pour boils`);

  // Stage 6: 4.81/12.5 = 0.3848; 21.36 - 19.1 = 2.26; 0.151 x 0.02482 = 0.00374782.
  same(C.DIGIT_RIGHT.join(' | '), '0.385 g/mL | 2.3 g | 0.00375 mol', `${q} stage 6`);
  same(['0.0250', '25.00', '19.1', '0.02482'].map(L.sigFigs).join(), '3,4,3,4', `${q} stage 6 (significant figures)`);

  // Stage 7: less salt weaker, past the mark weaker, short of the mark stronger, a wet flask nothing, damp salt weaker.
  same(C.FAULT_CARDS.map(c => c.is).join(), 'weak,weak,strong,same,weak', `${q} stage 7`);
  near(L.madeWith(C.SPEC, { extraMl: 5 }).conc, 0.19594, 1e-4, `${q} stage 7 (past the mark: 0.049966 mol in 0.255 L)`);
  near(L.madeWith(C.SPEC, { lostG: 0.4 }).conc, 0.17249, 1e-4, `${q} stage 7 (damp salt: 2.52 g)`);

  // Stage 8: 0.0040 M read, 0.040 M original, 0.0040 mol, 0.2542 g, of 1.25 g = 20.3%.
  near(C.ORE_LOW, 0.004, 1e-9, `${q} stage 8 (diluted)`); near(C.ORE_PCT, 20.336, 1e-3, `${q} stage 8 (percent)`);
  holds(L.absorbance(C.ORE.conc, C.ORE.slope).dark && !L.absorbance(C.ORE_LOW, C.ORE.slope).dark, `${q} stage 8: the original must be too dark and the diluted sample readable`);

  // Stage 9: 25.00 mL of 1.00 M in 500.0 mL is 0.0500 M; the written order overfills; rinsing after the portion does not count.
  const P = C.LAST_OPS; const run = (...ids) => L.carryOut(ids.map(i => P[i]), 500);
  const right = run('rinse', 'take', 'half', 'mark', 'turn'); near(right.conc, 0.05, 1e-6, `${q} stage 9 (molarity)`); holds(right.rinsed && !right.over, `${q} stage 9: the repaired procedure fails`);
  holds(run('rinse', 'half', 'mark', 'take', 'turn').over, `${q} stage 9: the written order does not overfill the flask`);
  holds(run('take', 'rinse', 'half', 'mark', 'turn').rinsed === false, `${q} stage 9: a late rinse counts`);
}
