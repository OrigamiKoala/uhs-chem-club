/**
 * Unit 7 · Predicting Products (q12-predict)
 *
 * Mix two substances and say what forms before looking. Every earlier Kettle bench showed the products; here the player works them out
 * from three tables (solubility, strong acids, activity series) and the vessel then shows whether they were right. ONE belief it breaks:
 * that mixing always makes something, and that whatever dissolves comes apart into ions.
 *
 *   1  four pairs of clear solutions: a solid, water, or nothing                                        -> not every mixture reacts
 *   2  how many of each ion one unit of the solid needs                                                 -> charges decide the formula
 *   3  a strong acid and a weak acid with the same base                                                 -> weak acids stay whole
 *   4  two solutions given in words only                                                                -> names to a net ionic equation
 *   5  an acid on a solid carbonate                                                                     -> water and carbon dioxide
 *   6  four metal strips in four solutions, from the activity series                                    -> a more active metal reacts
 *   7  oxygen for a fuel that already holds some                                                        -> count the fuel's own oxygen
 *   8  a carbonate heated, and a metal burned in nitrogen                                               -> products from charges
 *   9  SEALED: six pairs, no vessel, one of which does nothing
 *
 * The vessel is `kits/pot-predict.js`. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { potTable, plaqueFixture, tag } from '../../table/kits/pot.js';
import { ionPotFixture, ionPuck, mixesRun } from '../../table/kits/pot-ionic.js';
import { mixpotFixture, mixpotRead, casesRun, speciesCard, speciesText, netOf } from '../../table/kits/pot-predict.js';
import { ionText, ionicFormula } from '../../engine/reactdata.js';
import { mixOutcome } from '../../engine/reactdata-ionic.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bweak acids?\b/i, introducedAt: 3 },
  { term: /\bstrong acids?\b/i, introducedAt: 3 },
  { term: /\bactivity series\b/i, introducedAt: 6 }
];

/** Net ionic equations and solubility rules, reaction types, and the names on the bottles. */
export const BUILDS_ON = ['unit07/q5-ionic', 'unit07/q8-kinds', 'unit07/q2-names'];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }
const widget = { type: 'table', label: 'The bench' };

/* ------------------------------------------------------------------
   THE CASES
   ------------------------------------------------------------------ */

const S = (cat, an) => ({ cat, an });

// Stage 1: a solid, water, nothing, a solid.
const PAIRS = [
  [S('Ca', 'Cl'), S('Na', 'CO3')],
  [S('Mg', 'SO4'), S('K', 'Cl')],
  [S('H', 'Br'), S('Na', 'OH')],
  [S('Cu2', 'SO4'), S('K', 'OH')]
];
const PAIR_TRAYS = [{ id: 'solid', label: 'A solid forms' }, { id: 'water', label: 'Water forms' }, { id: 'none', label: 'No reaction' }];
const pairOutcome = ([a, b]) => { const o = mixOutcome(a, b); return o.solid ? 'solid' : o.water ? 'water' : 'none'; };
const PAIR_CARDS = PAIRS.map((p, i) => ({ id: `p${i + 1}`, label: `Mixture ${'ABCD'[i]}`, is: pairOutcome(p) }));

// Stage 2: calcium phosphate.
const PHOSPHATE = [{
  name: 'Mixture', words: 'Calcium nitrate, Ca(NO₃)₂ + sodium phosphate, Na₃PO₄',
  before: [['Ca 2+', 3, 'aq'], ['NO3-', 6, 'aq'], ['Na+', 6, 'aq'], ['PO4 3-', 2, 'aq']], after: [['Na+', 6, 'aq'], ['NO3-', 6, 'aq'], ['Ca3(PO4)2', 1, 's']]
}];
const UNIT = { Ca: ionicFormula('Ca', 'PO4').nCat, PO4: ionicFormula('Ca', 'PO4').nAn };

// Stage 3: the same base with a strong acid, then with a weak one.
const ACIDS = [
  { name: 'Nitric', before: [['H+', 1, 'aq'], ['NO3-', 1, 'aq'], ['Na+', 1, 'aq'], ['OH-', 1, 'aq']], after: [['Na+', 1, 'aq'], ['NO3-', 1, 'aq'], ['H2O', 1, 'l']] },
  { name: 'Acetic', before: [['CH3COOH', 1, 'aq'], ['Na+', 1, 'aq'], ['OH-', 1, 'aq']], after: [['Na+', 1, 'aq'], ['CH3COO-', 1, 'aq'], ['H2O', 1, 'l']] }
];
// Stage 4: named in words.
const WORDS = [{
  name: 'Mixture', words: 'Hydrochloric acid + sodium fluoride solution',
  before: [['H+', 1, 'aq'], ['Cl-', 1, 'aq'], ['Na+', 1, 'aq'], ['F-', 1, 'aq']], after: [['Na+', 1, 'aq'], ['Cl-', 1, 'aq'], ['HF', 1, 'aq']]
}];
// Stage 5: acid on a solid carbonate.
const MARBLE = [{
  name: 'Mixture', words: 'Solid calcium carbonate + hydrochloric acid',
  before: [['H+', 2, 'aq'], ['Cl-', 2, 'aq'], ['CaCO3', 1, 's']], after: [['CO2', 1, 'g'], ['Ca 2+', 1, 'aq'], ['Cl-', 2, 'aq'], ['H2O', 1, 'l']]
}];
// Stage 6: metal strips. The activity series runs from the metal that gives up electrons most easily.
const SERIES = ['Mg', 'Al', 'Zn', 'Fe', 'Pb', 'H', 'Cu', 'Ag'];
const STRIPS = [
  { name: 'A', metal: 'Zn', ion: 'Cu', words: 'Zinc strip in copper(II) nitrate solution', before: [['Cu 2+', 1, 'aq'], ['NO3-', 2, 'aq'], ['Zn', 1, 's']], after: [['Zn 2+', 1, 'aq'], ['NO3-', 2, 'aq'], ['Cu', 1, 's']] },
  { name: 'B', metal: 'Cu', ion: 'Zn', words: 'Copper strip in zinc nitrate solution', before: [['Zn 2+', 1, 'aq'], ['NO3-', 2, 'aq'], ['Cu', 1, 's']], after: [['Zn 2+', 1, 'aq'], ['NO3-', 2, 'aq'], ['Cu', 1, 's']] },
  { name: 'C', metal: 'Al', ion: 'Ag', words: 'Aluminum strip in silver nitrate solution', before: [['Ag+', 3, 'aq'], ['NO3-', 3, 'aq'], ['Al', 1, 's']], after: [['Al 3+', 1, 'aq'], ['NO3-', 3, 'aq'], ['Ag', 3, 's']] },
  { name: 'D', metal: 'Fe', ion: 'Mg', words: 'Iron strip in magnesium nitrate solution', before: [['Mg 2+', 1, 'aq'], ['NO3-', 2, 'aq'], ['Fe', 1, 's']], after: [['Mg 2+', 1, 'aq'], ['NO3-', 2, 'aq'], ['Fe', 1, 's']] }
];
const stripReacts = s => SERIES.indexOf(s.metal) < SERIES.indexOf(s.ion);
const STRIP_TRAYS = [{ id: 'yes', label: 'The strip reacts' }, { id: 'no', label: 'No reaction' }];
const STRIP_CARDS = STRIPS.map(s => ({ id: `s${s.name}`, label: `Strip ${s.name}`, is: stripReacts(s) ? 'yes' : 'no', s }));

// Stage 7: methanol, CH3OH, with too little, enough and too much oxygen. 2 CH3OH + 3 O2 -> 2 CO2 + 4 H2O.
const METHANOL = [3, 6, 9].map(o => {
  const burned = Math.min(4, (o * 2) / 3); const left = 4 - burned; const spare = o - (burned * 3) / 2;
  return { name: String(o), oxygen: o, left, spare, before: [['CH3OH', 4, 'g'], ['O2', o, 'g']], after: [['CO2', burned, 'g'], ['H2O', burned * 2, 'g'], ['CH3OH', left, 'g'], ['O2', spare, 'g']].filter(e => e[1] > 0) };
});
const FUEL_MOL = 12;
const OXYGEN_MOL = (FUEL_MOL * 3) / 2;

// Stage 8: a carbonate heated, a metal burned in nitrogen.
const HOT = [
  { name: 'A', words: 'Heat solid magnesium carbonate', before: [['MgCO3', 2, 's']], after: [['CO2', 2, 'g'], ['MgO', 2, 's']] },
  { name: 'B', words: 'Heat magnesium metal in nitrogen gas', before: [['N2', 1, 'g'], ['Mg', 3, 's']], after: [['Mg3N2', 1, 's']] }
];
const HOT_CARDS = [
  { id: 'hMgO', f: 'MgO', st: 's' }, { id: 'hCO2', f: 'CO2', st: 'g' }, { id: 'hN', f: 'Mg3N2', st: 's' },
  { id: 'hMgN', f: 'MgN', st: 's' }, { id: 'hMg', f: 'Mg', st: 's' }, { id: 'hCO', f: 'CO', st: 'g' }
];
const HOT_SLOTS = [{ id: 'solidA', label: 'Run A: solid left', f: 'MgO', run: 'A' }, { id: 'gasA', label: 'Run A: gas released', f: 'CO2', run: 'A' }, { id: 'solidB', label: 'Run B: solid made', f: 'Mg3N2', run: 'B' }];

// Stage 9: six pairs, no vessel.
const LAST = [
  { id: 'a', label: 'Pb(NO₃)₂(aq) + K₂SO₄(aq)', card: 'cPbSO4' },
  { id: 'b', label: 'Zn(s) + HBr(aq)', card: 'cH2' },
  { id: 'c', label: 'Ag(s) + Mg(NO₃)₂(aq)', card: 'cNone' },
  { id: 'd', label: 'NH₃(aq) + HNO₃(aq)', card: 'cNH4' },
  { id: 'e', label: 'Al(s) + Cl₂(g)', card: 'cAlCl3' },
  { id: 'f', label: 'C₂H₅OH(l) + O₂(g)', card: 'cBurn' }
];
const LAST_CARDS = [
  { id: 'cPbSO4', label: 'PbSO₄(s)' }, { id: 'cH2', label: 'H₂(g)' }, { id: 'cNone', label: 'No reaction' }, { id: 'cNH4', label: 'NH₄⁺(aq)' },
  { id: 'cAlCl3', label: 'AlCl₃(s)' }, { id: 'cBurn', label: 'CO₂(g) + H₂O(g)' }, { id: 'cKNO3', label: 'KNO₃(s)' }, { id: 'cAlCl2', label: 'AlCl₂(s)' }
];

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, w, h, rec) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec || { x: w - 3, y: 2.5 }, size: { w: 5, h: 3.4 } } });
const zoneOf = (t, id) => (t.pieces[id]?.zone || '').replace(/^(?:tray|slot):/, '') || null;
const inSlot = (t, slot) => Object.values(t.pieces).find(p => !p.hidden && p.zone === `slot:${slot}`) || null;
const trayRows = (trays, x, y0, step, size) => trays.map((tr, i) => ({ id: tr.id, label: tr.label, at: { x, y: y0 + i * step }, size, cell: size.cell, cellH: size.cellH }));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const SOLUBLE = (at, w) => plaqueFixture('rules', 'Solubility rules', at, [
  'Dissolve: all $\\ce{Na+}$, $\\ce{K+}$, $\\ce{NH4+}$ and $\\ce{NO3-}$ compounds',
  'Dissolve: $\\ce{Cl-}$ and $\\ce{Br-}$, but not with $\\ce{Ag+}$ or $\\ce{Pb^{2+}}$',
  'Dissolve: $\\ce{SO4^{2-}}$, but not with $\\ce{Ba^{2+}}$ or $\\ce{Pb^{2+}}$',
  'Do not dissolve: other $\\ce{CO3^{2-}}$, $\\ce{PO4^{3-}}$ and $\\ce{OH-}$ compounds'
], { w });
const STRONG = (at, w) => plaqueFixture('strong', 'Strong acids', at, ['$\\ce{HCl}$, $\\ce{HBr}$, $\\ce{HI}$, $\\ce{HNO3}$, $\\ce{H2SO4}$, $\\ce{HClO4}$', 'Any other acid is weak.'], { w });
const seriesText = SERIES.map(s => `$\\ce{${s}}$`).join(' > ');
const ACTIVITY = (at, w) => plaqueFixture('series', 'Activity series, most active first', at, [seriesText], { w });

/** The species cards in the two trays of an equation, held to what the vessel used up and made. */
const inTray = (t, tray) => {
  const m = {};
  for (const p of Object.values(t.pieces)) if (p.kind === 'species' && p.zone === `tray:${tray}`) m[p.props.f] = (m[p.props.f] || 0) + 1;
  return m;
};
function checkEquation(t, c, ran) {
  const net = netOf(c);
  const have = { used: inTray(t, 'used'), made: inTray(t, 'made') };
  if (!Object.keys(have.used).length || !Object.keys(have.made).length) return { ok: false, notYet: true, msg: 'Put cards in both trays.' };
  if (!ran) return { ok: false, notYet: true, msg: 'Press Mix to test your equation before you submit.' };
  for (const [k, word] of [['used', 'Reactants'], ['made', 'Products']]) {
    for (const f of Object.keys(have[k])) {
      if (net[k][f]) continue;
      const both = c.before.some(e => e[0] === f) && c.after.some(e => e[0] === f);
      return { ok: false, msg: both ? `${speciesText(f)} is the same before and after, so it did not react.` : `${speciesText(f)} is in ${word}, but the ${k === 'used' ? 'Before' : 'After'} view does not show it.` };
    }
    for (const [f, n] of Object.entries(net[k])) {
      if (!have[k][f]) return { ok: false, msg: `The ${word} tray is missing a species that changed.` };
      if (have[k][f] !== n) return { ok: false, msg: `The vessel ${k === 'used' ? 'used up' : 'made'} ${n} ${speciesText(f)}, but the ${word} tray holds ${have[k][f]}.` };
    }
  }
  return { ok: true };
}
const EQ_TRAYS = (x, y, w = 40) => [
  { id: 'used', label: 'Reactants', at: { x, y }, size: { w, h: 19 }, cell: 19.6, cellH: 9.2 },
  { id: 'made', label: 'Products', at: { x, y: y + 27 }, size: { w, h: 19 }, cell: 19.6, cellH: 9.2 }
];
const cardRow = (list, y, x0 = 11, dx = 21) => list.map(([id, f, st], i) => speciesCard(id, f, st, { x: x0 + i * dx, y }));

/* ------------------------------------------------------------------
   THE NINE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const p = ionPotFixture('pot', { x: 45, y: 26 }, { window: true, mixes: PAIRS, letters: true, gate: { placed: PAIR_CARDS.map(c => c.id) }, gateMsg: 'Put all four mixtures in a tray first, then mix them to test your answers.' });
    return {
      id: 's1-any',
      title: 'React or Not',
      briefing: {
        speaker: SPEAKER,
        title: 'Predicting a Reaction',
        body: 'Two solutions react only if some of their ions leave the water together. Use the solubility rules to predict what each mixture does, then mix it.',
        parts: [
          {
            title: 'Your Job Here',
            body: 'So far, the bench showed you the products. A chemist usually has to work them out first. In this set of stages, you predict what forms and then test it.'
          },
          {
            title: 'When Do Two Solutions React?',
            body: 'All the ions start out dissolved. They react only if a positive ion from one solution and a negative ion from the other form a solid, or if $\\ce{H+}$ and $\\ce{OH-}$ form water.'
          },
          {
            title: 'If Neither Happens',
            body: 'If every new pair of ions stays dissolved, nothing has changed. All four ions move through the water just as before, and the answer is "no reaction."'
          }
        ]
      },
      prompt: 'What happens in each mixture: a solid forms, water forms, or nothing reacts?',
      widget,
      table: tbl({
        pieces: PAIR_CARDS.map((c, i) => tag(c.id, c.label, { x: 15 + i * 28, y: 89 })),
        fixtures: [p.fixture, SOLUBLE({ x: 45, y: 64 }, 86)],
        zones: { slots: p.slots, trays: trayRows(PAIR_TRAYS, 124, 17, 27, { w: 34, h: 22.6, cell: 32, cellH: 11.4 }) }
      }, 146, 98),
      hints: [
        'Turn the Mixture dial and read the two formulas in each mixture.',
        'Pair the positive ion of each solution with the negative ion of the other, and look up both new pairs in the rules.',
        'If both new pairs stay dissolved and there is no $\\ce{H+}$ with $\\ce{OH-}$, nothing has a reason to leave the water.'
      ],
      check(state) {
        const t = state.table;
        const where = PAIR_CARDS.map(c => ({ c, tray: zoneOf(t, c.id) }));
        const open = where.find(w => !w.tray);
        if (open) return { ok: false, notYet: true, msg: `${open.c.label} is not in a tray yet.` };
        const todo = mixesRun(t, 'pot').findIndex(x => !x);
        if (todo >= 0) return { ok: false, notYet: true, msg: `${PAIR_CARDS[todo].label} has not been mixed yet.` };
        const wrong = where.find(w => w.tray !== w.c.is);
        if (!wrong) return { ok: true };
        const saw = { solid: 'some of its ions packed into a solid', water: 'new water molecules and no solid', none: 'the same dissolved ions it started with' }[wrong.c.is];
        return { ok: false, msg: `After mixing, ${wrong.c.label} held ${saw}.` };
      },
      reward: {
        log: 'Three of the four mixtures reacted.',
        title: 'Not Every Mixture Reacts',
        body: 'Mixtures A and D made solids, and $\\ce{H+}$ met $\\ce{OH-}$ in Mixture C. In Mixture B, both new pairs of ions stay dissolved, so nothing reacted.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const m = mixpotFixture('pot', { x: 47, y: 27.5 }, { cases: PHOSPHATE, gate: { tray: 'unit', min: 2 }, gateMsg: 'Build your prediction in the tray first, then press Mix.' });
    const ions = [['c1', 'Ca'], ['c2', 'Ca'], ['c3', 'Ca'], ['f1', 'PO4'], ['f2', 'PO4'], ['f3', 'PO4'], ['n1', 'Na'], ['n2', 'Na'], ['o1', 'NO3'], ['o2', 'NO3']];
    return {
      id: 's2-trade',
      title: 'Name the Solid',
      briefing: {
        speaker: SPEAKER,
        title: 'From New Pair to Formula',
        body: 'Trade the ions between the two solutions, then find the pair that does not dissolve. The charges in one unit of the solid must add up to zero.',
        parts: [
          {
            title: 'Trade the Ions',
            body: 'Calcium nitrate meets sodium phosphate. The new pairs are calcium with phosphate and sodium with nitrate. The solubility rules tell you which pair leaves the water.'
          },
          {
            title: 'Balance the Charges',
            body: 'A solid has no overall charge. For ions with charges of different sizes, one unit needs more of the ion with the smaller charge. Do not copy the small numbers from the starting formulas.'
          }
        ]
      },
      prompt: 'Which ions, and how many of each, make up one unit of the solid?',
      widget,
      table: tbl({
        pieces: ions.map(([id, ion], i) => ionPuck(id, ion, { x: 102 + (i % 4) * 14.6, y: 51 + Math.floor(i / 4) * 14.6 })),
        fixtures: [m, SOLUBLE({ x: 47, y: 68 }, 92)],
        zones: { slots: [], trays: [{ id: 'unit', label: 'One unit of the solid', at: { x: 123.5, y: 22 }, size: { w: 46, h: 32 }, cell: 14.6, cellH: 14.6 }] }
      }, 153, 90),
      hints: [
        'Find the new pair of ions that the solubility rules say does not dissolve.',
        'Compare the size of the charge on each of those two ions.',
        'Keep adding the ion that is short on charge until the positive and negative charges cancel.'
      ],
      check(state) {
        const t = state.table;
        const have = {};
        for (const q of Object.values(t.pieces)) if (q.kind === 'ion' && q.zone === 'tray:unit') have[q.props.ion] = (have[q.props.ion] || 0) + 1;
        if (!Object.keys(have).length) return { ok: false, notYet: true, msg: 'The tray is empty.' };
        if (!mixpotRead(t, 'pot').ran) return { ok: false, notYet: true, msg: 'Press Mix to test your prediction before you submit.' };
        const stray = Object.keys(have).find(k => !UNIT[k]);
        if (stray) return { ok: false, msg: `${ionText(stray)} is still dissolved after mixing, so it is not part of the solid.` };
        const missing = Object.keys(UNIT).find(k => !have[k]);
        if (missing) return { ok: false, msg: 'The solid holds two different ions, but your tray holds only one kind.' };
        const charge = Object.entries(have).reduce((s, [k, n]) => s + n * (k === 'Ca' ? 2 : -3), 0);
        if (charge) return { ok: false, msg: `The ions in your tray add up to a charge of ${charge > 0 ? '+' : '−'}${Math.abs(charge)}, not zero.` };
        return { ok: true };
      },
      reward: {
        log: '$\\ce{3 Ca^{2+}(aq) + 2 PO4^{3-}(aq) -> Ca3(PO4)2(s)}$',
        title: 'Calcium Phosphate',
        body: 'Three $\\ce{Ca^{2+}}$ carry a charge of $+6$ and two $\\ce{PO4^{3-}}$ carry $-6$. The solid is $\\ce{Ca3(PO4)2}$, and $\\ce{Na+}$ and $\\ce{NO3-}$ are spectator ions.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const m = mixpotFixture('pot', { x: 48, y: 28.5 }, { cases: ACIDS, dialLabel: 'Acid' });
    return {
      id: 's3-weak',
      title: 'An Acid That Stays Whole',
      briefing: {
        speaker: SPEAKER,
        see: 'weak-acid',
        title: 'Strong and Weak Acids',
        body: 'A strong acid separates completely into ions in water. In a solution of a weak acid, almost all the molecules stay whole, so its equation shows the whole molecule.',
        parts: [
          {
            title: 'Strong Acids',
            see: 'strong-acid',
            body: 'A strong acid separates completely into ions when it dissolves. Nitric acid, $\\ce{HNO3}$, is in the water as $\\ce{H+}$ and $\\ce{NO3-}$. There are only a few strong acids, and the bench lists them.'
          },
          {
            title: 'Weak Acids',
            see: 'weak-acid',
            body: 'In a weak acid, almost every molecule stays whole in the water. Acetic acid, $\\ce{CH3COOH}$, is one, and it is the acid in vinegar. An ionic equation shows it as a whole molecule, not as separate ions.'
          },
          {
            title: 'Compare Them',
            body: 'Both acids are mixed with sodium hydroxide, $\\ce{NaOH}$. Look at what is in the water before and after each reaction.'
          }
        ]
      },
      prompt: 'What is the net ionic equation for acetic acid with sodium hydroxide?',
      widget,
      table: tbl({
        pieces: [
          ...cardRow([['aH', 'H+', 'aq'], ['aHA', 'CH3COOH', 'aq'], ['aOH', 'OH-', 'aq'], ['aNa', 'Na+', 'aq']], 80),
          ...cardRow([['aA', 'CH3COO-', 'aq'], ['aW', 'H2O', 'l'], ['aSalt', 'CH3COONa', 's']], 80, 95)
        ],
        fixtures: [m, STRONG({ x: 48, y: 65.5 }, 88)],
        zones: { slots: [], trays: EQ_TRAYS(122, 17) }
      }, 150, 88),
      hints: [
        'Set the Acid dial to Acetic, press Mix, and compare the Before and After views.',
        'Look for the particles that are different after mixing, and leave out any that are the same.',
        'Write each particle the way it is drawn in the water: whole if it is whole, separate if it is separate.'
      ],
      check(state) {
        const t = state.table;
        const r = casesRun(t, 'pot')[1];
        const res = checkEquation(t, ACIDS[1], r);
        if (!r && res.notYet && /Mix/.test(res.msg)) return { ...res, msg: 'Set the dial to Acetic and press Mix before you submit.' };
        if (!res.ok && inTray(t, 'used')['H+']) return { ok: false, msg: 'The Before view of acetic acid shows whole molecules, with no separate H⁺.' };
        return res;
      },
      reward: {
        log: '$\\ce{CH3COOH(aq) + OH-(aq) -> CH3COO-(aq) + H2O(l)}$',
        title: 'Weak Acids in Equations',
        body: 'Nitric acid is a strong acid, already separate ions, so only $\\ce{H+}$ and $\\ce{OH-}$ changed. Acetic acid, a weak acid, was whole molecules, so $\\ce{OH-}$ took a proton from the molecule itself.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const m = mixpotFixture('pot', { x: 48, y: 27.5 }, { cases: WORDS, hide: true, gate: { tray: 'made' }, gateMsg: 'Build your equation in the trays first, then press Mix to test it.' });
    return {
      id: 's4-words',
      title: 'From Names Alone',
      briefing: {
        speaker: SPEAKER,
        title: 'Reading a Reaction in Words',
        body: 'Turn each name into the particles that are really in the water. Then look for two that can join into something that stays whole.',
        parts: [
          {
            title: 'Names to Particles',
            body: 'Often a problem gives you only names. An ionic compound in solution is separate ions. A strong acid is separate ions too, but a weak acid is whole molecules.'
          },
          {
            title: 'What Can $\\ce{H+}$ Do?',
            body: 'If $\\ce{H+}$ meets the negative ion of a weak acid, the two join into a whole molecule of that acid. This is the reverse of taking a proton away, as you saw in Stage 3.'
          }
        ]
      },
      prompt: 'What is the net ionic equation when hydrochloric acid is mixed with sodium fluoride solution?',
      widget,
      table: tbl({
        pieces: [
          ...cardRow([['wH', 'H+', 'aq'], ['wCl', 'Cl-', 'aq'], ['wNa', 'Na+', 'aq'], ['wF', 'F-', 'aq']], 80),
          ...cardRow([['wHF', 'HF', 'aq'], ['wNaCl', 'NaCl', 's'], ['wHCl', 'HCl', 'aq']], 80, 95)
        ],
        fixtures: [m, STRONG({ x: 48, y: 64.5 }, 88)],
        zones: { slots: [], trays: EQ_TRAYS(122, 17) }
      }, 150, 88),
      hints: [
        'Write down the ions or molecules that each named solution holds.',
        'Check whether either acid that could form, $\\ce{HCl}$ or $\\ce{HF}$, is on the list of strong acids.',
        'An acid that is not on the list stays whole, so its two ions leave the water as separate particles.'
      ],
      check(state) { return checkEquation(state.table, WORDS[0], mixpotRead(state.table, 'pot').ran); },
      reward: {
        log: '$\\ce{H+(aq) + F-(aq) -> HF(aq)}$',
        title: 'A Weak Acid Forms',
        body: 'Hydrofluoric acid, $\\ce{HF}$, is not on the list of strong acids, so $\\ce{H+}$ and $\\ce{F-}$ join into whole molecules. $\\ce{Na+}$ and $\\ce{Cl-}$ are spectator ions.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const m = mixpotFixture('pot', { x: 48, y: 27.5 }, { cases: MARBLE, gate: { tray: 'made' }, gateMsg: 'Build your equation in the trays first, then press Mix to test it.' });
    return {
      id: 's5-fizz',
      title: 'Acid on a Carbonate',
      briefing: {
        speaker: SPEAKER,
        title: 'Acids and Carbonates',
        body: 'An acid gives protons to a carbonate ion, $\\ce{CO3^{2-}}$. With two protons, the carbonate breaks up into water and carbon dioxide gas.',
        parts: [
          {
            title: 'A New Kind of Product',
            body: 'When an acid meets a carbonate, the mixture bubbles. Each carbonate ion, $\\ce{CO3^{2-}}$, takes two protons and then breaks up into one $\\ce{H2O}$ molecule and one $\\ce{CO2}$ molecule.'
          },
          {
            title: 'Keep the Solid Whole',
            body: 'Calcium carbonate does not dissolve in water. Its ions are locked in a solid, not moving freely, so the equation shows it as one formula: $\\ce{CaCO3(s)}$.'
          }
        ]
      },
      prompt: 'What is the balanced net ionic equation for solid calcium carbonate with hydrochloric acid?',
      widget,
      table: tbl({
        pieces: [
          ...cardRow([['mCa', 'Ca 2+', 'aq'], ['mCO3', 'CO3 2-', 'aq'], ['mMarble', 'CaCO3', 's'], ['mCl', 'Cl-', 'aq'], ['mCO2', 'CO2', 'g'], ['mSalt', 'CaCl2', 's']], 68),
          ...cardRow([['mH1', 'H+', 'aq'], ['mH2', 'H+', 'aq'], ['mH3', 'H+', 'aq'], ['mW', 'H2O', 'l'], ['mH2g', 'H2', 'g']], 81.6)
        ],
        fixtures: [m],
        zones: { slots: [], trays: EQ_TRAYS(122, 17) }
      }, 150, 90),
      hints: [
        'Decide which starting substance is a solid and which is separate ions.',
        'Count how many protons one carbonate ion needs before it can break up into water and carbon dioxide.',
        'After the carbonate is gone, ask where the calcium went, and whether its chloride would dissolve.'
      ],
      check(state) { return checkEquation(state.table, MARBLE[0], mixpotRead(state.table, 'pot').ran); },
      reward: {
        log: '$\\ce{CaCO3(s) + 2 H+(aq) -> Ca^{2+}(aq) + H2O(l) + CO2(g)}$',
        title: 'Acid With a Carbonate',
        body: 'Two $\\ce{H+}$ turned one carbonate into $\\ce{H2O}$ and $\\ce{CO2}$, which bubbled out. The $\\ce{Ca^{2+}}$ was freed into the water, and $\\ce{Cl-}$ did not change.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const m = mixpotFixture('pot', { x: 48, y: 30.5 }, { cases: STRIPS, dialLabel: 'Strip', runLabel: 'Dip', gate: { placed: STRIP_CARDS.map(c => c.id) }, gateMsg: 'Put all four strips in a tray first, then dip them to test your answers.' });
    return {
      id: 's6-strips',
      title: 'Metal in a Solution',
      briefing: {
        speaker: SPEAKER,
        see: 'activity-series',
        title: 'The Activity Series',
        body: 'The activity series lists metals by how easily they give up electrons. A metal gives electrons to the ions of any metal below it on the list.',
        parts: [
          {
            title: 'Which Way Do Electrons Go?',
            body: 'In Reaction Types, zinc gave electrons to $\\ce{Cu^{2+}}$. Copper does not give electrons to $\\ce{Zn^{2+}}$. To predict this, you need to know which metal gives up electrons more easily.'
          },
          {
            title: 'The Activity Series',
            see: 'activity-series',
            body: 'Chemists tested the metals against one another and wrote them in order. A metal reacts with the ions of anything below it. Hydrogen is on the list too: metals above it react with $\\ce{H+}$ and make $\\ce{H2}$.'
          }
        ]
      },
      prompt: 'Which of the four metal strips react with the solution they are dipped in?',
      widget,
      table: tbl({
        pieces: STRIP_CARDS.map((c, i) => ({ ...tag(c.id, c.label, { x: 15 + i * 28, y: 85 }), r: 7 })),
        fixtures: [m, ACTIVITY({ x: 48, y: 69.5 }, 88)],
        zones: { slots: [], trays: trayRows(STRIP_TRAYS, 124, 20, 31, { w: 34, h: 23, cell: 32, cellH: 11.4 }) }
      }, 146, 95),
      hints: [
        'Turn the Strip dial to see which metal is solid and which metal is dissolved as ions.',
        'Find both metals on the activity series and see which one is higher.',
        'Ask whether the solid metal gives up electrons more easily than the metal that has already lost them.'
      ],
      check(state) {
        const t = state.table;
        const where = STRIP_CARDS.map(c => ({ c, tray: zoneOf(t, c.id) }));
        const open = where.find(w => !w.tray);
        if (open) return { ok: false, notYet: true, msg: `${open.c.label} is not in a tray yet.` };
        const todo = casesRun(t, 'pot').findIndex(x => !x);
        if (todo >= 0) return { ok: false, notYet: true, msg: `${STRIP_CARDS[todo].label} has not been dipped yet.` };
        const wrong = where.find(w => w.tray !== w.c.is);
        if (!wrong) return { ok: true };
        return { ok: false, msg: wrong.c.is === 'yes' ? `${wrong.c.label} changed: its metal went into the water as ions, and a new metal came out.` : `${wrong.c.label} is the same metal in the same solution before and after.` };
      },
      reward: {
        log: '$\\ce{Al(s) + 3 Ag+(aq) -> Al^{3+}(aq) + 3 Ag(s)}$',
        title: 'Metals and Metal Ions',
        body: 'In the activity series, zinc is above copper and aluminum is above silver, so both strips gave up electrons. Copper is below zinc and iron is below magnesium, so nothing happened to those strips.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const m = mixpotFixture('pot', { x: 52, y: 33 }, { cases: METHANOL, dialLabel: 'O₂ molecules', runLabel: 'Burn', w: 100, picture: 42 });
    return {
      id: 's7-fuel',
      title: 'A Fuel That Holds Oxygen',
      briefing: {
        speaker: SPEAKER,
        title: 'Burning Methanol',
        body: 'Methanol, $\\ce{CH3OH}$, burns to carbon dioxide and water like any carbon fuel. It already holds an oxygen atom, so count that atom too.',
        parts: [
          {
            title: 'The Products Are Known',
            body: 'When a compound of carbon and hydrogen burns completely, it makes $\\ce{CO2}$ and $\\ce{H2O}$. That is still true if the compound also holds oxygen.'
          },
          {
            title: 'The Oxygen Is Not All From $\\ce{O2}$',
            body: 'Each methanol molecule, $\\ce{CH3OH}$, brings one oxygen atom of its own. Those atoms end up in the products, so less $\\ce{O2}$ is needed from the air.'
          }
        ],
        worked: {
          find: 'the moles of $\\ce{O2}$ that burn $5.0\\text{ mol}$ of ethanol, $\\ce{C2H5OH}$',
          steps: [
            { tex: '\\ce{C2H5OH + O2 -> 2 CO2 + 3 H2O}', say: 'Two carbon atoms make two $\\ce{CO2}$, and six hydrogen atoms make three $\\ce{H2O}$.' },
            { tex: '\\hl{4 + 3 = 7\\text{ O atoms}}\\text{ in the products}', say: 'Two $\\ce{CO2}$ hold four oxygen atoms and three $\\ce{H2O}$ hold three.' },
            { tex: '7 - \\hl{1} = 6\\text{ O atoms} = \\hl{3\\ \\ce{O2}}', say: 'The ethanol molecule already brings one oxygen atom, so only six come from the air.' },
            { tex: '5.0\\text{ mol }\\ce{C2H5OH} \\times \\hl{\\frac{3\\text{ mol }\\ce{O2}}{1\\text{ mol }\\ce{C2H5OH}}} = \\hl{15\\text{ mol }\\ce{O2}}', say: 'Each mole of ethanol needs three moles of $\\ce{O2}$, so multiply by three.' }
          ]
        }
      },
      prompt: `How many moles of $\\ce{O2}$ are needed to burn $${FUEL_MOL}\\text{ mol}$ of methanol completely?`,
      entry: { id: 'mol', label: '$\\ce{O2}$ needed', unit: 'mol' },
      widget,
      table: tbl({ pieces: [], fixtures: [m], zones: { slots: [] } }, 104, 68),
      hints: [
        'Burn the four methanol molecules with each amount of oxygen and look at what is left over.',
        'Find the setting where no methanol and no $\\ce{O2}$ are left.',
        'Use the counts at that setting as the ratio of $\\ce{O2}$ to methanol, then scale it up.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'mol');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the amount of oxygen.' };
        if (!casesRun(state.table, 'pot').some(Boolean)) return { ok: false, notYet: true, msg: 'Burn some methanol in the vessel first.' };
        if (Math.abs(v - OXYGEN_MOL) < 0.05) return { ok: true };
        if (Math.abs(v - FUEL_MOL * 2) < 0.05) return { ok: false, msg: 'With that much O₂ per methanol molecule, O₂ would be left over. The fuel brings some oxygen of its own.' };
        const asked = casesRun(state.table, 'pot')[1];
        return { ok: false, msg: asked ? `Four methanol molecules and 6 O₂ left nothing over. ${v} mol for ${FUEL_MOL} mol of methanol does not match that.` : `${v} mol does not match an amount that leaves no methanol and no O₂.` };
      },
      reward: {
        log: '$\\ce{2 CH3OH + 3 O2 -> 2 CO2 + 4 H2O}$',
        title: 'Counting the Fuel\'s Oxygen',
        body: 'Four methanol molecules used exactly six $\\ce{O2}$, so $12\\text{ mol}$ of methanol needs $18\\text{ mol}$. Without the oxygen in the fuel, it would have needed $24\\text{ mol}$.',
        math: {
          find: 'the moles of $\\ce{O2}$ that burn $12\\text{ mol}$ of $\\ce{CH3OH}$',
          steps: [
            { tex: '\\ce{2 CH3OH + 3 O2 -> 2 CO2 + 4 H2O}', say: 'Both sides hold eight oxygen atoms: two from the methanol and six from $\\ce{O2}$.' },
            { tex: '12\\text{ mol }\\ce{CH3OH} \\times \\hl{\\frac{3\\text{ mol }\\ce{O2}}{2\\text{ mol }\\ce{CH3OH}}} = \\hl{18\\text{ mol }\\ce{O2}}', say: 'Multiply by the ratio of coefficients, with $\\ce{O2}$ on top because it is what you want.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const m = mixpotFixture('pot', { x: 48, y: 30.5 }, { cases: HOT, dialLabel: 'Run', runLabel: 'Heat', gate: { slots: HOT_SLOTS.map(s => s.id) }, gateMsg: 'Fill all three product slots first, then heat both runs to test them.' });
    return {
      id: 's8-heat',
      title: 'Heat It',
      briefing: {
        speaker: SPEAKER,
        title: 'Splitting and Joining',
        body: 'Heating a metal carbonate drives off carbon dioxide and leaves a metal oxide. Heating a metal with a nonmetal joins them into an ionic compound.',
        parts: [
          {
            title: 'Heating a Carbonate',
            body: 'One reactant means decomposition. When a solid metal carbonate gets hot enough, each carbonate ion breaks up: $\\ce{CO2}$ leaves as a gas, and one oxygen stays behind as $\\ce{O^{2-}}$.'
          },
          {
            title: 'A Metal With a Nonmetal',
            body: 'Two elements that join are a synthesis. The metal gives electrons to the nonmetal, and both become ions. Their charges decide the formula, as in Stage 2. Nitrogen forms $\\ce{N^{3-}}$.'
          }
        ]
      },
      prompt: 'Which products form when each run is heated?',
      widget,
      table: tbl({
        pieces: HOT_CARDS.map((c, i) => speciesCard(c.id, c.f, c.st, { x: 14 + i * 22, y: 72 })),
        fixtures: [m],
        zones: { slots: HOT_SLOTS.map((s, i) => ({ id: s.id, label: s.label, at: { x: 114, y: 14 + i * 19 }, size: { w: 34, h: 11 } })) }
      }, 138, 82),
      hints: [
        'Turn the Run dial and read what is in the vessel before heating.',
        'For the carbonate, take $\\ce{CO2}$ out of the formula and see what is left.',
        'For the metal and nonmetal, find how many $\\ce{Mg^{2+}}$ and $\\ce{N^{3-}}$ give a total charge of zero.'
      ],
      check(state) {
        const t = state.table;
        const open = HOT_SLOTS.find(s => !inSlot(t, s.id));
        if (open) return { ok: false, notYet: true, msg: `The slot "${open.label}" is empty.` };
        const todo = casesRun(t, 'pot').findIndex(x => !x);
        if (todo >= 0) return { ok: false, notYet: true, msg: `Run ${HOT[todo].name} has not been heated yet.` };
        const wrong = HOT_SLOTS.find(s => inSlot(t, s.id).props.f !== s.f);
        return wrong ? { ok: false, msg: `After heating, Run ${wrong.run} does not hold ${speciesText(inSlot(t, wrong.id).props.f)} where you placed it.` } : { ok: true };
      },
      reward: {
        log: '$\\ce{MgCO3 -> MgO + CO2}$ and $\\ce{3 Mg + N2 -> Mg3N2}$',
        title: 'Decomposition and Synthesis',
        body: 'The carbonate lost $\\ce{CO2}$ and left $\\ce{MgO}$. In the second run, three $\\ce{Mg^{2+}}$ balance two $\\ce{N^{3-}}$, so the solid is $\\ce{Mg3N2}$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-sealed',
    title: 'Six Pairs',
    briefing: {
      speaker: SPEAKER,
      title: 'No Vessel This Time',
      body: 'Predict the main product of each pair from the tables alone. One of the pairs does nothing at all.',
      parts: [
        {
          title: 'Decide the Type First',
          body: 'Look at what each pair is made of: two solutions, a metal and a solution, two elements, or a fuel and oxygen. That tells you which table to use.'
        },
        {
          title: 'Fill the Six Slots',
          body: 'Drag one product card under each pair. Two cards do not belong to any pair. There is no vessel to check with, so use the tables.'
        }
      ]
    },
    prompt: 'What does each pair make?',
    widget,
    table: tbl({
      pieces: LAST_CARDS.map((c, i) => tag(c.id, c.label, { x: 16 + (i % 4) * 29, y: 72 + Math.floor(i / 4) * 13.4 })),
      fixtures: [SOLUBLE({ x: 112.5, y: 14 }, 78), ACTIVITY({ x: 112.5, y: 34 }, 78)],
      zones: { slots: LAST.map((p, i) => ({ id: `r${p.id}`, label: p.label, at: { x: 18 + (i % 2) * 37, y: 12 + Math.floor(i / 2) * 19 }, size: { w: 30, h: 11 } })) },
      layout: 'as-drawn'
    }, 153, 94, { x: 150, y: 91 }),
    hints: [
      'Sort the pairs by type first: solutions, a metal in a solution, two elements, or a fuel in oxygen.',
      'Look up the new pairs of ions in the solubility rules, and compare the metals in the activity series.',
      'For a formula, balance the charges; for a proton moving, ask which particle can take $\\ce{H+}$.'
    ],
    check(state) {
      const t = state.table;
      const filled = LAST.map(p => ({ p, card: inSlot(t, `r${p.id}`) }));
      if (filled.every(x => !x.card)) return { ok: false, notYet: true, msg: 'Put a product card under each pair.' };
      const open = filled.find(x => !x.card);
      if (open) return { ok: false, notYet: true, msg: `${open.p.label} has no product yet.` };
      const wrong = filled.filter(x => x.card.id !== x.p.card);
      if (!wrong.length) return { ok: true };
      return { ok: false, msg: `${plural(wrong.length, 'pair')} ${wrong.length === 1 ? 'does' : 'do'} not make what you placed. Look again at ${wrong[0].p.label}.` };
    },
    reward: {
      log: 'Six pairs predicted, and one of them does nothing.',
      title: 'Products Predicted',
      body: 'Silver is below magnesium in the activity series, so that pair does nothing. In each of the other five, an ion pair leaves the water, a proton moves, or electrons move.'
    }
  }
];

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Products can be predicted. Solutions react if a pair of ions forms a solid or a whole molecule. A metal reacts with ions of a less active metal. Carbonates give off carbon dioxide, and fuels burn to carbon dioxide and water. If nothing changes, there is no reaction.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = id => ({ run: id });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const intray = (ids, tray) => ids.map(id => put(id, `tray:${tray}`));
const runAll = (list, name) => list.flatMap((_, i) => [dial('pot', name, i + 1), run('pot')]);

const sortPairs = pick => [...PAIR_CARDS.map(c => put(c.id, `tray:${pick(c)}`)), ...runAll(PAIRS, 'mix')];
const sortStrips = pick => [...STRIP_CARDS.map(c => put(c.id, `tray:${pick(c)}`)), ...runAll(STRIPS, 'pick')];
const heat = solidB => [put('hMgO', 'slot:solidA'), put('hCO2', 'slot:gasA'), put(solidB, 'slot:solidB'), ...runAll(HOT, 'pick')];

export const SOLUTIONS = [
  sortPairs(c => c.is),
  [...intray(['c1', 'c2', 'c3', 'f1', 'f2'], 'unit'), run('pot')],
  [dial('pot', 'pick', 2), run('pot'), ...intray(['aHA', 'aOH'], 'used'), ...intray(['aA', 'aW'], 'made')],
  [...intray(['wH', 'wF'], 'used'), ...intray(['wHF'], 'made'), run('pot')],
  [...intray(['mMarble', 'mH1', 'mH2'], 'used'), ...intray(['mCa', 'mW', 'mCO2'], 'made'), run('pot')],
  sortStrips(c => c.is),
  [...runAll(METHANOL, 'pick'), typed('mol', OXYGEN_MOL)],
  heat('hN'),
  LAST.map(p => put(p.card, `slot:r${p.id}`))
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  sortPairs(c => (c.is === 'none' ? 'solid' : c.is)),
  [...intray(['c1', 'f1'], 'unit'), run('pot')],
  [dial('pot', 'pick', 2), run('pot'), ...intray(['aH', 'aOH'], 'used'), ...intray(['aW'], 'made')],
  [...intray(['wH', 'wCl', 'wNa', 'wF'], 'used'), ...intray(['wHF', 'wNaCl'], 'made'), run('pot')],
  [...intray(['mMarble', 'mH1'], 'used'), ...intray(['mCa', 'mW', 'mCO2'], 'made'), run('pot')],
  sortStrips(() => 'yes'),
  [...runAll(METHANOL, 'pick'), typed('mol', FUEL_MOL * 2)],
  heat('hMgN'),
  LAST.map(p => put(p.card === 'cAlCl3' ? 'cAlCl2' : p.card, `slot:r${p.id}`))
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor, room: ROOM,
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/** Values the verifier holds to figures worked by hand. */
export const CHECKS = {
  PAIR_CARDS, UNIT, ACIDS, WORDS, MARBLE, STRIPS, STRIP_CARDS, METHANOL, HOT, HOT_SLOTS, LAST,
  answers: { oxygen: OXYGEN_MOL }
};
