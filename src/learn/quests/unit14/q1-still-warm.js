/**
 * Unit 14 · Bench 1 — Still Warm (q1-still-warm)
 *
 * The drum store in Cinder Halo's first crater, on the nuke kit (`table/kits/nuke.js`). Eight stages and ONE click: the belief that
 * radioactivity behaves like a chemical reaction, slower when it is cold. The counter answers it: chilled to −40 °C the ore counts what
 * it counted at 20 °C, because heat and cold reach the atoms' motion and their electrons, never the nucleus. The bench also answers the
 * story's oldest clue (Bellows' Warm Cylinder): a sealed drum of this ore stays warm because the radiation stopped in it hands its energy
 * to the atoms there.
 *
 *   1  two ores and an empty slot on the counter                       -> ore A gives off radiation: radioactive
 *   2  the empty counter, with lead closed round its tube              -> the clicks come from outside: background radiation
 *   3  one uranium nucleus watched as it gives off radiation           -> 90 protons left: thorium; radioactive decay
 *   4  PREDICT: chilled to −40 °C, what does the count do?
 *   5  TEST: count at −40, 20 and 300 °C                               -> the same, within a count's scatter
 *   6  1 g and 2 g counted; type 5 g's count                           -> count rate in step with the number of nuclei
 *   7  two sealed drums, one of uranium ore, one of iron ore           -> radiation stopped in the drum warms it
 *   8  SEALED: three drums at three temperatures                       -> the counter, not the warmth, finds the ore
 *
 * This quest pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  nukeTable, ncountFixture, keptCount, keptCounts, nsrc, nnucFixture, nchoiceFixture, chosenIndex, nleadFixture, ndrumFixture, nheatFixture,
  note, plaqueFixture
} from '../../table/kits/nuke.js';
import { commas } from '../../table/kits/nuke-draw.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bradioactive\b/i, introducedAt: 1 },
  { term: /\bbackground radiation\b/i, introducedAt: 2 },
  { term: /\bradioactive decay\b/i, introducedAt: 3 },
  { term: /\bcount rate\b/i, introducedAt: 6 }
];

/** The nucleus, its protons and neutrons, the atomic number (Tallow `q2-core`); mass number and ions (Tallow `q4-ledger`). */
export const BUILDS_ON = ['unit01/q2-core', 'unit01/q4-ledger'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit14/q1-still-warm';
const GUESS = { 'g-falls': 'it would drop sharply', 'g-same': 'it would stay about the same', 'g-rises': 'it would rise' };
const widget = { type: 'table', label: 'The bench' };
let lastS2 = { open: 25, shut: 5 };
let lastS6 = { one: 1850 };

export function toolNoteFor() { return null; }

const inSlot = (state, slot) => Object.values(state.table.pieces).find(p => p.zone === `slot:${slot}`) || null;
const RIG_AT = { x: 82, y: 35 };

/** Slips a student makes on stage 6 (typed), each refused with a reason (`verify:cinderhalo`). */
export const SLIPS = { 6: [1860, 3696, 3720, 7440, 18600, 1840] };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const R = ncountFixture('rig', RIG_AT, { w: 68, h: 64 });
    return {
      id: 's1-ore',
      title: 'The Clicking Ore',
      briefing: { speaker: SPEAKER, body: 'A radiation counter clicks each time radiation (energy or a particle thrown out of an atom) hits its tube. Even with nothing in the slot, it clicks a few times from the surroundings.' },
      prompt: 'Which ore sample gives off its own radiation?',
      widget,
      table: nukeTable({
        layout: 'as-drawn',
        pieces: [
          nsrc('ore-a', 'oreU', { x: 14, y: 12 }, { text: 'Ore A' }),
          nsrc('ore-b', 'oreFe', { x: 14, y: 27 }, { text: 'Ore B' }),
          nsrc('ore-c', 'oreFe', { x: 14, y: 42 }, { text: 'Ore C' })
        ],
        fixtures: [R.fixture],
        zones: { slots: [R.slot, { id: 'gives', label: 'Answer: radioactive', at: { x: 25, y: 57 }, size: { w: 40, h: 11 } }] }
      }, { w: 118, h: 70 }),
      hints: [
        'Check the counter reading with no sample and with each ore sample.',
        'Compare each ore\'s count with the empty slot\'s count.',
        'An ore that does not raise the count above the empty slot gives off no radiation of its own.'
      ],
      check(state) {
        const card = inSlot(state, 'gives');
        if (!card) return { ok: false, notYet: true, msg: 'Place an ore card in the answer slot.' };
        const emptyLog = (state.table.fixtures.rig.props.log || []).find(l => !l.src);
        const c = keptCount(state.table, card.id);
        if (c == null) return { ok: false, notYet: true, msg: `${card.label} has not been counted yet.` };
        if (card.props.src === 'oreU') {
          if (!emptyLog) return { ok: false, notYet: true, msg: 'Count the empty Sample slot once too so you have a baseline to compare against.' };
          return { ok: true };
        }
        if (!emptyLog) return { ok: false, msg: `${card.label} counted ${commas(c)}. Count the empty Sample slot first to compare.` };
        return { ok: false, msg: `${card.label} counted ${commas(c)} in a minute, about the same as the empty slot (${commas(emptyLog.count)}).` };
      },
      reward: {
        log: 'Ore A counted far above the empty slot: radioactive.',
        title: 'Radioactive',
        model: { type: 'cinderhalo-scene', scene: 'ore-tracks' },
        body: 'Ore A counted far above the empty slot, while Ore B and Ore C matched it. A material that gives off radiation on its own is radioactive.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const R = ncountFixture('rig', { x: 58, y: 20 }, { housing: true, w: 110, h: 36 });
    return {
      id: 's2-background',
      title: 'Clicks From Nowhere',
      prompt: 'With the Sample slot empty, where does most of the radiation reaching the counter come from?',
      widget,
      table: nukeTable({
        pieces: [],
        fixtures: [R.fixture, nchoiceFixture('ans', 'It comes from', { x: 58, y: 54.5 }, { options: ['The counter\'s own tube', 'Rock, air, and space around it', 'The ore in the containers'], w: 110 })]
      }, { w: 116, h: 70 }),
      hints: [
        'Look at the counter reading and incoming tracks both with the tube open and with lead around it.',
        'Compare the two counts and notice where the tracks enter the detector from.',
        'Lead blocks radiation coming from outside, so think about what disappeared when you closed the housing.'
      ],
      check(state) {
        const pick = chosenIndex(state.table, 'ans');
        if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
        const log = state.table.fixtures.rig.props.log || [];
        const open = [...log].reverse().find(l => !l.housed && !l.src); const shut = [...log].reverse().find(l => l.housed && !l.src);
        if (open && shut) lastS2 = { open: open.count, shut: shut.count };
        if (pick === 2) {
          if (!open || !shut) return { ok: false, notYet: true, msg: 'Count the empty slot with the lead housing both open and closed first.' };
          return { ok: true };
        }
        if (pick === 1) return { ok: false, msg: open && shut ? `Inside the lead, only ${shut.count} counts came from the tube itself; the other ${Math.max(1, open.count - shut.count)} that disappeared came from outside.` : 'Count the empty slot with the lead housing both open and closed first.' };
        return { ok: false, msg: 'The tracks enter from all around the surroundings, not from any sample in the slot.' };
      },
      get reward() {
        return {
          log: `Lead around the tube cut the count from ${lastS2.open} to ${lastS2.shut}.`,
          title: 'Background Radiation',
          model: { type: 'cinderhalo-scene', scene: 'lead-housing' },
          body: `Lead dropped the count from ${lastS2.open} to ${lastS2.shut}, showing most counts came from outside. Rock, air, and space produce this steady background radiation, which every measurement includes.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-element',
    title: 'Which Element Now',
    prompt: 'What element does a uranium atom become after giving off radiation?',
    widget,
    table: nukeTable({
      pieces: [],
      fixtures: [
        nnucFixture('nuc', { x: 37, y: 37 }, { Z: 92, N: 146, mode: 'alpha', w: 68, h: 68, title: 'One uranium nucleus' }),
        plaqueFixture('ref', 'Atomic numbers', { x: 96, y: 20 }, ['88 Radium', '89 Actinium', '90 Thorium', '91 Protactinium', '92 Uranium'], { w: 44 }),
        nchoiceFixture('ans', 'Afterwards it is', { x: 96, y: 56 }, { options: ['Still uranium', 'Thorium', 'A lighter kind of uranium'], w: 44 })
      ]
    }, { w: 122, h: 74 }),
    hints: [
      'Look at the proton and neutron counts of the uranium nucleus before and after it decays.',
      'Match the number of protons left in the nucleus to the atomic numbers list.',
      'An atom\'s proton count determines which element it is.'
    ],
    check(state) {
      const pick = chosenIndex(state.table, 'ans');
      if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
      if (!(state.table.fixtures.nuc.props.last?.n > 0)) return { ok: false, notYet: true, msg: 'Watch the uranium nucleus decay first.' };
      if (pick === 2) return { ok: true };
      if (pick === 1) return { ok: false, msg: 'Count the protons left after decay and match that number to the atomic numbers list.' };
      return { ok: false, msg: 'The nucleus lost 2 protons, so it is no longer uranium.' };
    },
    reward: {
      log: 'Uranium-238 lost 2 protons and 2 neutrons: thorium.',
      title: 'Radioactive Decay',
      model: { type: 'cinderhalo-scene', scene: 'alpha-out' },
      body: 'Thorium: the nucleus lost 2 protons (leaving 90) and 2 neutrons, and proton count sets the element. When a nucleus changes on its own and gives off radiation, that is radioactive decay.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict',
    title: 'The Cold Sample',
    choice: { slot: 'guess', options: ['g-falls', 'g-same', 'g-rises'] },
    predict: true,
    prompt: 'Predict: If you chill the ore from 20 °C to −40 °C, what do you expect its one-minute count to do?',
    widget,
    table: nukeTable({
      layout: 'as-drawn',
      pieces: [
        note('g-falls', 'Drop sharply', { x: 16, y: 58 }),
        note('g-same', 'Stay about the same', { x: 46, y: 58 }),
        note('g-rises', 'Rise', { x: 70, y: 58 })
      ],
      fixtures: [nleadFixture('lead', { x: 56, y: 34 }, { scene: 'fizz', w: 106, h: 62 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 95, y: 58 }, size: { w: 26, h: 11 } }] }
    }, { w: 112, h: 68 }),
    hints: [
      'There is no wrong prediction, so choose what you expect the counter to show.',
      'Compare how cooling affects the fizzing tablet with what you saw inside the uranium nucleus.',
      'Decide whether you expect nuclear decay to behave like a chemical reaction when chilled.'
    ],
    check(state) {
      if (!inSlot(state, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = inSlot(state, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Test your prediction on the counter next.' }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const R = ncountFixture('rig', { x: 83, y: 22 }, { temps: [-40, 20, 300], w: 76, h: 38 });
    const guess = () => GUESS[recall(QUEST_KEY)];
    return {
      id: 's5-cold',
      title: 'The Cold Count',
      get prompt() { const g = guess(); return `Does chilling the ore change how often its nuclei decay?${g ? ` You predicted ${g}.` : ''}`; },
      widget,
      table: nukeTable({
        pieces: [nsrc('ore', 'oreU', { x: 13, y: 22 }, { text: 'Uranium ore' })],
        fixtures: [R.fixture, nheatFixture('heat', { x: 83, y: 57 }, { of: 'rig', w: 76, h: 28 }), nchoiceFixture('ans', 'Chilled, the count', { x: 22, y: 56 }, { options: ['Drops', 'Stays the same', 'Rises'], w: 38 })],
        zones: { slots: [R.slot] }
      }, { w: 124, h: 74 }),
      hints: [
        'Check the ore\'s count rate at −40 °C, 20 °C, and 300 °C.',
        'Compare two counts at the same temperature to see normal variation, then compare across temperatures.',
        'Watch what cooling changes about the atoms in the particle view and what it leaves unchanged.'
      ],
      check(state) {
        const pick = chosenIndex(state.table, 'ans');
        if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
        const cold = keptCount(state.table, 'ore', { temp: -40 }); const room = keptCount(state.table, 'ore', { temp: 20 }); const hot = keptCount(state.table, 'ore', { temp: 300 });
        if (pick === 2) {
          if (cold == null || room == null) return { ok: false, notYet: true, msg: 'Count the ore at both −40 °C and 20 °C first.' };
          return { ok: true };
        }
        if (pick === 1) return { ok: false, msg: cold != null && room != null ? `At −40 °C the ore counted ${commas(cold)} and at 20 °C it counted ${commas(room)}, within normal count-to-count variation.` : 'Count the ore at both −40 °C and 20 °C first.' };
        return { ok: false, msg: hot != null && room != null ? `At 300 °C the ore counted ${commas(hot)} and at 20 °C it counted ${commas(room)}, within normal variation.` : 'Count the ore at both 300 °C and 20 °C first.' };
      },
      get reward() {
        const g = guess();
        return {
          log: 'The ore counted the same at −40, 20 and 300 °C.',
          title: 'The Nucleus Does Not Feel It',
          model: { type: 'cinderhalo-scene', scene: 'cold-hot' },
          body: `It stays the same.${g ? ` You predicted ${g}.` : ''} Cold slowed the atoms down, but the nuclei kept decaying at the same rate because temperature does not reach inside the nucleus.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const R = ncountFixture('rig', { x: 80, y: 34 }, { w: 68, h: 62 });
    return {
      id: 's6-twice',
      title: 'Twice the Ore',
      briefing: { speaker: SPEAKER, body: 'Count rate is the number of counts per minute. Test how the count rate changes as you add more ore.' },
      prompt: 'How many counts would 5 g of this ore make in one minute?',
      widget,
      entry: { id: 'count', label: 'Counts per minute (5 g)', unit: '' },
      table: nukeTable({
        layout: 'as-drawn',
        pieces: [
          nsrc('g1', 'oreU', { x: 13, y: 14 }, { text: '1 g ore', grams: 1 }),
          nsrc('g2', 'oreU', { x: 13, y: 34 }, { text: '2 g ore', grams: 2 }),
          nsrc('g3', 'oreU', { x: 13, y: 54 }, { text: '3 g ore', grams: 3 })
        ],
        fixtures: [R.fixture],
        zones: { slots: [R.slot] }
      }, { w: 116, h: 68 }),
      hints: [
        'Look at how the count rate changes from 1 g to 2 g to 3 g of ore.',
        'Compare the 2 g and 3 g count rates with the 1 g count rate.',
        'Each gram holds the same number of uranium nuclei, so scale the per-gram rate up to 5 g.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'count');
        if (v == null) return { ok: false, notYet: true, msg: 'Type the count in the box.' };
        const one = keptCount(state.table, 'g1'); const two = keptCount(state.table, 'g2');
        if (one != null) lastS6 = { one };
        if (v >= 8990 && v <= 9460) {
          if (one == null && two == null) return { ok: false, notYet: true, msg: 'Count at least one ore sample on the counter first.' };
          return { ok: true };
        }
        if (Math.abs(v - 1860) < 60) return { ok: false, msg: `That is about what 1 g counted${one != null ? ` (${commas(one)})` : ''}.` };
        if (Math.abs(v - 3700) < 80) return { ok: false, msg: `That is about what 2 g counted${two != null ? ` (${commas(two)})` : ''}.` };
        if (Math.abs(v - 7440) < 200) return { ok: false, msg: 'That is about what 4 g would count.' };
        if (v > 15000) return { ok: false, msg: `That is closer to ten times what 1 g counted${one != null ? ` (${commas(one)})` : ''}.` };
        return { ok: false, msg: one != null && two != null ? `Your counter read ${commas(one)} for 1 g and ${commas(two)} for 2 g. Scale up to 5 g.` : 'Count the 1 g, 2 g, and 3 g samples first.' };
      },
      get reward() {
        const est = Math.round((lastS6.one * 5) / 10) * 10;
        return {
          log: `Five grams: about ${commas(est)} counts a minute.`,
          title: 'Count Rate',
      math: {
        find: 'the counts per minute from 5 g of ore',
        steps: [
          { tex: `\\text{1 g} \\rightarrow ${lastS6.one}\\text{ counts per minute}`, say: 'Start with what your counter read for one gram.' },
          { tex: '\\text{5 g} = \\hl{5} \\times \\text{1 g}', say: 'Five grams hold five times as many radioactive nuclei, so five times as many decay each minute.' },
          { tex: `\\text{count rate} = \\hl{5} \\times ${lastS6.one} \\approx \\hl{${est}}\\text{ counts per minute}`, say: 'Multiply, then round, because every count varies a little.' }
        ]
      },
      body: `About ${commas(est)} counts per minute: five times as many nuclei means five times as many decays. Count rate scales directly with the number of radioactive nuclei.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-warmth',
    title: 'Where the Warmth Comes From',
    prompt: 'Why does a sealed container of uranium ore stay warmer than the deck around it?',
    widget,
    table: nukeTable({
      pieces: [],
      fixtures: [
        ndrumFixture('drums', { x: 59, y: 21 }, { drums: [{ name: 'Uranium ore', temp: 34, o2: '21 %', hot: true }, { name: 'Iron ore', temp: 9, o2: '21 %', hot: false }], w: 112, h: 38, title: 'Sealed 12 days ago' }),
        nchoiceFixture('ans', 'It stays warm because', { x: 59, y: 56 }, { options: ['The ore is slowly burning in the trapped air', 'It kept its heat from the deep mine below', 'Radiation stopping in the wall heats its atoms'], w: 112 })
      ]
    }, { w: 118, h: 72 }),
    hints: [
      'Look inside the steel wall of both the uranium container and the iron container.',
      'Compare what hits the steel atoms in each container and how fast those atoms vibrate.',
      'Faster-moving atoms mean a higher temperature, so ask what makes the uranium container\'s atoms move faster.'
    ],
    check(state) {
      const look = Math.round(state.table.fixtures.drums.dials.look.value);
      const pick = chosenIndex(state.table, 'ans');
      if (!pick) return { ok: false, notYet: true, msg: 'Tap each container to look inside, then choose an answer.' };
      if (!look) return { ok: false, notYet: true, msg: 'Tap both containers to look inside their walls first.' };
      if (pick === 3) return { ok: true };
      if (pick === 1) return { ok: false, msg: 'Burning uses up oxygen, but the uranium container still has 21% oxygen, the same as the air sealed inside it.' };
      return { ok: false, msg: 'The iron ore container was sealed the same day and has already cooled to 9 °C.' };
    },
    reward: {
      log: 'Radiation stopped in the container warms it.',
      title: 'Warm From Within',
      model: { type: 'cinderhalo-scene', scene: 'heat-wall' },
      body: 'Radiation stops inside the steel wall and transfers its energy to the container\'s atoms, heating them up. The container stays warm as long as its nuclei keep decaying.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const R = ncountFixture('rig', RIG_AT, { w: 68, h: 64 });
    return {
      id: 's8-drums',
      title: 'The Sealed Containers',
      prompt: 'Which of these three freshly sealed containers near warm pipes holds radioactive ore?',
      widget,
      table: nukeTable({
        layout: 'as-drawn',
        pieces: [
          nsrc('drum-a', 'oreFe', { x: 14, y: 12 }, { text: 'Sample A', temp: 62 }),
          nsrc('drum-b', 'oreU', { x: 14, y: 27 }, { text: 'Sample B', temp: 9 }),
          nsrc('drum-c', 'oreFe', { x: 14, y: 42 }, { text: 'Sample C', temp: 30 })
        ],
        fixtures: [R.fixture],
        zones: { slots: [R.slot, { id: 'ore', label: 'Answer: radioactive', at: { x: 25, y: 57 }, size: { w: 40, h: 11 } }] }
      }, { w: 118, h: 70 }),
      hints: [
        'Look at each container\'s count rate rather than its temperature.',
        'Compare each container\'s count with the empty-slot background count.',
        'Warm pipes can heat any container, so only the counter tells you which one is radioactive.'
      ],
      check(state) {
        const card = inSlot(state, 'ore');
        if (!card) return { ok: false, notYet: true, msg: 'Drag a sample card into the answer slot.' };
        const c = keptCount(state.table, card.id);
        if (c == null) return { ok: false, notYet: true, msg: `${card.label} has not been counted yet.` };
        if (card.id === 'drum-b') return { ok: true };
        return { ok: false, msg: `${card.label} counted ${commas(c)}, about the same as background.` };
      },
      reward: {
        log: 'Sample B, the cold one, holds the uranium ore.',
        title: 'Count, Not Warmth',
        model: { type: 'cinderhalo-scene', scene: 'warm-cold' },
        body: 'Sample B: pipes can warm any container, and a freshly sealed radioactive sample has not warmed up yet. Only a count above background proves radioactive ore.'
      }
    };
  })()
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [{ heading: 'What You Found', body: 'A radioactive nucleus decays on its own and gives off radiation. Temperature does not change how fast it decays, and radiation warms whatever stops it.' }]
};

/* ---- scripts of the player's own actions ---- */
const put = (piece, to) => ({ place: { piece, to } });
const run = id => ({ run: id });
const choose = n => ({ setDial: { fixture: 'ans', dial: 'value', value: n } });
const temp = i => ({ setDial: { fixture: 'rig', dial: 'temp', value: i } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const S = 'slot:rig.sample';

export const SOLUTIONS = [
  [run('rig'), put('ore-a', S), run('rig'), put('ore-b', S), run('rig'), put('ore-a', 'slot:gives')],
  [run('rig'), { setDial: { fixture: 'rig', dial: 'housed', value: 1 } }, run('rig'), choose(2)],
  [run('nuc'), choose(2)],
  [put('g-falls', 'slot:guess')],
  [put('ore', S), temp(0), run('rig'), temp(1), run('rig'), temp(2), run('rig'), choose(2)],
  [put('g1', S), run('rig'), put('g2', S), run('rig'), put('g3', S), run('rig'), typed('count', 9200)],
  [{ setDial: { fixture: 'drums', dial: 'look', value: 1 } }, { setDial: { fixture: 'drums', dial: 'look', value: 2 } }, choose(3)],
  [put('drum-a', S), run('rig'), put('drum-b', S), run('rig'), put('drum-b', 'slot:ore')]
];

export const MISSES = [
  [run('rig'), put('ore-b', S), run('rig'), put('ore-b', 'slot:gives')],
  [run('rig'), { setDial: { fixture: 'rig', dial: 'housed', value: 1 } }, run('rig'), choose(1)],
  [run('nuc'), choose(1)],
  [],
  [put('ore', S), temp(0), run('rig'), temp(1), run('rig'), choose(1)],
  [put('g1', S), run('rig'), typed('count', 1860)],
  [{ setDial: { fixture: 'drums', dial: 'look', value: 1 } }, choose(1)],
  [put('drum-a', S), run('rig'), put('drum-a', 'slot:ore')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export { keptCounts };
