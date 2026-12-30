/**
 * Unit 6 · Bench 1 — Three States (q1-states)
 *
 * A chart house on the canal, on the matter kit (`table/kits/matter.js`, instruments in `matter-window.js`). Vess has a jar of canal ice and
 * wants to know whether it is a different substance from the water under it. Eight stages and ONE click: the belief that when ice melts or water
 * boils, the bonds inside the molecules break. The prediction offers it (beside two other beliefs students hold), the READER and the WINDOW
 * contradict it, and only then does a card give the word "phase change".
 *
 *   1  three sealed jars sorted by what their contents do in the press and the tank            -> solid, liquid, gas
 *   2  three boxes of molecules matched to the jars                                           -> particles in three states
 *   3  PREDICT: what happens to the molecules when ice melts and boils
 *   4  TEST: heat the ice jar and read it; the jar of split water for contrast                -> phase change
 *   5  what holds the ice's molecules in place, with the window at three temperatures         -> intermolecular forces
 *   6  three equal jars on a balance, ordered by the room each molecule has                   -> density
 *   7  how many times as many molecules a jar of water holds as a jar of steam (typed)
 *   8  four sealed jars of other substances filed as solid, liquid or gas
 *
 * THE EVIDENCE IS ON THE BENCH. A jar prints a letter. The press and tank show what its contents do; the window shows its molecules, the same
 * eight, whole, in every state; the reader names the molecule the window really holds and never anything else; the balance prints a weight.
 * Every figure is `matterdata-window.js` (CRC and IAPWS rows). This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, note, stmt, tag, whereIs, fixed, mleadFixture } from '../../table/kits/matter.js';
import {
  jarCard, boxCard, pressFixture, windowFixture, scaleFixture, windowRead, scaleRead, jarStateOf
} from '../../table/kits/matter-window.js';
import {
  SAMPLES, HEATER_TEST, HEATER_LOOSE, SQUEEZE_ATM, jarMass, readerNames, WATER_G_PER_L
} from '../../engine/matterdata-window.js';

export const meta = { stageCount: 7 };


export const VOCABULARY = [
  { term: /\bsolid\b/i, introducedAt: 1 },
  { term: /\bliquid\b/i, introducedAt: 1 },
  { term: /\bgas\b/i, introducedAt: 1 },
  { term: /\bphase changes?\b/i, introducedAt: 4 },
  { term: /\bintermolecular forces?\b/i, introducedAt: 5 },
  { term: /\bdensity\b/i, introducedAt: 6 }
];

/** Molecules are Tallow's, bonds are Ligar's; nothing from Bellows is used. */
export const BUILDS_ON = ['unit01/q1-grain', 'unit03/q1-joins'];

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit06/q1-states';
const GUESS_LABEL = { break: 'the bonds in each molecule break', whole: 'each molecule stays whole', melts: 'each molecule itself melts' };
const BOUNDS = { w: 116, h: 74 };
/** The paper strip is parked in the top right corner: nothing on this bench prints on it. */
const STRIP = { at: { x: 113.4, y: 1.9 }, size: { w: 5, h: 3.4 } };
const PRESS_AT = { x: 47, y: 23 };
const SLOT = 'slot:press.well';
const WSLOT = 'slot:window.well';
const PSLOT = 'slot:scale.pan';

/* ------------------------------------------------------------------
   WHAT A JAR DID (read from the jar's own memory, `props.did`)
   ------------------------------------------------------------------ */

const POUR_WORDS = { lump: 'kept its block shape in the tank', pool: 'pooled flat at the bottom of the tank', spread: 'spread to fill the whole tank' };

/** What the press and tank showed for a jar, in words, or '' when it has not been tried. */
function saidOf(jar) {
  const did = jar.props.did || {};
  const bits = [];
  if (did.pour) bits.push(POUR_WORDS[did.pour]);
  if (did.sq != null) bits.push(did.sq < 1 ? (did.sq <= 0.35 ? 'compressed to a third of its volume' : `compressed to ${Math.round(did.sq * 100)}% of its volume`) : 'could not be compressed');
  return bits.join(' and ');
}

const jarName = j => `Flask ${j.label}`;

/** Where every jar of a sorting stage should be filed, and a refusal that names what the press and tank showed for the first that is not. */
function sortCheck(want, trayLabel, blank = 'Sort every flask into a tray.') {
  return state => {
    const t = state.table;
    const jars = Object.keys(want).map(id => t.pieces[id]);
    if (jars.some(j => !t.zones.trays[whereIs(t, j.id)])) return { ok: false, notYet: true, msg: blank };
    const untested = jars.find(j => !j.props.did?.pour && j.props.did?.sq == null);
    if (untested) return { ok: false, msg: `Test ${jarName(untested)} in the piston or tank first.` };
    const bad = jars.find(j => whereIs(t, j.id) !== want[j.id]);
    if (!bad) return { ok: true };
    const said = saidOf(bad);
    return { ok: false, msg: said ? `${jarName(bad)} is in "${trayLabel(whereIs(t, bad.id))}", but its sample ${said}.` : `${jarName(bad)} is in "${trayLabel(whereIs(t, bad.id))}", and has not been tested yet.` };
  };
}

/* ------------------------------------------------------------------
   SMALL BUILDERS
   ------------------------------------------------------------------ */

const jarsAt = (specs, y = 60) => specs.map((s, i) => jarCard(s.id, s.label, { x: 12.2 + i * 21.2, y }, s.props));
const tray = (id, label, x, y, w, h, cell, cellH, view = null, single = false) => ({ id, label, at: { x, y }, size: { w, h }, cell, cellH, ...(view ? { view } : {}), ...(single ? { single: true } : {}) });

/** The three sealed jars of stages 1 and 2, in a different order each time. */
const STATE_JARS = {
  liquid: { sample: 'H2O', T: 20 },
  gas: { sample: 'H2O', T: 150 },
  solid: { sample: 'H2O', T: -10 }
};

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */

const S1_JARS = [{ id: 'a', label: 'A', state: 'liquid' }, { id: 'b', label: 'B', state: 'gas' }, { id: 'c', label: 'C', state: 'solid' }];
const S1_TRAY = { solid: 'lump', liquid: 'pool', gas: 'fill' };
const S1_TRAY_LABEL = { lump: 'Keeps its shape', pool: 'Pools flat', fill: 'Fills the tank' };

const S2_JARS = [{ id: 'a', label: 'A', state: 'gas' }, { id: 'b', label: 'B', state: 'solid' }, { id: 'c', label: 'C', state: 'liquid' }];
const S2_BOXES = [{ id: 'b1', label: '1', state: 'liquid', seed: 'p' }, { id: 'b2', label: '2', state: 'gas', seed: 'q' }, { id: 'b3', label: '3', state: 'solid', seed: 'r' }];

const S4_CHANGES = { melt: 'same', boil: 'same', split: 'new' };
const S5_CARDS = { inside: 'Bonds inside each molecule', between: 'Attractions between neighboring molecules', slow: 'The molecules are just moving slowly' };

/** Stage 6: three equal jars of water, in the order of the space each molecule has (least first). */
const S6_JARS = [{ id: 'a', label: 'A', state: 'liquid' }, { id: 'b', label: 'B', state: 'gas' }, { id: 'c', label: 'C', state: 'solid' }];
const S6_STATE_AT = { liquid: 0, solid: 0, gas: 100 };
const S6_MASS = Object.fromEntries(S6_JARS.map(j => [j.id, jarMass(j.state)]));
const S6_ORDER = [...S6_JARS].sort((x, y) => S6_MASS[y.id] - S6_MASS[x.id]).map(j => j.id);
const WATER_JAR = jarMass('liquid');
const STEAM_JAR = jarMass('gas');
/** Stage 7: a litre of water against a litre of steam, one kind of molecule in both. */
export const TIMES = WATER_JAR / STEAM_JAR;

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const press = pressFixture('press', PRESS_AT);
    const jars = S1_JARS.map((j, i) => jarCard(j.id, j.label, { x: 104, y: 13 + i * 22 }, STATE_JARS[j.state]));
    const trays = Object.entries(S1_TRAY_LABEL).map(([id, label], i) => tray(id, label, 17 + i * 29, 60, 26, 22, 26, 22, id === 'fill' ? 'spread' : id, true));
    const want = Object.fromEntries(S1_JARS.map(j => [j.id, S1_TRAY[j.state]]));
    return {
      id: 's1-jars',
      title: 'Three Flasks',
      briefing: {
        speaker: SPEAKER,
        body: 'A solid keeps its shape, a liquid keeps its volume while pooling flat, and a gas fills its container and compresses. Test each flask with the piston (starting at $1\\text{ atm}$, sea-level air pressure) and tank.',
        parts: [
          {
            title: 'Three States of Matter',
            body: 'Matter can be a solid (keeps its shape), a liquid (keeps its volume, the space it takes up, while pooling flat), or a gas (spreads out to fill its container). Only a gas compresses easily into a smaller space.'
          },
          {
            title: 'Piston and Tank',
            body: 'The piston starts at $1\\text{ atm}$, the pressure of air at sea level, and compresses whatever flask sits inside it. Press "Transfer" to move the sample into the tank and see how it behaves.'
          }
        ]
      },
      prompt: 'Which flask holds a solid, which holds a liquid, and which holds a gas?',
      widget,
      table: matterTable({ bounds: BOUNDS, recorder: STRIP, pieces: jars, fixtures: [press.fixture], zones: { slots: [press.slot], trays } }),
      hints: [
        'Drag each flask into the piston, drag the piston down, press "Transfer", then sort it into a tray.',
        'Notice whether each sample compresses under the piston and how it behaves when transferred into the tank.',
        'Match each flask to the tray whose picture matches what the sample did in the tank.'
      ],
      check: sortCheck(want, id => S1_TRAY_LABEL[id]),
      reward: {
        log: 'One flask kept its shape, one kept its volume, and one filled the tank.',
        title: 'Solid, Liquid, Gas',
        body: 'A solid keeps its shape, and a liquid keeps its volume while taking its container\'s shape. A gas expands to fill its container and can be compressed.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const press = pressFixture('press', PRESS_AT);
    const jars = S2_JARS.map((j, i) => jarCard(j.id, j.label, { x: 16 + i * 28, y: 55 }, STATE_JARS[j.state]));
    const boxes = S2_BOXES.map((b, i) => boxCard(b.id, b.label, { x: 16 + i * 28, y: 75 }, b.state, b.seed));
    const trays = [1, 2, 3].map((n, i) => tray(`pair${n}`, `Pair ${n}`, 121, 17 + i * 26, 50, 21, 24, 20));
    return {
      id: 's2-boxes',
      title: 'Molecules in the Flasks',
      briefing: {
        speaker: SPEAKER,
        body: 'A molecule is a group of atoms joined by bonds, moving together as one unit. Pair each flask with the molecule picture that explains how it behaved.',
        parts: [
          {
            title: 'Atoms and Molecules',
            see: 'bond-molecule',
            body: 'Every substance is made of tiny particles called atoms, which can join together through links called bonds. A group of atoms held together by bonds and moving as one unit is a molecule.'
          },
          {
            title: 'Matching Picture to Behavior',
            body: 'Stage 1 showed three flasks behaving as a solid, a liquid, and a gas. Pair each flask with the molecule picture whose spacing and motion explain what you saw.'
          }
        ]
      },
      prompt: 'Pair each flask with its matching molecule picture.',
      widget,
      table: matterTable({ bounds: { w: 148, h: 86 }, recorder: { at: { x: 145.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: [...jars, ...boxes], fixtures: [press.fixture], zones: { slots: [press.slot], trays } }),
      hints: [
        'Test each flask in the piston and tank, then drag each flask and its matching molecule picture into the same Pair box.',
        'Compare how closely the molecules are packed in each picture and whether they stay in fixed spots.',
        'Pair each flask\'s behavior in the tank and piston with how its molecules are arranged and moving.'
      ],
      check(state) {
        const t = state.table;
        const allPlaced = [...S2_JARS, ...S2_BOXES].every(p => t.zones.trays[whereIs(t, p.id)]);
        if (!allPlaced) return { ok: false, notYet: true, msg: 'Place every flask and molecule picture into a Pair box.' };
        for (const n of [1, 2, 3]) {
          const tid = `pair${n}`;
          const js = S2_JARS.filter(j => whereIs(t, j.id) === tid);
          const bs = S2_BOXES.filter(b => whereIs(t, b.id) === tid);
          if (js.length !== 1 || bs.length !== 1) return { ok: false, msg: `Put one flask and one molecule picture together in Pair ${n}.` };
          const j = js[0]; const b = bs[0];
          if (b.state !== j.state) {
            const jar = t.pieces[j.id];
            const said = saidOf(jar);
            return { ok: false, msg: said ? `${jarName(jar)} ${said}, which does not match picture ${b.label}.` : `${jarName(jar)} has not been tested yet, so check it before pairing with picture ${b.label}.` };
          }
        }
        return { ok: true };
      },
      reward: {
        log: 'Locked in place, sliding closely past each other, and spread far apart.',
        title: 'Molecules in Three States',
        body: 'Solid molecules stay locked in fixed spots, while liquid molecules stay close and slide past one another. Gas molecules spread far apart, leaving empty space that lets a gas compress.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'Melting and Boiling',
    choice: { slot: 'guess', options: ['break', 'whole', 'melts'] },
    // A PREDICT STAGE: no instrument. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Stage 2 showed that a substance is a solid, liquid, or gas depending on how its molecules are arranged. Next, predict what happens to each water molecule when ice melts and boils.',
      parts: [
        {
          title: 'What Changes State',
          body: 'In Stage 2, molecules were locked tightly in a solid, sliding close together in a liquid, and spread far apart in a gas.'
        },
        {
          title: 'Make a Prediction',
          body: 'When you heat ice until it melts into water and boils into steam, do the bonds inside each molecule break, or does each molecule stay intact?'
        }
      ]
    },
    prompt: 'Predict: What happens to water molecules when ice melts into liquid and boils into steam?',
    widget,
    table: matterTable({
      bounds: { w: 112, h: 74 },
      recorder: { at: { x: 109.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
      pieces: [
        note('break', 'The bonds inside each molecule break and the atoms drift apart', { x: 28, y: 9 }),
        note('whole', 'Each molecule stays intact and the molecules move farther apart', { x: 84, y: 9 }),
        note('melts', 'Each molecule softens and expands into a larger blob', { x: 28, y: 62 })
      ],
      fixtures: [mleadFixture('lead', { x: 56, y: 36 }, { scene: 'water-heat', w: 64, h: 34, title: 'Watch first' })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 84, y: 61 }, size: { w: 40, h: 14 } }] }
    }),
    hints: [
      'Read all three predictions before you pick one.',
      'Think about what stays the same and what changes as water turns from ice to liquid to steam.',
      'Pick what you expect to happen to each individual water molecule.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Now Test It',
      body: 'Next, heat a flask of ice and let the analyzer identify the molecules inside.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const win = windowFixture('window', { x: 38, y: 27 }, { Ts: HEATER_TEST, title: 'Analyzer' });
    const jars = [jarCard('ja', 'Ice', { x: 22, y: 63 }, { sample: 'H2O' }), jarCard('jd', 'Split water', { x: 50, y: 63 }, { sample: 'H2O', split: true, T: 20 })];
    const changes = [tag('melt', 'Ice melts', { x: 90, y: 50 }), tag('boil', 'Water boils', { x: 120, y: 50 }), tag('split', 'Electricity splits water', { x: 105, y: 65 })];
    const trays = [tray('same', 'Same molecule', 90, 24, 27, 34, 26, 12), tray('new', 'Different molecules', 120, 24, 27, 34, 26, 12)];
    return {
      id: 's4-reader',
      title: 'The Analyzer',
      briefing: {
        speaker: SPEAKER,
        body: 'Water is written $\\ce{H2O}$ because each molecule has two hydrogen atoms bonded to one oxygen atom. Use the analyzer to test both heated ice and split water.',
        parts: [
          {
            title: 'Reading a Formula',
            body: 'A water molecule has two hydrogen atoms bonded to one oxygen atom, written $\\ce{H2O}$. Test both flasks to see whether heating ice or applying electricity leaves the water molecules intact.'
          },
          {
            title: 'Using the Analyzer',
            body: 'The analyzer shows the molecules inside a flask and names what it finds when you press "Read Molecule". Test the ice flask at all three temperatures and compare it with the split water flask.'
          }
        ]
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        return g && GUESS_LABEL[g]
          ? `You predicted that ${GUESS_LABEL[g]}. Which changes leave the water molecule intact?`
          : 'Which of these changes leave the water molecule intact?';
      },
      widget,
      table: matterTable({ bounds: { w: 136, h: 74 }, recorder: { at: { x: 133.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: [...jars, ...changes], fixtures: [win.fixture], zones: { slots: [win.slot], trays } }),
      hints: [
        'Put a flask in the analyzer, turn the "Heater" dial, and press "Read Molecule" at each temperature.',
        'Compare what the analyzer reads for the heated ice flask with what it reads for the split water flask.',
        'If the molecules stayed intact during a change, the analyzer still reads $\\ce{H2O}$.'
      ],
      check(state) {
        const t = state.table;
        const ids = Object.keys(S4_CHANGES);
        if (ids.some(id => !t.zones.trays[whereIs(t, id)])) return { ok: false, notYet: true, msg: 'Sort all three change cards into a tray.' };
        const reads = t.pieces.ja.props.reads || {};
        const split = t.pieces.jd.props.reads || {};
        const ice = reads['-10']; const warm = reads['20']; const hot = reads['110']; const sp = split['20'];
        if (!ice || !warm || !hot) return { ok: false, msg: 'Heat the ice flask to −10 °C, 20 °C, and 110 °C, and press "Read Molecule" at each.' };
        if (!sp) return { ok: false, msg: 'Test the "Split water" flask in the analyzer too.' };
        const bad = ids.find(id => whereIs(t, id) !== S4_CHANGES[id]);
        if (!bad) return { ok: true };
        if (bad === 'melt') return { ok: false, msg: `For the ice flask, the analyzer read ${ice} at −10 °C and ${warm} at 20 °C.` };
        if (bad === 'boil') return { ok: false, msg: `For the ice flask, the analyzer read ${warm} at 20 °C and ${hot} at 110 °C.` };
        return { ok: false, msg: `The analyzer read ${ice} for the ice flask, but ${sp} for the split water flask.` };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g === 'whole' ? 'The analyzer matched your prediction. ' : g && GUESS_LABEL[g] ? 'The analyzer disagreed with your prediction. ' : '';
        return {
          log: 'The analyzer read $\\ce{H2O}$ at every temperature of the ice flask.',
          title: 'Phase Change',
          body: `${verdict}Melting and boiling are phase changes: the molecules stay whole and only rearrange. Splitting water breaks bonds to form new hydrogen and oxygen molecules.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const win = windowFixture('window', { x: 38, y: 27 }, { Ts: HEATER_LOOSE, title: 'Analyzer' });
    const jars = [jarCard('ja', 'Ice', { x: 38, y: 63 }, { sample: 'H2O' })];
    const cards = Object.entries(S5_CARDS).map(([id, label], i) => stmt(id, label, { x: 97, y: 10 + i * 16 }));
    return {
      id: 's5-forces',
      title: 'What Holds the Ice',
      choice: { slot: 'holds', options: ['inside', 'between', 'slow'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Stage 4 showed that melting ice leaves every $\\ce{H2O}$ molecule intact. Compare ice at $-10\\,^\\circ\\text{C}$ and water at $5\\,^\\circ\\text{C}$ in the analyzer to find what held the ice in place.',
        parts: [
          {
            title: 'An Open Question',
            body: 'In Stage 4, the analyzer still read $\\ce{H2O}$ after ice melted and boiled. Every molecule stayed intact, so something else must have locked the molecules together in solid ice.'
          },
          {
            title: 'Watch Speed and Identity',
            body: 'Test the ice flask at $-10\\,^\\circ\\text{C}$ and $5\\,^\\circ\\text{C}$ in the analyzer. Watch both the molecule name and how fast the molecules move, then choose what holds the ice together.'
          }
        ]
      },
      prompt: 'What holds the water molecules of ice in their fixed places?',
      widget,
      table: matterTable({
        bounds: { w: 120, h: 74 }, recorder: { at: { x: 117.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: [...jars, ...cards], fixtures: [win.fixture],
        zones: { slots: [win.slot, { id: 'holds', label: 'Holds the ice', at: { x: 97, y: 60 }, size: { w: 35, h: 14 } }] }
      }),
      hints: [
        'Heat the ice flask in the analyzer and press "Read Molecule" at −10 °C and 5 °C.',
        'Notice that the analyzer still reads $\\ce{H2O}$ after melting, and the molecules move at nearly the same speed at −10 °C and 5 °C.',
        'Rule out any choice that contradicts what the analyzer showed.'
      ],
      check(state) {
        const t = state.table;
        const card = Object.keys(S5_CARDS).find(id => t.pieces[id].zone === 'slot:holds');
        if (!card) return { ok: false, notYet: true, msg: 'Choose what holds the ice.' };
        const readCount = Object.keys(t.pieces.ja.props.reads || {}).length;
        if (card === 'between') return { ok: true };
        if (card === 'inside') {
          if (readCount < 2) return { ok: false, msg: 'Read the ice flask at two different temperatures in the analyzer first.' };
          const n = (t.pieces.ja.props.reads || {})['5'] || Object.values(t.pieces.ja.props.reads || {})[0];
          return { ok: false, msg: `The analyzer still reads ${n} after ice melts, so each water molecule stayed intact. Nothing inside the molecule broke.` };
        }
        return { ok: false, msg: 'At 5 °C liquid water molecules move at nearly the same speed as at −10 °C, yet they are no longer locked in place. Moving slowly cannot be the only reason.' };
      },
      reward: {
        log: 'Whole molecules are held in place by attractions between them.',
        title: 'Intermolecular Forces',
        body: 'An intermolecular force is the attraction between neighboring molecules. Melting and boiling overcome these attractions while leaving the bonds inside each molecule intact.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const sc = scaleFixture('scale', { x: 61, y: 22 }, { lines: ['EACH FLASK HOLDS 1.00 L', 'OF WATER'] });
    const pos = [{ x: 24, y: 60 }, { x: 61, y: 60 }, { x: 98, y: 60 }];
    const jars = S6_JARS.map((j, i) => jarCard(j.id, j.label, pos[i], { sample: 'H2O', state: j.state, T: S6_STATE_AT[j.state], showMols: true }));
    return {
      id: 's6-room',
      title: 'Density of Three States',
      briefing: {
        speaker: SPEAKER,
        body: 'Each flask holds $1.00\\text{ L}$ of $\\ce{H2O}$ in a different state. Density is how much mass fits in a given volume, so heavier here means denser.',
        parts: [
          {
            title: 'Same Volume, Three States',
            body: 'You have now seen that all three states contain the same intact $\\ce{H2O}$ molecules arranged differently. Here, each flask has the exact same volume of $1.00\\text{ L}$ (one liter).'
          },
          {
            title: 'Density',
            body: 'Density is the mass (how much matter is in a sample, measured in grams, $\\text{g}$) divided by its volume. When flasks have the same volume, the heavier flask holds more molecules packed inside and has the highest density.'
          }
        ]
      },
      prompt: 'Order the three flasks of equal size from most dense to least dense.',
      widget,
      table: matterTable({
        bounds: { w: 122, h: 72 }, layout: 'as-drawn', recorder: { at: { x: 119.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: jars, fixtures: [sc.fixture],
        zones: { slots: [sc.slot], rail: { at: { x: 61, y: 60 }, size: { w: 110, h: 16 }, first: 'Most dense', last: 'Least dense', items: jars.map(j => j.id) } }
      }),
      hints: [
        'Measure each flask on the balance, then place the flasks in order along the rail.',
        'Every flask has the same 1.00 L volume and holds the same kind of molecule.',
        'In flasks of equal size, greater mass means higher density.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Place all 3 flasks on the rail.' };
        const cards = order.map(id => t.pieces[id]);
        if (cards.some(p => p.props.mass == null)) return { ok: false, msg: 'Measure every flask on the balance first.' };
        if (order.join() === S6_ORDER.join()) return { ok: true };
        const k = cards.findIndex((p, i) => i > 0 && cards[i - 1].props.mass < p.props.mass);
        if (k < 1) return { ok: false, msg: 'Check the order of the flasks on the rail.' };
        const a = cards[k - 1]; const b = cards[k];
        return { ok: false, msg: `${jarName(a)} (${fmt(a.props.mass)} g) is left of ${jarName(b)} (${fmt(b.props.mass)} g), even though ${jarName(b)} has a larger mass in the same volume.` };
      },
      reward: {
        log: 'Ice (917 g) was less dense than liquid water (1000 g), and steam was nearly empty.',
        title: 'Density',
        body: 'Density is mass per unit volume. In flasks of equal size, greater mass means more molecules packed into the same volume, and ice (917 g) is less dense than liquid water (1000 g).'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const sc = scaleFixture('scale', { x: 32, y: 23 }, { lines: ['EACH FLASK HOLDS 1.00 L'] });
    const jars = [jarCard('jw', 'Water', { x: 74, y: 13 }, { sample: 'H2O', state: 'liquid', T: 0 }), jarCard('js', 'Steam', { x: 74, y: 34 }, { sample: 'H2O', state: 'gas', T: 100 })];
    return {
      id: 's7-count',
      title: 'Water and Steam',
      briefing: {
        speaker: SPEAKER,
        body: 'Because every $\\ce{H2O}$ molecule has the same mass, dividing the liquid flask\'s mass by the steam flask\'s mass gives how many times more molecules fit in the liquid.',
        parts: [
          {
            title: 'From Mass to Count',
            body: 'In Stage 6, liquid water was much heavier than the same $1.00\\text{ L}$ of steam, even though both contain identical $\\ce{H2O}$ molecules.'
          },
          {
            title: 'Finding the Ratio',
            body: 'Because each molecule weighs the same, dividing the heavier flask\'s mass by the lighter flask\'s mass tells you how many times more molecules are inside.'
          }
        ],
        worked: {
          find: 'the molecule ratio of liquid ethanol to ethanol vapor ($1.00\\text{ L}$ each)',
          key: [
            ['m_{\\text{liquid}}', 'mass of $1.00\\text{ L}$ of liquid'],
            ['m_{\\text{vapor}}', 'mass of $1.00\\text{ L}$ of vapor']
          ],
          steps: [
            { tex: '\\text{ratio} = \\frac{m_{\\text{liquid}}}{m_{\\text{vapor}}}', say: 'Every molecule of ethanol (a liquid alcohol) has the same mass, so dividing liquid mass by vapor (gas) mass gives the ratio of molecule counts.' },
            { tex: '\\text{ratio} = \\frac{\\hl{789\\text{ g}}}{\\hl{1.58\\text{ g}}} = \\hl{499\\times}', say: 'Dividing gives $499\\times$, or about 500 times as many molecules in the liquid.' }
          ]
        }
      },
      prompt: 'How many times more molecules are in the liquid water flask than in the steam flask?',
      entry: { id: 'times', label: 'Times as many', unit: '×' },
      widget,
      table: matterTable({ bounds: { w: 86, h: 48 }, recorder: { at: { x: 83.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: jars, fixtures: [sc.fixture], zones: { slots: [sc.slot] } }),
      hints: [
        'Measure both flasks on the balance, then enter your answer in the field at the bottom.',
        'Both flasks are of equal size and hold the same kind of molecule, so compare their masses.',
        'Because every water molecule has the same mass, the ratio of the two masses equals the ratio of their molecule counts.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'times');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter your answer in the field at the bottom.' };
        if (Math.abs(v - TIMES) <= TIMES * 0.05) return { ok: true };
        const w = t.pieces.jw.props.mass; const s = t.pieces.js.props.mass;
        if (w == null || s == null) return { ok: false, msg: 'Measure both flasks on the balance first.' };
        return { ok: false, msg: `The water flask is ${fmt(w)} g and the steam flask is ${fmt(s)} g, which does not match ${fixed(v, v < 10 ? 2 : 0)}×.` };
      },
      reward: {
        log: 'A liter of liquid water holds about 1,700 times as many molecules as a liter of steam.',
        title: 'A Gas Is Mostly Empty',
        body: 'A flask of liquid water holds about 1,700 times as many molecules as a flask of steam of equal size. A gas is mostly empty space.',
        math: {
          find: 'how many times more molecules are in $1.00\\text{ L}$ of liquid water than in $1.00\\text{ L}$ of steam',
          key: [
            ['m_{\\text{water}}', 'mass of $1.00\\text{ L}$ of liquid water'],
            ['m_{\\text{steam}}', 'mass of $1.00\\text{ L}$ of steam']
          ],
          steps: [
            { tex: '\\text{ratio} = \\frac{m_{\\text{water}}}{m_{\\text{steam}}}', say: 'Both flasks hold identical $\\ce{H2O}$ molecules, so the mass ratio equals the molecule ratio.' },
            { tex: '\\text{ratio} = \\frac{\\hl{1000\\text{ g}}}{\\hl{0.598\\text{ g}}} = \\hl{1672\\times}', say: 'Dividing gives $1672\\times$, rounded to about 1,700 times as many molecules in the liquid.' }
          ]
        }
      }
    };
  })()
];

const fmt = g => (g >= 100 ? String(Math.round(g)) : String(Number(Number(g).toPrecision(3))));

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'The harbor ice is still water ($\\ce{H2O}$), only locked in place. A solid keeps its shape, a liquid keeps its volume, and a gas expands to fill its container. Melting and boiling are phase changes: the molecules stay intact and only rearrange as intermolecular forces give way.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
/** Put a jar through the press (squeezed hard) and the tank, then file it. */
const tryJar = id => [put(id, SLOT), dial('press', 'squeeze', 4), { run: 'press' }];
const tryAll = ids => ids.flatMap(id => tryJar(id));
const readAt = (id, setting) => [put(id, WSLOT), dial('window', 'heat', setting), { run: 'window' }];

export const SOLUTIONS = [
  [...S1_JARS.flatMap(j => [...tryJar(j.id), put(j.id, `tray:${S1_TRAY[j.state]}`)])],
  [...tryAll(S2_JARS.map(j => j.id)), ...S2_JARS.flatMap((j, i) => [put(j.id, `tray:pair${i + 1}`), put(S2_BOXES.find(b => b.state === j.state).id, `tray:pair${i + 1}`)])],
  [put('whole', 'slot:guess')],
  [...readAt('ja', 1), ...readAt('ja', 2), ...readAt('ja', 3), ...readAt('jd', 2),
    put('melt', 'tray:same'), put('boil', 'tray:same'), put('split', 'tray:new')],
  [...readAt('ja', 1), ...readAt('ja', 2), ...readAt('ja', 3), put('between', 'slot:holds')],
  [...S6_JARS.flatMap(j => [put(j.id, PSLOT), { run: 'scale' }]), ...S6_ORDER.map((id, i) => put(id, `rail:${i}`))],
  [put('jw', PSLOT), { run: 'scale' }, put('js', PSLOT), { run: 'scale' }, typed('times', Math.round(TIMES))]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [...S1_JARS.flatMap(j => [...tryJar(j.id), put(j.id, `tray:${j.state === 'gas' ? 'pool' : S1_TRAY[j.state]}`)])],
  [...tryAll(S2_JARS.map(j => j.id)), ...S2_JARS.flatMap((j, i) => [put(j.id, `tray:pair${i + 1}`), put(S2_BOXES.find(b => b.state === (j.state === 'solid' ? 'liquid' : j.state === 'liquid' ? 'solid' : 'gas')).id, `tray:pair${i + 1}`)])],
  [],
  [...readAt('ja', 1), ...readAt('ja', 2), ...readAt('ja', 3), ...readAt('jd', 2),
    put('melt', 'tray:same'), put('boil', 'tray:new'), put('split', 'tray:new')],
  [...readAt('ja', 1), ...readAt('ja', 2), ...readAt('ja', 3), put('inside', 'slot:holds')],
  [...S6_JARS.flatMap(j => [put(j.id, PSLOT), { run: 'scale' }]), ...['b', 'a', 'c'].map((id, i) => put(id, `rail:${i}`))],
  [put('jw', PSLOT), { run: 'scale' }, put('js', PSLOT), { run: 'scale' }, typed('times', 1000)]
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
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = {
  S1_TRAY, S2_JARS, S2_BOXES, S4_CHANGES, S6_JARS, S6_MASS, S6_ORDER, WATER_JAR, STEAM_JAR, TIMES,
  SQUEEZE_ATM, HEATER_TEST, HEATER_LOOSE, SAMPLES, WATER_G_PER_L
};
export { windowRead, scaleRead, jarStateOf, readerNames };
