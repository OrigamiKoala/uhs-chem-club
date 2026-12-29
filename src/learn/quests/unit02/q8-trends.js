/**
 * q8-trends.js — Lanternfall, bench eight: PERIODIC TRENDS.
 *
 * The tile store. Bench seven showed that rows exist; this one measures what holds an electron in one and follows the answer across the table.
 * The whole bench is one law applied three ways: charge pulls, distance weakens it, and other electrons in the way cancel some of it.
 *
 * Rebuilt in the teaching pass of 2026-11-12 (the bench before it is `archive/2026-11-11/lanternfall/q8-trends.before.js`). Before, each
 * instrument printed the property being ranked for every card, and the cause arrived in the reward. Now:
 *
 * ONE MODEL ON EVERY CARD (`trends-draw.js` `paintAtom`): the nucleus and its charge, the inner shells as a dim band with their electron
 * count, the outermost electrons bright. Cards are drawn at one size (`plain`) while a stage asks which atom is bigger, and to scale after.
 * AN INSTRUMENT MEASURES ONE REFERENCE CASE, fixed in its holder (`seatedAtom`), or shows only the cause (the charge instrument prints the
 * nucleus's charge, the electrons between and the charge felt, never a size or an energy). The cards the stage asks about are reasoned.
 *
 *   1  PREDICT: lithium or carbon, which is bigger
 *   2  briefing: shielding. Lithium on the charge instrument; four other atoms sorted by charge felt   -> effective nuclear charge
 *   3  four atoms of one period, same shell, ordered by size from the charge felt                     -> atomic radius across a period
 *   4  three atoms of one group, same charge felt, ordered by size from their shells                  -> atomic radius down a group
 *   5  lithium's ionization energy measured; sodium, carbon and fluorine ordered from charge felt and distance
 *   6  beryllium and boron both measured; why boron's is lower, with both atoms' subshells drawn       -> the dip
 *   7  sodium loses an electron and is seen to shrink; chloride's size is reasoned                    -> ionic radius
 *   8  carbon's electron affinity measured; which of N, O, F releases the most
 *   9  four atoms ordered by electronegativity from charge felt and distance
 *
 * EVERY FIGURE IS REAL: radii, ionization energies, electron affinities and electronegativities come from `electrons.js`.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  trendsTable, gainFixture, gainOf, atomCard, seatedAtom, springFixture, stripFixture, sizerFixture, electronPiece, levelsFixture, reachView, ionView,
  springRead, stripRead, pullOf, feelsOf, costOf, itemOf, sizeNow, planPull, shellsOf, outerShell,
  RADIUS, ION_RADIUS, IONIZATION, zOf, nameOf
} from '../../table/kits/trends.js';

export const meta = { stageCount: 10 };

/** The stage whose card confirms each term; each is defined in a briefing before it is needed. */
export const VOCABULARY = [
  { term: /\beffective nuclear charge\b/i, introducedAt: 1 },
  { term: /\batomic radi(?:us|i)\b/i, introducedAt: 3 },
  { term: /\bionization energ(?:y|ies)\b/i, introducedAt: 5 },
  { term: /\bionic radi(?:us|i)\b/i, introducedAt: 7 },
  { term: /\belectron affinity\b/i, introducedAt: 9 },
  { term: /\belectronegativity\b/i, introducedAt: 10 }
];

export const BUILDS_ON = ['unit02/q7-pes', 'unit02/q6-filling'];

const SPEAKER = 'Vess';

const QUEST_KEY = 'unit02/q8-trends';
const GUESS_LABEL = { li: 'Lithium', c: 'Carbon', same: 'The same' };

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const widget = { type: 'table', label: 'The bench' };
const SPRING = 'sp';
const STRIP = 'st';
const GAIN = 'ga';

const ROW_Y = 53;
const gridAt = i => ({ x: i % 2 === 0 ? 84 : 109, y: i < 2 ? 14 : 35 });
const NAMES = { Li: 'LITHIUM', Na: 'SODIUM', Be: 'BERYLLIUM', Mg: 'MAGNESIUM', B: 'BORON', C: 'CARBON', N: 'NITROGEN', F: 'FLUORINE', K: 'POTASSIUM', Cl: 'CHLORINE', O: 'OXYGEN' };
/** Atom cards in a tidy 2x2 grid on the right: `[id, sym]` each. `plain` draws every card at one size (a stage that asks which is bigger). */
const row = (list, opts = {}) => list.map(([id, sym], i) => atomCard(id, NAMES[sym], sym, gridAt(i), opts));

const railAt = (first, last) => ({ id: 'rail', at: { x: 63, y: 61 }, size: { w: 118, h: 18 }, first, last, items: [], labelLift: 1.6 });
const railOf = t => t.zones.rail.order.slice();
const where = (t, id) => (t.pieces[id].zone || '').replace(/^(tray|slot):/, '');
const sym = (t, id) => t.pieces[id].props.sym;
const name = (t, id) => nameOf(sym(t, id));
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);

/** A tray that holds cards across, one row. */
const tray = (id, label, at, w) => ({ id, label, at, size: { w, h: 22 }, cell: 21 });

/** Answer cards along the bottom right, and the slot one of them goes in. */
const answers = list => list.map(([id, label], i) => ({ id, kind: 'card', label, at: { x: 72 + i * 32, y: ROW_Y }, r: 7, props: {} }));
const answerSlot = { id: 'answer', label: 'Answer', at: { x: 128, y: 16 }, size: { w: 40, h: 13 } };
const answered = t => Object.values(t.pieces).find(p => p.zone === 'slot:answer') || null;

/** A rail check: the cards in the order of `value`, lowest first; a miss names the first pair out of order by what the cards show. */
function ranked(t, ids, value, wrong) {
  const order = railOf(t);
  if (order.length < ids.length) return { ok: false, notYet: true, msg: `Put all ${ids.length} atoms on the rail.` };
  const want = ids.slice().sort((p, q) => value(sym(t, p)) - value(sym(t, q)));
  if (order.join() === want.join()) return { ok: true };
  for (let k = 0; k < order.length - 1; k++) {
    if (value(sym(t, order[k])) > value(sym(t, order[k + 1]))) return { ok: false, msg: wrong(order[k], order[k + 1]) };
  }
  return { ok: false, msg: 'The rail is not in order.' };
}

/** What a card shows about an atom: the charge its outermost electron feels, and how many shells it has. */
const felt = s => feelsOf(s);
const shellCount = s => shellsOf(s).length;

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const shieldRig = {
      id: 'shield',
      kind: 'shield',
      label: 'Electron Shielding',
      at: { x: 64, y: 35 },
      size: { w: 122, h: 64 },
      noRun: true,
      dials: {
        protons: { min: 3, max: 12, step: 1, value: 11, label: 'Nucleus protons (+Z)' },
        inner: { min: 0, max: 10, step: 1, value: 0, label: 'Inner electrons shielding' }
      },
      props: { backdrop: true }
    };
    return {
      title: 'Electron Shielding',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Shielding', see: 'shielding-pull', body: 'Bench 7 showed that more protons hold electrons tighter, while outer shells sit farther away. Inner-shell electrons sit between the nucleus and the outer electron, canceling most of that pull (called shielding).' },
          { title: 'A Rough Rule', body: 'Each inner-shell electron cancels about one unit of nuclear charge, while electrons in the same outer shell shield each other far less. Count sodium\'s inner electrons from its configuration: $1s^2\\,2s^2\\,2p^6\\,3s^1$.' }
        ],
        body: 'Inner-shell electrons sit between the positive nucleus and the outer valence electron, canceling part of its pull (shielding). Each inner electron cancels about one unit of nuclear charge.'
      },
      prompt: 'Sodium ($1s^2\\,2s^2\\,2p^6\\,3s^1$) has 11 protons, so set its inner electrons on the model to see what charge its outer electron feels.',
      widget,
      table: trendsTable({
        bounds: { w: 128, h: 70 },
        layout: 'as-drawn',
        pieces: [],
        fixtures: [shieldRig],
        zones: {}
      }),
      hints: [
        'Use the "Inner electrons shielding" dial and watch the amber pull lines from the +11 nucleus.',
        'Each inner-shell electron cancels about one unit of nuclear charge from reaching the outer electron.',
        'Read sodium\'s configuration to count how many electrons sit in inner shells 1 and 2 before shell 3 begins.'
      ],
      check(state) {
        const d = state.table.fixtures.shield.dials;
        const z = Math.round(d.protons.value);
        const s = Math.round(d.inner.value);
        if (s === 0) return { ok: false, notYet: true, msg: 'Add inner shielding electrons with the dial and watch how the pull lines change.' };
        if (z === 11 && s === 10) return { ok: true };
        if (z !== 11) return { ok: false, msg: `Sodium has 11 protons (+11), not +${z}.` };
        return { ok: false, msg: `Sodium has 10 inner electrons (2 in shell 1, 8 in shell 2), not ${s}.` };
      },
      reward: {
        log: 'Effective nuclear charge = nucleus charge minus inner shielding electrons.',
        title: 'Effective Nuclear Charge',
        body: 'Sodium\'s +11 nucleus is shielded by 10 inner electrons, so its outer electron feels a net pull of about +1. This net pull is the effective nuclear charge.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'Bigger Atoms',
    // A PREDICT STAGE: right before stage 3, which tests it.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Lithium ($Z = 3$ protons) and carbon ($Z = 6$ protons) both have 2 inner electrons and put their outer electrons in shell 2. Compare the effective nuclear charge (net pull from stage 1) on shell 2 in each atom.'
    },
    prompt: 'Predict: Carbon has six protons and six electrons, while lithium has three of each — which atom is bigger?',
    widget,
    table: trendsTable({
      bounds: { w: 112, h: 80 },
      recorder: { at: { x: 105, y: 54 }, size: { w: 5, h: 3.4 } },
      layout: 'as-drawn',
      pieces: [
        atomCard('p_li', 'Li (Z = 3)', 'Li', { x: 96, y: 16 }, { plain: true, fixed: true }),
        atomCard('p_c', 'C (Z = 6)', 'C', { x: 96, y: 40 }, { plain: true, fixed: true })
      ],
      fixtures: [levelsFixture('plv', { x: 42, y: 28 }, ['Li', 'C'], { size: { w: 76, h: 48 } })],
      zones: {},
      prediction: {
        slot: { id: 'predict', label: 'My prediction', at: { x: 20, y: 66 }, size: { w: 30, h: 12 } },
        tokens: [
          { id: 'li', label: 'Lithium', at: { x: 52, y: 68 }, r: 6 },
          { id: 'c', label: 'Carbon', at: { x: 74, y: 68 }, r: 6 },
          { id: 'same', label: 'The same', at: { x: 96, y: 68 }, r: 6 }
        ]
      }
    }),
    hints: [
      'Read all three predictions before you pick one.',
      'Compare how many shells both atoms use and how much effective nuclear charge pulls on that outer shell.',
      'Ask whether adding more electrons to the same shell makes the atom grow, or whether the extra protons pull that shell closer.'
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
      body: 'Now test your prediction by putting the four atoms in order.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const sp = springFixture(SPRING, { x: 35, y: 24 }, { show: { feel: true, tug: true, fixedPm: 150 } });
    const ids = ['li', 'be', 'b', 'c'];
    return {
      title: 'Across a Period',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Atomic Radius and Periods', body: 'An atom\'s size is its atomic radius, the distance from the nucleus to its outermost electrons in picometers ($1\\text{ pm} = 10^{-12}\\text{ m}$). A period is a horizontal row of the periodic table.' },
          { title: 'Same Shell, Rising Pull', body: 'Lithium, beryllium, boron, and carbon are neighbors in Period 2 with 2 inner electrons each. Compare the effective nuclear charge pulling on shell 2 in each atom.' }
        ],
        body: 'Atomic radius is the distance from the nucleus to the outermost electrons (in picometers, pm). All four atoms are neighbors in Period 2 with the same number of inner electrons.'
      },
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}" is bigger, so what is the order of these four atoms from smallest to largest?`
          : 'What is the order of these four atoms from the smallest to the largest?';
      },
      widget,
      table: trendsTable({
        bounds: { w: 126, h: 76 },
        layout: 'as-drawn',
        pieces: row([['c', 'C'], ['li', 'Li'], ['b', 'B'], ['be', 'Be']], { plain: true }),
        fixtures: [sp.fixture],
        zones: { slots: sp.slots, rail: railAt('Smallest', 'Largest') }
      }),
      hints: [
        'The cards are all drawn the same size; put any atom in the sample mount to see the charge its outermost electron feels.',
        'Compare the charge felt in the four atoms, and notice that all four have the same number of shells.',
        'The outermost electrons are in the same shell in all four, so think what a stronger attraction does to that shell.'
      ],
      check(state) {
        const t = state.table;
        return ranked(t, ids, s => RADIUS[s], (p, q) => `${cap(name(t, p))} stands left of ${name(t, q)}, and ${name(t, p)}'s outermost electrons feel +${felt(sym(t, p))} against +${felt(sym(t, q))} in the same shell.`);
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 'li' ? 'Your prediction held. ' : 'This did not agree with your prediction. ';
        return {
          log: 'Across a period: more charge felt, same shell, smaller atom.',
          title: 'Atomic Radius Across a Period',
          body: `${verdict}Each step across adds a proton but no inner electrons, so the same shell is pulled closer. Atomic radius falls across a period: lithium 152 pm (picometers), carbon 77 pm.`,
          model: {
            type: 'radii',
            shrink: true,
            items: [{ sym: 'Li', pm: 152 }, { sym: 'Be', pm: 112 }, { sym: 'B', pm: 85 }, { sym: 'C', pm: 77 }]
          }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const sp = springFixture(SPRING, { x: 35, y: 24 }, { show: { feel: true, tug: true, fixedPm: 150 } });
    const ids = ['li', 'na', 'k'];
    return {
      title: 'Down a Group',
      briefing: {
        speaker: SPEAKER,
        body: 'Across a period, effective nuclear charge rose while the outer shell stayed the same. Going down a group (a column of the periodic table), lithium, sodium, and potassium all feel about $+1$, while each adds another shell.'
      },
      prompt: 'What is the order of lithium, sodium and potassium from the smallest atom to the largest?',
      widget,
      table: trendsTable({
        bounds: { w: 126, h: 76 },
        layout: 'as-drawn',
        pieces: row([['na', 'Na'], ['k', 'K'], ['li', 'Li']], { plain: true }),
        fixtures: [sp.fixture],
        zones: { slots: sp.slots, rail: railAt('Smallest', 'Largest') }
      }),
      hints: [
        'Put each atom in the sample mount to see the charge its outermost electron feels.',
        'Compare the charge felt in the three atoms, then count the shells drawn on each card.',
        'The charge felt does not tell these three apart, so think what one more shell of electrons does to the size of an atom.'
      ],
      check(state) {
        const t = state.table;
        return ranked(t, ids, s => RADIUS[s], (p, q) => `${cap(name(t, p))} stands left of ${name(t, q)}; both outermost electrons feel +${felt(sym(t, p))}, and ${name(t, p)} has ${shellCount(sym(t, p))} shells against ${shellCount(sym(t, q))}.`);
      },
      reward: {
        log: 'Down a group: same charge felt, one more shell each time, larger atom.',
        title: 'Atomic Radius Down a Group',
        body: 'All three outermost electrons feel about +1, but each atom has one more shell than the one above it. Atomic radius rises down a group.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const sp = springFixture(SPRING, { x: 35, y: 24 }, { show: { feel: true, dist: true, tug: true } });
    const ids = ['na', 'c', 'f'];
    return {
      title: 'Removing an Electron',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Linking Size and Pull to Removal', body: 'Bench 7 measured ionization energy, the energy needed to remove an atom\'s outermost electron. Now use effective nuclear charge and atomic radius to predict it.' },
          { title: 'Stronger Attraction Costs More', body: 'An electron held by a larger effective nuclear charge at a shorter distance is attracted more strongly, so it takes more energy to remove.' }
        ],
        body: 'Ionization energy is the energy needed to remove an atom\'s outermost electron. A larger effective nuclear charge and a shorter distance mean a stronger attraction.'
      },
      prompt: 'What is the order of sodium, carbon and fluorine from the lowest ionization energy to the highest?',
      widget,
      table: trendsTable({
        bounds: { w: 126, h: 76 },
        layout: 'as-drawn',
        pieces: row([['c', 'C'], ['f', 'F'], ['na', 'Na']]),
        fixtures: [sp.fixture],
        zones: { slots: sp.slots, rail: railAt('Lowest ionization energy', 'Highest ionization energy') }
      }),
      hints: [
        'Put each card in the sample mount to see its outermost electron\'s attraction, then drag the three cards onto the rail.',
        'Compare the charge each atom\'s outermost electron feels and how far that electron sits from the nucleus.',
        'An electron is attracted more strongly when it feels a larger charge and when it is closer to the nucleus.'
      ],
      check(state) {
        const t = state.table;
        return ranked(t, ids, s => IONIZATION[s], (p, q) => `${cap(name(t, p))} stands left of ${name(t, q)}, but its outermost electron feels +${felt(sym(t, p))} at ${RADIUS[sym(t, p)] ?? 99} pm against +${felt(sym(t, q))} at ${RADIUS[sym(t, q)] ?? 99} pm.`);
      },
      reward: {
        log: 'Ionization energy: up across a period, down a group.',
        title: 'Ionization Energy',
        body: 'Sodium\'s outer electron feels +1 from far out; fluorine\'s feels +7 from close in. Ionization energy rises across a period and falls down a group.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const st = stripFixture(STRIP, { x: 26, y: 19 });
    return {
      title: 'Boron\'s Dip',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'An Unexpected Dip', body: 'Ionization energy usually rises across a period, yet from beryllium to boron across period 2 it dips instead. Remove an electron from both atoms to see the dip.' },
          { title: 'Comparing Subshells', body: 'Inspect both element cards, the subshell diagram, and the "Time near the nucleus" graph beside them to find out why.' }
        ],
        body: 'From beryllium to boron across period 2, first ionization energy dips instead of rising. Inspect both element cards, their subshells, and the "Time near the nucleus" graph to find out why.'
      },
      choice: { slot: 'answer', options: ['p', 'z', 'r'] },
      prompt: 'Why does boron\'s outermost electron take less energy to remove than beryllium\'s?',
      widget,
      table: trendsTable({
        bounds: { w: 140, h: 78 },
        layout: 'as-drawn',
        pieces: [
          atomCard('be', NAMES.Be, 'Be', { x: 122, y: 13 }),
          atomCard('b', NAMES.B, 'B', { x: 122, y: 34 }),
          ...[['p', '$2p$ lies above $2s$'], ['z', 'Fewer protons'], ['r', 'A larger atom']].map(([id, label], i) => ({ id, kind: 'card', label, at: { x: 24 + i * 38, y: 70 }, r: 7, props: {} }))
        ],
        fixtures: [st.fixture, levelsFixture('lv', { x: 79, y: 19 }, ['Be', 'B']), reachView('reach', { x: 55, y: 50 }, { pair: ['2s', '2p'], w: 104, h: 26 })],
        zones: { slots: [...st.slots, { id: 'answer', label: 'Answer', at: { x: 122, y: 54 }, size: { w: 32, h: 11 } }] }
      }),
      hints: [
        'Remove an electron from each atom in turn, then choose an answer.',
        'Compare the two cards and the subshell diagram: the nucleus, the size, and where each outermost electron is.',
        'Two of the three answers are not true of boron, so check each one against what the cards and the diagram show.'
      ],
      check(state) {
        const t = state.table;
        if (t.pieces.be.props.lastCost == null || t.pieces.b.props.lastCost == null) return { ok: false, notYet: true, msg: 'Remove an electron from both atoms first.' };
        const pick = answered(t);
        if (!pick) return { ok: false, notYet: true, msg: 'Put an answer card in the slot.' };
        if (pick.id === 'p') return { ok: true };
        if (pick.id === 'z') return { ok: false, msg: `Boron's nucleus is +${zOf('B')} and beryllium's is +${zOf('Be')}.` };
        return { ok: false, msg: `Boron's radius is ${RADIUS.B} pm and beryllium's is ${RADIUS.Be} pm.` };
      },
      reward: {
        log: 'Boron: outer electron in $2p$, above $2s$.',
        title: 'A Dip in the Trend',
        body: 'Boron\'s outermost electron is in a $2p$ orbital, which lies above $2s$ in energy, so it is easier to remove. The rise across a period has small dips like this one.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const st = stripFixture(STRIP, { x: 27, y: 17 });
    const sz = sizerFixture('sz', { x: 27, y: 48 }, { label: 'Radius meter', w: 48 });
    return {
      title: 'Losing an Electron',
      choice: { slot: 'answer', options: ['smaller', 'same', 'larger'] },
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Size of an Ion', body: 'Removing an electron takes energy; now check how losing one changes an atom\'s size (its ionic radius). Earlier you saw sodium loses its single shell-3 electron to form $\\ce{Na+}$.' },
          { title: 'Measure Before and After', body: 'Sodium sits in the Radius meter showing its neutral size. Move it to the Electron Remover to form $\\ce{Na+}$, then place it back in the Radius meter.' }
        ],
        body: 'An atom that has lost or gained electrons is an ion, and its size is its ionic radius. Remove sodium\'s outer electron and compare $\\ce{Na+}$ with neutral sodium.'
      },
      prompt: 'When sodium loses its outer electron to form $\\ce{Na+}$, is the ion larger or smaller than the atom?',
      widget,
      table: trendsTable({
        bounds: { w: 132, h: 72 },
        layout: 'as-drawn',
        pieces: [
          atomCard('na', NAMES.Na, 'Na', { x: 27, y: 48 }, { zone: 'slot:sz.atom' }),
          ...[['smaller', 'Smaller'], ['same', 'The same size'], ['larger', 'Larger']].map(([id, label], i) => ({ id, kind: 'card', label, at: { x: 116, y: 28 + i * 16 }, r: 7, props: {} }))
        ],
        fixtures: [st.fixture, sz.fixture, ionView('ion', 'swell', { x: 80, y: 34 }, { of: 'sz', w: 50, h: 56 })],
        zones: { slots: [...st.slots, ...sz.slots, { id: 'answer', label: 'Answer', at: { x: 116, y: 8 }, size: { w: 24, h: 10 } }] }
      }),
      hints: [
        'Note sodium\'s radius in the Radius meter, move it to the Electron Remover to remove its outer electron, then measure it again.',
        'Compare the number of electron shells and the radius reading before and after removing the electron.',
        'Losing sodium\'s single shell-3 electron leaves 10 electrons pulled by the same +11 nucleus.'
      ],
      check(state) {
        const t = state.table;
        if ((t.pieces.na.props.charge || 0) <= 0) return { ok: false, notYet: true, msg: 'Remove an electron from sodium in the Electron Remover first.' };
        const pick = answered(t);
        if (!pick) return { ok: false, notYet: true, msg: 'Put an answer card in the Answer slot.' };
        if (pick.id === 'smaller') return { ok: true };
        return { ok: false, msg: 'Sodium lost its entire third shell, leaving 10 electrons around a +11 nucleus.' };
      },
      reward: {
        log: 'Positive ions are smaller than their atoms.',
        title: 'Ionic Radius: Cations',
        body: 'Losing its outer electron removes sodium\'s whole third shell, so $\\ce{Na+}$ ($102\\text{ pm}$) is much smaller than neutral sodium ($186\\text{ pm}$). Positive ions shrink.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const sz = sizerFixture('sz', { x: 28, y: 20 }, { label: 'Radius meter', w: 50 });
    return {
      title: 'Adding an Electron',
      choice: { slot: 'answer', options: ['larger', 'same', 'smaller'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Removing an electron changed sodium\'s size. Compare how gaining an extra electron in its outer shell changes chlorine\'s size when it forms the chloride ion ($\\ce{Cl-}$).'
      },
      prompt: 'When chlorine gains an electron to form $\\ce{Cl-}$, is the chloride ion larger or smaller than the atom?',
      widget,
      table: trendsTable({
        bounds: { w: 126, h: 70 },
        layout: 'as-drawn',
        pieces: [
          atomCard('cl', NAMES.Cl, 'Cl', { x: 16, y: 48 }),
          electronPiece('addE', { x: 40, y: 48 }, 'Add Electron'),
          ...[['larger', 'Larger'], ['same', 'The same size'], ['smaller', 'Smaller']].map(([id, label], i) => ({ id, kind: 'card', label, at: { x: 112, y: 28 + i * 16 }, r: 7, props: {} }))
        ],
        fixtures: [sz.fixture, ionView('ion', 'swell', { x: 82, y: 34 }, { of: 'sz', w: 52, h: 56 })],
        zones: { slots: [...sz.slots, { id: 'answer', label: 'Answer', at: { x: 112, y: 8 }, size: { w: 24, h: 10 } }] }
      }),
      hints: [
        'Put Chlorine in the Radius meter to see its radius, then drag "Add Electron" onto Chlorine.',
        'Compare the radius of the neutral chlorine atom with the chloride ion after adding an electron.',
        'Chlorine\'s nucleus stays +17 while its outer shell gains an electron, and electrons repel one another.'
      ],
      check(state) {
        const t = state.table;
        if ((t.pieces.cl.props.charge || 0) >= 0) return { ok: false, notYet: true, msg: 'Drag "Add Electron" onto the chlorine atom first to form a chloride ion.' };
        const pick = answered(t);
        if (!pick) return { ok: false, notYet: true, msg: 'Put an answer card in the Answer slot.' };
        if (pick.id === 'larger') return { ok: true };
        return { ok: false, msg: 'Chloride has 18 electrons around the same +17 nucleus that held 17, and the added one joins the outer shell.' };
      },
      reward: {
        log: 'Positive ions are smaller than their atoms; negative ions are larger.',
        title: 'Ionic Radius: Anions',
        body: 'Chloride\'s extra electron adds repulsion with no extra protons, expanding its ionic radius from $99\\text{ pm}$ to $181\\text{ pm}$. Positive ions shrink; negative ions grow.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    const g = gainFixture(GAIN, { x: 26, y: 20 }, { mode: 'affinity' });
    return {
      title: 'Electron Affinity',
      briefing: {
        speaker: SPEAKER,
        body: 'Being pulled toward a positive nucleus lowers an electron\'s energy, releasing the difference (electron affinity). Stronger nuclear attraction releases more energy when an electron is added.'
      },
      prompt: 'Which of nitrogen, oxygen and fluorine releases the most energy when it gains an electron?',
      widget,
      table: trendsTable({
        bounds: { w: 132, h: 72 },
        layout: 'as-drawn',
        pieces: [
          seatedAtom('c', NAMES.C, 'C', g),
          atomCard('o', NAMES.O, 'O', { x: 36, y: 54 }),
          atomCard('f', NAMES.F, 'F', { x: 66, y: 54 }),
          atomCard('n', NAMES.N, 'N', { x: 96, y: 54 })
        ],
        fixtures: [g.fixture, ionView('ion', 'arrive', { x: 77, y: 20 }, { of: GAIN, w: 50, h: 32 })],
        zones: { slots: [...g.slots, { id: 'most', label: 'Releases the most', at: { x: 117, y: 22 }, size: { w: 22, h: 22 } }] }
      }),
      hints: [
        'Press "Add Electron" to measure carbon, then drag one atom card into the slot.',
        'Compare the charge the outermost electrons feel in each atom, and each atom\'s size.',
        'The added electron joins the outer shell, so think in which atom it would feel the largest charge from the shortest distance.'
      ],
      check(state) {
        const t = state.table;
        if (t.pieces.c.props.lastGain == null) return { ok: false, notYet: true, msg: 'Measure carbon first.' };
        const pick = Object.values(t.pieces).find(p => p.zone === 'slot:most');
        if (!pick) return { ok: false, notYet: true, msg: 'Put an atom card in the slot.' };
        if (pick.id === 'f') return { ok: true };
        return { ok: false, msg: `An electron added to ${name(t, pick.id)} would feel about +${felt(sym(t, pick.id))}, and another atom here offers a larger charge at a shorter distance.` };
      },
      reward: {
        log: 'Fluorine releases the most.',
        title: 'Electron Affinity',
        body: 'Fluorine releases the most energy when gaining an electron, because an added electron feels the largest effective nuclear charge from the shortest distance.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 10 */
  (() => {
    const sp = springFixture(SPRING, { x: 35, y: 24 }, { show: { feel: true, dist: true, tug: true } });
    const ids = ['na', 'c', 'o', 'f'];
    return {
      title: 'Pull in a Bond',
      briefing: {
        speaker: SPEAKER,
        body: 'When two atoms share outer electrons in a chemical bond, effective nuclear charge and atomic radius set electronegativity: how strongly each atom attracts the shared electrons.'
      },
      prompt: 'What is the order of sodium, carbon, oxygen and fluorine from the lowest electronegativity to the highest?',
      widget,
      table: trendsTable({
        bounds: { w: 126, h: 76 },
        layout: 'as-drawn',
        pieces: row([['o', 'O'], ['na', 'Na'], ['f', 'F'], ['c', 'C']]),
        fixtures: [sp.fixture],
        zones: { slots: sp.slots, rail: railAt('Lowest electronegativity', 'Highest electronegativity') }
      }),
      hints: [
        'Put each atom in the sample mount to see the charge its outermost electron feels and its distance from the nucleus.',
        'Compare the charge felt and the distance for the four atoms.',
        'A shared electron is attracted like an outermost one: most strongly by a large charge felt at a short distance.'
      ],
      check(state) {
        const t = state.table;
        return ranked(t, ids, s => gainOf(s, 'pauling'), (p, q) => `${cap(name(t, p))} stands left of ${name(t, q)}, but an electron at its edge feels +${felt(sym(t, p))} at ${RADIUS[sym(t, p)]} pm against +${felt(sym(t, q))} at ${RADIUS[sym(t, q)]} pm.`);
      },
      reward: {
        log: 'Electronegativity: up across a period, down a group.',
        title: 'Electronegativity',
        body: 'Across this row, electronegativity rises from sodium to fluorine as the outer charge felt rises and the atom gets smaller; a metal such as sodium is low.',
        model: { type: 'electronegativity-pull', left: 'H', right: 'F', enLeft: 2.2, enRight: 4.0, caption: 'More electronegative fluorine pulls the shared electrons closer.' },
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
      body: 'An outermost electron is attracted by the effective nuclear charge, the nuclear charge minus the inner electrons\' shielding, from a distance set by its shell. Atomic radius, ionization energy, electron affinity and electronegativity all follow from those two things.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Across a period the charge felt rises and atoms shrink and hold their electrons harder. Down a group a shell is added and they grow and hold them less. That is most of the pattern of the periodic table.'
    },
    {
      heading: 'Next',
      body: 'Next: what a coloured solution does to the light that passes through it.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const SPRING_SLOT = `slot:${SPRING}.atom`;
const STRIP_SLOT = `slot:${STRIP}.atom`;
const strip = id => [put(id, STRIP_SLOT), { run: STRIP }];
const onRail = ids => ids.map((id, i) => put(id, `rail:${i}`));

export const SOLUTIONS = [
  [{ setDial: { fixture: 'shield', dial: 'protons', value: 11 } }, { setDial: { fixture: 'shield', dial: 'inner', value: 10 } }],
  [{ predict: 'li' }],
  [put('li', SPRING_SLOT), put('c', SPRING_SLOT), ...onRail(['c', 'b', 'be', 'li'])],
  [put('na', SPRING_SLOT), put('k', SPRING_SLOT), ...onRail(['li', 'na', 'k'])],
  [...onRail(['na', 'c', 'f'])],
  [...strip('be'), ...strip('b'), put('p', 'slot:answer')],
  [put('na', STRIP_SLOT), { run: STRIP }, put('na', 'slot:sz.atom'), put('smaller', 'slot:answer')],
  [{ join: ['addE', 'cl'] }, put('cl', 'slot:sz.atom'), put('larger', 'slot:answer')],
  [{ run: GAIN }, put('f', 'slot:most')],
  [put('f', SPRING_SLOT), ...onRail(['na', 'c', 'o', 'f'])]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [{ setDial: { fixture: 'shield', dial: 'protons', value: 11 } }, { setDial: { fixture: 'shield', dial: 'inner', value: 4 } }],
  [],
  [...onRail(['li', 'be', 'b', 'c'])],
  [...onRail(['k', 'na', 'li'])],
  [...onRail(['c', 'na', 'f'])],
  [...strip('be'), ...strip('b'), put('z', 'slot:answer')],
  [put('na', STRIP_SLOT), { run: STRIP }, put('na', 'slot:sz.atom'), put('larger', 'slot:answer')],
  [{ join: ['addE', 'cl'] }, put('smaller', 'slot:answer')],
  [{ run: GAIN }, put('n', 'slot:most')],
  [...onRail(['f', 'o', 'c', 'na'])]
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the planners. */
export { springRead, stripRead, pullOf, feelsOf, costOf, itemOf, sizeNow, planPull, shellsOf, outerShell, gainOf, RADIUS, ION_RADIUS, IONIZATION, zOf, nameOf, QUEST_KEY };
