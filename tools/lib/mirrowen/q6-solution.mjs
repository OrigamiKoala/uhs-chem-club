/**
 * q6-solution — every graded figure re-derived here by hand, with no code from the bench. Sources: molar masses from the periodic table
 * (NaCl 58.44, CaCl2 110.98, sucrose 342.30 g/mol), enthalpies of solution from the CRC Handbook (NaCl +3.9, KCl +17.2, CaCl2 -81.3,
 * NH4NO3 +25.7 kJ/mol), c of water 4.184 J/(g K), N_A = 6.022e23, and the solubility table of the CRC.
 */

/** Refusals may not carry the rule a stage is asking for (1-based stages). */
export const LEAKS = {
  1: [/\bsolut/i, /\bsolvent\b/i, /\bhomogeneous\b/i, /\buniform/i],
  2: [/\b0\.4\d*\b/, /\bdivide\b/i, /\bper litre\b/i],
  3: [/\b75(\.0)?\b/, /\bM1V1\b/i, /\bmultiply\b/i, /\bdivide\b/i],
  5: [/\bthree\b/i, /\b3\b/, /\b0\.3\d?\b/, /\bions?\b/i],
  6: [/\blike\b/i, /\bpolar/i, /\bcharge/i, /\bmiscible\b/i],
  7: [/\bunits?\b/i, /\bformula\b/i, /\bper\b/i, /\bthree (particles|ions)\b/i]
};

export async function check({ q, mod, MD, near, same, holds, start, done }) {
  const CK = mod.CHECKS;
  const SOL = MD.SOLUTES;

  // Molar masses as worked from the periodic table (Na 22.990 + Cl 35.45; Ca 40.078 + 2 Cl; C12H22O11).
  near(SOL.NaCl.M, 22.990 + 35.45, 0.02, `${q}: M of NaCl`);
  near(SOL.CaCl2.M, 40.078 + 2 * 35.45, 0.02, `${q}: M of CaCl2`);
  near(SOL.sugar.M, 12 * 12.011 + 22 * 1.008 + 11 * 15.999, 0.05, `${q}: M of sucrose`);

  // Stage 2: 5.85 g / 58.44 g/mol = 0.1001 mol in 0.400 L = 0.2503 mol/L (worked by hand), a volume the dial (100, 250, 500) lacks.
  near(CK.M_ASKED, (5.85 / 58.44) / 0.4, 1e-9, `${q} stage 2 (molarity)`);
  holds(CK.M_ASKED > 0.24 && CK.M_ASKED < 0.26, `${q} stage 2: the molarity is not 0.250`);
  // Stage 3: M1 V1 = M2 V2, 2.00 x 25 = 0.500 x 100 -> 75 mL of water to add.
  near(CK.V_ASKED, (2.0 * 25 / 0.5) - 25, 1e-9, `${q} stage 3 (dilution water added)`);
  holds(!CK.WATER_STEPS.includes(CK.V_ASKED), `${q} stage 3: the answer is a step on the button, so it could be found by hunting`);
  holds(CK.WATER_STEPS.some(s => s < CK.V_ASKED) && CK.WATER_STEPS.some(s => s > CK.V_ASKED), `${q} stage 3: the answer does not lie between two pour steps`);
  // Stage 5: 0.100 mol x 3 particles = 0.300 mol of particles.
  near(CK.N_ASKED, 0.1 * 3, 1e-9, `${q} stage 5 (moles of particles)`);
  holds(Math.abs(CK.N_ASKED - 0.1) > 0.1, `${q} stage 5: counting formula units alone passes`);
  // Stage 6: solubility (CRC): salt and sugar mix with water and not hexane; wax the reverse; acetone mixes with both.
  const WANT = { salt: 'water', sugar: 'water', wax: 'hexane', acetone: 'both' };
  for (const s of CK.LIKE) same(s.tray, WANT[s.id], `${q} stage 6 (${s.id}'s tray)`);
  // Stage 7: 12 particles in every drop, molarities 0.200 (CaCl2), 0.300 (NaCl), 0.600 (sugar).
  const parts = { NaCl: 2, sugar: 1, CaCl2: 3 };
  for (const s of CK.SEALED) {
    near(s.grams / SOL[s.sub].M / 0.25, s.M, 1e-6, `${q} stage 7 (${s.id}'s molarity from its grams)`);
    near(s.M * 20 * parts[s.sub], 12, 1e-9, `${q} stage 7 (${s.id}'s particles in the drop)`);
  }
  same(CK.SEALED_BY_M.join(), 'z,x,y', `${q} stage 7 (the rank)`);

  // Every window at its stage is computed from the table it stands on, not authored: read the drop of each card in the mouth.
  const FL = await import('../../../src/learn/table/kits/matter-flask.js');
  const FD = await import('../../../src/learn/engine/matterdata-flask.js');
  void done;
  const T = mod.stateFor(1, [{ place: { piece: 'salt', to: 'slot:flask.pan' } }, { place: { piece: 'salt', to: 'slot:flask.mouth' } }, { setDial: { fixture: 'flask', dial: 'fill', value: 2 } }]).table;
  const r2 = FL.flaskRead(T, 'flask');
  near(r2.c, (5.85 / 58.44) / 0.25, 1e-9, `${q} stage 2: the window's molarity at the 250 mL step`);
  same(FD.countsOf(FL.dropFor(r2)).total, 2 * Math.round(r2.c * 20), `${q} stage 2: the window's particles`);
  const T3 = mod.stateFor(2, [{ run: 'flask' }, { run: 'flask' }, { run: 'flask' }]).table;
  near(FL.flaskRead(T3, 'flask').c, 2.0 * 25 / 85, 1e-9, `${q} stage 3: the molarity after adding 60 mL water`);
  // Stage 5: the drop holds four units of each, and 8, 12 and 4 particles.
  for (const [id, n] of [['nacl', 8], ['cacl2', 12], ['sugar', 4]]) {
    const T5 = mod.stateFor(4, [{ place: { piece: id, to: 'slot:flask.mouth' } }]).table;
    same(FD.countsOf(FL.dropFor(FL.flaskRead(T5, 'flask'))).total, n, `${q} stage 5 (${id}'s particles in the drop)`);
  }

  // The predict stage shows no instrument; every other stage's untouched table does not pass.
  holds(!Object.values(start(mod, 3).fixtures).filter(f => f.kind !== 'lead' && f.kind !== 'mlead').length, `${q} stage 4: the predict stage shows an instrument`);
  for (const i of [0, 1, 2, 4, 5, 6]) holds(mod.STAGES[i].check(mod.stateFor(i, {})).ok !== true, `${q} stage ${i + 1}: the untouched table passes`);
  // Stage 1 evidence: the window shows spread for the two soluble powders and lumps for the others, at the time each is in the flask.
  for (const s of CK.POWDERS) {
    const T1 = mod.stateFor(0, [{ place: { piece: s.id, to: 'slot:flask.mouth' } }]).table;
    same(T1.pieces[s.id].props.saw_water, s.tray === 'spread' ? 'spreads' : 'lumps', `${q} stage 1 (${s.id} in the window)`);
  }
  // The prediction cards: the held belief is offered.
  holds(Object.keys(mod.STAGES[3].table.pieces ? Object.fromEntries(mod.STAGES[3].table.pieces.map(p => [p.id, 1])) : {}).includes('same'), `${q} stage 4: the belief is not a card`);
}
