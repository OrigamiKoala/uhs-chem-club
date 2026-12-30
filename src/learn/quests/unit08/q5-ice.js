/**
 * Unit 8 · Bench 5 — Equilibrium Concentrations (q5-ice)
 *
 * Teeter's ICE-table bench, on the pans kit (`table/kits/pans.js`, `pans-ice.js`). Seven stages:
 *
 *   1  introduce x: if x mol/L of H₂ reacts, how much does HI change?
 *   2  lay a change card in each column of the ICE table                     -> each change is x times its coefficient
 *   3  typed: [HI] for H₂ + I₂ ⇌ 2 HI from 1.0 M each (worked case in brief) -> perfect square
 *   4  PREDICT: how much of 1.0 M N₂O₄ turns into NO₂ when K is 0.0059?
 *   5  TEST: typed [NO₂]                                                     -> small-x approximation (fair under 5%)
 *   6  three vessels: in which vessel is the small-x approximation fair?
 *   7  typed: K from a start and one equilibrium amount (H₂ + Br₂ ⇌ 2 HBr, K = 16)
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { pansTable, note, plaqueFixture, pieceIn, dialValue } from '../../table/kits/pans.js';
import { changeChip, boardFixture, boardRead, barsFixture, barsRead } from '../../table/kits/pans-ice.js';
import { Q5, iceColumns, iceAmounts, reactedPercent, kFromPartial } from '../../engine/eqdata.js';
import { clipFixture } from '../../table/kits/pans-clips.js';
import { choiceFixture, pickable } from '../../table/kits/pans-choice.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bICE table\b/i, introducedAt: 2 },
  { term: /\bsmall-x approximation\b/i, introducedAt: 5 }
];

export const BUILDS_ON = ['unit08/q2-k', 'unit08/q3-q'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit08/q5-ice';
const GUESS = { half: 'About half of it', few: 'Only a few percent of it', most: 'Almost all of it', none: 'None of it' };

/* ------------------------------------------------------------------ the numbers */

const conc = v => (v >= 1 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3));
const sig3 = v => String(Number((v * (1 + 1e-9)).toPrecision(3)));
const within = (v, want, rel) => Math.abs(v - want) <= rel * Math.abs(want);

const HI = Q5.hi;
const HI_1 = { 'H₂': 1, 'I₂': 1 };
const HI_ICE = iceAmounts(HI.species, HI_1, HI.K);
const HBR = { eq: 'H₂ + Br₂ ⇌ 2 HBr', species: { 'H₂': -1, 'Br₂': -1, HBr: 2 }, K: 16, T: 700 };
const HBR_START = { 'H₂': 0.5, 'Br₂': 0.5 };
const HBR_ICE = iceAmounts(HBR.species, HBR_START, HBR.K);
const K_PARTIAL = kFromPartial(HBR.species, HBR_START, { name: 'HBr', value: HBR_ICE.amounts.HBr });
const N2 = Q5.n2o4;
const N2_START = { 'N₂O₄': 1 };
const N2_ICE = iceAmounts(N2.species, N2_START, N2.K);
const N2_PCT = Math.round(reactedPercent(N2.species, N2_START, N2.K));
const RP_SPECIES = { Reactant: -1, Product: 2 };
const PANS = [
  { K: 4.0e-3, start: 1.0 },
  { K: 4.0e-3, start: 0.01 },
  { K: 0.4, start: 1.0 }
].map(p => ({ ...p, pct: reactedPercent(RP_SPECIES, { Reactant: p.start }, p.K) }));
const FAIR = PANS.findIndex(p => p.pct < 5) + 1;

/* ------------------------------------------------------------------ layout */

const BOARD_AT = { x: 42, y: 26.5 };
const BARS_AT = { x: 114, y: 26.5 };
const startLine = init => `start: ${Object.entries(init).map(([n, v]) => `${conc(v)} M ${n}`).join(', ')}`;
const plaque = (lines, at = { x: 72.5, y: 66 }, w = 120, id = 'plate', title = 'Vessel') => plaqueFixture(id, title, at, lines, { w });

function boardWith(species, { lay = false, at = BOARD_AT } = {}) {
  const { fixture, slots } = boardFixture('board', at, { species });
  const chips = lay ? species.map((s, i) => changeChip(`c${i + 1}`, s.nu, { ...slots[i].at }, { zone: `slot:${slots[i].id}` })) : [];
  return { fixture, slots, chips };
}

const gradedTyped = (t, id) => entryNumber(t, id);

function aboveBelow(v, want, name) {
  return v > want ? `The ${name} bar ends lower than ${sig3(v)}.` : `The ${name} bar ends higher than ${sig3(v)}.`;
}

const guessKey = () => { const g = recall(QUEST_KEY); return g && GUESS[g] ? g : null; };

const S1_COLS = iceColumns(HI.species, HI_1);
const S1_CHIPS_AT = [24, 48, 72, 96, 120].map(x => ({ x, y: 66 }));

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's0-define-x',
    title: 'What $x$ Stands For',
    choice: { slot: 'ans', options: ['mx', 'px', 'p2x', 'm2x'] },
    briefing: {
      speaker: 'Vess',
      body: 'Benches 2 and 3 showed how to find $K$ and predict reaction direction. To calculate exact equilibrium concentrations from a start and $K$, let $x$ stand for the unknown amount of $\\ce{H2}$ that reacts.',
      parts: [
        {
          title: 'From Direction to Numbers',
          body: 'Bench 2 gave you $K$ and Bench 3 showed which way a mixture shifts. Now you will calculate the exact equilibrium concentrations when a vessel starts with known amounts.'
        },
        {
          title: 'Using $x$ for the Unknown Change',
          body: 'Call the amount of $\\ce{H2}$ that reacts $x$ (in $\\text{mol/L}$). Because the balanced equation links every substance, press "Run" to compare how far each bar moves.'
        }
      ]
    },
    prompt: 'If $\\ce{H2}$ drops by $x$ mol/L, how does $\\ce{HI}$ change?',
    widget,
    table: pansTable({
      pieces: [
        note('mx', '$-x$', { x: 26, y: 60 }),
        note('px', '$+x$', { x: 76, y: 60 }),
        note('p2x', '$+2x$', { x: 26, y: 76 }),
        note('m2x', '$-2x$', { x: 76, y: 76 })
      ],
      fixtures: [
        barsFixture('bars', { x: 52, y: 27 }, { species: S1_COLS, K: HI.K, max: 2, title: 'H₂ + I₂ ⇌ 2 HI', w: 100, h: 48 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Change in HI', at: { x: 122, y: 27 }, size: { w: 34, h: 14 } }] }
    }, { w: 142, h: 86 }),
    hints: [
      'Press "Run" and compare how much the $\\ce{HI}$ bar rises against how much $\\ce{H2}$ falls.',
      'Look at whether $\\ce{HI}$ goes up or down, and compare its coefficient with $\\ce{H2}$ in $\\ce{H2 + I2 <=> 2 HI}$.',
      'Is $\\ce{HI}$ rising ($+$) or falling ($-$), and how many times as far did it move as $\\ce{H2}$?'
    ],
    check(state) {
      const c = pieceIn(state.table, 'ans');
      if (!c) return { ok: false, notYet: true, msg: 'Choose how $\\ce{HI}$ changes.' };
      const bars = barsRead(state.table, 'bars');
      if (!bars.settled) return { ok: false, notYet: true, msg: 'Press "Run" first to see how the bars move.' };
      if (c.id === 'p2x') return { ok: true };
      return { ok: false, msg: 'Compare the height and direction of the $\\ce{HI}$ bar with the $\\ce{H2}$ bar.' };
    },
    reward: {
      log: 'When $x$ of $\\ce{H2}$ reacts, $\\ce{HI}$ changes by $+2x$.',
      title: 'Tracking Changes with $x$',
      body: 'Because $\\ce{H2 + I2 <=> 2 HI}$ makes 2 $\\ce{HI}$ for each $\\ce{H2}$ used, $\\ce{H2}$ changes by $-x$, $\\ce{I2}$ by $-x$, and $\\ce{HI}$ by $+2x$.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const b = boardWith(S1_COLS);
    return {
      id: 's1-board',
      title: 'Change in Each Column',
      briefing: {
        speaker: 'Vess',
        body: 'An ICE table organizes Stage 1\'s changes into three rows: Initial, Change, and Equilibrium. Place a change card in each column so the Equilibrium row matches the bars.',
        parts: [
          {
            title: 'Three Rows: I, C, E',
            body: 'An ICE table organizes one reaction into three rows total (one column per substance): Initial (starting concentration), Change (using $x$), and Equilibrium (Initial plus Change).'
          },
          {
            title: 'Filling the Change Row',
            body: 'Press "Run" to watch the bars settle from their dotted starting outlines. Then place the matching change card in each column of the Change row.'
          }
        ]
      },
      prompt: 'Place the change card for each substance in the ICE table.',
      widget,
      table: pansTable({
        pieces: [
          changeChip('k1', -1, S1_CHIPS_AT[0]), changeChip('k2', -1, S1_CHIPS_AT[1]), changeChip('k3', 1, S1_CHIPS_AT[2]),
          changeChip('k4', 2, S1_CHIPS_AT[3]), changeChip('k5', -2, S1_CHIPS_AT[4])
        ],
        fixtures: [b.fixture, barsFixture('bars', BARS_AT, { species: S1_COLS, K: HI.K, max: 2, title: 'Vessel', w: 58, h: 49 })],
        zones: { slots: b.slots }
      }, { w: 145, h: 78 }),
      hints: [
        'Press "Run" and look at how each bar moves from its dotted starting outline.',
        'Compare how much the $\\ce{HI}$ bar rose with how much the $\\ce{H2}$ and $\\ce{I2}$ bars fell.',
        'Match each column\'s sign ($-$ for falling, $+$ for rising) and size to its equation coefficient.'
      ],
      check(state) {
        const t = state.table;
        const bars = barsRead(t, 'bars');
        if (!bars.settled) return { ok: false, notYet: true, msg: 'Press "Run" on the vessel first so you can see how the bars change.' };
        const r = boardRead(t, 'board');
        if (!r.full) return { ok: false, notYet: true, msg: 'Place a change card in every column.' };
        if (r.right) return { ok: true };
        const w = r.wrong[0];
        const name = w.s.name;
        const d = bars.amounts[name] - bars.init[name];
        if (Math.sign(d) !== Math.sign(w.chip.props.nu)) return { ok: false, msg: `The ${name} bar ${d < 0 ? 'fell' : 'rose'} at equilibrium, so its change card should be ${d < 0 ? 'negative' : 'positive'}.` };
        const other = S1_COLS.find(c => c.name !== name);
        const od = Math.abs(bars.amounts[other.name] - bars.init[other.name]);
        const rel = Math.abs(Math.abs(d) - od) < 1e-6 ? 'the same distance as' : Math.abs(d) > od ? 'further than' : 'less far than';
        return { ok: false, msg: `The ${name} bar moved ${rel} the ${other.name} bar, so adjust the change cards to match.` };
      },
      reward: {
        log: 'Each substance changed by $x$ times its coefficient.',
        title: 'The ICE Table',
        body: '$\\ce{H2}$ and $\\ce{I2}$ each fell by $x$ while $\\ce{HI}$ rose by $2x$, giving equilibrium amounts $1 - x$, $1 - x$, and $2x$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const b = boardWith(S1_COLS, { lay: true });
    return {
      id: 's2-square',
      title: 'Solving for $x$',
      briefing: {
        speaker: 'Vess',
        body: 'Put the Equilibrium row from the ICE table into the $K$ expression from Bench 2 to solve for $x$. Follow the worked example first, then solve this vessel.',
        parts: [
          {
            title: 'Linking ICE to $K$',
            body: 'The Equilibrium row of Stage 2\'s ICE table gives every concentration in terms of $x$. Putting those into the $K$ expression gives an equation with just one unknown.'
          },
          {
            title: 'Using Square Roots',
            body: 'When both reactants start equal with equal coefficients, top and bottom are both squares, so a square root removes the exponents. Note `M` means $\\text{mol/L}$; study the example, then solve this vessel.'
          }
        ],
        worked: {
          find: '$[\\ce{HI}]$ at equilibrium from 2.0 M $\\ce{H2}$ and 2.0 M $\\ce{I2}$, with $K = 64$',
          key: [['x', 'how much $\\ce{H2}$ reacts, in M']],
          steps: [
            { tex: 'K = \\frac{[\\ce{HI}]^2}{[\\ce{H2}][\\ce{I2}]}', say: 'Start from $K$: products over reactants, each to the power of its coefficient.' },
            { tex: '64 = \\frac{(\\hl{2x})^2}{(\\hl{2.0 - x})(\\hl{2.0 - x})}', say: 'Put in the Equilibrium row of the ICE table: each reactant loses $x$, and $\\ce{HI}$ gains $2x$.' },
            { tex: '64 = \\frac{(2x)^2}{\\hl{(2.0 - x)^2}}', say: 'The bottom is one set of parentheses times itself, so write it as a square.' },
            { tex: '\\hl{8} = \\frac{2x}{2.0 - x}', say: 'Both sides are squares, so take the square root of each side: $\\sqrt{64} = 8$, and the powers disappear.' },
            { tex: '8(2.0 - x) = 2x \\;\\Rightarrow\\; \\hl{16 - 8x = 2x}', say: 'Multiply both sides by $(2.0 - x)$ to clear the fraction, then distribute the $8$.' },
            { tex: '16 = \\hl{10x} \\;\\Rightarrow\\; x = \\hl{1.6\\text{ M}}', say: 'Add $8x$ to both sides to gather the $x$ terms, then divide both sides by 10.' },
            { tex: '[\\ce{HI}] = 2x = \\hl{3.2\\text{ M}}', say: '$\\ce{HI}$ is $2x$, so double it.' }
          ]
        }
      },
      prompt: 'What is the equilibrium $\\ce{HI}$ concentration (in mol/L)?',
      entry: { id: 'hi', label: '$\\ce{HI}$ at equilibrium', unit: 'M' },
      widget,
      table: pansTable({
        pieces: b.chips,
        fixtures: [
          b.fixture,
          barsFixture('bars', BARS_AT, { species: S1_COLS, K: HI.K, max: 2, title: 'Vessel', w: 58, h: 49 }),
          plaque([`$\\ce{H2 + I2 <=> 2 HI}$`, `$K = ${HI.K}$`, startLine(HI_1)], { x: 72.5, y: 65 }, 96)
        ],
        zones: { slots: b.slots }
      }, { w: 145, h: 80 }),
      hints: [
        'Read the Equilibrium row of the ICE table and the $K = 54$ info box below.',
        'Put the Equilibrium row into $K = \\frac{[\\ce{HI}]^2}{[\\ce{H2}][\\ce{I2}]}$, then take the square root of both sides.',
        'Solve for $x$ first, and remember that the $\\ce{HI}$ column asks for $2x$.'
      ],
      check(state) {
        const v = gradedTyped(state.table, 'hi');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the concentration in the box.' };
        const want = HI_ICE.amounts.HI;
        if (within(v, want, 0.02)) return { ok: true };
        if (within(v, HI_ICE.x, 0.03)) return { ok: false, msg: `${sig3(v)} M is $x$, not $[\\ce{HI}]$, because the $\\ce{HI}$ column is $2x$.` };
        if (v < 2) {
          const x = v / 2;
          const q = (v * v) / Math.pow(1 - x, 2);
          return { ok: false, msg: `If $[\\ce{HI}] = ${sig3(v)}\\text{ M}$, then $Q = ${sig3(q)}$ instead of $K = 54$.` };
        }
        return { ok: false, msg: aboveBelow(v, want, 'HI') };
      },
      reward: {
        log: 'Solving the equilibrium expression gave $x = 0.786\\text{ M}$ and $[\\ce{HI}] = 1.57\\text{ M}$.',
        title: 'Solving for $x$',
        body: 'At equilibrium $x = 0.786\\text{ M}$, so $[\\ce{HI}] = 2x = 1.57\\text{ M}$.',
        math: {
          find: '$[\\ce{HI}]$ at equilibrium from 1.0 M $\\ce{H2}$ and 1.0 M $\\ce{I2}$, with $K = 54$',
          key: [['x', 'how much $\\ce{H2}$ reacts, in M']],
          steps: [
            { tex: '54 = \\frac{(2x)^2}{(1.0 - x)^2}', say: 'Same setup as the example, with 1.0 M of each reactant and $K = 54$.' },
            { tex: '\\hl{7.35} = \\frac{2x}{1.0 - x}', say: 'Take the square root of both sides: $\\sqrt{54} \\approx 7.35$.' },
            { tex: '7.35(1.0 - x) = 2x \\;\\Rightarrow\\; \\hl{7.35 - 7.35x = 2x}', say: 'Multiply both sides by $(1.0 - x)$, then distribute the $7.35$.' },
            { tex: '7.35 = \\hl{9.35x} \\;\\Rightarrow\\; x = \\hl{0.786\\text{ M}}', say: 'Add $7.35x$ to both sides, then divide both sides by 9.35.' },
            { tex: '[\\ce{HI}] = 2x = \\hl{1.57\\text{ M}}', say: 'Double $x$ for $\\ce{HI}$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-predict',
    title: 'How Much Changes?',
    choice: { slot: 'guess', options: ['half', 'few', 'most', 'none'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: 'Stage 3 had a large $K = 54$, so most reactant turned into product. Now $K$ is much smaller ($0.0059$); use what Bench 2 taught about small $K$ to predict how much $\\ce{N2O4}$ reacts.'
    },
    prompt: 'Predict: How much of 1.0 M $\\ce{N2O4}$ turns into $\\ce{NO2}$ when $K = 0.0059$ for $\\ce{N2O4 <=> 2 NO2}$?',
    widget,
    table: pansTable({
      pieces: [note('half', GUESS.half, { x: 24, y: 10 }), note('few', GUESS.few, { x: 70, y: 10 }), note('most', GUESS.most, { x: 24, y: 27 }), note('none', GUESS.none, { x: 70, y: 27 })],
      fixtures: [clipFixture('clip', { x: 71, y: 58 }, 'react', { title: 'A reaction starting', kf: 0.02, kr: 0.2, seed: 7, span: 36, w: 92, h: 40 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 118, y: 18 }, size: { w: 44, h: 16 } }] }
    }, { w: 142, h: 80 }),
    hints: [
      'Look at the equation $\\ce{N2O4 <=> 2 NO2}$ and its $K$ value of $0.0059$.',
      'Compare $K = 0.0059$ with 1 to picture how much product forms.',
      'Choose the prediction that best fits a reaction with a very small $K$.'
    ],
    check(state) {
      if (!pieceIn(state.table, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Prediction',
      body: 'Next, we run the vessel to see how much $\\ce{N2O4}$ actually reacts.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const cols = iceColumns(N2.species, N2_START);
    const b = boardWith(cols, { lay: true, at: { x: 32, y: 26.5 } });
    return {
      id: 's4-small',
      title: 'A Small $K$',
      briefing: {
        speaker: 'Vess',
        body: 'When $K$ is very small, $x$ is tiny beside the starting concentration, so $1.0 - x \\approx 1.0$. This small-$x$ approximation is fair when under 5% of the reactant reacts.',
        parts: [
          {
            title: 'Dropping $-x$',
            body: 'When very little reactant changes, $x$ is tiny next to $1.0\\text{ M}$. Treating $1.0 - x$ as about $1.0$ avoids a harder $x^2$ equation.'
          },
          {
            title: 'Checking the 5% Rule',
            body: 'After solving for $x$, check that less than 5% of the starting amount reacted. Study the worked example for a different reaction, then solve for $[\\ce{NO2}]$.'
          }
        ],
        worked: {
          find: '$[\\ce{B}]$ at equilibrium from $1.0\\text{ M }\\ce{A}$ for $\\ce{A <=> 2 B}$ ($K = 0.0036$)',
          key: [['x', 'amount of $\\ce{A}$ that reacts, in M']],
          steps: [
            { tex: '0.0036 = \\frac{(2x)^2}{1.0 - x} \\approx \\frac{\\hl{4x^2}}{\\hl{1.0}}', say: 'Because $K$ is very small, treat $1.0 - x$ as $1.0$ and square $2x$.' },
            { tex: 'x^2 = \\frac{0.0036}{\\hl{4}} = \\hl{0.00090}', say: 'Divide both sides by $4$ to get $x^2$ on its own.' },
            { tex: 'x = \\sqrt{\\hl{0.00090}} = \\hl{0.030\\text{ M}}', say: 'Take the square root to get $x$.' },
            { tex: '\\frac{\\hl{0.030}}{1.0} \\times 100\\% = \\hl{3.0\\%} < 5\\%', say: 'Less than 5% reacted, so dropping $-x$ is fair.' },
            { tex: '[\\ce{B}] = 2x = \\hl{0.060\\text{ M}}', say: 'Double $x$ for $[\\ce{B}]$.' }
          ]
        }
      },
      get prompt() {
        const g = guessKey();
        return g ? `You predicted "${GUESS[g]}". What is the equilibrium $\\ce{NO2}$ concentration (in mol/L)?` : 'What is the equilibrium $\\ce{NO2}$ concentration (in mol/L)?';
      },
      entry: { id: 'no2', label: '$\\ce{NO2}$ at equilibrium', unit: 'M' },
      widget,
      table: pansTable({
        pieces: b.chips,
        fixtures: [b.fixture, barsFixture('bars', { x: 94, y: 26.5 }, { species: cols, K: N2.K, max: 1, title: 'Vessel', w: 58, h: 49 }), plaque(['$\\ce{N2O4 <=> 2 NO2}$', `$K = ${N2.K.toFixed(4)}$`, startLine(N2_START)], { x: 63, y: 65 }, 96)],
        zones: { slots: b.slots }
      }, { w: 126, h: 78, recorder: { at: { x: 122.5, y: 53 }, size: { w: 5, h: 3.4 } } }),
      hints: [
        'Look at the Equilibrium row of the ICE table and how close the $\\ce{N2O4}$ bar stays to its start.',
        'Drop $-x$ from the bottom $1.0 - x$ so you can get $x^2$ on its own.',
        'Solve for $x$ using the same steps as the example, then double $x$ for $[\\ce{NO2}]$.'
      ],
      check(state) {
        const v = gradedTyped(state.table, 'no2');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the concentration in the box.' };
        const want = N2_ICE.amounts['NO₂'];
        if (within(v, want, 0.05)) return { ok: true };
        if (within(v, N2_ICE.x, 0.05)) return { ok: false, msg: `${sig3(v)} M is exact $x$ (about $0.038\\text{ M}$ with small-$x$), not $[\\ce{NO2}]$, because the $\\ce{NO2}$ column is $2x$.` };
        return { ok: false, msg: aboveBelow(v, want, 'NO₂') };
      },
      get reward() {
        const g = guessKey();
        const said = !g ? '' : g === 'few' ? `Your prediction matched (${N2_PCT}% reacted). ` : `${N2_PCT}% reacted instead of "${GUESS[g].toLowerCase()}". `;
        return {
          log: 'A small $K$ left the reactant almost as it began.',
          title: 'The Small-x Approximation',
          body: `${said}Dropping $-x$ gives $x \\approx 0.038\\text{ M}$ (3.8% of 1.0 M, under 5%), so $[\\ce{NO2}] = 2x \\approx 0.077\\text{ M}$.`,
          math: {
            find: '$[\\ce{NO2}]$ at equilibrium from $1.0\\text{ M }\\ce{N2O4}$ ($K = 0.0059$)',
            key: [['x', 'amount of $\\ce{N2O4}$ that reacts, in M']],
            steps: [
              { tex: '0.0059 = \\frac{(2x)^2}{1.0 - x} \\approx \\frac{\\hl{4x^2}}{\\hl{1.0}}', say: 'Treat $1.0 - x$ as $1.0$ and square $2x$.' },
              { tex: 'x^2 = \\frac{0.0059}{\\hl{4}} = \\hl{0.001475}', say: 'Divide both sides by $4$.' },
              { tex: 'x = \\sqrt{\\hl{0.001475}} \\approx \\hl{0.0384\\text{ M}}', say: 'Take the square root to get $x$.' },
              { tex: '\\frac{\\hl{0.0384}}{1.0} \\times 100\\% = \\hl{3.8\\%} < 5\\%', say: 'Under 5% reacted, so the small-$x$ approximation is fair.' },
              { tex: '[\\ce{NO2}] = 2x \\approx \\hl{0.077\\text{ M}}', say: 'Double $x$ for $[\\ce{NO2}]$.' }
            ]
          }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-fair',
    title: 'When Small-x Is Fair',
    briefing: {
      speaker: 'Vess',
      body: 'Stage 5 dropped $-x$ because under 5% of the reactant reacted. Does a small $K$ alone guarantee that under 5% reacts, even when the starting concentration is very low?',
      parts: [
        {
          title: 'Testing the 5% Limit',
          body: 'Stage 5 showed the small-$x$ approximation worked because only 3.8% of $1.0\\text{ M }\\ce{N2O4}$ reacted. What happens if $K$ is small, but the starting concentration is also very small?'
        },
        {
          title: 'Comparing Three Vessels',
          body: 'Press "Run" on all three vessels and compare how far each Reactant bar drops from its dotted starting outline. Pick the only vessel where under 5% reacted.'
        }
      ]
    },
    prompt: 'In which vessel is the small-x approximation fair?',
    widget,
    table: pansTable({
      fixtures: [
        ...PANS.map((p, i) => pickable(barsFixture(`bars${i + 1}`, { x: 24 + i * 47, y: 28 }, {
          species: iceColumns(RP_SPECIES, { Reactant: p.start }), K: p.K, max: p.start, title: `Vessel ${i + 1}`, w: 44, h: 50,
          info: `K ${p.K}, start ${conc(p.start)} M`
        }), i + 1)),
        choiceFixture('pick', 'Fair on', { x: 71, y: 66 }, { options: ['Vessel 1', 'Vessel 2', 'Vessel 3', ' '], start: 4, w: 72 })
      ]
    }, { w: 142, h: 78 }),
    hints: [
      'Press "Run" on each vessel and compare how far the Reactant bar drops from its dotted outline.',
      'Compare Vessels 1 and 2 closely: both have $K = 0.004$, yet their starting concentrations differ.',
      'The small-$x$ approximation is fair only when less than 5% of the starting Reactant reacts.'
    ],
    check(state) {
      const v = dialValue(state.table, 'pick');
      if (v === 4) return { ok: false, notYet: true, msg: 'Tap a vessel.' };
      if (!barsRead(state.table, `bars${v}`).settled) return { ok: false, notYet: true, msg: `Press "Run" on Vessel ${v} first to see how far its Reactant bar drops.` };
      if (v === FAIR) return { ok: true };
      return { ok: false, msg: `In Vessel ${v}, more than 5% of the Reactant reacted, so the small-x approximation is not fair.` };
    },
    reward: {
      log: 'The approximation held only where under 5% reacted.',
      title: 'When Small-x Is Fair',
      body: 'Vessel 2 had the same small $K$ as Vessel 1, yet 27% reacted because its starting concentration was low. Vessel 3 had a larger $K$ (0.4), so 27% reacted there too.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const cols = iceColumns(HBR.species, HBR_START);
    const b = boardWith(cols, { lay: true });
    return {
      id: 's6-partial',
      title: '$K$ From One Reading',
      briefing: {
        speaker: 'Vess',
        body: 'In Stages 3 and 5 you knew $K$ and solved for $x$. Now run the ICE table backwards: measure one equilibrium concentration to find $x$, then calculate $K$.',
        parts: [
          {
            title: 'Working Backwards',
            body: 'So far you knew $K$ and solved for an unknown equilibrium concentration. In the lab, you often measure just one equilibrium concentration and work backwards to find $K$.'
          },
          {
            title: 'From One Bar to $K$',
            body: 'Press "Run" to measure $[\\ce{HBr}]$ at equilibrium. Follow the worked example for $\\ce{H2 + I2 <=> 2 HI}$, then find $K$ for this vessel.'
          }
        ],
        worked: {
          find: '$K$ for $\\ce{H2 + I2 <=> 2 HI}$ from $1.00\\text{ M}$ starting reactants and equilibrium $[\\ce{HI}] = 1.60\\text{ M}$',
          key: [['x', 'amount of $\\ce{H2}$ and $\\ce{I2}$ used up, in M']],
          steps: [
            { tex: '[\\ce{HI}] = 2x = 1.60 \\;\\Rightarrow\\; x = \\hl{0.80\\text{ M}}', say: 'Set the measured $[\\ce{HI}]$ equal to its ICE expression $2x$, then divide by 2.' },
            { tex: '[\\ce{H2}] = [\\ce{I2}] = 1.00 - \\hl{0.80} = \\hl{0.20\\text{ M}}', say: 'Subtract $x$ from each reactant\'s starting concentration.' },
            { tex: 'K = \\frac{(\\hl{1.60})^2}{(\\hl{0.20})(\\hl{0.20})} = \\frac{2.56}{0.040} = \\hl{64}', say: 'Put all three equilibrium concentrations into the $K$ expression and divide.' }
          ]
        }
      },
      prompt: 'Using the equilibrium $\\ce{HBr}$ concentration, what is $K$ for this reaction?',
      entry: { id: 'k', label: '$K$', unit: '' },
      widget,
      table: pansTable({
        pieces: b.chips,
        fixtures: [b.fixture, barsFixture('bars', BARS_AT, { species: cols, K: HBR.K, max: 1, reads: ['HBr'], title: 'Vessel', w: 58, h: 49 }), plaque(['$\\ce{H2 + Br2 <=> 2 HBr}$', startLine(HBR_START)])],
        zones: { slots: b.slots }
      }, { w: 145, h: 80 }),
      hints: [
        'Press "Run" to read the equilibrium $\\ce{HBr}$ concentration on the vessel.',
        'Set the equilibrium $[\\ce{HBr}]$ equal to $2x$ on the ICE table to find $x$.',
        'Subtract $x$ from each start to get $[\\ce{H2}]$ and $[\\ce{Br2}]$, then plug all three into $K$.'
      ],
      check(state) {
        const v = gradedTyped(state.table, 'k');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type $K$ in the box.' };
        if (within(v, K_PARTIAL.K, 0.03)) return { ok: true };
        const a = K_PARTIAL.amounts;
        if (within(v, a.HBr / (a['H₂'] * a['Br₂']), 0.03)) return { ok: false, msg: `${sig3(v)} divides $[\\ce{HBr}]$ by $[\\ce{H2}][\\ce{Br2}]$ without squaring $[\\ce{HBr}]$.` };
        if (within(v, a.HBr / a['H₂'], 0.03)) return { ok: false, msg: `${sig3(v)} only divides $[\\ce{HBr}]$ by $[\\ce{H2}]$, so include $[\\ce{Br2}]$ and square $[\\ce{HBr}]$.` };
        return { ok: false, msg: `${sig3(v)} does not match $\\frac{[\\ce{HBr}]^2}{[\\ce{H2}][\\ce{Br2}]}$ for this vessel at equilibrium.` };
      },
      reward: {
        log: 'One equilibrium amount gave $x$, then every amount, then $K$.',
        title: '$K$ From a Vessel at Equilibrium',
        body: 'From $[\\ce{HBr}] = 2x = 0.667\\text{ M}$ we get $x = 0.333\\text{ M}$, leaving $0.167\\text{ M}$ each of $\\ce{H2}$ and $\\ce{Br2}$, so $K = 16$.',
        math: {
          find: '$K$ for $\\ce{H2 + Br2 <=> 2 HBr}$ from $0.50\\text{ M}$ starting reactants and equilibrium $[\\ce{HBr}] = 0.667\\text{ M}$',
          key: [['x', 'amount of $\\ce{H2}$ and $\\ce{Br2}$ used up, in M']],
          steps: [
            { tex: '[\\ce{HBr}] = 2x = 0.667 \\;\\Rightarrow\\; x = \\hl{0.333\\text{ M}}', say: 'Set the measured $[\\ce{HBr}]$ equal to $2x$, then divide by 2.' },
            { tex: '[\\ce{H2}] = [\\ce{Br2}] = 0.500 - \\hl{0.333} = \\hl{0.167\\text{ M}}', say: 'Subtract $x$ from each starting concentration.' },
            { tex: 'K = \\frac{(\\hl{0.667})^2}{(\\hl{0.167})(\\hl{0.167})} \\approx \\hl{16}', say: 'Put all three equilibrium concentrations into $K$ and divide.' }
          ]
        }
      }
    };
  })()
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Equilibrium Concentrations',
  body: 'An ICE table finds equilibrium concentrations from a start and $K$, or works backwards from one equilibrium reading to find $K$.'
};

const put = (piece, to) => ({ place: { piece, to } });
const settle = id => ({ run: id });
const typed = (entry, v) => ({ type: { entry, value: sig3(v) } });

export const SOLUTIONS = [
  [settle('bars'), put('p2x', 'slot:ans')],
  [settle('bars'), put('k1', 'slot:board.c0'), put('k2', 'slot:board.c1'), put('k4', 'slot:board.c2')],
  [settle('bars'), typed('hi', HI_ICE.amounts.HI)],
  [put('few', 'slot:guess')],
  [settle('bars'), typed('no2', N2_ICE.amounts['NO₂'])],
  [settle('bars1'), settle('bars2'), settle('bars3'), { setDial: { fixture: 'pick', dial: 'value', value: FAIR } }],
  [settle('bars'), typed('k', K_PARTIAL.K)]
];

export const MISSES = [
  [settle('bars'), put('px', 'slot:ans')],
  [settle('bars'), put('k3', 'slot:board.c0'), put('k1', 'slot:board.c1'), put('k4', 'slot:board.c2')],
  [settle('bars'), typed('hi', HI_ICE.x)],
  [],
  [settle('bars'), typed('no2', N2_ICE.x)],
  [settle('bars2'), { setDial: { fixture: 'pick', dial: 'value', value: 2 } }],
  [settle('bars'), typed('k', K_PARTIAL.amounts.HBr / (K_PARTIAL.amounts['H₂'] * K_PARTIAL.amounts['Br₂']))]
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

export const CHECKS = { HI_ICE, HBR_ICE, N2_ICE, K_PARTIAL, PANS, FAIR, N2_PCT };
