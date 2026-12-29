/**
 * q6-filling.js — Lanternfall, bench six: ELECTRON CONFIGURATION.
 *
 * Bench five gave every box a quantum address; this bench fills the orbitals the way nature does,
 * from carbon to scandium, exploring the aufbau principle and electron configurations.
 *
 * Potential energy is lowest nearest the nucleus: electrons naturally fall into the lowest available
 * energy levels first (the aufbau principle). Within degenerate orbitals of equal energy, electrons spread
 * out with parallel spins before pairing up (Hund's rule).
 *
 * STAGES:
 *   1  build ground-state carbon on the rack          -> aufbau principle, Hund's rule
 *   2  build oxygen, match configuration card in slot  -> electron configuration notation
 *   3  PREDICT: where potassium's nineteenth electron settles -> energy order vs shell order
 *   4  TEST: place potassium's nineteenth electron in 4s      -> 4s sits below 3d
 *   5  build scandium's ground state on the argon core       -> filling the 3d subshell
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  shellsTable, shelf, hand, configCard, energyWell, reachView,
  readOf, rackOf, rackPull, rackFor, groundConfig, readRack, isLaddered, boxPieceId, configString, shortString, symbolOf
} from '../../table/kits/shells.js';

export const meta = { stageCount: 10 };

export const VOCABULARY = [
  { term: /\bconfigurations?\b/i, introducedAt: 3 },
  { term: /\bhund.?s? rule\b/i, introducedAt: 2 },
  { term: /\baufbau\b/i, introducedAt: 1 }
];

export const BUILDS_ON = ['unit02/q5-numbers', 'unit02/q4-cloud'];

const SPEAKER = 'Vess';

const QUEST_KEY = 'unit02/q6-filling';
const GUESS_LABEL = { d3: 'Third shell, 3d', s4: 'Fourth shell, 4s' };

/** Every piece and key on this bench says what it does on its face, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

export const ROWS = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p'];

/** The Ar core, locked on the rack so higher stages start where valence chemistry begins. */
export const AR_CORE = rackFor(18);

/** Hands for a stage: Up, Down and Lift Out in a row. */
const hands = (x, y, pitch = 18) => [
  hand('up', 'up', { x, y }),
  hand('down', 'down', { x: x + pitch, y }),
  hand('lift', 'lift', { x: x + 2 * pitch, y })
];

/** Configuration cards. */
const cards = items => items.map(([id, label], i) =>
  configCard(id, label, { x: 116, y: 26 + i * 13 })
);

const SHELF_AT = { x: 40, y: 36 };
/** The exchange-pair panel beside the rack (Chromium and Copper): the 3d row again, every same-spin pair linked and counted. */
const PAIRS = { id: 'pairs', kind: 'pairs', label: 'Same-spin pairs in 3d', at: { x: 108, y: 47 }, size: { w: 54, h: 40 }, noRun: true, dials: {}, props: { rack: 'rack', row: '3d' } };

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const rack = shelf('rack', ['1s', '2s', '2p', '3s'], { x: 34, y: 34 }, { verdict: false });
    return {
      title: 'Five for Boron',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Orbitals and Spin', body: 'Each square is one 3D orbital from Bench 4 (one $s$, three $p$, five $d$), holding at most two electrons with opposite spin (a two-way property drawn $\\uparrow$ or $\\downarrow$; a lone electron can point either way).' },
          { title: 'Shells, Subshells, and Z', body: 'The leading number ($1, 2, 3, 4$) names the shell (main energy level), and a subshell groups equal-energy orbitals like $2s$ or $2p$. Atomic number $Z$ counts protons (and electrons when neutral); boron has $Z = 5$.' }
        ],
        body: 'Each square is one 3D orbital (one $s$, three $p$, five $d$) holding at most two opposite-spin electrons ($\\uparrow$ or $\\downarrow$). The leading number is the shell; neutral boron ($Z = 5$) has five electrons.'
      },
      prompt: 'How are boron\'s five electrons arranged when the atom has its lowest energy?',
      widget,
      table: shellsTable({
        bounds: { w: 120, h: 68 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...hands(77, 13, 15)],
        fixtures: [rack.fixture, energyWell('well', { x: 90, y: 43 }, { rack: 'rack', size: { w: 46, h: 36 } })]
      }),
      hints: [
        'Drag "Add $\\uparrow$" or "Add $\\downarrow$" onto an orbital to place an electron; "Test Energy" tests the arrangement you have built.',
        'After a test, notice whether any electron sits above an orbital that still has an open slot.',
        'Ask of each electron in turn whether any orbital lower down could still take it.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'rack');
        if (r.total === 0) return { ok: false, notYet: true, msg: 'Place boron\'s electrons in the orbitals.' };
        if (r.total !== 5) return { ok: false, msg: `Boron has five electrons, and the diagram holds ${r.total}.` };
        if (!isLaddered(r.counts)) return { ok: false, msg: 'An electron sits in a higher subshell while a lower one still has an open slot, so the atom could lose energy.' };
        return { ok: true };
      },
      reward: {
        log: 'Boron: two in $1s$, two in $2s$, one in $2p$.',
        title: 'The Aufbau Principle',
        body: 'Two electrons in $1s$, two in $2s$ and one in $2p$. Filling the subshells from the lowest energy up is called the aufbau principle.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const rack = shelf('rack', ['1s', '2s', '2p', '3s'], { x: 34, y: 34 }, { pre: rackFor(5), locked: true, verdict: false });
    return {
      title: 'Six for Carbon',
      briefing: {
        speaker: SPEAKER,
        body: 'Boron\'s five electrons filled $1s$ and $2s$, leaving one in $2p$. Carbon ($Z = 6$) adds one more electron inside $2p$; test where it reaches the lowest energy.'
      },
      prompt: 'Where does carbon\'s sixth electron go, and with which spin?',
      widget,
      table: shellsTable({
        bounds: { w: 120, h: 68 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...hands(77, 13, 15)],
        fixtures: [rack.fixture, energyWell('well', { x: 90, y: 43 }, { rack: 'rack', size: { w: 46, h: 36 } })]
      }),
      hints: [
        'Five electrons are already placed; add the sixth to a $2p$ orbital and press "Test Energy".',
        'Compare what the energy test says for each place and each spin you try for the sixth electron.',
        'Electrons repel one another, so think which arrangement keeps the two $2p$ electrons further apart.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'rack');
        if (r.total <= 5) return { ok: false, notYet: true, msg: 'Place carbon\'s sixth electron.' };
        if (r.total !== 6) return { ok: false, msg: `Carbon has six electrons, and the diagram holds ${r.total}.` };
        if (!isLaddered(r.counts)) return { ok: false, msg: 'The sixth electron sits in a higher subshell while $2p$ still has an open slot.' };
        if (r.doubledWhileEmpty) return { ok: false, msg: 'The two $2p$ electrons share one orbital while two $2p$ orbitals stand empty, and the energy test reads higher for that.' };
        if (r.mixedSingles) return { ok: false, msg: 'The two $2p$ electrons are in separate orbitals with opposite spins, and the energy test reads higher for that.' };
        return { ok: true };
      },
      reward: {
        log: 'Carbon: the two $2p$ electrons in separate orbitals, same spin.',
        title: 'Hund\'s Rule',
        body: 'The sixth electron takes a $2p$ orbital of its own, with the same spin as the fifth: that is lower in energy than pairing. This is Hund\'s rule.',
        model: { type: 'rack', z: 6, stage: 1, caption: 'Carbon ($Z = 6$): the two $2p$ electrons sit in separate orbitals with the same spin.' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    // The diagram stands built and does not print the configuration: reading it off the arrows is the task.
    const rack = shelf('rack', ['1s', '2s', '2p', '3s'], { x: 51, y: 36 }, { pre: rackFor(8), locked: true, readout: false, w: 96 });
    return {
      title: 'Writing Oxygen',
      choice: { slot: 'reads', options: ['p4', 'p6', 'p5', 's4'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Instead of drawing boxes every time, chemists write an electron configuration: each subshell followed by a raised electron count (for example, $1s^2$ means two electrons in $1s$). Neutral oxygen ($Z = 8$) has 8 electrons.'
      },
      prompt: 'Which electron configuration describes the oxygen atom on the diagram?',
      widget,
      table: shellsTable({
        bounds: { w: 134, h: 76 },
        layout: 'as-drawn',
        pieces: [
          ...rack.boxes,
          ...cards([['p4', '1s² 2s² 2p⁴'], ['p6', '1s² 2s² 2p⁶'], ['p5', '1s² 2s² 2p⁵'], ['s4', '1s² 2s⁴ 2p²']])
        ],
        fixtures: [rack.fixture],
        zones: { slots: [{ id: 'reads', label: 'Oxygen', at: { x: 116, y: 8 }, size: { w: 28, h: 10 } }] }
      }),
      hints: [
        'The diagram shows oxygen\'s eight electrons ($Z = 8$) as arrows; pick the configuration that matches it.',
        'Count the arrows in each subshell of the diagram.',
        'Each raised number on a card must equal the number of arrows in the subshell that card names.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'rack');
        const card = Object.values(t.pieces).find(p => p.kind === 'ccard' && p.zone === 'slot:reads');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.label !== r.config) return { ok: false, msg: 'A raised number on that card is not the number of arrows in the subshell it names.' };
        return { ok: true };
      },
      reward: {
        log: 'Oxygen: $1s^2\\,2s^2\\,2p^4$.',
        title: 'Electron Configuration',
        body: 'Two arrows in $1s$, two in $2s$ and four in $2p$: oxygen\'s electron configuration is $1s^2\\,2s^2\\,2p^4$.',
        model: { type: 'rack', z: 8, stage: 2, caption: 'Oxygen ($Z = 8$): $1s^2\\,2s^2\\,2p^4$. Three $2p$ electrons take separate orbitals, and the fourth pairs with one of them.' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const rack = shelf('prack', ['1s', '2s', '2p', '3s', '3p'], { x: 60, y: 31 }, { pre: AR_CORE, locked: true, readout: true, w: 112 });
    return {
      title: 'Potassium\'s Last',
      predict: true,
      briefing: {
        speaker: SPEAKER,
        body: 'Argon ($Z = 18$) fills $1s$ through $3p$. Potassium ($Z = 19$) has one more electron; the leading number is the shell, so shell 3 still has empty $3d$ orbitals while shell 4 begins with $4s$.'
      },
      prompt: 'Predict: After argon\'s 18 electrons fill $1s$ through $3p$, which subshell does potassium\'s nineteenth electron enter?',
      widget,
      table: shellsTable({
        bounds: { w: 120, h: 82 },
        recorder: { at: { x: 113, y: 58 }, size: { w: 5, h: 3.4 } },
        layout: 'as-drawn',
        pieces: rack.boxes,
        fixtures: [rack.fixture],
        zones: {},
        prediction: {
          slot: { id: 'predict', label: 'My prediction', at: { x: 24, y: 70 }, size: { w: 32, h: 12 } },
          tokens: [
            { id: 'd3', label: 'Third shell, 3d', at: { x: 64, y: 70 }, r: 7 },
            { id: 's4', label: 'Fourth shell, 4s', at: { x: 96, y: 70 }, r: 7 }
          ]
        }
      }),
      hints: [
        'Read both predictions before you pick one.',
        'Shell 3 still has five empty $3d$ orbitals, while shell 4 has not started yet.',
        'Ask whether filling strictly by shell number always guarantees the lowest energy, or whether a $4s$ orbital could lie lower than $3d$.'
      ],
      check(state) {
        if (!state.table.prediction?.token) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
        return { ok: true };
      },
      onClear(state) {
        const token = state.table.prediction?.token;
        if (token) remember(QUEST_KEY, token);
      },
      reward: {
        log: 'Prediction made.',
        title: 'Prediction',
        body: 'Next, the diagram draws the $3d$ and $4s$ subshells at their energies.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const rack = shelf('rack', ROWS, SHELF_AT, { pre: AR_CORE, locked: true, verdict: false });
    return {
      title: 'Place the Nineteenth',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Time Near the Nucleus', body: 'Compare $4s$ and $3d$ on the "Time near the nucleus" graph beside the diagram. Notice which subshell spends more time close to the positive nucleus.' },
          { title: 'Shielding and Energy', body: 'Inner electrons partly block (shield) the nucleus\'s pull from outer electrons. An electron that gets closer to the nucleus feels stronger attraction, which can lower its energy; use "Test Energy" to check.' }
        ],
        body: 'Inner electrons partly block (shield) the nucleus\'s pull. Compare $4s$ and $3d$ on the "Time near the nucleus" graph and use "Test Energy" to find which subshell sits lower.'
      },
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}", so which subshell does potassium's nineteenth electron go into?`
          : 'Which subshell does potassium\'s nineteenth electron go into?';
      },
      widget,
      table: shellsTable({
        bounds: { w: 146, h: 78 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...hands(95, 12, 16)],
        fixtures: [rack.fixture, energyWell('well', { x: 129, y: 48 }, { rack: 'rack', size: { w: 30, h: 44 } }), reachView('reach', { x: 96, y: 48 }, { pair: ['4s', '3d'], w: 32, h: 44 })]
      }),
      hints: [
        'Drag "Add $\\uparrow$" onto an orbital for the nineteenth electron, and press "Test Energy".',
        'Compare the heights of the $3d$ subshell and the $4s$ subshell on the diagram.',
        'The aufbau principle goes by energy, so the lower subshell fills first regardless of its shell number.'
      ],
      check(state) {
        const r = readOf(state.table, 'rack');
        if (r.total <= 18) return { ok: false, notYet: true, msg: 'Place potassium\'s nineteenth electron.' };
        if (r.total !== 19) return { ok: false, msg: `Potassium has nineteen electrons, and the diagram holds ${r.total}.` };
        if (r.counts['4s'] !== 1) return { ok: false, msg: 'The electron sits in a subshell drawn above an empty one, so the atom could lose energy.' };
        return { ok: true };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 's4' ? 'Your prediction held. ' : 'The diagram did not agree with your prediction. ';
        return {
          log: '$4s$ lies below $3d$.',
          title: 'Energy Order, Not Shell Order',
          body: `${verdict}In potassium, $4s$ fills before $3d$. Subshells fill in order of energy, not of shell number.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const rack = shelf('rack', ROWS, SHELF_AT, { pre: AR_CORE, locked: true, verdict: false });
    return {
      title: 'Scandium\'s Twenty-First',
      briefing: {
        speaker: SPEAKER,
        body: 'Scandium ($Z = 21$) adds three electrons past argon\'s filled core (the 18 locked inner electrons, written $[\\text{Ar}]$ for short). As in potassium, $4s$ still fills before $3d$ in neutral scandium.'
      },
      prompt: 'How are scandium\'s last three electrons arranged when the atom has its lowest energy?',
      widget,
      table: shellsTable({
        bounds: { w: 134, h: 72 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...hands(91, 13, 15)],
        fixtures: [rack.fixture, energyWell('well', { x: 106, y: 46 }, { rack: 'rack', size: { w: 48, h: 38 } })]
      }),
      hints: [
        'Argon\'s eighteen electrons are placed; add three more and press "Test Energy".',
        'Notice how many electrons the $4s$ subshell can take, and which row is drawn next above it.',
        'Fill from the lowest row up, and move to the next row only when the one below is completely full.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'rack');
        if (r.total <= 18) return { ok: false, notYet: true, msg: 'Place scandium\'s last three electrons.' };
        if (r.total !== 21) return { ok: false, msg: `Scandium has twenty-one electrons, and the diagram holds ${r.total}.` };
        if (!isLaddered(r.counts)) return { ok: false, msg: 'An electron sits in a higher subshell while a lower one still has an open slot, so the atom could lose energy.' };
        return { ok: true };
      },
      reward: {
        log: 'Scandium: $4s^2\\,3d^1$ after argon.',
        title: 'After $4s$, $3d$',
        body: 'Two electrons fill $4s$ and the third goes into $3d$, the next subshell up: $1s^2\\,2s^2\\,2p^6\\,3s^2\\,3p^6\\,4s^2\\,3d^1$.',
        model: { type: 'rack', z: 21, stage: 5, caption: 'Scandium ($Z = 21$): with $4s$ full, the twenty-first electron goes into $3d$: $[\\text{Ar}]\\,4s^2\\,3d^1$.' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const rows = ['1s', '2s', '2p', '3s', '3p'];
    const rack = shelf('rack', rows, { x: 34, y: 34 }, { pre: rackFor(10), locked: true, verdict: false });
    return {
      title: 'A Chloride Ion',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Atoms and Ions', body: 'An ion is an atom that has gained or lost electrons. Because each electron carries a $-1$ charge, gaining electrons makes an ion negative and losing them makes it positive.' },
          { title: 'Chloride Ion', body: 'A neutral chlorine atom has 17 protons and 17 electrons. Build the chloride ion ($\\ce{Cl-}$, where $-$ means a $-1$ charge).' }
        ],
        body: 'An ion is an atom that has gained or lost electrons. Chlorine has 17 protons; build the chloride ion ($\\ce{Cl-}$, charge $-1$).'
      },
      prompt: 'How are the electrons of a chloride ion ($\\ce{Cl-}$) arranged at lowest energy?',
      widget,
      table: shellsTable({
        bounds: { w: 120, h: 68 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...hands(77, 13, 15)],
        fixtures: [rack.fixture, energyWell('well', { x: 90, y: 43 }, { rack: 'rack', size: { w: 46, h: 36 } })]
      }),
      hints: [
        'The first ten electrons are placed; add the rest with "Add $\\uparrow$" and "Add $\\downarrow$".',
        'Decide whether a charge of $-1$ means one electron more or one fewer than the atom has.',
        'Electrons are negative, so work out how the count must change to leave the ion negative overall.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'rack');
        if (r.total <= 10) return { ok: false, notYet: true, msg: 'Place the ion\'s remaining electrons.' };
        if (r.total !== 18) {
          const q = 17 - r.total;
          const qStr = q === 0 ? '0 (neutral)' : `${q > 0 ? '+' : '−'}${Math.abs(q)}`;
          return { ok: false, msg: `The diagram holds ${r.total} electrons against chlorine's 17 protons, giving a charge of ${qStr}.` };
        }
        if (!isLaddered(r.counts)) return { ok: false, msg: 'An electron sits in a higher subshell while a lower one still has an open slot.' };
        return { ok: true };
      },
      reward: {
        log: 'Chloride has the same configuration as argon.',
        title: 'Configurations of Ions',
        body: 'Chloride has 18 electrons ($1s^2\\,2s^2\\,2p^6\\,3s^2\\,3p^6$), matching argon. For main-group ions, simply add or remove electrons to match the charge.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const rows = ['1s', '2s', '2p', '3s'];
    const rack = shelf('rack', rows, { x: 34, y: 34 }, { pre: rackFor(2), locked: true, verdict: false });
    return {
      title: 'A Sodium Ion',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Positive Ions', body: 'Chloride gained an electron to form a $-1$ ion. Positive ions form when an atom loses electrons, always from its highest-numbered shell first.' },
          { title: 'Sodium Ion', body: 'A neutral sodium atom ($Z = 11$) has 11 protons and 11 electrons. Build the sodium ion ($\\ce{Na+}$, where $+$ means a $+1$ charge).' }
        ],
        body: 'Positive ions lose electrons from the highest-numbered shell first. Sodium has 11 protons; build the sodium ion ($\\ce{Na+}$, charge $+1$).'
      },
      prompt: 'How are the electrons of a sodium ion ($\\ce{Na+}$) arranged at lowest energy?',
      widget,
      table: shellsTable({
        bounds: { w: 120, h: 68 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...hands(77, 13, 15)],
        fixtures: [rack.fixture, energyWell('well', { x: 90, y: 43 }, { rack: 'rack', size: { w: 46, h: 36 } })]
      }),
      hints: [
        'Two $1s$ electrons are already placed; add the remaining electrons with "Add $\\uparrow$" and "Add $\\downarrow$".',
        'Decide whether a $+1$ charge means one fewer electron or one more electron than sodium\'s 11.',
        'Electrons are negative, so losing one leaves 11 protons balanced against how many electrons?'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'rack');
        if (r.total <= 2) return { ok: false, notYet: true, msg: 'Place the ion\'s remaining electrons.' };
        if (r.total !== 10) {
          const q = 11 - r.total;
          const qStr = q === 0 ? '0 (neutral)' : `${q > 0 ? '+' : '−'}${Math.abs(q)}`;
          return { ok: false, msg: `The diagram holds ${r.total} electrons against sodium's 11 protons, giving a charge of ${qStr}.` };
        }
        if (!isLaddered(r.counts)) return { ok: false, msg: 'An electron sits in a higher subshell while a lower one still has an open slot.' };
        return { ok: true };
      },
      reward: {
        log: 'Sodium ion has the same configuration as neon.',
        title: 'Positive Ion Configurations',
        body: 'Sodium ion ($\\ce{Na+}$) has 10 electrons ($1s^2\\,2s^2\\,2p^6$, like neon). Positive ions always lose electrons from the highest shell first, so transition metals lose $4s$ before $3d$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    const rack = shelf('rack', ROWS, SHELF_AT, { pre: AR_CORE, locked: true, verdict: false });
    return {
      title: 'Chromium\'s Exception',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Close Subshells', body: 'In elements filling $d$ orbitals like chromium ($Z = 24$, six electrons past $[\\text{Ar}]$), $4s$ and $3d$ lie very close in energy.' },
          { title: 'Repulsion vs. Matching Spins', body: 'Sharing one orbital box with an opposite-spin partner adds repulsion, while matching-spin electrons in separate $3d$ boxes (linked by arcs) stabilize the atom. Compare arrangements to find the lowest energy.' }
        ],
        body: 'In chromium ($Z = 24$), $4s$ and $3d$ lie very close in energy. Compare sharing one box against spreading matching-spin electrons across $3d$ (counted by the arcs).'
      },
      prompt: 'Which arrangement of chromium\'s six electrons after argon gives the atom its lowest energy?',
      widget,
      table: shellsTable({
        bounds: { w: 138, h: 74 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...hands(92, 13, 15)],
        fixtures: [rack.fixture, PAIRS]
      }),
      hints: [
        'Argon\'s 18 electrons are already placed; chromium needs 6 more electrons across $4s$ and $3d$.',
        'Compare the plain filling order ($4s$ full first) with moving one electron from $4s$ into $3d$.',
        'Ask how many $3d$ electrons fill each of the five $3d$ orbitals singly with matching spins, and where the sixth electron sits.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'rack');
        if (r.total <= 18) return { ok: false, notYet: true, msg: 'Place chromium\'s six remaining electrons.' };
        if (r.total !== 24) return { ok: false, msg: `Chromium has 24 electrons total, and the diagram holds ${r.total}.` };
        if (r.counts['4s'] === 2 && r.counts['3d'] === 4) return { ok: false, msg: '$4s^2\\,3d^4$ pairs both electrons in $4s$ and leaves one $3d$ orbital empty.' };
        if (r.counts['4s'] === 1 && r.counts['3d'] === 5 && r.ruleHolds) return { ok: true };
        return { ok: false, msg: 'That arrangement does not give chromium its lowest energy: count the electrons in $3d$ and check their spins.' };
      },
      reward: {
        log: 'Chromium: $[\\text{Ar}]\\,4s^1\\,3d^5$ (half-filled $d$ subshell).',
        title: 'Half-Filled Subshell Exception',
        body: 'Chromium is $[\\text{Ar}]\\,4s^1\\,3d^5$ rather than $4s^2\\,3d^4$. Avoiding pairing in $4s$ and filling all five $3d$ orbitals with matching spins lowers the atom\'s energy.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 10 */
  (() => {
    const rack = shelf('rack', ROWS, SHELF_AT, { pre: AR_CORE, locked: true, verdict: false });
    return {
      title: 'Copper\'s Exception',
      briefing: {
        speaker: SPEAKER,
        body: 'Copper ($Z = 29$) has eleven electrons past $[\\text{Ar}]$. As in chromium, $4s$ and $3d$ sit very close in energy; compare arrangements to find the lowest-energy state.'
      },
      prompt: 'Which arrangement of copper\'s eleven electrons after argon gives the atom its lowest energy?',
      widget,
      table: shellsTable({
        bounds: { w: 138, h: 74 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...hands(92, 13, 15)],
        fixtures: [rack.fixture, PAIRS]
      }),
      hints: [
        'Argon\'s 18 electrons are placed; copper needs 11 more electrons across $4s$ and $3d$.',
        'Compare the plain filling order with moving one electron from $4s$ into $3d$.',
        'Ask which count of $3d$ electrons, nine or ten, completes the $3d$ subshell.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'rack');
        if (r.total <= 18) return { ok: false, notYet: true, msg: 'Place copper\'s eleven remaining electrons.' };
        if (r.total !== 29) return { ok: false, msg: `Copper has 29 electrons total, and the diagram holds ${r.total}.` };
        if (r.counts['4s'] === 2 && r.counts['3d'] === 9) return { ok: false, msg: '$4s^2\\,3d^9$ pairs both electrons in $4s$ and leaves $3d$ one electron short of full.' };
        if (r.counts['4s'] === 1 && r.counts['3d'] === 10) return { ok: true };
        return { ok: false, msg: 'That arrangement does not give copper its lowest energy: count the electrons in $4s$ and in $3d$.' };
      },
      reward: {
        log: 'Copper: $[\\text{Ar}]\\,4s^1\\,3d^{10}$ (full $d$ subshell).',
        title: 'Full Subshell Exception',
        body: 'Copper is $[\\text{Ar}]\\,4s^1\\,3d^{10}$ rather than $4s^2\\,3d^9$. Chromium and copper are the two classic exceptions to the simple aufbau order.',
        last: true
      }
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Electrons fill the subshells from the lowest energy up (the aufbau principle), and within a subshell they take separate orbitals with the same spin before any pair (Hund\'s rule). $4s$ lies below $3d$, so it fills first.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'An atom\'s outermost electrons decide how it reacts. A configuration shows which those are, and why the periodic table has the shape it has.'
    },
    {
      heading: 'Next',
      body: 'Next: an instrument that measures how tightly each electron of an atom is held.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const on = (piece, row, idx) => put(piece, `piece:${boxPieceId('rack', row, idx)}`);
const up = (row, idx) => on('up', row, idx);
const down = (row, idx) => on('down', row, idx);
const pair = (row, idx) => [up(row, idx), down(row, idx)];

export const SOLUTIONS = [
  [...pair('1s', 0), ...pair('2s', 0), up('2p', 0), { run: 'well' }],
  [up('2p', 1), { run: 'well' }],
  [put('p4', 'slot:reads')],
  [{ predict: 's4' }],
  [up('4s', 0)],
  [...pair('4s', 0), up('3d', 0), { run: 'well' }],
  [...pair('3s', 0), ...pair('3p', 0), ...pair('3p', 1), ...pair('3p', 2)],
  [...pair('2s', 0), ...pair('2p', 0), ...pair('2p', 1), ...pair('2p', 2), { run: 'well' }],
  [up('4s', 0), up('3d', 0), up('3d', 1), up('3d', 2), up('3d', 3), up('3d', 4)],
  [up('4s', 0), ...pair('3d', 0), ...pair('3d', 1), ...pair('3d', 2), ...pair('3d', 3), ...pair('3d', 4)]
];

export const MISSES = [
  [...pair('2s', 0), up('2p', 0), up('2p', 1), up('2p', 2)],
  [down('2p', 0), { run: 'well' }],
  [put('p6', 'slot:reads')],
  [],
  [up('3d', 0)],
  [up('4s', 0), ...pair('3d', 0)],
  [...pair('3s', 0), ...pair('3p', 0), ...pair('3p', 1), up('3p', 2)],
  [...pair('2s', 0), ...pair('2p', 0), ...pair('2p', 1), ...pair('2p', 2), up('3s', 0)],
  [...pair('4s', 0), up('3d', 0), up('3d', 1), up('3d', 2), up('3d', 3)],
  [...pair('4s', 0), ...pair('3d', 0), ...pair('3d', 1), ...pair('3d', 2), ...pair('3d', 3), up('3d', 4)]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() {}
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export { symbolOf, configString, shortString, groundConfig, readRack, rackFor, rackOf, rackPull, QUEST_KEY };
