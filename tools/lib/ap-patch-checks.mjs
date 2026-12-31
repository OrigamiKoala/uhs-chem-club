/**
 * Checks for the single stages added to existing benches by phase 1 of docs/plans/usnco-coverage-and-quest-plan.md. Every answer below was
 * worked on paper from the stated route, never read from the stage's own solution or constants:
 *
 *   q2-photon     Na loses an electron at 495.8 kJ/mol: 495800 / 6.022e23 = 8.233e-19 J an atom.
 *   q2-cal        6.45 g of KOH warms 105.6 g of solution; read at 150 s, when the temperature stops rising.
 *   q3-enthalpy   84.0/28.0 = 3 mol N2 would need 9 mol H2; 12.0/2.0 = 6 mol H2 is 2 runs of N2 + 3H2: 2 x 92 = 184 kJ.
 *   q5-hess       2CH3OH + 3O2 -> 2CO2 + 4H2O, -1451.8: 2(-393.5) + 4(-285.8) + 1451.8 = -787.0 - 1143.2 + 1451.8 = -478.4, over 2 = -239.2.
 *   q2-k          A: 1 N2O4 and 2 NO2, 1/2^2 = 0.25. B has one NO2 pair the same count or not; the count must give 4 x 0.25 = 1.00.
 *                 vapor: 23.8 mmHg / 760 = 0.0313 atm. Reverse rate: k_r = rate / concentration at the flat part.
 *   q7-dissolve   4s^3 = 9.8e-9, s^3 = 2.45e-9, s = 1.348e-3 (1.348^3 = 2.449).
 *   q5-salts      Ka(HF) / Ka(CH3COOH) = 6.8e-4 / 1.8e-5 = 37.8.
 *   q3-galvanic   0.10 mol e- moves 0.050 mol of a 2+ metal: 0.050 x 65.4 = 3.27 g of Zn, 0.050 x 63.5 = 3.18 g of Cu.
 *   q3-time       ln 0.80 = -0.223, ln 0.40 = -0.916, k = 0.6931 / 20 = 0.03466, so after 40 s the second line is at -2.303.
 */

const TYPED = {
  'unit05/q2-calorimetry': { id: 's5b-finished', entry: 'sec', yes: ['150'], no: ['30', '120', '180', '210', '300'] },
  'unit05/q3-enthalpy': { id: 's5-runs-out', entry: 'kj', yes: ['184', '184.0'], no: ['276', '92', '552', '46', '460'] },
  'unit05/q5-hess': { id: 's7-backward', entry: 'dhf', yes: ['-239.2', '-239'], no: ['239.2', '-478.4', '-1210.2', '-1930.2', '-725.9'] },
  'unit08/q2-k': [
    { id: 's7-count', entry: 'n', yes: ['2'], no: ['1', '3', '4', '8'] },
    { id: 's8-vapor', entry: 'kp', yes: ['0.0313', '0.031'], no: ['23.8', '1', '0.313', '31.9'] },
    { id: 's9-reverse', entry: 'kr', yes: ['0.10', '0.1'], no: ['0.2', '0.02', '1', '0.05', '0.4'] }
  ],
  'unit08/q7-dissolve': { id: 's6-number', entry: 's', yes: ['0.00135', '1.35e-3', '0.0013'], no: ['9.8e-9', '0.0021', '0.0017', '4.9e-5', '9.9e-5'] },
  'unit09/q5-salts': { id: 's6-two-acids', entry: 'k', yes: ['38', '37.8'], no: ['0.026', '1', '6.8e-4', '1.8e-5'] }
};

/** stage id -> the piece label that belongs in each slot. Any other loose piece in a slot must be refused with a reason. */
const PLACED = {
  'unit02/q9-absorb': { id: 8, slots: { cause: 'water' } },
  'unit03/q3-distance': { id: 5, slots: { low: 'b' } },
  'unit03/q6-shape': { id: 7, slots: { sA: 'pull', sB: 'big', sC: 'lone' } },
  'unit05/q4-bonds': { id: 7, slots: { r1: 'hf', r2: 'hcl', r3: 'hbr' } },
  'unit06/q7-separate': { id: 6, slots: { gap: 'down', rf: 'same' } },
  'unit08/q2-k': { id: 9, slots: { curve: 'cb' } },
  'unit08/q6-lean': { id: 8, slots: { vA: 'add', vB: 'halve', vC: 'heat' } },
  'unit08/q8-free': { id: 4, slots: { now: 'zero', std: 'neg' } },
  'unit09/q6-titrate': [{ id: 5, slots: { p1: 'm3', p2: 'm1', p3: 'm2', p4: 'm4' } }, { id: 6, slots: { conc: 'cc', weak: 'ca' } }],
  'unit09/q8-capacity': { id: 3, slots: { f5: 'h2', f10: 'h1', why: 'minus' } },
  'unit10/q1-halves': { id: 4, slots: { o: 'n2', h: 'n3' } },
  'unit10/q3-galvanic': { id: 8, slots: { zn: 'a1', cu: 'c1', pt: 'z1', bat: 'z2' } },
  'unit10/q5-load': { id: 6, slots: { cu: 'down', zn: 'up' } },
  'unit11/q1-watch': { id: 7, slots: { run: 'r3', why: 'cold' } },
  'unit11/q3-time': { id: 4, slots: { line: 'lb' } }
};

const list = x => (Array.isArray(x) ? x : [x]);
const load = key => import(`../../src/learn/quests/${key}.js`);

export async function checkApPatch(ok, bad) {
  let n = 0; let failed = 0;
  const holds = (c, m) => { n++; if (!c) { failed++; bad(`AP patch: ${m}`); } };
  const near = (got, want, tol, m) => holds(Math.abs(got - want) <= tol, `${m}: ${got}, worked by hand as ${want}`);

  for (const [key, specs] of Object.entries(TYPED)) {
    const Q = await load(key);
    for (const t of list(specs)) {
      const i = Q.STAGES.findIndex(s => s.id === t.id); holds(i >= 0, `${key} has no stage ${t.id}`); if (i < 0) continue;
      const lead = Q.SOLUTIONS[i].filter(a => !a.type);
      const go = v => Q.STAGES[i].check(Q.stateFor(i, [...lead, { type: { entry: t.entry, value: v } }]));
      for (const v of t.yes) holds(go(v).ok === true, `${key} stage ${i + 1} refuses ${v}`);
      for (const v of t.no) { const r = go(v); holds(r.ok !== true, `${key} stage ${i + 1} accepts ${v}`); holds(r.msg && r.msg.length > 20 && !r.notYet, `${key} stage ${i + 1} refuses ${v} without a reason`); }
      holds(Q.STAGES[i].check(Q.stateFor(i, [])).notYet, `${key} stage ${i + 1} judges an untouched table`);
    }
  }

  for (const [key, specs] of Object.entries(PLACED)) {
    const Q = await load(key);
    for (const t of list(specs)) {
      const i = t.id - 1; const S = Q.STAGES[i]; const lead = Q.SOLUTIONS[i].filter(a => !(a.place && String(a.place.to).startsWith('slot:') && a.place.to.slice(5) in t.slots));
      const pieces = S.table.pieces; const cards = pieces.filter(p => p.id && !lead.some(a => a.place?.piece === p.id));
      const right = t.slots;
      const labelOf = id => pieces.find(p => p.id === id)?.label;
      const at = map => Object.entries(map).filter(([, p]) => p).map(([s, p]) => ({ place: { piece: p, to: `slot:${s}` } }));
      const cardsFirst = map => [...at(map), ...lead];
      const judge = map => S.check(Q.stateFor(i, cardsFirst(map)));
      holds(judge(right).ok === true, `${key} stage ${t.id} refuses the answer worked by hand: ${JSON.stringify(judge(right))}`);
      for (const [slot, want] of Object.entries(right)) for (const p of cards) {
        if (p.id === want || labelOf(p.id) === labelOf(want)) continue;
        const map = { ...right }; const from = Object.keys(map).find(s => map[s] === p.id); map[slot] = p.id; if (from) map[from] = want;
        const st = Q.stateFor(i, cardsFirst(map)); if (st.table.zones.slots[slot]?.piece !== undefined && st.table.zones.slots[slot].piece !== p.id) continue;
        const r = S.check(st); holds(r.ok !== true, `${key} stage ${t.id} accepts ${p.id} in ${slot}`); holds(r.msg, `${key} stage ${t.id} refuses ${p.id} in ${slot} without a word`);
      }
      holds(S.check(Q.stateFor(i, [])).notYet, `${key} stage ${t.id} judges an untouched table`);
    }
  }

  const { HALF_START } = await load('unit11/q3-time');
  near(HALF_START.first, -0.2231, 0.0005, 'q3-time first run starts at ln 0.80'); near(HALF_START.a - 40 * HALF_START.k, -2.3026, 0.001, 'q3-time second run after 40 s');
  const { MASSED } = await load('unit10/q3-galvanic');
  near(MASSED[0].g, -3.27, 0.005, 'zinc lost'); near(MASSED[1].g, 3.175, 0.005, 'copper gained'); near(MASSED[2].g + MASSED[3].g, 0, 1e-9, 'platinum and the battery');
  const { METHANOL } = await load('unit05/q5-hess'); near(METHANOL.dHf, -239.2, 0.05, 'methanol');
  const { TWO_ACIDS } = await load('unit09/q5-salts'); near(TWO_ACIDS.K, 37.8, 0.3, 'HF against acetate');
  const { PBI2_S } = await load('unit08/q7-dissolve'); near(PBI2_S, 1.348e-3, 2e-6, 'PbI2 solubility');
  const { share3 } = await load('unit09/q8-capacity');
  // pKa 2.1, 7.2, 12.3. At pH 5: H2PO4-/HPO4^2- = 10^2.2 = 158, so 99.2%. At pH 10: HPO4^2-/PO4^3- = 10^2.3 = 200 and /H2PO4- = 631, so 99.3%.
  near(share3(5)[1], 0.992, 0.003, 'H2PO4- at pH 5'); near(share3(10)[2], 0.993, 0.003, 'HPO4^2- at pH 10');
  for (const p of [0, 3.3, 7.2, 14]) near(share3(p).reduce((a, b) => a + b, 0), 1, 1e-9, `the four forms at pH ${p}`);
  if (!failed) ok(`AP patch: ${n} answers, slips and swapped cards agree with the values worked by hand`);
}
