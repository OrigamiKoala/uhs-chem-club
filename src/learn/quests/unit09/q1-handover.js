/**
 * Unit 9 · Bench 1 — The Handover (q1-handover)
 *
 * Verdigris's first bench, on the ph kit (`table/kits/ph.js`: the pour window in `ph-pour.js`, the ratio rig in `ph-rig.js`). Eight stages and
 * ONE click: the belief that a base is something with OH in it (so ammonia cannot be a base) and that an acid just "breaks up".
 *
 *   1  pour HCl into water, mark its hydrogens, and say which particle holds them afterwards            -> Brønsted–Lowry acid, hydronium
 *   2  PREDICT: what will ammonia, which has no OH in it, do in water?
 *   3  pour ammonia, mark the water's hydrogens, and say whether ammonia acted as an acid or a base      -> Brønsted–Lowry base
 *   4  pair four acids with what is left of each after it hands a proton over                            -> conjugate acid–base pair
 *   5  two pours (nitric acid, ammonia): find the substance that acted as an acid in one and a base in the other -> amphoteric
 *   6  the ratio rig on three waters: the two ion concentrations multiply to one number                  -> autoionization, Kw
 *   7  BF₃ and NH₃ (beyond the exam): a proton moved, an electron pair moved, or nothing                 -> Lewis acid and base
 *   8  sealed: pair up the species of three reactions
 *
 * THE WRONG MODEL IS ON THE TABLE: in stage 3 the white hydrogens of the water end up on the ammonia, which has no OH to give. The number of
 * cells that change in a window is the planner's (`engine/phdata.js` through `ph-read.js` `windowOf`); pairs are checked from the formulas
 * (`formulaStats`, `isConjugate`). This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  phTable, selectorFixture, note, tag, pieceIn, dialValue, pourFixture, pourRead, formulaChip, rigParts, tile, rigRead, steady, readingsText,
  transferParts, transferRead, pairsFixture, H_INK, OH_INK, ACID_INK, BASE_INK
} from '../../table/kits/ph.js';
import { sci, fmt, waterIons, waterKw, formulaStats, isConjugate, KW25 } from '../../engine/phdata.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bBr[øo]nsted.Lowry acids?\b/i, introducedAt: 1 },
  { term: /\bhydronium\b/i, introducedAt: 1 },
  { term: /\bBr[øo]nsted.Lowry bases?\b/i, introducedAt: 3 },
  { term: /\bconjugate\b/i, introducedAt: 4 },
  { term: /\bamphoteric\b/i, introducedAt: 5 },
  { term: /\bautoionization\b/i, introducedAt: 6 },
  { term: /\bKw\b/, introducedAt: 6 },
  { term: /\bLewis\b/i, introducedAt: 7 }
];

/** Nothing earlier on the track: this is the first bench of Verdigris. */
export const BUILDS_ON = [];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q1-handover';
const GUESS = {
  nothing: 'Nothing: it has no $\\ce{OH}$ to give',
  release: 'Break apart and release $\\ce{OH-}$',
  take: 'Accept a proton from water, leaving $\\ce{OH-}$',
  give: 'Donate a proton to water'
};
const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const charge = q => (q === 0 ? 'no charge' : `charge ${q > 0 ? '+' : '−'}${Math.abs(q)}`);
const howMany = n => `${n} hydrogen${n === 1 ? '' : 's'}`;
const describe = f => { const s = formulaStats(f); return `${f} has ${howMany(s.h)} and ${charge(s.charge)}`; };

/* ---------------------------------------------------------------- what each stage's windows hold (inputs only) */

const WATER = '#7d8b97';
/** The proton bench of stages 1 and 3: two particles, each carrying one proton it could give. `goal` is where the planner says one goes. */
const BENCH_HCL = { goal: { from: 'hcl', to: 'h2o' }, mols: [
  { key: 'hcl', label: 'HCl', ink: ACID_INK, ink2: BASE_INK, hs: 1, gives: true, lost: 'Cl⁻', gained: 'H₂Cl⁺' },
  { key: 'h2o', label: 'H₂O', ink: WATER, ink2: H_INK, hs: 2, gives: true, lost: 'OH⁻', gained: 'H₃O⁺' }] };
const BENCH_NH3 = { goal: { from: 'h2o', to: 'nh3' }, mols: [
  { key: 'nh3', label: 'NH₃', ink: BASE_INK, ink2: ACID_INK, hs: 3, gives: true, lost: 'NH₂⁻', gained: 'NH₄⁺' },
  { key: 'h2o', label: 'H₂O', ink: WATER, ink2: OH_INK, hs: 2, gives: true, lost: 'OH⁻', gained: 'H₃O⁺' }] };
const bench = (spec, at = { x: 120, y: 40 }) => transferParts('bench', at, spec);
/** What a move on the bench was: null before one, else { right, from, to, many }. */
const benchMove = (state, goal) => {
  const r = transferRead(state.table, 'bench');
  return { r, from: r.moves[0]?.from, to: r.moves[0]?.to, many: r.moves.length > 1, none: !r.moved, right: r.right };
};

const HCL = { id: 'hcl', c: 0.10 };
const HNO3 = { id: 'hno3', c: 0.10 };
const NH3 = { id: 'nh3', c: 0.00010 };

const S1_CARDS = ['HCl', 'Cl⁻', 'H₂O', 'H₃O⁺', 'OH⁻'];
const S4_ACIDS = ['HNO₃', 'H₂O', 'NH₄⁺', 'HCN'];
const S4_LEFT = ['NH₃', 'Cl⁻', 'CN⁻', 'OH⁻', 'NO₃⁻', 'NH₂⁻'];
const S5_CARDS = ['HNO₃', 'NH₃', 'H₂O', 'NO₃⁻', 'NH₄⁺'];
/** The three waters of stage 6: pure, with a little strong acid, with a little strong base (mol/L added). */
const WATERS = [
  { title: 'Pure water', spec: {} },
  { title: 'Acid added', spec: { acid: 1e-3 } },
  { title: 'Base added', spec: { base: 1e-2 } }
];
const slugOf = f => f.replace(/[^A-Za-z0-9]/g, m => `u${m.charCodeAt(0)}`);

/* ---------------------------------------------------------------- stage helpers */

const hole = (ids, side) => ids.map(id => `slot:${id}`).includes(side);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-hcl',
    title: 'Where the Hydrogen Goes',
    briefing: {
      speaker: 'Vess',
      body: 'A hydrogen atom without its electron is a single proton, written $\\ce{H+}$. Watch where the white hydrogen goes when $\\ce{HCl}$ is poured.'
    },
    prompt: 'When $\\ce{HCl}$ is poured into water, which particle holds the proton ($\\ce{H+}$) afterwards?',
    widget,
    // The graded answer is where the proton is carried on the bench, not a card: the window shows the pour, the bench is the answer.
    table: (() => {
      const w = pourFixture('win', { x: 43, y: 42 }, { scene: 'acid', solute: HCL, label: 'Particle window', w: 80, window: 60, mark: 'solute', hideProducts: true, runLabel: 'Pour HCl into water' });
      const b = bench(BENCH_HCL, { x: 116, y: 42 });
      return phTable({
        pieces: b.pieces,
        fixtures: [w, b.fixture],
        zones: { slots: b.slots }
      }, { w: 148, h: 84 });
    })(),
    hints: [
      'Watch the white hydrogens in the particle window after $\\ce{HCl}$ enters water.',
      'Compare which particle holds the white hydrogen before and after the pour.',
      'Match the proton transfer on the bench to the particle that gained the white hydrogen.'
    ],
    check(state) {
      const m = benchMove(state);
      if (m.none) return { ok: false, notYet: true, msg: 'Drag a proton onto a molecule.' };
      if (m.many) return { ok: false, msg: 'Only one proton moves in this reaction; put the other back.' };
      if (m.right) return { ok: true };
      const pr = pourRead(state.table, 'win');
      if (!pr.poured) return { ok: false, msg: 'Pour $\\ce{HCl}$ into water first to see where the white hydrogens go.' };
      if (m.from === m.to) return { ok: false, msg: 'That proton starts on $\\ce{HCl}$. Move it to the particle that ends up holding it.' };
      return { ok: false, msg: `In the window, the white hydrogens leave chlorine in ${pr.moved} of 8 pairs. Move a proton onto the particle that gained it.` };
    },
    reward: {
      log: 'Each $\\ce{HCl}$ donated a proton to a water molecule.',
      title: 'Handing Over a Proton',
      body: 'Each $\\ce{HCl}$ passed a proton to water, making hydronium ($\\ce{H3O+}$) and leaving $\\ce{Cl-}$. A proton donor is a Brønsted–Lowry acid.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Ammonia in Water',
    choice: { slot: 'guess', options: ['nothing', 'release', 'take', 'give'] },
    predict: true,
    noTour: true,
    prompt: 'When ammonia ($\\ce{NH3}$, which has no $\\ce{OH-}$) is poured into water, what will it do?',
    widget,
    table: phTable({
      pieces: [
        note('nothing', GUESS.nothing, { x: 24, y: 18 }),
        note('release', GUESS.release, { x: 68, y: 18 }),
        note('take', GUESS.take, { x: 24, y: 36 }),
        note('give', GUESS.give, { x: 68, y: 36 })
      ],
      fixtures: [pourFixture('clip', { x: 70, y: 42 }, { scene: 'base', solute: NH3, label: 'Timeline of Reaction', w: 132, window: 52, timeline: true, hideConc: true, hideProducts: true })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 112, y: 26 }, size: { w: 42, h: 16 } }] }
    }, { w: 140, h: 84 }),
    leadIn: true,
    hints: [
      'Read all four options carefully—predictions are ungraded.',
      'Compare how ammonia’s formula ($\\ce{NH3}$) differs from a substance with an $\\ce{OH}$ group.',
      'Choose the outcome you expect to test in the next stage.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction locked in.', title: 'Prediction Recorded', body: 'Next, pour ammonia into water and watch where the hydrogens go.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-nh3',
    title: 'Ammonia Acts',
    get prompt() { return guessLine('When ammonia meets water, which particle gives up a proton and which takes it?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const w = pourFixture('win', { x: 43, y: 42 }, { scene: 'base', solute: NH3, label: 'Particle window', w: 80, window: 60, mark: 'water', hideProducts: true, hideConc: true, runLabel: 'Pour NH₃' });
      const b = bench(BENCH_NH3, { x: 116, y: 42 });
      return phTable({
        pieces: b.pieces,
        fixtures: [w, b.fixture],
        zones: { slots: b.slots }
      }, { w: 148, h: 84 });
    })(),
    hints: [
      'Watch water’s white hydrogens in the particle window after ammonia enters water.',
      'Follow where the white hydrogens from water end up after the pour.',
      'Count the hydrogens on ammonia before and after the pour to see which way the proton moved.'
    ],
    check(state) {
      const m = benchMove(state);
      if (m.none) return { ok: false, notYet: true, msg: 'Drag a proton onto the molecule that gains it.' };
      if (m.many) return { ok: false, msg: 'Only one proton moves in this reaction; put the other back.' };
      if (m.right) return { ok: true };
      const pr = pourRead(state.table, 'win');
      if (!pr.poured) return { ok: false, msg: 'Pour ammonia into water first to see which way the hydrogens move.' };
      if (m.from === m.to) return { ok: false, msg: 'That proton already belongs to that particle. Move a proton from one particle to the other.' };
      return { ok: false, msg: `In the window, ${pr.moved} of 8 ammonia molecules gained a proton from water. Move the proton the other way.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'take' ? 'Your prediction was right: ' : g ? 'Not what you predicted: ' : '';
      return {
        log: 'Ammonia accepted a proton from water.',
        title: 'A Base Accepts a Proton',
        body: `${verdict}${verdict ? 'water' : 'Water'} donated a proton to ammonia, making $\\ce{NH4+}$ and leaving $\\ce{OH-}$. A substance that accepts a proton is a Brønsted–Lowry base.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-pairs',
    title: 'What Is Left',
    briefing: {
      speaker: 'Vess',
      see: 'hydronium',
      body: 'What is left of an acid after it donates a proton is its conjugate base. The two differ by one proton ($\\ce{H+}$).'
    },
    prompt: 'Match each acid on the left to its conjugate base on the right.',
    widget,
    table: (() => {
      const slots = S4_ACIDS.map((a, i) => ({ id: `p${i}`, label: i === 3 ? 'Conjugate base' : ' ', at: { x: 42, y: 11 + i * 17 }, size: { w: 22, h: 11 } }));
      return phTable({
        pieces: [
          ...S4_ACIDS.map((a, i) => formulaChip(`a-${i}`, a, { x: 16, y: 11 + i * 17 }, { fixed: true })),
          ...S4_LEFT.map((f, i) => formulaChip(`l-${slugOf(f)}`, f, { x: 74 + (i % 2) * 24, y: 16 + Math.floor(i / 2) * 20 }))
        ],
        zones: { slots }
      }, { w: 112, h: 74 });
    })(),
    hints: [
      'Look at each acid’s formula on the left and count its hydrogens and charge.',
      'Compare the hydrogens and charge of each acid with the formula cards on the right.',
      'A conjugate base has one fewer hydrogen and a charge 1 lower than its acid.'
    ],
    check(state) {
      const bad = [];
      let empty = 0;
      S4_ACIDS.forEach((a, i) => {
        const c = pieceIn(state.table, `p${i}`);
        if (!c) { empty++; return; }
        if (!isConjugate(a, c.label)) bad.push(`${describe(c.label)}, while ${describe(a)}. A conjugate base has one fewer hydrogen and a charge 1 lower.`);
      });
      if (empty === S4_ACIDS.length) return { ok: false, notYet: true, msg: 'Place a formula card beside each acid.' };
      if (bad.length) return { ok: false, msg: bad[0] };
      if (empty) return { ok: false, notYet: true, msg: 'Pair every acid.' };
      return { ok: true };
    },
    reward: {
      log: 'Each acid and what it leaves behind form a pair.',
      title: 'Conjugate Pairs',
      body: 'An acid and the particle left when it donates a proton are a conjugate acid–base pair. Each pair differs by one proton.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-both',
    title: 'Acting Both Ways',
    choice: { slot: 'both', options: ['c-HNOu8323', 'c-NHu8323', 'c-Hu8322O', 'c-NOu8323u8315', 'c-NHu8324u8314'] },
    prompt: 'Which substance acts as an acid in one window and as a base in the other?',
    widget,
    table: (() => {
      const a = pourFixture('winA', { x: 36, y: 40 }, { scene: 'acid', solute: HNO3, label: 'Nitric acid', w: 66, window: 54, mark: 'water', hideProducts: true });
      const b = pourFixture('winB', { x: 106, y: 40 }, { scene: 'base', solute: NH3, label: 'Ammonia', w: 66, window: 54, mark: 'water', hideProducts: true });
      return phTable({
        pieces: S5_CARDS.map((f, i) => formulaChip(`c-${slugOf(f)}`, f, { x: 16 + i * 22, y: 24 })),
        fixtures: [a, b],
        zones: { slots: [{ id: 'both', label: 'Acts both ways (amphoteric)', at: { x: 70, y: 46 }, size: { w: 24, h: 12 } }] }
      }, { w: 142, h: 80 });
    })(),
    hints: [
      'Watch water’s white hydrogens in both particle windows.',
      'Compare whether water gains or loses a proton in the nitric acid window versus the ammonia window.',
      'Look for the substance that acts as a proton acceptor in one window and a proton donor in the other.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'both');
      if (!c) return { ok: false, notYet: true, msg: 'Choose a formula.' };
      if (c.label === 'H₂O') return { ok: true };
      if (!pourRead(state.table, 'winA').poured || !pourRead(state.table, 'winB').poured) {
        return { ok: false, msg: 'Pour both windows first to see which substance changes role between them.' };
      }
      const msg = {
        'HNO₃': '$\\ce{HNO3}$ is in the first window only, and there it lost its hydrogen.',
        'NH₃': '$\\ce{NH3}$ is in the second window only, and there it gained a hydrogen.',
        'NO₃⁻': '$\\ce{NO3-}$ appears in the first window only, after the pour.',
        'NH₄⁺': '$\\ce{NH4+}$ appears in the second window only, after the pour.'
      }[c.label];
      return { ok: false, msg };
    },
    reward: {
      log: 'Water donated a proton in one window and accepted one in the other.',
      title: 'Amphoteric',
      body: 'Water accepted a proton from nitric acid and donated a proton to ammonia. A substance that can act as an acid or a base is amphoteric.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-kw',
    title: 'Ions in Pure Water',
    briefing: {
      speaker: 'Vess',
      body: 'Pure water holds small amounts of $\\ce{H3O+}$ and $\\ce{OH-}$ from autoionization, when one water molecule donates a proton to another. The board compares pure water with acidic and basic solutions.'
    },
    prompt: 'Arrange the two cards on the board to get the same number for all three solutions.',
    widget,
    table: (() => {
      const rig = rigParts('rig', { x: 77, y: 24 }, {
        cols: WATERS.map(w => { const v = waterIons(w.spec); return { values: { H: v.h, OH: v.oh }, title: w.title, lines: [`H₃O⁺ ${sci(v.h, 2)}`, `OH⁻ ${sci(v.oh, 2)}`] }; }),
        top: 2, bottom: 2, pitch: 36, h: 38
      });
      return phTable({
        pieces: [tile('t-H', 'H', 'H₃O⁺', { x: 164, y: 18 }), tile('t-OH', 'OH', 'OH⁻', { x: 164, y: 38 })],
        // Below the board: pure water close up, one water now and then handing a proton to another (an H₃O⁺ and an OH⁻ at once).
        fixtures: [rig.fixture, pairsFixture('pairs', { x: 77, y: 69 }, { mode: 'swap', w: 132, wh: 26 })],
        zones: { slots: rig.slots }
      }, { w: 176, h: 94 });
    })(),
    hints: [
      'Look at the three column readings on the expression board as you test arrangements.',
      'Compare how $[\\ce{H3O+}]$ and $[\\ce{OH-}]$ move in opposite directions across pure, acidic, and basic water.',
      'Look for an arrangement where the rise in one concentration cancels the fall in the other.'
    ],
    check(state) {
      const r = rigRead(state.table, 'rig');
      if (!r.laid) return { ok: false, notYet: true, msg: 'Place a card on the expression board.' };
      if (steady(r.readings) && Math.abs(r.readings[0] - 1) > 0.02) return { ok: true };
      return { ok: false, msg: `The board reads ${readingsText(r.readings)} across the three solutions—those numbers are not equal yet.` };
    },
    get reward() {
      const v = waterIons({});
      return {
        log: '$\\ce{H3O+}$ times $\\ce{OH-}$ came to one number in every water.',
        title: 'Autoionization and $K_w$',
        body: `$[\\ce{H3O+}] \\times [\\ce{OH-}]$ equals ${sci(KW25, 2)} in every solution at 25 °C. That constant is $K_w$, and in pure water each ion is ${sci(v.h, 2)} $\\text{mol}/\\text{L}$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-lewis',
    title: 'Without a Proton (Extra)',
    choice: { slot: 'verdict', options: ['v-proton', 'v-pair', 'v-nothing'] },
    briefing: {
      speaker: 'Vess',
      body: 'Not every acid–base reaction moves a proton. The Mark dial lets you follow either the hydrogens or the lone pairs (unshared electron pairs).'
    },
    prompt: 'When $\\ce{BF3}$ gas is mixed with ammonia ($\\ce{NH3}$), what moves between the two particles?',
    widget,
    table: (() => {
      const w = pourFixture('win', { x: 62, y: 39 }, { scene: 'lewis', label: 'Particle window', w: 116, window: 44 });
      return phTable({
        pieces: [
          tag('v-proton', 'A proton', { x: 24, y: 20 }),
          tag('v-pair', 'An electron pair', { x: 62, y: 20 }),
          tag('v-nothing', 'Nothing', { x: 100, y: 20 })
        ],
        fixtures: [w],
        zones: { slots: [{ id: 'verdict', label: 'What moved', at: { x: 62, y: 38 }, size: { w: 20, h: 12 } }] }
      }, { w: 124, h: 78 });
    })(),
    hints: [
      'Watch the particle window after pouring, comparing $\\ce{NH3}$ hydrogens against lone pairs.',
      'Compare where the marked hydrogens stay versus where the gold lone pairs end up.',
      'Look for which marked feature moves between nitrogen and boron to join the two molecules.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'verdict');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'v-pair') return { ok: true };
      const pr = pourRead(state.table, 'win');
      if (!pr.poured) return { ok: false, msg: 'Pour the mixture first to see what moves between $\\ce{BF3}$ and $\\ce{NH3}$.' };
      if (c.id === 'v-proton') return { ok: false, msg: 'In the window every hydrogen of $\\ce{NH3}$ is still on the nitrogen after the pour.' };
      return { ok: false, msg: `In the window all ${pr.moved} of 8 pairs changed: each $\\ce{BF3}$ is now joined to an $\\ce{NH3}$.` };
    },
    reward: {
      log: '$\\ce{BF3}$ accepted a lone pair from $\\ce{NH3}$; no proton moved.',
      title: 'Lewis Acid and Base',
      body: 'Nitrogen shared its lone pair with boron. A substance that accepts an electron pair is a Lewis acid; one that donates it is a Lewis base.'
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'The Handover',
  body: 'An acid donates a proton to a base. Water can be either, and every acid leaves a conjugate base behind.'
};

const slotT = i => `slot:rig.t${i}`;
const slotB = i => `slot:rig.b${i}`;
const sl = id => `slot:${id}`;
const chip = f => `c-${slugOf(f)}`;

export const SOLUTIONS = [
  [{ run: 'win' }, put('bench.h.hcl', sl('bench.take.h2o'))],
  [put('take', sl('guess'))],
  [{ run: 'win' }, put('bench.h.h2o', sl('bench.take.nh3'))],
  [put('l-' + slugOf('NO₃⁻'), sl('p0')), put('l-' + slugOf('OH⁻'), sl('p1')), put('l-' + slugOf('NH₃'), sl('p2')), put('l-' + slugOf('CN⁻'), sl('p3'))],
  [{ run: 'winA' }, { run: 'winB' }, put(chip('H₂O'), sl('both'))],
  [put('t-H', slotT(1)), put('t-OH', slotT(2))],
  [dial('win', 'mark', 3), { run: 'win' }, put('v-pair', sl('verdict'))]
];

export const MISSES = [
  [{ run: 'win' }, put('bench.h.h2o', sl('bench.take.hcl'))],
  [],
  [{ run: 'win' }, put('bench.h.nh3', sl('bench.take.h2o'))],
  [put('l-' + slugOf('Cl⁻'), sl('p1'))],
  [{ run: 'winA' }, { run: 'winB' }, put(chip('NH₃'), sl('both'))],
  [put('t-H', slotT(1))],
  [{ run: 'win' }, put('v-proton', sl('verdict'))]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { S4_ACIDS, S4_LEFT, S5_CARDS, WATERS, GUESS, NH3, HCL, HNO3, hole, fmt, waterKw };
