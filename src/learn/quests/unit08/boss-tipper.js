/**
 * boss-tipper.js — Learn world 8 elite: THE TIPPER.
 *
 * The Fifth Guild's beam pump at the largest salt pan, rocking on its pivot and calling every vessel it reaches finished. It is made of
 * everything Teeter measured, and each of its five phases puts the TABLETOP of a bench the player has worked back in front of them, on
 * the pans kit (`table/kits/pans.js`), with a NEW case on the table and the Tipper standing in the table's corner, watching it. Each
 * phase is a different tool and ONE decision:
 *
 *   1  the pans      which of three vessels has reached equilibrium, read from its graph and two counts (the pan, bench 1)
 *   2  the burner    K of 2 SO₂ + O₂ ⇌ 2 SO₃ from a vessel at equilibrium's bars, typed                        (the vessels, bench 2)
 *   3  the draw      the mixture of butane ⇌ isobutane that makes more butane when left alone           (the test vessel, bench 3, noRun)
 *   4  the squeeze   the NO₂ amount after N₂O₄ ⇌ 2 NO₂ is compressed                                    (the vessel, bench 6)
 *   5  the feed      the HI amount in a vessel with equal 0.80 M starts, typed                          (the settling bars, bench 5)
 *
 * Every figure is `engine/eqdata.js`; the numbers a stage grades against are the planners', never typed twice. Reactions are the pans'
 * (`K_SYSTEMS`, `LEAN_RXNS`, `Q5`). Clearing the last phase files the Case File clue `clue_teeter_pan`. The boss pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { pansTable, panFixture, plaqueFixture, panRead, pieceIn, dialValue } from '../../table/kits/pans.js';
import { vesselFixture as ratioVessel, vslRead, testVessel, mixCard } from '../../table/kits/pans-ratio.js';
import { vesselFixture as stressVessel, vesselRead } from '../../table/kits/pans-stress.js';
import { barsFixture } from '../../table/kits/pans-ice.js';
import {
  K_SYSTEMS, Q5, kSlips, fmtNum, systemRatio, iceAmounts, iceColumns
} from '../../engine/eqdata.js';

import { choiceFixture, pickable } from '../../table/kits/pans-choice.js';
import { markFights } from '../../table/near.js';
export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit08/q1-both', 'unit08/q2-k', 'unit08/q3-q', 'unit08/q5-ice', 'unit08/q6-lean'
];

export const CLUE_ID = 'clue_teeter_pan';
const SPEAKER = 'Vess';

/** Every key on these tables says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The Tipper, as every phase's foe: one body, watching the table. On a table it reads no probe, it only observes. */
const TIPPER_FOE = [{ id: 'tipper', label: 'The Tipper' }];

const widget = { type: 'table', label: 'The bench' };

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const runs = (fid, n) => Array.from({ length: n }, () => ({ run: fid }));

/* ------------------------------------------------------------------
   THE FIGURES (inputs; every figure shown or graded is the planners')
   ------------------------------------------------------------------ */

// Phase 1: three vessels of butane ⇌ isobutane, each already run to 60 s.
const P1_PANS = [
  { id: 'p1', title: 'Vessel 1', kf: 0.12, kr: 0, seed: 81 },
  { id: 'p2', title: 'Vessel 2', kf: 0.09, kr: 0.03, seed: 94 },
  { id: 'p3', title: 'Vessel 3', kf: 0.005, kr: 0.0025, seed: 86 }
];
const P1_RUN = 60;
const P1_PICK = 2;

// Phase 2: 2 SO₂ + O₂ ⇌ 2 SO₃ (Kc = 280 at 1000 K), one vessel opened already settled from 1.00 mol/L SO₂ and 0.50 mol/L O₂.
const SO = K_SYSTEMS.so3;
const P2_START = { SO2: 1, O2: 0.5 };
const P2_PAN = [{ start: P2_START }];
const P2_TOL = 0.03;

// Phase 3: three mixtures of butane ⇌ isobutane (K = 2.0). Mixture 1 has Q = 3.0 (> K, makes more butane),
// Mixture 2 has equal amounts (Q = 1.0 < K, makes more isobutane), Mixture 3 is already on K (Q = 2.0).
const BUTANE = K_SYSTEMS.butane;
const P3_MIX = [
  { id: 'm1', label: 'Mixture 1', amounts: { butane: 0.4, isobutane: 1.2 } },
  { id: 'm2', label: 'Mixture 2', amounts: { butane: 0.6, isobutane: 0.6 } },
  { id: 'm3', label: 'Mixture 3', amounts: { butane: 0.4, isobutane: 0.8 } }
];
const P3_WAY = 'reverse';

// Phase 4: N₂O₄ ⇌ 2 NO₂ at 298 K, 0.040 mol in 1 L, settled, then compressed.
const P4 = { rxn: 'n2o4', mix: { N2O4: 0.04 }, V0: 1, T0: 298, axis: [-3, 4], unit: 0.0025, title: 'Vessel: $\\ce{N2O4 <=> 2 NO2}$' };
const P4_VOL = { min: 0.5, max: 1, step: 0.25 };
const P4_OPTIONS = ['Rises', 'Falls', 'No change', ' '];
const P4_ANSWER = 2;

// Phase 5: H₂ + I₂ ⇌ 2 HI (K = 54 at 698 K) from equal 0.80 mol/L starts (both sides are squares, no quadratic needed).
const HI = Q5.hi;
const P5_START = { 'H₂': 0.8, 'I₂': 0.8 };
const P5_ICE = iceAmounts(HI.species, P5_START, HI.K);
const P5_TOL = 0.02;

const sig3 = v => String(Number((v * (1 + 1e-9)).toPrecision(3)));
const within = (v, want, rel) => Math.abs(v - want) <= rel * Math.abs(want);
const conc = v => v.toFixed(2);

/* ------------------------------------------------------------------
   LAYOUT HELPERS (copied from the benches the phases come from)
   ------------------------------------------------------------------ */

const TV_AT = { x: 61, y: 24 };
const cardAt = i => ({ x: 24 + i * 37, y: 60 });
const p3Vessel = testVessel('tv', TV_AT, { system: 'butane', q: true, noRun: true });

/* ------------------------------------------------------------------
   THE FIVE PHASES
   Each keeps the top-right corner clear for the foe (x from 126.5, y to 23.5 on a 150-wide table).
   ------------------------------------------------------------------ */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 'p1-pans',
    title: 'Phase 1 · The Vessels',
    briefing: {
      speaker: SPEAKER,
      body: 'From Bench 1, dynamic equilibrium has flat graph lines while both forward and reverse counts keep rising. Check all three vessels to find which one truly reached equilibrium.'
    },
    prompt: 'Which vessel has reached equilibrium?',
    widget,
    table: pansTable({
      fixtures: [
        ...P1_PANS.map((p, i) => pickable(panFixture(p.id, { x: 24 + i * 47, y: 49 }, { kf: p.kf, kr: p.kr, b0: 0, seed: p.seed, start: P1_RUN, title: p.title, aName: 'Butane', bName: 'Isobutane', window: false, w: 44, h: 46 }), i + 1)),
        choiceFixture('pick', 'Reached equilibrium', { x: 46, y: 12 }, { options: ['Vessel 1', 'Vessel 2', 'Vessel 3', ' '], start: 4, w: 68 })
      ]
    }, { w: 142, h: 78 }),
    foes: TIPPER_FOE,
    encounter: {
      species: 'the tipper',
      act: 'Commit Vessel',
      intent: 'The Tipper rocks three vessels on its beam, each on a run of changes of its own.'
    },
    hints: [
      'Look at the graph lines and the two change counts beneath each of the three vessels.',
      'Compare each vessel\'s graph lines with its two change counts underneath.',
      'At equilibrium, the lines are flat and both forward and reverse counts keep rising.'
    ],
    check(state) {
      const t = state.table;
      const v = dialValue(t, 'pick');
      if (v === 4) return { ok: false, notYet: true, msg: 'Tap a vessel.' };
      if (v === P1_PICK) return { ok: true };
      if (v === 1) {
        const r = panRead(t, 'p1');
        return { ok: false, msg: `Vessel 1's "Isobutane to Butane" count reads ${r.rev} and all butane ran out, so it is one-way rather than equilibrium.` };
      }
      const r = panRead(t, 'p3');
      return { ok: false, msg: `Vessel 3 is still changing at ${r.t} s, because its orange line is still falling and its blue line is still rising.` };
    },
    reward: {
      log: 'Vessel 2 held steady with changes counted both ways.',
      title: 'Level, Not Finished',
      body: 'Vessel 2 held steady with both change counts rising, which is dynamic equilibrium. Vessel 1 was one-way, and Vessel 3 was still changing.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 'p2-burner',
    title: 'Phase 2 · The Burner',
    briefing: {
      speaker: SPEAKER,
      body: 'From Bench 2, $K_c$ puts products over reactants with each concentration raised to its balanced coefficient. Read the settled bars for $\\ce{2 SO2 + O2 <=> 2 SO3}$ and round to two leading nonzero digits (two significant figures).'
    },
    prompt: 'What is $K$ for this vessel, rounded to two significant figures?',
    widget,
    entry: { id: 'k', label: '$K$', unit: '' },
    table: pansTable({
      fixtures: [ratioVessel('pans', { x: 45, y: 31 }, { system: 'so3', pans: P2_PAN, settled: true, w: 84, h: 48, titles: ['Equilibrium'] })]
    }, { w: 112, h: 60 }),
    foes: TIPPER_FOE,
    encounter: {
      species: 'the tipper',
      act: 'Commit K',
      intent: 'The Tipper supplies a vessel with sulfur dioxide and oxygen, and the vessel has settled.'
    },
    hints: [
      'Look at the equilibrium bar heights and the balanced equation on the vessel.',
      'Put product ($\\ce{SO3}$) on top and reactants ($\\ce{SO2}$, $\\ce{O2}$) on the bottom.',
      'Raise each substance to its equation coefficient in $K = \\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]}$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number for $K$.' };
      const pan = vslRead(state.table, 'pans').pans[0];
      if (within(v, pan.K, P2_TOL)) return { ok: true };
      const sl = kSlips(SO, pan.eq);
      const bars = `$\\ce{SO2}$ at ${fmtNum(pan.eq.SO2, 3)}, $\\ce{O2}$ at ${fmtNum(pan.eq.O2, 3)} and $\\ce{SO3}$ at ${fmtNum(pan.eq.SO3, 3)} mol/L`;
      if (within(v, sl.inverted, 0.05)) return { ok: false, msg: `That figure is below 1, yet the SO₃ bar is tallest (${bars}), so put product $\\ce{SO3}$ on top and reactants below.` };
      if (within(v, sl.noPower, 0.05)) return { ok: false, msg: 'That counts each substance once, because the 2 in front of $\\ce{SO2}$ and $\\ce{SO3}$ squares both.' };
      return { ok: false, msg: `Check your math with ${bars}, using $\\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]}$.` };
    },
    reward: {
      log: '$K$ for $\\ce{2 SO2 + O2 <=> 2 SO3}$ came from the bars.',
      title: '$K$ From a Vessel',
      body: `Squaring $\\ce{SO3}$ and $\\ce{SO2}$ gave $K = ${fmtNum(SO.K, 2)}$ at 1000 K. Every vessel of this reaction at this temperature reaches the same $K$ at equilibrium.`,
      math: {
        find: '$K_c$ for $\\ce{2 SO2 + O2 <=> 2 SO3}$ from the equilibrium bars',
        key: [['K_c', 'equilibrium constant using mol/L concentrations']],
        steps: [
          { tex: 'K_c = \\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]}', say: 'Put product on top and reactants below, each raised to its coefficient.' },
          { tex: 'K_c = \\frac{\\hl{0.830}^2}{\\hl{0.170}^2 \\times \\hl{0.0850}}', say: 'Put in the three equilibrium concentrations read from the bars.' },
          { tex: 'K_c = \\frac{\\hl{0.689}}{\\hl{0.00246}} \\approx \\hl{280}', say: 'Square first, multiply out the bottom, and divide.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 'p3-draw',
    title: 'Phase 3 · The Draw',
    briefing: {
      speaker: SPEAKER,
      body: 'From Bench 3, compare each mixture\'s reaction quotient $Q$ against $K = 2.0$. Place the mixture that shifts back to make more butane in the test vessel.'
    },
    prompt: 'Which mixture will make more butane?',
    widget,
    table: pansTable({
      pieces: P3_MIX.map((c, i) => mixCard(c.id, c.label, cardAt(i), 'butane', c.amounts)),
      fixtures: [p3Vessel.fixture],
      zones: { slots: [p3Vessel.seat] }
    }, { w: 144, h: 78 }),
    foes: TIPPER_FOE,
    encounter: {
      species: 'the tipper',
      act: 'Commit Mixture',
      intent: 'The Tipper draws a mixture from each of three vessels into its test vessel.'
    },
    hints: [
      'Place each mixture card in the slot and look at where $Q$ lands relative to the $K$ line.',
      'Compare $Q$ against $K = 2.0$ for all three mixtures.',
      'To make more reactant (butane), $Q$ must start above $K$.'
    ],
    check(state) {
      const seat = pieceIn(state.table, 'tv.seat');
      if (!seat) return { ok: false, notYet: true, msg: 'Place a mixture card in the vessel.' };
      const c = P3_MIX.find(x => x.id === seat.id);
      if (wayOf(c) === P3_WAY) return { ok: true };
      const q = systemRatio(BUTANE, c.amounts);
      return { ok: false, msg: `${c.label} has $Q = ${fmtNum(q, 2)}$ against $K = ${fmtNum(BUTANE.K, 2)}$, so it ${q < BUTANE.K ? 'makes more isobutane' : 'does not change'}.` };
    },
    reward: {
      log: 'The mixture with $Q$ above $K$ made more butane.',
      title: '$Q$ Above $K$ Moves Back',
      body: `Mixture 1 had $Q = ${fmtNum(systemRatio(BUTANE, P3_MIX[0].amounts), 2)}$ above $K = ${fmtNum(BUTANE.K, 2)}$, so it made more butane. Mixture 2 had $Q = 1.0$, making isobutane instead.`
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 'p4-squeeze',
    title: 'Phase 4 · Compression',
    briefing: {
      speaker: SPEAKER,
      body: 'From Bench 6, compressing a gas vessel raises every pressure and shifts $\\ce{N2O4 <=> 2 NO2}$ toward fewer gas molecules. Drag the piston down, tap the graph to predict, then press "Run".'
    },
    prompt: 'After compressing the vessel, what happens to the amount of $\\ce{NO2}$?',
    widget,
    table: pansTable({
      fixtures: [
        stressVessel('v', { x: 52, y: 31 }, { ...P4, touch: true, answer: { target: 'ans', watch: 'NO2', higher: 1, same: 3, lower: 2 }, dials: { vol: { ...P4_VOL, value: P4_VOL.max } } }),
        choiceFixture('ans', '$\\ce{NO2}$ amount', { x: 52, y: 70 }, { options: P4_OPTIONS, start: 4, w: 96, plates: [1, 2, 3] })
      ]
    }, { w: 126, h: 78 }),
    foes: TIPPER_FOE,
    encounter: {
      species: 'the tipper',
      act: 'Commit Reading',
      intent: 'The Tipper presses on a sealed vessel of brown gas.'
    },
    hints: [
      'Look at the $\\ce{NO2}$ line and the $Q/K$ scale after compressing the vessel.',
      'Compare the $\\ce{NO2}$ line with its dashed level from before, and watch $Q$ against $K$.',
      'Compressing shifts the gas toward the side with fewer molecules ($\\ce{N2O4}$).'
    ],
    check(state) {
      const t = state.table;
      const v = Math.round(dialValue(t, 'ans'));
      if (v === 4) return { ok: false, notYet: true, msg: 'Choose on the graph or answer box where $\\ce{NO2}$ will be at equilibrium.' };
      const r = vesselRead(t, 'v');
      if (!r.changed) return { ok: false, msg: 'The piston has not moved yet, so drag the amber piston down to compress the vessel first.' };
      if (v === P4_ANSWER) return { ok: true };
      if (r.t === 0) return { ok: false, msg: 'Press "Run" to let the compressed vessel reach equilibrium.' };
      return { ok: false, msg: `At ${r.res.post.V} L, the NO₂ line reads ${r.now.n.NO2.toFixed(4)} mol now and stood at ${r.base.n.NO2.toFixed(4)} mol before.` };
    },
    reward: {
      log: 'Compressing the vessel left less $\\ce{NO2}$.',
      title: 'Which Side Has Fewer Molecules',
      body: 'Compressing raised both pressures and put $Q$ above $K$, so the vessel shifted toward $\\ce{N2O4}$ (fewer gas molecules) and $\\ce{NO2}$ fell.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 'p5-feed',
    title: 'Phase 5 · Reactant Supply',
    briefing: {
      speaker: SPEAKER,
      body: 'From Bench 5, equal starting concentrations of $\\ce{H2 + I2 <=> 2 HI}$ give two squares in $K_c$. Write the ICE table on paper, take the square root of both sides, and calculate $[\\ce{HI}]$ in $\\text{mol/L}$.'
    },
    prompt: 'What is the equilibrium $\\ce{HI}$ concentration (in mol/L)?',
    widget,
    entry: { id: 'hi', label: '$\\ce{HI}$ at equilibrium', unit: 'M' },
    table: pansTable({
      fixtures: [
        barsFixture('bars', { x: 52, y: 25 }, { species: iceColumns(HI.species, P5_START), K: HI.K, max: 1.5, title: 'Vessel', w: 100, h: 46 }),
        plaqueFixture('plate', 'Vessel', { x: 52, y: 62 }, ['$\\ce{H2 + I2 <=> 2 HI}$', `$K = ${HI.K}$ at ${HI.T} K`, `start: ${conc(P5_START['H₂'])} M $\\ce{H2}$, ${conc(P5_START['I₂'])} M $\\ce{I2}$`], { w: 100, h: 20 })
      ]
    }, { w: 126, h: 76 }),
    foes: TIPPER_FOE,
    encounter: {
      species: 'the tipper',
      act: 'Commit Amount',
      intent: 'The Tipper loads a vessel with equal amounts of $\\ce{H2}$ and $\\ce{I2}$.'
    },
    hints: [
      'Look at the starting amounts and $K = 54$ on the plate alongside the equilibrium bars.',
      'Compare the equilibrium bars with the dashed start marks, and read $K = 54$ on the plate.',
      'Set up $\\frac{(2x)^2}{(0.80 - x)^2} = 54$, take the square root of both sides, then double $x$ for $[\\ce{HI}]$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'hi');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the concentration in the box.' };
      const want = P5_ICE.amounts.HI;
      if (within(v, want, P5_TOL)) return { ok: true };
      if (within(v, P5_ICE.x, 0.03)) return { ok: false, msg: `${sig3(v)} M is $x$, and the equilibrium $\\ce{HI}$ bar stands at twice ${sig3(v)} ($2x$).` };
      if (within(v, 2 * Math.min(...Object.values(P5_START)), 0.02)) return { ok: false, msg: `${sig3(v)} M counts all the H₂ as used up, yet the equilibrium $\\ce{H2}$ bar stays above zero.` };
      return { ok: false, msg: v > want ? `The $\\ce{HI}$ bar ends lower than ${sig3(v)}.` : `The $\\ce{HI}$ bar ends higher than ${sig3(v)}.` };
    },
    get reward() {
      return {
        log: 'Equal starts gave a square-root equation that matched the bars.',
        title: 'Equal Starts',
        body: `With equal 0.80 M starts, taking the square root gives $x = ${sig3(P5_ICE.x)}\\text{ M}$ and $[\\ce{HI}] = ${sig3(P5_ICE.amounts.HI)}\\text{ M}$.`,
        math: {
          find: '$[\\ce{HI}]$ at equilibrium from $0.80\\text{ M}$ starts ($K = 54$)',
          key: [['x', 'amount of $\\ce{H2}$ and $\\ce{I2}$ used up, in M']],
          steps: [
            { tex: '54 = \\frac{(2x)^2}{(0.80 - x)^2}', say: 'Put the ICE Equilibrium row into $K$.' },
            { tex: '\\hl{7.35} = \\frac{2x}{0.80 - x}', say: 'Take the square root of both sides: $\\sqrt{54} \\approx 7.35$.' },
            { tex: '7.35(0.80 - x) = 2x \\;\\Rightarrow\\; \\hl{5.88 - 7.35x = 2x}', say: 'Multiply both sides by $(0.80 - x)$ and expand.' },
            { tex: '5.88 = \\hl{9.35x} \\;\\Rightarrow\\; x = \\hl{0.629\\text{ M}}', say: 'Gather the $x$ terms and divide by $9.35$.' },
            { tex: '[\\ce{HI}] = 2x = \\hl{1.26\\text{ M}}', say: 'Double $x$ to get $[\\ce{HI}]$.' }
          ]
        }
      };
    }
  }
];

/* ------------------------------------------------------------------
   WHAT A MIXTURE DOES WHEN IT IS LEFT ALONE (phase 3's direction, from the planner)
   ------------------------------------------------------------------ */

const fill = (sys, a) => Object.fromEntries(Object.keys(sys.species).map(s => [s, a[s] ?? 0]));
function wayOf(c) { return systemRatio(BUTANE, fill(BUTANE, c.amounts)) > BUTANE.K ? 'reverse' : systemRatio(BUTANE, fill(BUTANE, c.amounts)) < BUTANE.K ? 'forward' : 'none'; }

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */

export const DEBRIEF = {
  speaker: SPEAKER,
  clueAwarded: CLUE_ID,
  sections: [
    {
      heading: 'What You Found',
      body: 'The Tipper stops rocking and settles level. Behind it is a sealed vessel the Fifth filed as finished, and its particles are still changing.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Every phase asked a vessel the same kind of question: is it at equilibrium, what is its $K$, which way will it go, how does it answer a change, how much is left. That was enough to read the machine.'
    },
    {
      heading: 'Next',
      body: 'The last vessel goes into the Case File. It was never finished; someone stopped measuring it.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [...runs('p2', 2), dial('pick', 'value', P1_PICK)],
  [typed('k', '280')],
  [put('m1', 'slot:tv.seat')],
  [dial('v', 'vol', 0.5), ...runs('v', 6), dial('ans', 'value', P4_ANSWER)],
  [{ run: 'bars' }, typed('hi', sig3(P5_ICE.amounts.HI))]
];

/** A plausible wrong answer per phase. Each must be refused, and must say why. */
export const MISSES = [
  [dial('pick', 'value', 1)],
  [typed('k', '57')],
  [put('m2', 'slot:tv.seat')],
  [dial('v', 'vol', 0.5), ...runs('v', 6), dial('ans', 'value', 1)],
  [{ run: 'bars' }, typed('hi', '1.6')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn` and `verify:teeter`, which hold every graded figure to the real tables. */
export const CHECKS = { P1_PANS, P1_RUN, P1_PICK, P2_START, P2_TOL, P3_MIX, P3_WAY, P4, P4_VOL, P4_ANSWER, P5_START, P5_ICE, P5_TOL };

markFights(STAGES);
