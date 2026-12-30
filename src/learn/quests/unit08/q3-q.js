/**
 * Unit 8 · Bench 3 — Which Way It Goes (q3-q)
 *
 * The test vessel and its Q marker (`table/kits/pans-ratio.js`): a mixture card goes in a slot, the vessel shows a bar for each
 * substance and the marker sets the mixture's ratio Q against the fixed K line. Six stages:
 *
 *   1  lay the mixture that is already at equilibrium                -> Q equals K, does not change when run
 *   2  PREDICT: a mixture with far more isobutane than butane
 *   3  TEST: run it                                                  -> Q above K runs toward reactants
 *   4  lay the mixture that will make more isobutane (no Run key)    -> equal amounts are not equilibrium; Q < K decides
 *   5  lay the mixture that will make more NO₂ (2 NO₂ ⇌ N₂O₄)        -> coefficients square amounts in Q
 *   6  three mixtures sorted by Q against K (no vessel, plate with K)
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { pansTable, selectorFixture, plaqueFixture, note, pieceIn, dialValue } from '../../table/kits/pans.js';
import { testVessel, mixCard, qkRead } from '../../table/kits/pans-ratio.js';
import { K_SYSTEMS, runMixture, fmtNum, spName } from '../../engine/eqdata.js';
import { clipFixture } from '../../table/kits/pans-clips.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\bQ\b/, introducedAt: 1 },
  { term: /\breaction quotient\b/i, introducedAt: 1 }
];

export const BUILDS_ON = ['unit08/q2-k'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const KEY_CLICK = 'unit08/q3-q#click';
const BUT = K_SYSTEMS.butane;
const SO = K_SYSTEMS.so3;

const GUESS_CLICK = {
  more: 'It makes even more isobutane',
  stay: 'It stays as it is',
  back: 'Some isobutane turns back into butane',
  all: 'All the isobutane turns back into butane'
};

/* ---------------------------------------------------------------- the mixtures */

const S1 = [
  { id: 'c1', label: 'Mixture 1', amounts: { butane: 0.5, isobutane: 1.0 } },
  { id: 'c2', label: 'Mixture 2', amounts: { butane: 1.0, isobutane: 0.5 } },
  { id: 'c3', label: 'Mixture 3', amounts: { butane: 0.25, isobutane: 1.5 } }
];
const CLICK_MIX = { butane: 0.1, isobutane: 1.9 };
const S4 = [
  { id: 'm1', label: 'Mixture 1', amounts: { butane: 0.6, isobutane: 0.6 } },
  { id: 'm2', label: 'Mixture 2', amounts: { butane: 0.3, isobutane: 1.5 } },
  { id: 'm3', label: 'Mixture 3', amounts: { butane: 0.35, isobutane: 0.7 } }
];
const S5 = [
  { id: 'n1', label: 'Mixture 1', amounts: { NO2: 0.1, N2O4: 0.1 } },
  { id: 'n2', label: 'Mixture 2', amounts: { NO2: 0.5, N2O4: 0.5 } },
  { id: 'n3', label: 'Mixture 3', amounts: { NO2: 0.2, N2O4: 0.268 } }
];
const S6 = [
  { id: 'q1', label: 'Mixture 1', amounts: { SO2: 0.1, O2: 0.2, SO3: 0.4 } },
  { id: 'q2', label: 'Mixture 2', amounts: { SO2: 0.1, O2: 0.02, SO3: 0.4 } },
  { id: 'q3', label: 'Mixture 3', amounts: { SO2: 0.1, O2: 0.175, SO3: 0.7 } }
];

/* ---------------------------------------------------------------- layout */

const TABLE = { w: 124, h: 72 };
const TV_AT = { x: 62, y: 22 };
const SEAT_AT = { x: 62 - 59 + 14.5, y: 22 - 20 + 22 };
const cardAt = i => ({ x: 24 + i * 38, y: 58 });

const vessel = (system, q, extra = {}) => testVessel('tv', TV_AT, { system, q, rates: false, ...extra });
const cardOf = (system, c, i, extra = {}) => mixCard(c.id, c.label, cardAt(i), system, c.amounts, extra);
const seated = (system, id, label, amounts, extra = {}) => mixCard(id, label, SEAT_AT, system, amounts, { fixed: true, zone: 'slot:tv.seat', ...extra });

const sysOf = system => K_SYSTEMS[system];

function ranText(system, c) {
  const sys = sysOf(system);
  const r = runMixture(sys, Object.fromEntries(Object.keys(sys.species).map(s => [s, c.amounts[s] ?? 0])));
  const parts = Object.keys(sys.species).map(s => `${spName(sys, s)} ${fmtNum(c.amounts[s] ?? 0, 3)} to ${fmtNum(r.after[s], 3)}`);
  return `When run, ${c.label} changes ${parts.join(' and ')} ${sys.unit}.`;
}

const wayOf = (system, c) => runMixture(sysOf(system), Object.fromEntries(Object.keys(sysOf(system).species).map(s => [s, c.amounts[s] ?? 0]))).dir;

function seatCheck(system, cards, way, whyNot) {
  return state => {
    const seat = pieceIn(state.table, 'tv.seat');
    if (!seat) return { ok: false, notYet: true, msg: 'Place a mixture card in the vessel.' };
    const c = cards.find(x => x.id === seat.id);
    if (wayOf(system, c) === way) return { ok: true };
    return { ok: false, msg: whyNot(c, qkRead(state.table, 'tv')) };
  };
}

const guessLine = (sentence, guesses, key) => {
  const g = recall(key);
  return g && guesses[g] ? `You predicted "${guesses[g]}". ${sentence}` : sentence;
};

const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });

const wayDial = options => selectorFixture('dir', 'Which way it moves', { x: 62, y: 58 }, { options: [...options, ' '], start: options.length + 1, w: 86, list: true });

const stageCards = (system, cards, extra = {}) => ({
  pieces: cards.map((c, i) => cardOf(system, c, i)),
  fixtures: [vessel(system, true, extra).fixture],
  zones: { slots: [vessel(system, true, extra).seat] }
});

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-at-rest',
    title: 'Already at Equilibrium',
    briefing: {
      speaker: 'Vess',
      body: '$Q$ (the reaction quotient) uses the same products-over-reactants formula as $K$, but for the amounts present right now. Test each mixture card to compare its $Q$ with the $K$ line.',
      parts: [
        {
          title: 'From $K$ to $Q$',
          body: 'Bench 2 measured $K$ at equilibrium. For any mixture right now, even before it settles, the same products-over-reactants ratio is called $Q$ (the reaction quotient).'
        },
        {
          title: 'Comparing $Q$ with $K$',
          body: 'Place each mixture card in the test vessel. The indicator shows $Q$ right now, and the fixed line shows $K$ at equilibrium.'
        }
      ]
    },
    prompt: 'Which mixture is already at equilibrium?',
    widget,
    table: pansTable({
      pieces: S1.map((c, i) => cardOf('butane', c, i)),
      fixtures: [vessel('butane', true).fixture],
      zones: { slots: [vessel('butane', true).seat] }
    }, TABLE),
    hints: [
      'Look at where the $Q$ indicator lands relative to the $K$ line for each mixture.',
      'Place each card in the slot and compare its $Q$ with $K = 2.00$.',
      'A mixture already at equilibrium has $Q$ equal to $K$ and does not change when run.'
    ],
    check: seatCheck('butane', S1, 'none', (c, r) => (r.ran
      ? `${c.label} moved when it was run: its $Q$ value went from ${fmtNum(r.Q0, 3)} to the $K$ line.`
      : `$Q$ stands at ${fmtNum(r.Q0, 3)}, which does not match $K = ${fmtNum(BUT.K, 3)}$.`)),
    reward: {
      log: 'The mixture with $Q$ on $K$ did not change.',
      title: '$Q$, the Ratio Now',
      body: 'Mixture 1 has its reaction quotient $Q = 2.00$, matching $K$, so forward and reverse rates already match. At equilibrium, $Q = K$.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Far More Isobutane',
    choice: { slot: 'guess', options: ['more', 'stay', 'back', 'all'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: 'Stage 1 showed a mixture stays unchanged when $Q = K$. For $\\text{butane} \\rightleftharpoons \\text{isobutane}$ ($K = 2.0$), this mixture gives $Q = \\frac{1.90}{0.10} = 19$.'
    },
    prompt: 'Predict: What will this mixture do as it reaches equilibrium?',
    widget,
    table: pansTable({
      pieces: [
        mixCard('m-click', 'Starting Mixture', { x: 18, y: 21 }, 'butane', CLICK_MIX, { fixed: true }),
        note('more', GUESS_CLICK.more, { x: 24, y: 48 }),
        note('stay', GUESS_CLICK.stay, { x: 70, y: 48 }),
        note('back', GUESS_CLICK.back, { x: 24, y: 66 }),
        note('all', GUESS_CLICK.all, { x: 70, y: 66 })
      ],
      fixtures: [
        plaqueFixture('k-note', 'butane ⇌ isobutane', { x: 58, y: 21 }, [`$K = ${fmtNum(BUT.K, 2)}$`], { w: 48 }),
        clipFixture('clip', { x: 114, y: 21 }, 'react', { title: 'Settling vessel', b0: 40, kf: 0.1, kr: 0.05, seed: 3, span: 30, h: 34, w: 58 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 116, y: 56 }, size: { w: 46, h: 16 } }] }
    }, { w: 146, h: 78 }),
    hints: [
      'Look at the butane and isobutane amounts on the mixture card and $K = 2.0$ in the K box.',
      'Compare $Q = \\frac{1.90}{0.10} = 19$ against $K = 2.0$.',
      'Decide whether this mixture has too much isobutane or too little to match $K = 2.0$.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(KEY_CLICK, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Prediction',
      body: 'Next, we run this mixture in the test vessel to check your prediction.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-runs-back',
    title: 'Run It',
    briefing: {
      speaker: 'Vess',
      body: 'Now press "Run" on the test vessel containing Stage 2\'s mixture ($Q = 19$ against $K = 2.0$). Watch which bar rises, which bar falls, and how $Q$ changes.'
    },
    get prompt() { return guessLine('Which way does a mixture react when $Q$ is above $K$?', GUESS_CLICK, KEY_CLICK); },
    widget,
    table: pansTable({
      pieces: [seated('butane', 'c-click', 'Mixture', CLICK_MIX)],
      fixtures: [vessel('butane', true).fixture, wayDial(['Toward butane', 'Toward isobutane', 'Stays as it is'])],
      zones: { slots: [vessel('butane', true).seat] }
    }, { w: 124, h: 76 }),
    hints: [
      'Look at $Q$ relative to $K$ and watch the butane and isobutane bars as the vessel runs.',
      'Watch which bar rises, which falls, and which way $Q$ moves.',
      'See which substance increases as $Q$ drops back down to $K$.'
    ],
    check(state) {
      const r = qkRead(state.table, 'tv');
      if (!r.ran) return { ok: false, notYet: true, msg: 'Press "Run" on the test vessel first to watch which way the bars move.' };
      const v = dialValue(state.table, 'dir');
      if (v === 4) return { ok: false, notYet: true, msg: 'Choose an answer on the dial.' };
      if (v === 1) return { ok: true };
      return { ok: false, msg: ranText('butane', { label: 'the mixture', amounts: CLICK_MIX }) };
    },
    get reward() {
      const g = recall(KEY_CLICK);
      const verdict = g === 'back' ? 'Your prediction matched. ' : g === 'all' ? 'Some turned back, not all. ' : g === 'more' ? 'It went the other way. ' : g === 'stay' ? 'It shifted instead of staying. ' : '';
      const Q = CLICK_MIX.isobutane / CLICK_MIX.butane;
      return {
        log: 'The mixture with $Q$ above $K$ made more butane.',
        title: 'Above $K$ Runs Toward Reactants',
        body: `${verdict}With $Q$ (${fmtNum(Q, 2)}) above $K$ (${fmtNum(BUT.K, 2)}), too much product was present, so the reverse rate ran faster until $Q = K$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-forward',
    title: 'Which Makes More Isobutane',
    briefing: {
      speaker: 'Vess',
      body: 'Stage 3 showed that $Q > K$ shifts back toward reactants. This vessel has no Run button, so compare $Q$ against $K$ directly to find which mixture shifts forward.'
    },
    prompt: 'Which mixture will make more isobutane?',
    widget,
    table: pansTable(stageCards('butane', S4, { noRun: true }), TABLE),
    hints: [
      'Place each mixture card in the slot and look at where $Q$ lands against $K$.',
      'Compare $Q$ and $K$ for all three mixtures.',
      'To make more product (isobutane), $Q$ must start below $K$.'
    ],
    check: seatCheck('butane', S4, 'forward', (c, r) => `${c.label} has $Q = ${fmtNum(r.Q0, 3)}$ against $K = ${fmtNum(BUT.K, 3)}$, so it does not make more isobutane.`),
    reward: {
      log: 'The mixture with equal amounts had $Q$ below $K$ and made more isobutane.',
      title: 'Equal Amounts Move Too',
      body: 'Mixture 1 had equal amounts, giving $Q = \\frac{0.60}{0.60} = 1.0 < 2.0$. Because $Q$ is below $K$, it makes more isobutane until $Q = K$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's7-equal-pressures',
    title: 'Which Makes More $\\ce{NO2}$',
    briefing: {
      speaker: 'Vess',
      body: 'Coefficients become powers in $Q$ just like in $K$, so for $\\ce{2 NO2 <=> N2O4}$, $Q = \\frac{P_{\\ce{N2O4}}}{P_{\\ce{NO2}}^2}$. Test these three mixtures against $K_p = 6.7$.',
      parts: [
        {
          title: 'Powers in $Q$',
          body: 'Coefficients become powers in $Q$ just as they do in $K$. For $\\ce{2 NO2 <=> N2O4}$ ($K_p = 6.7$), the expression is $$Q = \\frac{P_{\\ce{N2O4}}}{P_{\\ce{NO2}}^2}$$'
        },
        {
          title: 'Different Pressure Sizes',
          body: 'Mixtures 1 and 2 both have equal pressures of $\\ce{NO2}$ and $\\ce{N2O4}$, but at different amounts. Place each card in the slot to see what squaring the bottom does to $Q$.'
        }
      ]
    },
    prompt: 'Which mixture will make more $\\ce{NO2}$?',
    widget,
    table: pansTable(stageCards('n2o4', S5), TABLE),
    hints: [
      'Place each mixture card in the test vessel and check where $Q$ lands against $K$.',
      'Compare $Q$ against the $K$ line for the two mixtures that have equal pressures.',
      'To shift back toward $\\ce{NO2}$, $Q$ must start above $K$.'
    ],
    check: seatCheck('n2o4', S5, 'reverse', (c, r) => (r.ran
      ? ranText('n2o4', c)
      : `${c.label} has $Q = ${fmtNum(r.Q0, 3)}$ against $K = ${fmtNum(K_SYSTEMS.n2o4.K, 2)}$, so it does not make more $\\ce{NO2}$.`)),
    reward: {
      log: 'Two mixtures with equal pressures moved in opposite directions.',
      title: 'Same Pressures, Opposite Ways',
      body: 'For equal pressures, $\\frac{P}{P^2} = \\frac{1}{P}$. So $0.1\\text{ atm}$ gives $Q = 10 > 6.7$ (makes $\\ce{NO2}$), while $0.5\\text{ atm}$ gives $Q = 2.0 < 6.7$ (makes $\\ce{N2O4}$).'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const slots = [
      { id: 'go-p', label: 'Makes more product', at: { x: 100, y: 13 }, size: { w: 40, h: 17 } },
      { id: 'go-r', label: 'Makes more reactant', at: { x: 100, y: 36 }, size: { w: 40, h: 17 } },
      { id: 'stay', label: 'Does not change', at: { x: 100, y: 59 }, size: { w: 40, h: 17 } }
    ];
    const WAY = { 'go-p': 'forward', 'go-r': 'reverse', stay: 'none' };
    return {
      id: 's8-sealed',
      title: 'Three Sealed Mixtures',
      briefing: {
        speaker: 'Vess',
        body: 'Now calculate $Q$ yourself without a test vessel, then compare each value to $K = 280$. Study the worked example for a different mixture of the same reaction first.',
        parts: [
          {
            title: 'Without a Test Vessel',
            body: 'So far, the test vessel computed $Q$ for you. Now use $\\ce{2 SO2 + O2 <=> 2 SO3}$ and the calculator to compute $Q$ yourself (`M` is shorthand for $\\text{mol/L}$).'
          },
          {
            title: 'Sorting by $Q$ Against $K$',
            body: 'Compare each mixture\'s $Q$ to $K = 280$. Below $K$ shifts toward products, above $K$ shifts toward reactants, and equal to $K$ stays unchanged.'
          }
        ],
        worked: {
          find: 'the direction of $\\ce{2 SO2 + O2 <=> 2 SO3}$ ($K = 280$) with $0.20\\text{ M }\\ce{SO2}$, $0.10\\text{ M }\\ce{O2}$, $0.50\\text{ M }\\ce{SO3}$',
          key: [['Q', 'products over reactants right now, raised to their coefficients']],
          steps: [
            { tex: 'Q = \\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]}', say: 'Write products over reactants, squaring both $\\ce{SO3}$ and $\\ce{SO2}$ because of their coefficients.' },
            { tex: 'Q = \\frac{\\hl{0.50}^2}{\\hl{0.20}^2 \\times \\hl{0.10}}', say: 'Put in the starting concentrations for this mixture.' },
            { tex: 'Q = \\frac{\\hl{0.25}}{\\hl{0.040} \\times 0.10} = \\frac{0.25}{\\hl{0.0040}}', say: 'Square the concentrations first, then multiply out the bottom.' },
            { tex: 'Q = \\hl{62.5} < 280', say: 'Divide. Because $Q$ is below $K = 280$, the mixture makes more $\\ce{SO3}$ (product).' }
          ]
        }
      },
      prompt: 'Which way will each sealed mixture react (find $Q$ with the calculator)?',
      widget,
      table: pansTable({
        pieces: S6.map((c, i) => mixCard(c.id, c.label, { x: 15 + i * 25, y: 50 }, 'so3', c.amounts)),
        fixtures: [
          plaqueFixture('eq', SO.eq, { x: 40, y: 16 }, [
            `$K = ${fmtNum(SO.K, 3)}$ (at ${SO.T} K)`
          ], { w: 74 })
        ],
        zones: { slots }
      }, { w: 122, h: 72 }),
      hints: [
        'Look at the balanced equation and $K = 280$ on the plate, and the amounts on each mixture card.',
        'Square both $[\\ce{SO3}]$ and $[\\ce{SO2}]$ in $Q = \\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]}$.',
        'Compare each $Q$ with $K = 280$ to decide whether it makes product, makes reactant, or stays unchanged.'
      ],
      check(state) {
        const t = state.table;
        const placed = slots.map(s => [s, pieceIn(t, s.id)]);
        if (placed.some(([, c]) => !c)) return { ok: false, notYet: true, msg: 'Place a card in each of the three slots.' };
        for (const [s, p] of placed) {
          const c = S6.find(x => x.id === p.id);
          if (wayOf('so3', c) !== WAY[s.id]) {
            return { ok: false, msg: `${c.label} does not belong in "${s.label}", so recheck its $Q$ against $K = ${fmtNum(SO.K, 3)}$.` };
          }
        }
        return { ok: true };
      },
      reward: {
        log: 'Each mixture went the way its $Q$ against $K$ said.',
        title: 'Reading $Q$ Anywhere',
        body: 'When $Q$ is below $K$, a mixture makes products. Above $K$, it makes reactants; equal to $K$, it stays unchanged.',
        math: {
          find: '$Q$ and direction for each mixture ($K = 280$)',
          key: [['Q', 'current ratio compared against $K = 280$']],
          steps: [
            { tex: 'Q = \\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]}', say: 'Use the same expression for all three mixtures.' },
            { tex: 'Q_1 = \\frac{\\hl{0.40}^2}{\\hl{0.10}^2 \\times \\hl{0.20}} = \\hl{80} < 280', say: 'Mixture 1 has $Q$ below $K$, so it makes more product ($\\ce{SO3}$).' },
            { tex: 'Q_2 = \\frac{\\hl{0.40}^2}{\\hl{0.10}^2 \\times \\hl{0.020}} = \\hl{800} > 280', say: 'Mixture 2 has $Q$ above $K$, so it makes more reactant ($\\ce{SO2}$ and $\\ce{O2}$).' },
            { tex: 'Q_3 = \\frac{\\hl{0.70}^2}{\\hl{0.10}^2 \\times \\hl{0.175}} = \\hl{280} = K', say: 'Mixture 3 has $Q$ equal to $K$, so it does not change.' }
          ]
        }
      }
    };
  })()
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Which Way It Goes',
  body: 'A mixture moves until its $Q$ reaches $K$, toward products when $Q$ is below $K$ and toward reactants when $Q$ is above $K$.'
};

export const SOLUTIONS = [
  [put('c1', 'slot:tv.seat')],
  [put('back', 'slot:guess')],
  [{ run: 'tv' }, dial('dir', 'value', 1)],
  [put('m1', 'slot:tv.seat')],
  [put('n1', 'slot:tv.seat'), { run: 'tv' }],
  [put('q1', 'slot:go-p'), put('q2', 'slot:go-r'), put('q3', 'slot:stay')]
];

export const MISSES = [
  [put('c2', 'slot:tv.seat')],
  [],
  [{ run: 'tv' }, dial('dir', 'value', 2)],
  [put('m2', 'slot:tv.seat')],
  [put('n2', 'slot:tv.seat'), { run: 'tv' }],
  [put('q1', 'slot:go-r'), put('q2', 'slot:go-p'), put('q3', 'slot:stay')]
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

export const CHECKS = { S1, CLICK_MIX, S4, S5, S6 };
