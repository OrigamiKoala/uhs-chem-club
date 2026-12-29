/**
 * q6-real.js — Bellows, bench six: REAL GASES.
 *
 *   1  PREDICT: helium compressed to a hundredth of its volume, against the gas law
 *   2  TEST: compress all the way, compare measured pressure with ideal law  -> Ideal gas, real gas, particle volume
 *   3  warm carbon dioxide from 250 K and explain why cold CO₂ reads low      -> Cold gas and attractions
 *   4  rank cold gases by how far each strays from the ideal gas law         -> Comparing cold gases
 *   5  find the volume and temperature where ammonia acts closest to ideal   -> Ideal conditions (low P, high T)
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { gasTable, rig, tank, chip, stmt, cylRead, rigAt, GASES } from '../../table/kits/gas.js';
import { widget, put, dial, cardIn, choiceColumn, predictStage, youPredicted } from './_shared.js';

export const meta = { stageCount: 5 };

export const VOCABULARY = [
  { term: /\bideal gas(?:es)?\b/i, introducedAt: 2 },
  { term: /\breal gas(?:es)?\b/i, introducedAt: 2 }
];

/** The gas laws, pressure and the speed screen are plain words here. */
export const BUILDS_ON = ['unit04/q3-ideal', 'unit04/q5-speed'];

export const QUEST_KEY = 'unit04/q6-real';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const RIG = 'rig';

/** The piston's settings for stage 2 (liters): a thousand-fold compression in six steps. */
export const SQUEEZE = [24.6, 2.5, 0.5, 0.2, 0.1, 0.06];
/** Stage 3: carbon dioxide in a small volume, and the heater's settings (kelvin): crosses the gas law between settings 3 and 5. */
export const HOLD_V = 0.5;
export const HOT = [250, 400, 600, 900, 1500];
/** The cold settings of stage 4 (kelvin). */
export const COLD = [200, 220, 240];
/** Stage 5: ammonia volume (L) and temperature (K) settings; 20 L at 800 K is closest to ideal. */
export const IDEAL_VOLS = [1, 4, 20];
export const IDEAL_TEMPS = [300, 500, 800];

/** A real-gas cylinder: its pressure is the van der Waals one, held to the plain gas law beside it. */
const cyl = (id, label, gas, extra = {}) => ({ id, label, gas, n: 1, T: 300, V: 1, hold: 'dial', vdw: true, ...extra });

export const GUESSES = [['less', 'Less than the gas law says'], ['exact', 'Exactly what the gas law says'], ['more', 'More than the gas law says']];
export const COLD_CARDS = [
  ['attractions', 'Attractions between particles weaken their wall hits'],
  ['volume', 'Particle volume leaves less empty space and lowers pressure'],
  ['temp_limit', 'The ideal gas law stops working below 273 K']
];

/** The side of the gas law a cylinder reads on, as the card that says so: within two percent is "on" the law. */
export function sideOf(q) {
  const ratio = q.ideal > 0 ? q.P / q.ideal : 1;
  return ratio > 1.02 ? 'more' : ratio < 0.98 ? 'less' : 'exact';
}

/* ------------------------------------------------------------------
   THE FIVE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    ...predictStage({
      key: QUEST_KEY,
      title: 'Compression Prediction',
      prompt: 'Predict: When helium is compressed to a hundredth of its volume, how does real pressure compare with the $100\\times$ gas-law jump?',
      items: GUESSES,
      props: [tank('prop-he', 'He', { x: 0, y: 0 }, { gas: 'He', n: 1, V: 24.6, T: 300, noGauge: true, fixed: true })],
      hints: [
        'Think about whether real gas particles still take up space when compressed into a tiny volume.',
        'Picture gas particles packed tightly where their own size starts to matter.',
        'Think about whether less empty space makes particles hit the walls more often or less often.'
      ],
      reward: {
        log: 'Prediction recorded.',
        title: 'Prediction Recorded',
        body: 'Your guess is locked in. Next, you will compress a cylinder of helium to see if it follows the gas law.'
      }
    }),
    briefing: {
      speaker: 'Vess',
      body: 'So far we treated gas particles as points with zero volume and no attractions: an ideal gas. Now predict what happens when helium is compressed hard.',
      parts: [
        { title: 'Vess', body: 'Benches 1 to 5 treated gas particles as tiny points that take up zero volume and never attract each other. That simplified picture is called an ideal gas, and it gives $PV = nRT$.' },
        { title: 'Vess', body: 'At ordinary pressures, gas is almost all empty space, so the law works well. Now predict what happens when helium is compressed into a hundredth of its volume.' }
      ]
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const r = rig(RIG, { x: 39, y: 31 }, {
      cyls: [cyl('a', 'Cylinder 13', 'He')], volumes: SQUEEZE, volumeStart: 1, vmax: 24.6, w: 74, h: 52, trueSize: true, closeUp: 0.06,
      show: { temperature: false, amount: false, ideal: true }
    });
    const ch = choiceColumn(GUESSES, { x: 96, slotId: 'show', slotLabel: 'Measured vs gas law' });
    return {
      title: 'High-Pressure Compression',
      choice: { slot: 'show', options: ['less', 'exact', 'more'] },
      briefing: {
        speaker: 'Vess',
        body: 'Test your prediction on $1\\text{ mol}$ of helium at $300\\text{ K}$ with particles drawn to scale. Compress the piston to $0.06\\text{ L}$ and compare the two pressure readings.',
        parts: [
          { title: 'Vess', body: 'Test your prediction on $1\\text{ mol}$ of helium at $300\\text{ K}$. The square close-up on the right shows a slice of the gas with particles drawn to scale.' },
          { title: 'Vess', body: 'Compress the piston all the way to $0.06\\text{ L}$ and compare the measured PRESSURE with the IDEAL LAW value beside it.' }
        ]
      },
      get prompt() {
        return youPredicted(QUEST_KEY, GUESSES, 'At $0.06\\text{ L}$, how does helium\'s measured pressure compare with the ideal gas law?', 'At $0.06\\text{ L}$, how does helium\'s measured pressure compare with the ideal gas law?');
      },
      widget,
      table: gasTable({
        pieces: ch.pieces,
        fixtures: [r],
        zones: { slots: [ch.slot] }
      }, { w: 116, h: 64 }),
      hints: [
        'Turn the Piston dial all the way to 0.06 L.',
        'Compare the cylinder\'s PRESSURE reading with the IDEAL LAW value at 0.06 L.',
        'See whether the measured pressure is lower than, equal to, or higher than the ideal gas law.'
      ],
      check(state) {
        const t = state.table;
        const card = cardIn(t, 'show');
        if (Math.round(t.fixtures[RIG].dials.volume.value) !== SQUEEZE.length) return { ok: false, notYet: true, msg: 'Compress the cylinder to its minimum volume (0.06 L) first.' };
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        const q = cylRead(t, RIG, 0);
        if (card.id === sideOf(q)) return { ok: true };
        return { ok: false, msg: 'Compare the measured PRESSURE with the IDEAL LAW reading at 0.06 L.' };
      },
      get reward() {
        return {
          log: 'At high pressure, the reading is above the gas law.',
          title: 'Ideal Gas and Real Gas',
          body: 'At $0.06\\text{ L}$, real gas pressure reads above the ideal gas law. Real helium particles take up space, leaving less empty volume to move in, so wall collisions increase.'
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const r = rig(RIG, { x: 39, y: 31 }, {
      cyls: [cyl('a', 'Cylinder A', 'CO2', { V: HOLD_V, hold: 'V' })], temps: HOT, tempList: 'K', tempStart: 1, vmax: 0.55, w: 74, h: 50, trueSize: true, attractions: true,
      title: `Cylinder A  ${GASES.CO2.sym}, ${HOLD_V} L`, show: { temperature: false, amount: false, volume: false, ideal: true }
    });
    const ch = choiceColumn(COLD_CARDS, { x: 96, slotId: 'answer', slotLabel: 'Why cold CO₂ reads low' });
    return {
      title: 'Temperature and Pressure',
      choice: { slot: 'answer', options: ['attractions', 'volume', 'temp_limit'] },
      briefing: {
        speaker: 'Vess',
        body: 'Stage 2 showed how real pressure behaves at tiny volumes. Now inspect $1\\text{ mol}$ of carbon dioxide ($\\ce{CO2}$) in $0.5\\text{ L}$ starting at a cold $250\\text{ K}$ and warm it with the Heater dial.',
        parts: [
          { title: 'Vess', body: 'Stage 2 showed how particle size affects pressure at tiny volumes. Now inspect $1\\text{ mol}$ of carbon dioxide ($\\ce{CO2}$) in $0.5\\text{ L}$ starting at a cold $250\\text{ K}$.' },
          { title: 'Vess', body: 'Dashed lines show attractions between nearby particles. Warm the cylinder with the Heater dial and compare the measured PRESSURE against IDEAL LAW.' }
        ]
      },
      prompt: 'Why does $\\ce{CO2}$ at $250\\text{ K}$ read lower pressure than the ideal gas law predicts?',
      widget,
      table: gasTable({
        pieces: ch.pieces,
        fixtures: [r],
        zones: { slots: [ch.slot] }
      }, { w: 116, h: 64 }),
      hints: [
        'Compare the measured pressure and ideal gas law at 250 K, then warm the gas with the Heater dial.',
        'Watch the dashed lines between slow particles at 250 K versus fast particles at higher temperatures.',
        'Think about how attractions toward neighboring particles affect how hard a particle hits the wall.'
      ],
      check(state) {
        const t = state.table;
        const seen = t.fixtures[RIG].props.seen?.temp || [1];
        if (seen.length < 2) return { ok: false, notYet: true, msg: 'Turn the Heater dial to compare 250 K with a warmer setting.' };
        const card = cardIn(t, 'answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id === 'attractions') return { ok: true };
        return { ok: false, msg: 'Compare the measured PRESSURE with the IDEAL LAW value at 250 K and at 1500 K, and watch the dashed lines.' };
      },
      reward: {
        log: 'Cold, pressure reads below the law; hot and cramped, above.',
        title: 'Attractions Lower Pressure',
        body: 'At $250\\text{ K}$, slow $\\ce{CO2}$ particles are held back by attractions to their neighbors, lowering pressure below the ideal gas law. At $900\\text{ K}$ size and attractions nearly cancel.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const r = rig(RIG, { x: 31, y: 34 }, {
      cyls: [cyl('a', 'Cylinder A', 'N2', { V: 2, hold: 'V' }), cyl('b', 'Cylinder B', 'NH3', { V: 2, hold: 'V' }), cyl('c', 'Cylinder C', 'He', { V: 2, hold: 'V' })],
      temps: COLD, tempList: 'K', tempStart: 1, vmax: 2, compact: true, w: 58, h: 64, rowH: 14.5, trueSize: true, attractions: true,
      show: { gauge: false, volume: false, temperature: false, amount: false, off: true }
    });
    const labels = { a: 'CYLINDER A (N₂)', b: 'CYLINDER B (NH₃)', c: 'CYLINDER C (He)' };
    return {
      title: 'Comparing Cold Gases',
      briefing: {
        speaker: 'Vess',
        body: 'Different molecules attract their neighbors with different strengths. Compare the three cold cylinders, and check Cold Draw-off to see when each turns liquid.',
        parts: [
          { title: 'Vess', body: 'Not every real gas strays by the same amount when cold, because different molecules attract their neighbors with different strengths.' },
          { title: 'Vess', body: 'Compare the three cold cylinders: nitrogen ($\\ce{N2}$), ammonia ($\\ce{NH3}$), and helium ($\\ce{He}$). Press "Cold Draw-off" if you want to see the temperature where each gas turns liquid (condenses): a warmer condensing temperature means stronger attractions.' }
        ]
      },
      prompt: 'Order the three cold gases from closest to the ideal gas law (left) to furthest (right).',
      widget,
      table: gasTable({
        pieces: [
          ...['a', 'b', 'c'].map(id => chip(id, labels[id], { x: 0, y: 0 })),
          { ...stmt('draw', 'Liquid at (°C): NH₃ −33 N₂ −196 He −269', { x: 90, y: 40 }), hidden: true, fetchFrom: 'drawoff' }
        ],
        fixtures: [r],
        zones: { rail: { id: 'rail', at: { x: 90, y: 18 }, size: { w: 54, h: 16 }, first: 'Smallest difference', last: 'Largest difference', items: ['a', 'b', 'c'], start: ['a', 'b', 'c'] } },
        fetch: [{ id: 'drawoff', label: 'Cold Draw-off', at: { x: 90, y: 58 } }]
      }, { w: 120, h: 68 }),
      hints: [
        'Read the DIFFERENCE percentage on each cold cylinder.',
        'You can also fetch the Cold Draw-off record to see the temperatures where each gas condenses into a liquid.',
        'A larger percentage difference means the gas strays further from the ideal gas law.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Put all three cylinders on the strip.' };
        const dev = id => { const q = cylRead(t, RIG, id); return Math.abs(q.P - q.ideal) / q.ideal; };
        const want = ['a', 'b', 'c'].sort((x, y) => dev(x) - dev(y));
        if (order.join() === want.join()) return { ok: true };
        for (let i = 0; i < order.length - 1; i++) {
          if (dev(order[i]) > dev(order[i + 1])) {
            return { ok: false, msg: `${t.pieces[order[i]].label} differs more than ${t.pieces[order[i + 1]].label}: swap them.` };
          }
        }
        return { ok: false, msg: 'Two adjacent cylinders on the strip are in the wrong order.' };
      },
      reward: {
        log: 'Stronger attractions cause greater difference.',
        title: 'Particle Attractions',
        body: 'Helium strays least, nitrogen more, and ammonia most. Stronger attractions between particles lower cold gas pressure further below the ideal gas law.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const r = rig(RIG, { x: 46, y: 29 }, {
      cyls: [cyl('a', 'Cylinder', 'NH3', { V: IDEAL_VOLS[0], T: IDEAL_TEMPS[0], hold: 'dial', vdw: true })],
      volumes: IDEAL_VOLS, volumeStart: 1, temps: IDEAL_TEMPS, tempList: 'K', tempStart: 1,
      vmax: 20, w: 84, h: 52, trueSize: true, attractions: true,
      show: { gauge: true, ideal: true, off: true, volume: true, temperature: false, amount: false, kelvin: true }
    });
    return {
      title: 'When Gases Act Ideal',
      briefing: {
        speaker: 'Vess',
        body: 'Test both dials on ammonia to find where particle volume and attractions both fade away, making the real gas match the ideal gas law best.',
        parts: [
          { title: 'Vess', body: 'You saw the two causes that make a real gas stray from $PV = nRT$: particle volume at tiny volumes and attractions between slow particles when cold.' },
          { title: 'Vess', body: 'Test both dials on this ammonia cylinder to find the conditions where both effects fade away and the real gas matches the ideal gas law best.' }
        ]
      },
      prompt: 'Set the Piston and Heater dials where ammonia behaves closest to an ideal gas.',
      widget,
      table: gasTable({ fixtures: [r] }, { w: 92, h: 60 }),
      hints: [
        'Try larger volumes on the Piston dial and higher temperatures on the Heater dial while watching DIFFERENCE.',
        'Compare how the dashed attraction lines and the percentage difference change as volume and temperature rise.',
        'Particles ignore each other best when they are far apart and moving fast.'
      ],
      check(state) {
        const t = state.table;
        const v = Math.round(t.fixtures[RIG].dials.volume.value);
        const k = Math.round(t.fixtures[RIG].dials.temp.value);
        if (v === 1 && k === 1) return { ok: false, notYet: true, msg: 'Adjust the Piston and Heater dials first to compare the DIFFERENCE reading.' };
        if (v === IDEAL_VOLS.length && k === IDEAL_TEMPS.length) return { ok: true };
        return { ok: false, msg: 'At these settings the difference from the ideal gas law is still larger than at wider volume and higher temperature.' };
      },
      reward: {
        log: 'Low pressure and high temperature act most ideal.',
        title: 'Ideal Conditions',
        body: 'At large volume (low pressure) and high temperature, particles stay far apart and move too fast for attractions to matter. That is when real gases act most ideal.',
        last: true
      }
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: 'Vess',
  sections: [
    {
      heading: 'Summary',
      body: 'Real gases stray from the ideal gas law at high pressure (because particle volume takes up space) and at low temperature (because attractions lower pressure). They behave most ideally at low pressure and high temperature.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [put('exact', 'slot:predict')],
  [dial(RIG, 'volume', 6), put('more', 'slot:show')],
  [dial(RIG, 'temp', 4), put('attractions', 'slot:answer')],
  [{ fetch: 'drawoff' }, dial(RIG, 'temp', 1), dial(RIG, 'temp', 3), put('c', 'rail:0'), put('a', 'rail:1'), put('b', 'rail:2')],
  [dial(RIG, 'volume', 3), dial(RIG, 'temp', 3)]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial(RIG, 'volume', 6), put('exact', 'slot:show')],
  [dial(RIG, 'temp', 2), put('volume', 'slot:answer')],
  [put('b', 'rail:0'), put('a', 'rail:1'), put('c', 'rail:2')],
  [dial(RIG, 'volume', 1), dial(RIG, 'temp', 3)]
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
export { rigAt, cylRead, GASES };
