/**
 * kettle-q8-kinds-checks.mjs — what `verify:learn` holds Kettle's q8-kinds to (loaded by `kettle-learn-checks.mjs`).
 *
 * Every expected value is a literal worked on paper (oxidation numbers by the AP's rules, the kinds of each reaction by reading its
 * equation, the electrons by the change in numbers), never the code under test. The bench is replayed through the real table.
 */

const METHOD = /\b(moles|divide|multiply|coefficients?|limiting|excess|theoretical|ratio|convert|rule|rules)\b/i;

export async function check() {
  const bad = [];
  const q = await import('../../src/learn/quests/unit07/q8-kinds.js');
  const P = await import('../../src/learn/engine/reactdata-kinds.js');
  const R = await import('../../src/learn/engine/reactdata.js');
  const K = await import('../../src/learn/table/kits/pot-kinds.js');
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: got ${JSON.stringify(got)}, worked by hand ${JSON.stringify(want)}`); };
  const eq = t => R.parseEquation(t);
  const kinds = t => [...P.kindsFull(eq(t))].sort();

  // Oxidation numbers: SO3: S + 3(-2) = 0 -> +6. MnO4-: Mn + 4(-2) = -1 -> +7.
  same('S in SO3', P.oxNumbers('SO3', 0).S, 6);
  same('Mn in MnO4-', P.oxNumbers('MnO4', -1).Mn, 7);
  same('C in CO', P.oxNumbers('CO').C, 2);
  same('N in NO3-', P.oxNumbers('NO3', -1).N, 5);
  same('H in NaOH', P.oxNumbers('NaOH').H, 1);
  same('N in NH4Cl', P.oxNumbers('NH4Cl').N, -3);

  // The kinds of each of the six reactions of the log, read from the equations.
  const log = {
    zn: ['redox'], mg: ['combustion', 'redox', 'synthesis'], acid: ['acid-base'], lime: ['decomposition'],
    ch4: ['combustion', 'redox'], agbr: ['precipitation']
  };
  for (const c of q.CHECKS.S7_CARDS) same(`kinds of ${c.id}`, kinds(c.eq), log[c.id]);
  same('Mg is three kinds', kinds('2 Mg + O2 -> 2 MgO').length, 3);
  for (const k of P.KINDS) if (q.CHECKS.S7_CARDS.filter(c => kinds(c.eq).includes(k)).length < 1) bad.push(`kind ${k} appears on no cards`);

  // The shapes of stage 1: A join, B split, C neither, D split, E join, F neither.
  same('shapes of stage 1', q.CHECKS.S1_POTS.map(p => P.shapeOf(eq(p.eq))), ['many-to-one', 'one-to-many', 'neither', 'one-to-many', 'many-to-one', 'neither']);
  // The protons of stage 3: A and C only (Mg with HCl is electrons, not a proton).
  same('protons of stage 3', q.CHECKS.S3_POTS.map(p => Boolean(P.protonTransfer(eq(p.eq)))), [true, false, true, false, false]);
  same('proton A', P.protonTransfer(eq('HCl + NaOH -> NaCl + H2O')).donor + '>' + P.protonTransfer(eq('HCl + NaOH -> NaCl + H2O')).acceptor, 'HCl>NaOH');
  // Stage 4: BaSO4 and Fe(OH)3 are solids; HCl with KOH makes water; sodium and potassium salts of nitrate and chloride all stay dissolved.
  same('solids of stage 4', q.CHECKS.MIX_CARDS.map(m => m.solid), [true, false, true, false]);
  same('water of stage 4', q.CHECKS.MIX_CARDS.map(m => m.water > 0), [false, true, false, false]);
  // Stage 8: a lone element swaps in A, C and E, and each of those changes oxidation numbers (Mg 0 to +2, Fe 0 to +2, Cl 0 to -1); B, D and F swap ions.
  same('replacements of stage 8', q.CHECKS.SWAPS.map(p => P.replacementOf(eq(p.eq))), ['single', 'double', 'single', 'double', 'single', 'double']);
  same('redox of stage 8', q.CHECKS.SWAPS.map(p => P.isRedox(eq(p.eq))), [true, false, true, false, true, false]);
  for (const p of q.CHECKS.SWAPS) if (!R.isBalanced(eq(p.eq))) bad.push(`stage 8: ${p.name} is not balanced`);
  // Electrons: zinc loses 2 as copper(II) gains 2; the ore: 2 Fe gain 3 each, 3 C lose 2 each.
  same('electrons, zinc', P.electronFlow(eq(q.CHECKS.S4_EQ)).total, 2);
  same('electrons, ore', P.electronFlow(eq('Fe2O3 + 3 CO -> 2 Fe + 3 CO2')).total, 6);
  same('no electrons in limestone', P.electronFlow(eq('CaCO3 -> CaO + CO2')), null);
  // Gas tests: oxygen relights, hydrogen pops, CO2 cloudy, water mists; nitrogen answers none.
  same('O2 glowing', P.gasTest('O2', 'glowing').result, 'relights');
  same('H2 lit', P.gasTest('H2', 'lit').result, 'pops');
  same('CO2 limewater', P.gasTest(['CO2', 'H2O'], 'limewater').result, 'cloudy');
  same('burnt methane cold glass', P.gasTest(['CO2', 'H2O'], 'glass').result, 'mist');
  same('N2 answers nothing', ['glowing', 'lit', 'limewater', 'glass'].map(t => P.gasTest('N2', t).result), ['goes out', 'goes out', 'clear', 'dry']);
  same('burn methane', P.burnPlan('CH4').gases, ['CO2', 'H2O']);

  // Stages 6 & 7: walkthrough species are not the asked species, and no plate prints the answer.
  same('S answer', q.CHECKS.answers.s, 6);
  same('Mn answer', q.CHECKS.answers.mn, 7);
  const s5 = q.STAGES[5];
  const walk5 = Object.values(s5.table.fixtures).find(f => f.kind === 'oxwalk');
  if (!walk5 || walk5.props.species === 'SO3') bad.push('stage 6: walkthrough missing or is the asked species');
  const s6 = q.STAGES[6];
  const walk6 = Object.values(s6.table.fixtures).find(f => f.kind === 'oxwalk');
  if (!walk6 || walk6.props.species === 'MnO4') bad.push('stage 7: walkthrough missing or is the asked species');
  for (const f of Object.values(s6.table.fixtures)) if (f.kind === 'plaque' && f.props.lines.some(l => /7/.test(l))) bad.push('stage 7: a plate prints the answer');

  // Stage 9: cards print equations only; panel has no visible dial and uses clickable taps; no predict stage.
  const s7 = q.STAGES[8];
  for (const c of s7.table.pieces) if (/synthesis|decomposition|combustion|acid|redox/i.test(c.label)) bad.push(`stage 9: card ${c.id} names a kind`);
  const look7 = Object.values(s7.table.fixtures).find(f => f.kind === 'klook');
  if (!look7?.props?.hidden?.includes('look') || (look7?.props?.taps?.length || 0) !== 6) bad.push('stage 9: reaction types panel should have 6 clickable buttons and no visible dial');

  // Blank benches never pass.
  q.STAGES.forEach((st, i) => { const r = st.check(q.stateFor(i, {})); if (r.ok) bad.push(`stage ${i + 1}: a blank bench passes`); });
  const lit = (i, script) => q.stateFor(i, script);
  const oneKind = lit(8, [{ setDial: { fixture: 'look', dial: 'look', value: 1 } }, { flip: 'mg' }]);
  if (q.STAGES[8].check(oneKind).ok) bad.push('stage 9: lighting Mg under synthesis only passes');
  // Labels are kept per kind across clicks on the panel.
  const keep = lit(8, [{ setDial: { fixture: 'look', dial: 'look', value: 6 } }, { flip: 'mg' }, { setDial: { fixture: 'look', dial: 'look', value: 1 } }]);
  same('Mg dark under synthesis', Boolean(keep.table.pieces.mg.props.flipped), false);
  const back = lit(8, [{ setDial: { fixture: 'look', dial: 'look', value: 6 } }, { flip: 'mg' }, { setDial: { fixture: 'look', dial: 'look', value: 1 } }, { setDial: { fixture: 'look', dial: 'look', value: 6 } }]);
  same('Mg lit again under redox', Boolean(back.table.pieces.mg.props.flipped), true);
  same('filed kinds of Mg', [...K.filedKinds(back.table).mg], ['redox']);

  // Stage 10 (Gas tests): dial-free rig runs all 4 tests at once.
  const rig0 = K.rigRead(lit(9, [{ place: { piece: 'ga', to: 'slot:rig.seat' } }]).table, 'rig');
  same('untested jar shows nothing', Object.values(rig0.shown).filter(Boolean).length, 0);
  const rig1 = K.rigRead(lit(9, [{ place: { piece: 'ga', to: 'slot:rig.seat' } }, { run: 'rig' }]).table, 'rig');
  same('all four tests run at once on sample A', Object.values(rig1.shown).filter(Boolean).length, 4);
  same('limewater on sample A', rig1.shown.limewater.result, 'cloudy');

  // No refusal gives the method.
  q.MISSES.forEach((script, i) => {
    if (!script.length) return;
    const r = q.STAGES[i].check(q.stateFor(i, script));
    if (r.ok) bad.push(`stage ${i + 1}: the miss passes`);
    else if (!r.msg) bad.push(`stage ${i + 1}: the miss has no reason`);
    else if (METHOD.test(r.msg)) bad.push(`stage ${i + 1}: a refusal gives the method ("${r.msg}")`);
  });
  return bad;
}
