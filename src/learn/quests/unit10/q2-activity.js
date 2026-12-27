/**
 * Unit 10 · Bench 2 — Which Metal Gives (q2-activity)
 *
 * Brinewire's activity bench, on the cell kit (`table/kits/cell.js`; the dip rack, its nails and its strips are `cell-dip.js`). A strip of
 * metal is dipped in beakers of other metals' ions; the window shows a coating of the other metal, bubbles, or nothing. Eight stages and ONE
 * click: the belief that if zinc coats from a copper solution, copper coats from a zinc solution too.
 *
 *   1  find the solution that coated both of the other metals                                  -> displacement
 *   2  rank zinc, iron, lead and copper from four racks of dips                                 -> activity series
 *   3  PREDICT: what does a copper strip do in a zinc solution?
 *   4  TEST: dip it                                                                             -> the exchange goes one way
 *   5  place hydrogen among five metals from the strips that bubble in acid                    -> metals above hydrogen give it
 *   6  which partner wired to an iron nail keeps blue spots off it                              -> sacrificial anode
 *   7  place the sealed metal X in the list of four                                            -> a metal sits between two others
 *   8  choose the strip that takes copper out of a copper and iron mix and leaves the iron      -> a new case of the same order
 *
 * THE WRONG MODEL IS ON THE TABLE. The zinc strip comes out of the copper solution coated with copper and thinner; the copper strip
 * dipped in the zinc solution comes out as it went in. A swap that runs one way does not run back.
 *
 * Every window is `engine/celldata-q2-activity.js` (which is `celldata.js`'s displaces / givesHydrogen / protectsIron). The rack prints no
 * log of results: each beaker keeps a mark for the strips dipped in it, and the player's own dips are the evidence. This quest pays no XP,
 * writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { cellTable, selectorFixture, note, tag, pieceIn, dialValue } from '../../table/kits/cell.js';
import { dipFixture, nailsFixture, stripPiece, hydrogenPiece, triedIn, dipRead, nailsAged } from '../../table/kits/cell-dip.js';
import { METALS, activityOrder, givesHydrogen, protectsIron } from '../../engine/celldata.js';
import { dipResult, dipWords, coated, stripsTakingOnly } from '../../engine/celldata-q2-activity.js';

import { attachScenes } from '../../table/kits/cell-attach.js';
import { attachCloseUps } from '../../table/kits/cell-close.js';
import { faceFixture } from '../../table/kits/cell-face.js';
import { pairFixture } from '../../table/kits/cell-pair.js';
import { chargeFixture } from '../../table/kits/cell-charge.js';
import { ladderFixture } from '../../table/kits/cell-ladder.js';
import { mno4Fixture } from '../../table/kits/cell-mno4.js';
const ORIGIN = { x: 0, y: 0 };

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bdisplacement\b/i, introducedAt: 1 },
  { term: /\bactivity series\b/i, introducedAt: 2 },
  { term: /\bsacrificial anode\b/i, introducedAt: 6 }
];

/** Built quests whose words this bench uses: none (it uses only electrons and ions, earned in Tallow). */
export const BUILDS_ON = [];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit10/q2-activity';
const GUESS = {
  coat: 'Gets coated with zinc',
  clean: 'Stays clean',
  dissolve: 'Dissolves',
  swap: 'Gets coated and thinner'
};

/* ---------------------------------------------------------------- what each stage puts on the table (inputs; every picture is the planner's) */

const S1_METALS = ['zn', 'cu', 'ag'];
const S2_METALS = ['cu', 'zn', 'pb', 'fe'];
const S4_METALS = ['zn', 'cu'];
const S5_METALS = ['mg', 'zn', 'fe', 'cu', 'ag'];
const S6_PARTNERS = ['zn', 'cu', 'mg', 'sn'];
const S7_KNOWN = ['zn', 'fe', 'pb', 'cu'];
const S7_X = 'ni';
const S8_STRIPS = ['zn', 'fe', 'mg', 'ag'];

const S1_ANSWER = S1_METALS.find(ion => S1_METALS.filter(m => m !== ion).every(m => coated(m, ion)));
const S2_WANT = activityOrder(S2_METALS);
const S7_WANT = activityOrder([...S7_KNOWN, S7_X]);
const S8_ANSWER = stripsTakingOnly(S8_STRIPS, 'cu', 'fe')[0];

const nm = id => METALS[id].name;
const Nm = id => nm(id)[0].toUpperCase() + nm(id).slice(1);
const solutionOf = id => `${METALS[id].ion} solution`;
const list = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const bid = (metals, id) => `b${metals.indexOf(id)}`;
const seat = (metals, id) => `slot:dip.${bid(metals, id)}`;

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const run = fixture => ({ run: fixture });

/** The rack of beakers for a list of solutions (metal ids) and the seats over them. */
const rack = (ions, at) => dipFixture('dip', at, { beakers: ions.map((ion, i) => ({ id: `b${i}`, ion })) });
/** The strips, in a column or a row. `caption` only on the first of a row. */
const strips = (metals, at, step, { row = false, caption = true } = {}) => metals.map((m, i) =>
  stripPiece(`s-${m}`, m, row ? { x: at.x + i * step, y: at.y } : { x: at.x, y: at.y + i * step }, caption === true || i === 0 ? {} : { caption: null }));

/** The dip rack answered by tapping the beaker itself (`props.pick`, read by `gestures.js`): column i sets the hidden answer dial to i + 1. */
const tapBeakers = (fx, n, target = 'pick') => ({ ...fx, props: { ...fx.props, pick: { fixture: target, dial: 'value', cols: Array.from({ length: n }, (_, i) => ({ x0: 2 + i * 30, x1: 32 + i * 30, value: i + 1 })) } } });
/** An answer dial that is only a readout: nothing can turn it, the tap on the thing sets it. */
const readout = fx => ({ ...fx, props: { ...fx.props, hidden: Object.keys(fx.dials) } });

/** The dips a strip has been given anywhere on the rack: `{ beaker id, result }` for the first beaker that holds a mark for it. */
function triedAny(t, id) {
  const r = dipRead({ fixtures: t.fixtures, pieces: t.pieces }, 'dip').find(x => x.tried.some(y => y.id === id));
  return r ? r.tried.find(y => y.id === id).res : null;
}

/** What a beaker showed for a strip, in words for a refusal: the reading, or that the dip has not been made. */
function dipLine(t, metals, stripId, ionId) {
  const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', bid(metals, ionId), stripId);
  if (!res) return `The ${nm(stripId)} strip has not been dipped in the ${solutionOf(ionId)} yet.`;
  return res.coats.length ? `The ${nm(stripId)} strip got a ${dipWords(res)} coating in the ${solutionOf(ionId)}.` : `The ${nm(stripId)} strip stayed clean in the ${solutionOf(ionId)}.`;
}

/* ---------------------------------------------------------------- stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-coat',
    title: 'Coated or Clean',
    prompt: 'Whose ions take electrons from both of the other metals?',
    widget,
    table: (() => {
      const d = rack(S1_METALS, { x: 49, y: 33 });
      return cellTable({
        pieces: strips(S1_METALS, { x: 19, y: 76 }, 30, { row: true, caption: false }),
        fixtures: [
          tapBeakers(d.fixture, S1_METALS.length),
          readout(selectorFixture('pick', 'Answer', { x: 134, y: 20 }, { options: [...S1_METALS.map(solutionOf), ' '], start: 4, w: 66, list: true }))
        ],
        zones: { slots: d.slots }
      }, { w: 170, h: 96 });
    })(),
    hints: [
      'Look at each strip after dipping it in the three solutions to see which beaker coats the others.',
      'Compare how each strip looks after it is dipped in each solution.',
      'A strip is coated when its atoms lose electrons to the ions in the solution.'
    ],
    check(state) {
      const t = state.table;
      const v = dialValue(t, 'pick');
      if (v === S1_METALS.length + 1) return { ok: false, notYet: true, msg: 'Tap a beaker to choose your answer.' };
      const ion = S1_METALS[v - 1];
      if (ion === S1_ANSWER) return { ok: true };
      const other = S1_METALS.filter(m => m !== ion).find(m => !coated(m, ion));
      return { ok: false, msg: dipLine(t, S1_METALS, other, ion) };
    },
    get reward() {
      const lines = S1_METALS.map(ion => ({ ion, got: S1_METALS.filter(m => m !== ion && coated(m, ion)) }));
      const most = lines.find(l => l.ion === S1_ANSWER);
      return {
        log: 'One solution coated both of the other strips.',
        title: 'Displacement',
        body: `Both ${nm(most.got[0])} and ${nm(most.got[1])} were coated in the ${solutionOf(most.ion)}. The strip's atoms entered solution as ions while silver took their place: this is displacement.`,
        model: {
          type: 'atoms',
          items: [
            { p: 47, n: 61, charge: 1, label: 'Ag⁺' },
            { p: 47, n: 61, label: 'Ag' }
          ],
          caption: 'Left: a silver ion in the solution. Right: the same ion after taking one electron from the strip, now a silver atom on it.'
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-rank',
    title: 'Ranking Four Metals',
    briefing: { speaker: 'Vess', body: 'A metal that gives up electrons more easily will get coated in more solutions.' },
    prompt: 'What is the order of these metals from the one that loses electrons most easily to least?',
    widget,
    table: (() => {
      const d = rack(S2_METALS, { x: 64, y: 31 });
      return cellTable({
        pieces: strips(S2_METALS, { x: 34, y: 67 }, 36, { row: true, caption: false }),
        fixtures: [d.fixture],
        zones: {
          slots: d.slots,
          rail: { at: { x: 98, y: 86 }, size: { w: 188, h: 12 }, first: 'Loses most readily', last: 'Loses least readily', items: [], start: [], slots: 4 }
        }
      }, { w: 196, h: 98 });
    })(),
    hints: [
      'Look at the marks kept on each beaker after dipping the four strips.',
      'Each beaker remembers every strip dipped in it, so compare which strips got coated in which solutions.',
      'A strip gets coated when it loses electrons to the solution, so order the metals by how many solutions coated them.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < S2_METALS.length) return { ok: false, notYet: true, msg: `Put all ${S2_METALS.length} strips on the rail.` };
      if (order.join() === S2_WANT.map(m => `s-${m}`).join()) return { ok: true };
      const E = id => METALS[id.slice(2)].E0;
      const k = order.findIndex((id, i) => i > 0 && E(id) < E(order[i - 1]));
      if (k < 1) return { ok: false, msg: 'Check the order of the strips on the rail.' };
      const a = order[k - 1].slice(2); const b = order[k].slice(2);
      const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', bid(S2_METALS, a), b);
      if (!res) return { ok: false, msg: `Dip the ${nm(b)} strip in the ${solutionOf(a)} to compare ${nm(a)} and ${nm(b)}.` };
      return { ok: false, msg: `${Nm(a)} sits left of ${nm(b)}, but ${dipLine(t, S2_METALS, b, a)}` };
    },
    get reward() {
      const o = S2_WANT;
      return {
        log: 'The strips fell into an order.',
        title: 'Activity Series',
        body: `From most to least ready to lose electrons, the order is ${o.map(nm).join(', ')}: the activity series.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'Back the Other Way',
    choice: { slot: 'guess', options: ['coat', 'clean', 'dissolve', 'swap'] },
    // A PREDICT STAGE: no rack is on the table. The guess is made here and comes back with the test.
    predict: true,
    prompt: 'If zinc gets coated with copper in copper solution, what will copper do in zinc solution?',
    widget,
    table: cellTable({
      pieces: [
        note('coat', GUESS.coat, { x: 26, y: 10 }),
        note('clean', GUESS.clean, { x: 76, y: 10 }),
        note('dissolve', GUESS.dissolve, { x: 26, y: 29 }),
        note('swap', GUESS.swap, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 160, h: 106 }),
    hints: [
      'Look at the two beaker setups on the bench.',
      'Think about which metal gave electrons to the other in the first beaker.',
      'Consider whether electron transfer between two metals runs both ways or only one way.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction first.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction saved.',
      title: 'Prediction Saved',
      body: 'Next, dip a copper strip into the zinc solution to test your prediction.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-test',
    title: 'Copper in Zinc',
    get prompt() { return guessLine('What happens when the copper strip sits in the zinc solution?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const d = rack(S4_METALS, { x: 35, y: 32 });
      return cellTable({
        pieces: strips(S4_METALS, { x: 20, y: 74 }, 30, { row: true, caption: false }),
        fixtures: [
          d.fixture,
          selectorFixture('pick', 'What happens', { x: 112, y: 21 }, { options: [GUESS.coat, GUESS.clean, GUESS.dissolve, GUESS.swap, ' '], start: 5, w: 78, list: true })
        ],
        zones: { slots: d.slots }
      }, { w: 156, h: 92 });
    })(),
    hints: [
      'Look closely at the copper strip in the zinc solution after dipping it.',
      'Compare the copper strip in the zinc solution with the zinc strip in the copper solution.',
      'If copper cannot lose electrons to zinc ions, the strip will stay as it started.'
    ],
    check(state) {
      const t = state.table;
      const v = dialValue(t, 'pick');
      if (v === 5) return { ok: false, notYet: true, msg: 'Choose what happened first.' };
      if (v === 2) return { ok: true };
      const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', bid(S4_METALS, 'zn'), 'cu');
      if (!res) return { ok: false, msg: `Dip the copper strip in the ${solutionOf('zn')} first.` };
      return { ok: false, msg: `That does not match what happened when you dipped the copper strip in the ${solutionOf('zn')}.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'clean' ? 'As you predicted, the' : g ? 'Unlike your prediction, the' : 'The';
      return {
        log: 'Copper did not coat in the zinc solution.',
        title: 'One Way Only',
        body: `${verdict} copper strip stayed clean in the zinc solution. Displacement runs one way only: the more active metal replaces the less active one, never the reverse.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-hydrogen',
    title: 'Hydrogen in the List',
    briefing: { speaker: 'Vess', body: 'Acid contains $\\ce{H+}$ ions. Any metal that loses electrons more easily than hydrogen turns $\\ce{H+}$ into $\\ce{H2}$ gas bubbles, so place $\\ce{H2}$ between the metals that bubble and those that stay clean.' },
    prompt: 'Where does hydrogen ($\\ce{H2}$) fall among these five metals, from the one that loses electrons most easily to least?',
    widget,
    table: (() => {
      const d = rack(['acid', 'zn', 'fe', 'cu', 'ag'], { x: 79, y: 31 });
      return cellTable({
        pieces: [
          ...strips(S5_METALS, { x: 18, y: 69 }, 31, { row: true, caption: false }),
          hydrogenPiece('r-h', { x: 176, y: 69 })
        ],
        fixtures: [d.fixture],
        zones: {
          slots: d.slots,
          rail: { at: { x: 96, y: 92 }, size: { w: 180, h: 12 }, first: 'Loses most readily', last: 'Loses least readily', items: [], start: [], slots: 6 }
        }
      }, { w: 194, h: 134 });
    })(),
    hints: [
      'Look at which strips form gas bubbles in the acid beaker and which get coated in the metal-ion beakers.',
      'A metal that gets coated in a metal-ion beaker loses electrons more readily than that ion\'s metal.',
      'Metals that bubble in acid sit left of hydrogen; those that stay clean in acid sit right of it.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < S5_METALS.length + 1) return { ok: false, notYet: true, msg: `Put all ${S5_METALS.length + 1} pieces on the rail.` };
      const want = [...activityOrder(S5_METALS.filter(givesHydrogen)), 'h', ...activityOrder(S5_METALS.filter(m => !givesHydrogen(m)))].map(m => (m === 'h' ? 'r-h' : `s-${m}`));
      const bad = order.findIndex((id, i) => id !== want[i]);
      if (bad === -1) return { ok: true };
      const piece = order[bad];
      if (piece === 'r-h') return { ok: false, msg: 'Hydrogen belongs between the metals that bubble in acid and those that stay clean.' };
      const m = piece.slice(2);
      const h = order.indexOf('r-h');
      const beforeH = bad < h;
      if (beforeH !== givesHydrogen(m)) {
        const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', 'b0', m);
        if (!res) return { ok: false, msg: `Dip the ${nm(m)} strip in the acid beaker first to see whether it bubbles.` };
        return { ok: false, msg: `${Nm(m)} sits ${beforeH ? 'left' : 'right'} of hydrogen, but it ${givesHydrogen(m) ? 'bubbles' : 'stays clean'} in acid.` };
      }
      return { ok: false, msg: `${Nm(m)} is out of order against the other metals; dip it in the metal-ion beakers to check.` };
    },
    get reward() {
      const up = activityOrder(S5_METALS.filter(givesHydrogen)); const down = activityOrder(S5_METALS.filter(m => !givesHydrogen(m)));
      return {
        log: 'Some strips bubbled in acid and some did not.',
        title: 'Hydrogen in the List',
        body: `${Nm(up[0])}, ${list(up.slice(1).map(nm))} made hydrogen bubbles in acid, while ${list(down.map(nm))} did not. Metals above hydrogen in the activity series release $\\ce{H2}$ from acid; those below do not.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-nails',
    title: 'Iron and a Partner',
    briefing: { speaker: 'Vess', body: 'Iron rusts when it loses electrons in salty water (brine). Each iron nail is wired to a partner metal; blue spots show where iron is rusting.' },
    prompt: 'Which iron nails stay free of rust when wired to their partner metal?',
    widget,
    table: (() => {
      const n = nailsFixture('nails', { x: 65, y: 30 }, { partners: S6_PARTNERS });
      return cellTable({
        fixtures: [n]
      }, { w: 220, h: 122 });
    })(),
    hints: [
      'Look at each iron nail after leaving them for a week to see which ones stay free of blue spots.',
      'Compare the nails after the week: the blue spots show where iron is dissolving.',
      'A partner higher in the activity series loses electrons instead of iron, keeping the nail clean.'
    ],
    check(state) {
      const t = state.table;
      const marks = t.fixtures.scene.dials;
      const inTray = S6_PARTNERS.filter((m, i) => Math.round(marks[`n${i}`].value) === 1);
      if (!inTray.length) return { ok: false, notYet: true, msg: 'Tap the nails with no blue spots.' };
      const want = S6_PARTNERS.filter(protectsIron);
      const wrong = inTray.find(m => !want.includes(m)) ?? want.find(m => !inTray.includes(m));
      if (wrong == null) return { ok: true };
      if (!nailsAged(t, 'nails')) return { ok: false, msg: 'The nails have not been left for a week yet: press Leave a Week first.' };
      return { ok: false, msg: `The nail wired to ${nm(wrong)} ${protectsIron(wrong) ? 'showed no blue spots' : 'showed blue spots'}.` };
    },
    get reward() {
      const p = S6_PARTNERS.filter(protectsIron);
      return {
        log: 'The nails wired to more active metals stayed clean.',
        title: 'Sacrificial Anode',
        body: `The nails wired to ${list(p.map(nm))} stayed clean: a more active partner gives up electrons instead of iron, so the partner is used up in its place. A metal that corrodes to protect another is a sacrificial anode.`,
        model: {
          type: 'atoms',
          items: [
            { p: 12, n: 12, label: 'Mg' },
            { p: 12, n: 12, charge: 2, label: 'Mg²⁺' }
          ],
          caption: 'Left: a magnesium atom. Right: the atom after losing two electrons. The more active partner loses its electrons first, so the iron keeps its own.'
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-sealed',
    title: 'The Sealed Strip',
    prompt: 'Where does metal X fall among zinc, iron, lead and copper?',
    widget,
    table: (() => {
      const d = rack(S7_KNOWN, { x: 64, y: 31 });
      return cellTable({
        pieces: [
          stripPiece('s-x', S7_X, { x: 164, y: 70 }, { sealed: true }),
          ...S7_KNOWN.map((m, i) => stripPiece(`s-${m}`, m, { x: 30 + i * 36, y: 70 }, { caption: null }))
        ],
        fixtures: [d.fixture],
        zones: {
          slots: d.slots,
          rail: { at: { x: 100, y: 92 }, size: { w: 188, h: 12 }, first: 'Loses most readily', last: 'Loses least readily', items: S7_KNOWN.map(m => `s-${m}`), start: S7_KNOWN.map(m => `s-${m}`), slots: 5 }
        }
      }, { w: 202, h: 106 });
    })(),
    hints: [
      'Look at which solutions coat strip X and which leave it clean.',
      'Compare which solutions coated the X strip with the order of the four known metals on the rail.',
      'X loses electrons more readily than any metal whose solution coated it, and less readily than any whose solution left it clean.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      const metalOf = id => (id === 's-x' ? S7_X : id.slice(2));
      if (order.length < S7_KNOWN.length + 1) return { ok: false, notYet: true, msg: 'Place the X strip on the rail first.' };
      if (order.map(metalOf).join() === S7_WANT.join()) return { ok: true };
      const E = id => METALS[metalOf(id)].E0;
      const k = order.findIndex((id, i) => i > 0 && E(id) < E(order[i - 1]));
      if (k < 1) return { ok: false, msg: 'Check the order of the strips on the rail.' };
      const a = metalOf(order[k - 1]); const b = metalOf(order[k]);
      if (b === S7_X) return { ok: false, msg: `X sits right of ${nm(a)}. ${dipLine(t, S7_KNOWN, 'ni', a).replace('The nickel strip', 'The X strip')}` };
      if (a === S7_X) return { ok: false, msg: `X sits left of ${nm(b)}. ${dipLine(t, S7_KNOWN, 'ni', b).replace('The nickel strip', 'The X strip')}` };
      return { ok: false, msg: `${Nm(a)} sits left of ${nm(b)}, which disagrees with the activity series from earlier.` };
    },
    get reward() {
      const got = S7_KNOWN.filter(m => coated(S7_X, m)); const clean = S7_KNOWN.filter(m => !coated(S7_X, m));
      const o = S7_WANT; const at = o.indexOf(S7_X);
      return {
        log: 'The sealed strip found its place.',
        title: 'Between Two Metals',
        body: `Strip X got coated in ${list(got.map(nm))} solutions but stayed clean in ${list(clean.map(nm))}, so it sits between ${nm(o[at - 1])} and ${nm(o[at + 1])}: metal X is ${nm(S7_X)}.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-mix',
    title: 'Take Out the Copper',
    prompt: 'Which metal removes copper(II) ions from solution but leaves iron(II) ions alone?',
    widget,
    table: (() => {
      const d = rack(S8_STRIPS.map(() => 'mix'), { x: 64, y: 32 });
      return cellTable({
        pieces: strips(S8_STRIPS, { x: 20, y: 76 }, 30, { row: true, caption: false }),
        fixtures: [d.fixture],
        zones: { slots: [...d.slots, { id: 'answer', label: 'Answer', at: { x: 161, y: 76 }, size: { w: 46, h: 14 } }] }
      }, { w: 196, h: 102 });
    })(),
    hints: [
      'Look at both the coating on each strip and which ion dots disappear from its beaker.',
      'Compare the coating on each strip, and the ions left in its beaker, with the copper and iron ions at the start.',
      'A metal displaces only ions of metals below it in the activity series.'
    ],
    check(state) {
      const t = state.table;
      const chosen = pieceIn(t, 'answer');
      if (!chosen) return { ok: false, notYet: true, msg: 'Drop a strip into the Answer slot first.' };
      const m = chosen.props.metal;
      if (m === S8_ANSWER) return { ok: true };
      const res = triedAny(t, m);
      if (!res) return { ok: false, msg: `Dip the ${nm(m)} strip in a beaker first.` };
      return { ok: false, msg: `The ${nm(m)} strip came out ${res.coats.length ? `coated ${dipWords(res)}` : 'clean'}.` };
    },
    get reward() {
      const both = S8_STRIPS.filter(m => dipResult(m, 'mix').coats.length === 2); const none = S8_STRIPS.filter(m => !dipResult(m, 'mix').coats.length);
      return {
        log: 'One strip displaced only the copper(II) ions.',
        title: 'A New Case',
        body: `${Nm(S8_ANSWER)} displaced only the copper(II) ions and left iron(II) ions alone. A metal displaces only ions of metals below it in the activity series.`
      };
    }
  }
];

/** Every stage gets its mechanism view (3D at 3D On, flat otherwise); predict stages get a lead-in. */
attachScenes(STAGES, {
  skip: [0, 1, 3, 4, 6, 7], demos: { 2: 'zn-in-cu' },
  own: {
    2: { rect: { x: 80, y: 72, w: 154, h: 60 } },
    5: { rect: { x: 110, y: 90, w: 214, h: 54 }, sitesKey: 'nails', dials: Object.fromEntries(S6_PARTNERS.map((m, i) => [`n${i}`, { min: 0, max: 1, step: 1, value: 0, label: `Nail ${i + 1}` }])) }
  }
});

export const DEBRIEF = {
  title: 'Which Metal Gives',
  body: 'A metal displaces the ions of any metal below it in the activity series, and the swap never runs in reverse. The same order tells you which metals release hydrogen from acid and which protect iron from rust.'
};

/** Dips for the scripts: lay a strip in the seat of one beaker. */
const dip = (metals, strip, ion) => put(`s-${strip}`, seat(metals, ion));

export const SOLUTIONS = [
  [dip(S1_METALS, 'zn', 'ag'), dip(S1_METALS, 'cu', 'ag'), dip(S1_METALS, 'ag', 'cu'), dial('pick', 'value', S1_METALS.indexOf(S1_ANSWER) + 1)],
  [
    ...S2_METALS.flatMap(ion => S2_METALS.filter(m => m !== ion).map(m => dip(S2_METALS, m, ion))),
    ...S2_WANT.map((m, i) => put(`s-${m}`, `rail:${i}`))
  ],
  [put('clean', 'slot:guess')],
  [dip(S4_METALS, 'cu', 'zn'), dial('pick', 'value', 2)],
  [
    ...S5_METALS.map(m => put(`s-${m}`, `slot:dip.b${S5_METALS.indexOf(m)}`)),
    ...[...S5_METALS.filter(givesHydrogen), 'h', ...S5_METALS.filter(m => !givesHydrogen(m))].map((m, i) => put(m === 'h' ? 'r-h' : `s-${m}`, `rail:${i}`))
  ],
  [run('nails'), ...S6_PARTNERS.map((m, i) => (protectsIron(m) ? dial('scene', `n${i}`, 1) : null)).filter(Boolean)],
  [...S7_KNOWN.map(m => dip(S7_KNOWN, 'x', m)), put('s-x', `rail:${S7_WANT.indexOf(S7_X)}`)],
  [...S8_STRIPS.map((m, i) => put(`s-${m}`, `slot:dip.b${i}`)), put(`s-${S8_ANSWER}`, 'slot:answer')]
];

export const MISSES = [
  [dip(S1_METALS, 'cu', 'zn'), dial('pick', 'value', 1)],
  [dip(S2_METALS, 'fe', 'zn'), put('s-fe', 'rail:0'), put('s-zn', 'rail:1'), put('s-pb', 'rail:2'), put('s-cu', 'rail:3')],
  [],
  [dip(S4_METALS, 'cu', 'zn'), dial('pick', 'value', 1)],
  [put('s-cu', 'slot:dip.b3'), ...['mg', 'zn', 'fe', 'cu', 'ag', 'h'].map((m, i) => put(m === 'h' ? 'r-h' : `s-${m}`, `rail:${i}`))],
  [run('nails'), dial('scene', `n${S6_PARTNERS.indexOf('cu')}`, 1), dial('scene', `n${S6_PARTNERS.indexOf('zn')}`, 1)],
  [put('s-x', seat(S7_KNOWN, 'fe')), put('s-x', 'rail:1')],
  [put('s-zn', 'slot:dip.b0'), put('s-zn', 'slot:answer')]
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

export const CHECKS = { S1_METALS, S1_ANSWER, S2_METALS, S2_WANT, S4_METALS, S5_METALS, S6_PARTNERS, S7_KNOWN, S7_X, S7_WANT, S8_STRIPS, S8_ANSWER, GUESS };

/* The why-pass (`docs/teaching-pass/brinewire-why-audit.md`): the particle-scale cause of each stage, played beside the bench. */
attachCloseUps(STAGES, {
  0: () => faceFixture('close', { x: 134, y: 66 }, { of: 'dip', w: 66, h: 50 }),
  1: () => faceFixture('close', { x: 161, y: 31 }, { of: 'dip', w: 66, h: 60 }),
  3: () => faceFixture('close', { x: 112, y: 63 }, { of: 'dip', w: 78, h: 44 }),
  4: () => faceFixture('close', { x: 96, y: 117 }, { of: 'dip', w: 180, h: 24 }),
  5: () => pairFixture('close', { x: 174, y: 30 }, { of: 'nails', w: 86, h: 56, title: 'Close-up: a nail and its partner' }),
  6: () => faceFixture('close', { x: 164, y: 32 }, { of: 'dip', w: 68, h: 60 }),
  7: () => faceFixture('close', { x: 161, y: 32 }, { of: 'dip', w: 64, h: 60 })
});
