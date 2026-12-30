/**
 * Unit 6 · Bench 5 — The Crossing (q5-crossing)
 *
 * A harbour boiler house on the matter kit (`table/kits/matter.js`, instruments in `matter-curve.js`): a cup on a heater and a recorder whose
 * pen plots temperature against heat added. Seven stages (CED 6.5) and ONE click: the belief that heat added always raises the temperature.
 * Stage 1 draws the line and it stands still; stage 2 predicts where the heat went; stage 3 tests it with a window on twelve molecules;
 * stages 4 and 5 are the sums; stage 6 applies them to a burn; stage 7 is a phase diagram.
 *
 *   1  warm ice, set a marker where the level stretch of the line ends         -> heating curve
 *   2  PREDICT: where does the heat go while the thermometer stands still?
 *   3  TEST: warm the ice with a window on twelve molecules                    -> heat spent against the attraction between molecules
 *   4  type the heat to melt 36.0 g of ice (past the cup's 18.0 g)             -> heat of fusion
 *   5  type the heat from water at 0 °C to steam at 100 °C                     -> heat of vaporization, worked case
 *   6  water 100 °C and steam 100 °C in the cooler; why steam burns worse      -> condensation gives out heat
 *   7  warm ice at six pressures, find one with no liquid                      -> phase diagram, triple point, critical point
 *
 * THE WRONG MODEL IS ON THE TABLE. The recorder's pen is honest about every stretch, so a student who believes heat always warms
 * sees the line stand still twice. The stage 2 cards offer the beliefs students hold; the window of stage 3 contradicts them.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, note, stmt, plaqueFixture, markerFixture, markerRead, fixed, mleadFixture } from '../../table/kits/matter.js';
import {
  heatCurveFixture, coolerFixture, phaseMapFixture, sampleCard, heatRead, coolRead, mapRead, sweptWithoutLiquid, pressureText
} from '../../table/kits/matter-curve.js';
import { PHASE_WATER } from '../../engine/matterdata.js';
import { startOf, planThermal, heatBetween, heatOf, flatsOf, WATER_TRIPLE } from '../../engine/matterdata-curve.js';

export const meta = { stageCount: 8 };


export const VOCABULARY = [
  { term: /\bheating curve\b/i, introducedAt: 1 },
  { term: /\bheat of fusion\b/i, introducedAt: 4 },
  { term: /\bspecific heat capacity\b/i, introducedAt: 5 },
  { term: /\bheat of vaporization\b/i, introducedAt: 6 },
  { term: /\bphase diagram\b/i, introducedAt: 8 },
  { term: /\btriple point\b/i, introducedAt: 8 },
  { term: /\bcritical point\b/i, introducedAt: 8 }
];

/** q = m c ΔT is Ember Reach's calorimetry, ΔH per mole its enthalpy bench, and the attraction between molecules is bench 2 of this world. */
export const BUILDS_ON = ['unit05/q2-calorimetry', 'unit05/q3-enthalpy', 'unit06/q2-grip'];

const SPEAKER = 'Vess';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit06/q5-crossing';
const GUESS_LABEL = { lost: 'that it leaks into the air', apart: 'that it separates the molecules', other: 'that it warms the container and the air' };

/* ---- the figures every stage grades against, from the planners ---- */
const M = PHASE_WATER.M;
const ICE_20 = startOf(-20, 'solid');
/** Stage 1: 18.015 g of ice at −20 °C. The line stands level from the heat that warms the ice to 0 °C to that plus the heat of fusion. */
const FLAT_START = heatBetween(M, ICE_20, startOf(0, 'solid')) / 1000;
const FLAT_END = (heatBetween(M, ICE_20, startOf(0, 'solid')) + flatsOf(M).fus) / 1000;
/** Stage 4: 36.0 g at 0 °C is 36.0 / 18.015 mol of 6.01 kJ. */
const MELT_36 = flatsOf(36.0).fus / 1000;
/** Stage 5: 50.0 g of liquid water warmed from 20 °C to 80 °C (12.55 kJ). */
const WARM_50 = heatBetween(50.0, startOf(20, 'liquid'), startOf(80, 'liquid')) / 1000;
/** Stage 6: 18.0 g from water at 0 °C to steam at 100 °C. */
const WATER_0 = startOf(0, 'liquid');
const STEAM_100 = startOf(100, 'gas');
const UP = heatBetween(18.0, WATER_0, STEAM_100) / 1000;
/** Stage 6: 1.00 g of water at 100 °C and steam at 100 °C, cooled to 37 °C. */
const HAND = [
  { id: 'w100', label: 'Water 100 °C', T: 100, phase: 'liquid' },
  { id: 's100', label: 'Steam 100 °C', T: 100, phase: 'gas' }
];
const gaveOf = s => -heatBetween(1, startOf(s.T, s.phase), startOf(37, 'liquid')) / 1000;

/** What `kJ` of heat leaves 18.0 g that starts as `start`, in words the bench could show. */
function leftAs(grams, start, kJ) {
  const p = planThermal(grams, start, kJ * 1000);
  const T = Math.round(p.T);
  if (p.phase === 'melting') return `melting at 0 °C with ${Math.round((1 - p.melted) * 100)}% of it still ice`;
  if (p.phase === 'boiling') return `boiling at 100 °C with ${Math.round(p.boiled * 100)}% of it turned to steam`;
  return p.phase === 'solid' ? `as ice at ${fixed(p.T, 0).replace('-', '−')} °C` : p.phase === 'liquid' ? `as water at ${T} °C` : `as steam at ${T} °C`;
}

/** The text of the answer field as a number, a true minus accepted. */
function typed(table, id) {
  const t = String(table.entries?.[id] ?? '').trim().replace('−', '-');
  return t === '' ? NaN : entryNumber({ entries: { [id]: t } }, id);
}

/* ---- a stage's recorder ---- */
const REC = (o = {}) => heatCurveFixture('rec', { x: 51, y: 29 }, o);

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const rec = REC({
      title: 'Ice · 18.0 g', T0: -20, phase0: 'solid', pulses: [1, 3, 8], pulseStart: 1, window: false, cursor: 'mk',
      plot: { xMin: 0, xMax: 10, yMin: -30, yMax: 40, xStep: 2, yStep: 10 }
    });
    return {
      id: 's1-curve',
      title: 'Ice on the Heater',
      briefing: {
        speaker: SPEAKER,
        body: 'A heating curve plots temperature ($^\\circ\\text{C}$) against total heat added (kJ). Press "Heat" repeatedly to trace the line, then set the Answer dial to where the flat stretch ends.',
        parts: [
          {
            title: 'Heating a Solid',
            body: 'We have seen solids, liquids, and gases up close. Now we measure how a sample\'s temperature changes as heat energy is steadily added on a heating curve.'
          },
          {
            title: 'Reading the Heating Curve',
            body: 'The bottom axis tracks total heat added in kilojoules (kJ), and the vertical axis tracks temperature ($^\\circ\\text{C}$). Press "Heat" until the flat stretch ends and the line climbs again.'
          }
        ]
      },
      prompt: 'At what total heat added (kJ) does this ice finish melting at 0 °C?',
      widget,
      table: matterTable({
        bounds: { w: 112, h: 72 },
        layout: 'as-drawn',
        recorder: { at: { x: 109.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        fixtures: [
          heatCurveFixture('rec', { x: 56, y: 28 }, {
            title: 'Ice · 18.0 g', T0: -20, phase0: 'solid', pulses: [1, 3, 8], pulseStart: 1, window: false, cursor: 'mk',
            plot: { xMin: 0, xMax: 10, yMin: -30, yMax: 40, xStep: 2, yStep: 10 }
          }),
          markerFixture('mk', 'Answer (kJ)', { x: 56, y: 63 }, { min: 0, max: 10, step: 0.5, start: 0, unit: 'kJ', w: 84 })
        ]
      }),
      hints: [
        'Press "Heat" to trace the curve, then set the Answer dial to where the flat line ends.',
        'Watch the thermometer and the curve as more heat is added.',
        'Read the heat on the bottom axis where the flat line ends and the temperature starts rising again.'
      ],
      check(state) {
        const t = state.table;
        const r = heatRead(t, 'rec');
        if (!r.presses) return { ok: false, notYet: true, msg: 'Press "Heat" to start tracing the curve.' };
        const have = r.q / 1000;
        if (have < FLAT_END) return { ok: false, msg: `You have added ${fixed(have, 1)} kJ so far. Keep pressing "Heat" until the curve flattens out and starts climbing again.` };
        const v = markerRead(t, 'mk');
        if (Math.abs(v - FLAT_END) <= 0.6) return { ok: true };
        const where = v < FLAT_START ? 'is still warming the solid ice' : v < FLAT_END ? 'is still on the flat stretch' : 'is already climbing again as liquid water';
        return { ok: false, msg: `At ${v} kJ, the curve ${where}. Set the dial to where the flat stretch ends.` };
      },
      reward: {
        log: 'Ice stayed at 0 °C while about 6 kJ melted it.',
        title: 'The Heating Curve',
        body: 'The curve stays flat at 0 °C even while heat keeps going in, until all the ice has melted. Next, investigate where that heat went.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Where Did It Go?',
    choice: { slot: 'guess', options: ['lost', 'apart', 'other'] },
    // A PREDICT STAGE: the recorder is not on the table. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'In Stage 1, you added about $6\\text{ kJ}$ to ice while the thermometer stayed flat at $0\\,^\\circ\\text{C}$. Predict where that heat went.'
    },
    prompt: 'Predict: Where did the added heat go while the ice stayed at 0 °C?',
    widget,
    table: matterTable({
      bounds: { w: 112, h: 74 },
      recorder: { at: { x: 109.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
      pieces: [
        note('lost', 'It leaks out of the container into the air', { x: 28, y: 9 }),
        note('apart', 'It frees the molecules from each other', { x: 84, y: 9 }),
        note('other', 'It warms the container walls instead of the ice', { x: 28, y: 62 })
      ],
      fixtures: [mleadFixture('lead', { x: 56, y: 36 }, { scene: 'ice-melt', w: 64, h: 34, title: 'Watch first' })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 84, y: 61 }, size: { w: 40, h: 14 } }] }
    }),
    hints: [
      'Pick the prediction you think is most likely.',
      'Think about what the thermometer showed and what else the heat could be doing to the ice.',
      'Pick the explanation you expect to see when you look inside the ice next.'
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
      body: 'Next, heat the ice again with a particle view to see what happens while the temperature stays flat.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const rec = REC({
      title: 'Ice · 18.0 g', T0: -20, phase0: 'solid', pulses: [2, 8, 20], pulseStart: 2, window: true,
      plot: { xMin: 0, xMax: 70, yMin: -40, yMax: 120, xStep: 10, yStep: 20 }
    });
    const choices = [
      stmt('apart', 'It overcomes attractions between molecules so they separate', { x: 122, y: 10 }),
      stmt('bonds', 'It breaks the shared-electron (covalent) bonds inside each water molecule', { x: 122, y: 26 }),
      stmt('leaks', 'It leaks out of the container before reaching the molecules', { x: 122, y: 42 })
    ];
    return {
      id: 's3-window',
      title: 'Twelve Molecules',
      choice: { slot: 'why', options: ['apart', 'bonds', 'leaks'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Use the "Heat per press" dial and press "Heat" until all 12 molecules fly free as gas. Watch what changes during each flat stretch, then choose where the heat went.'
      },
      prompt: 'Where does the heat go while the temperature stays flat as the 12 molecules are heated?',
      widget,
      table: matterTable({
        bounds: { w: 146, h: 72 },
        recorder: { at: { x: 143.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: choices,
        fixtures: [rec],
        zones: { slots: [{ id: 'why', label: 'During flat stretches', at: { x: 122, y: 58 }, size: { w: 40, h: 14 } }] }
      }),
      hints: [
        'Use the "Heat per press" dial and "Heat" button until all 12 molecules are gas, then pick an explanation.',
        'Compare the particle view with the thermometer while the curve is flat and while it climbs.',
        'Look at what the molecules do during each flat stretch that they do not do while the temperature climbs.'
      ],
      check(state) {
        const t = state.table;
        const r = heatRead(t, 'rec');
        const card = choices.find(c => t.pieces[c.id].zone === 'slot:why');
        if (!card) return { ok: false, notYet: true, msg: 'Heat the sample and choose an explanation.' };
        if (r.crowd.gas < 12) return { ok: false, msg: `At ${fixed(r.q / 1000, 1)} kJ, only ${r.crowd.gas} of the 12 molecules are flying free. Keep heating.` };
        if (card.id === 'apart') return { ok: true };
        if (card.id === 'bonds') return { ok: false, msg: 'Watch the particle view: every water molecule stays intact as $\\ce{H2O}$ all the way into gas.' };
        return { ok: false, msg: 'Watch the particle view while the line stays flat: the molecules are visibly changing arrangement.' };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = guess === 'apart' ? 'The particle view matched your prediction. ' : guess && GUESS_LABEL[guess] ? 'The particle view disagreed with your prediction. ' : '';
        return {
          log: 'The molecules broke free from each other while the temperature stayed flat.',
          title: 'Why the Line Stays Flat',
          body: `${verdict}The line stays flat because all the added heat goes toward melting or boiling (breaking attractions between molecules), so the temperature does not increase.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const rec = REC({
      title: 'Ice at 0 °C · 18.0 g', T0: 0, phase0: 'solid', pulses: [1, 2, 4], pulseStart: 2, window: true,
      plot: { xMin: 0, xMax: 10, yMin: -10, yMax: 40, xStep: 2, yStep: 10 }
    });
    return {
      id: 's4-melt',
      title: 'More Ice',
      briefing: {
        speaker: SPEAKER,
        body: 'The heat needed to melt one mole of a solid at its melting point is its heat of fusion ($\\Delta H_{\\text{fus}}$). Multiply moles by $\\Delta H_{\\text{fus}}$ to find the total heat for a flat stretch.',
        parts: [
          {
            title: 'From Molecules to Moles',
            body: 'Stage 3 showed that melting uses heat to separate molecules at a steady temperature. The heat needed to melt one mole at its melting point is its heat of fusion ($\\Delta H_{\\text{fus}}$, where "fusion" means melting and $\\Delta H$ means change in heat energy).'
          },
          {
            title: 'Scaling with Amount',
            body: 'Twice as many moles hold twice as many molecules to separate, so they need twice as much heat: $q = n \\cdot \\Delta H_{\\text{fus}}$. Measure $18.0\\text{ g}$ ($1.00\\text{ mol}$) of ice, then calculate for $36.0\\text{ g}$.'
          }
        ],
        worked: {
          find: 'the heat to melt $2.50\\text{ mol}$ of solid ammonia ($\\Delta H_{\\text{fus}} = 5.66\\text{ kJ/mol}$)',
          key: [
            ['q', 'heat added, in kJ'],
            ['n', 'moles of substance'],
            ['\\Delta H_{\\text{fus}}', 'heat of fusion, in kJ/mol']
          ],
          steps: [
            { tex: 'q = n \\cdot \\Delta H_{\\text{fus}}', say: 'Twice as many moles take twice as much heat, so multiply moles by the heat needed per mole.' },
            { tex: 'q = (\\hl{2.50\\text{ mol}})(\\hl{5.66\\text{ kJ/mol}}) = \\hl{14.2\\text{ kJ}}', say: 'Multiply to get $14.15\\text{ kJ}$, rounded to $14.2\\text{ kJ}$.' }
          ]
        }
      },
      prompt: 'How many kilojoules of heat does it take to melt 36.0 g of ice at 0 °C?',
      entry: { id: 'kj', label: 'Heat to melt', unit: 'kJ' },
      widget,
      table: matterTable({
        bounds: { w: 112, h: 74 },
        layout: 'as-drawn',
        recorder: { at: { x: 109.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        fixtures: [
          heatCurveFixture('rec', { x: 56, y: 28 }, {
            title: 'Ice at 0 °C · 18.0 g', T0: 0, phase0: 'solid', pulses: [1, 2, 4], pulseStart: 2, window: true,
            plot: { xMin: 0, xMax: 10, yMin: -10, yMax: 40, xStep: 2, yStep: 10 }
          }),
          plaqueFixture('ref', 'Helpful Information', { x: 56, y: 65 }, ['1 mol of water = 18.0 g', '36.0 g = 2.00 mol'], { w: 72 })
        ]
      }),
      hints: [
        'Use the "Heat" button to melt the 18.0 g sample of ice, then enter your answer below.',
        'Check how much heat melted the 18.0 g (1.00 mol) sample of ice on the heating curve.',
        'Scale the heat needed for 1.00 mol of ice to the number of moles in 36.0 g.'
      ],
      check(state) {
        const v = typed(state.table, 'kj');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the heat in kilojoules.' };
        if (Math.abs(v - MELT_36) <= 0.8) return { ok: true };
        const grams = v / (flatsOf(1).fus / 1000);
        return { ok: false, msg: `${fixed(v, 1)} kJ ${v > MELT_36 ? 'melts about' : 'only melts about'} ${fixed(grams, 1)} g of ice, not 36.0 g.` };
      },
      reward: {
        log: 'Melting one mole of ice takes 6.01 kJ.',
        title: 'Heat of Fusion',
        body: 'Melting one mole of ice at 0 °C takes 6.01 kJ (its heat of fusion). Because 36.0 g is 2.00 mol, melting it takes 12.0 kJ.',
        math: {
          find: 'the heat to melt $36.0\\text{ g}$ of ice at $0\\,^\\circ\\text{C}$',
          key: [
            ['q', 'heat added, in kJ'],
            ['n', 'moles of water'],
            ['\\Delta H_{\\text{fus}}', 'heat of fusion of ice']
          ],
          steps: [
            { tex: 'n = \\frac{\\hl{36.0\\text{ g}}}{\\hl{18.0\\text{ g/mol}}} = \\hl{2.00\\text{ mol}}', say: 'Convert grams of water to moles using $18.0\\text{ g/mol}$.' },
            { tex: 'q = (\\hl{2.00\\text{ mol}})(\\hl{6.01\\text{ kJ/mol}}) = \\hl{12.0\\text{ kJ}}', say: 'Multiply moles by the heat of fusion to find the total heat.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const rec = heatCurveFixture('rec', { x: 59, y: 28 }, {
      grams: 50.0, title: 'Water · 50.0 g', T0: 20, phase0: 'liquid', pulses: [2, 5, 10], pulseStart: 2, window: true, showHeat: false,
      plot: { xMin: 0, xMax: 16, yMin: 10, yMax: 90, xStep: 2, yStep: 10 }
    });
    return {
      id: 's5-warm',
      title: 'Warming Water',
      briefing: {
        speaker: SPEAKER,
        body: 'On a sloping stretch, added heat raises temperature by $q = m c \\Delta T$. Water\'s specific heat capacity is $4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$, the heat to warm $1\\text{ g}$ by $1\\,^\\circ\\text{C}$.',
        parts: [
          {
            title: 'Flat Stretch vs. Sloping Stretch',
            see: 'heat-capacity',
            body: 'Stage 4 calculated a flat stretch, where heat melts ice at $0\\,^\\circ\\text{C}$. On a sloping stretch, added heat speeds up the molecules and raises the temperature.'
          },
          {
            title: 'Specific Heat Capacity',
            body: 'Warming $1\\text{ g}$ of liquid water by $1\\,^\\circ\\text{C}$ takes $4.184\\text{ J}$ (joules, where $1000\\text{ J} = 1\\text{ kJ}$), called its specific heat capacity ($c$). Twice the mass or twice the temperature rise needs twice the heat, so $q = m c \\Delta T$.'
          }
        ],
        worked: {
          find: 'the heat to warm $25.0\\text{ g}$ of liquid water from $10\\,^\\circ\\text{C}$ to $50\\,^\\circ\\text{C}$',
          key: [
            ['q', 'heat added'],
            ['m', 'mass in grams'],
            ['c', 'specific heat capacity'],
            ['\\Delta T', 'temperature change ($T_{\\text{final}} - T_{\\text{start}}$)']
          ],
          steps: [
            { tex: '\\Delta T = \\hl{50\\,^\\circ\\text{C}} - \\hl{10\\,^\\circ\\text{C}} = \\hl{40\\,^\\circ\\text{C}}', say: 'Find how many degrees the temperature rose.' },
            { tex: 'q = (\\hl{25.0\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{40\\,^\\circ\\text{C}}) = \\hl{4184\\text{ J}}', say: 'Multiply mass, specific heat capacity, and temperature change to get joules.' },
            { tex: '4184\\text{ J} = \\hl{4.18\\text{ kJ}}', say: 'Divide by 1000 to convert joules to kilojoules.' }
          ]
        }
      },
      prompt: 'How many kilojoules of heat warm 50.0 g of liquid water from 20 °C to 80 °C?',
      entry: { id: 'kj', label: 'Heat to warm', unit: 'kJ' },
      widget,
      table: matterTable({
        bounds: { w: 118, h: 76 },
        layout: 'as-drawn',
        recorder: { at: { x: 115.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        fixtures: [
          rec,
          plaqueFixture('ref', 'Helpful Information', { x: 59, y: 65 }, [
            'Water: $4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$', '$1\\text{ kJ} = 1000\\text{ J}$'
          ], { w: 80 })
        ]
      }),
      hints: [
        'Use the "Heat" button to see the sloping line, the data plate for $c$, and the field below for your answer.',
        'Find the temperature rise from $20\\,^\\circ\\text{C}$ to $80\\,^\\circ\\text{C}$ before multiplying.',
        'Follow $q = m c \\Delta T$ from the worked example and divide joules by 1000 to get kilojoules.'
      ],
      check(state) {
        const v = typed(state.table, 'kj');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the heat in kilojoules.' };
        if (Math.abs(v - WARM_50) <= 0.3) return { ok: true };
        if (v > 500) return { ok: false, msg: `${fixed(v, 0)} is in joules, not kilojoules.` };
        if (Math.abs(v - (50 * 4.184 * 80) / 1000) <= 0.5) return { ok: false, msg: `${fixed(v, 1)} kJ warms 50.0 g by 80 °C from 0 °C, not from 20 °C to 80 °C.` };
        return { ok: false, msg: `${fixed(v, 1)} kJ leaves 50.0 g of water ${leftAs(50.0, startOf(20, 'liquid'), v)}, not at 80 °C.` };
      },
      reward: {
        log: 'Warming 50.0 g of water from 20 °C to 80 °C took 12.6 kJ.',
        title: 'Specific Heat Capacity',
        body: 'On a slope, heat speeds up the molecules and raises temperature by $q = m c \\Delta T$. Warming 50.0 g of water by 60 °C takes 12.6 kJ.',
        math: {
          find: 'the heat to warm $50.0\\text{ g}$ of liquid water from $20\\,^\\circ\\text{C}$ to $80\\,^\\circ\\text{C}$',
          key: [
            ['q', 'heat added'],
            ['m', 'mass in grams'],
            ['c', 'specific heat capacity'],
            ['\\Delta T', 'temperature change']
          ],
          steps: [
            { tex: '\\Delta T = \\hl{80\\,^\\circ\\text{C}} - \\hl{20\\,^\\circ\\text{C}} = \\hl{60\\,^\\circ\\text{C}}', say: 'Subtract the starting temperature from the final temperature.' },
            { tex: 'q = (\\hl{50.0\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{60\\,^\\circ\\text{C}}) = \\hl{12552\\text{ J}}', say: 'Multiply mass, specific heat capacity, and temperature change.' },
            { tex: '12552\\text{ J} = \\hl{12.6\\text{ kJ}}', say: 'Divide by 1000 to convert joules to kilojoules.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const rec = REC({
      title: 'Water at 0 °C · 18.0 g', T0: 0, phase0: 'liquid', pulses: [4, 12, 40], pulseStart: 2, window: true, showHeat: false,
      plot: { xMin: 0, xMax: 60, yMin: -10, yMax: 120, xStep: 10, yStep: 20 }
    });
    return {
      id: 's5-whole',
      title: 'Water to Steam',
      briefing: {
        speaker: SPEAKER,
        body: 'Now combine a slope ($q = m c \\Delta T$) and a flat boiling stretch ($q = n \\Delta H_{\\text{vap}}$). Convert each step to kilojoules and add them together.',
        parts: [
          {
            title: 'Combining Two Rules',
            body: 'Stage 4 used $q = n \\Delta H_{\\text{fus}}$ for a flat melting stretch, and Stage 5 used $q = m c \\Delta T$ for a slope. Boiling one mole of water at $100\\,^\\circ\\text{C}$ uses its heat of vaporization ($\\Delta H_{\\text{vap}} = 40.65\\text{ kJ/mol}$).'
          },
          {
            title: 'Add Each Stretch Separately',
            body: 'Heating water from $0\\,^\\circ\\text{C}$ to steam at $100\\,^\\circ\\text{C}$ takes one warming slope plus one flat boiling stretch. Work out each step in kilojoules, then add them.'
          }
        ],
        worked: {
          find: 'the heat to turn 9.0 g of ice at 0 °C into water at 50 °C',
          key: [
            ['q', 'heat added'],
            ['n', 'moles of water'],
            ['\\Delta H_{\\text{fus}}', 'heat of fusion ($6.01\\text{ kJ/mol}$)']
          ],
          steps: [
            { tex: 'q_{\\text{total}} = q_{\\text{melt}} + q_{\\text{warm}}', say: 'Melting and warming are different steps with different rules, so work out each one, then add.' },
            { tex: 'q_{\\text{melt}} = (\\hl{0.50\\text{ mol}})(\\hl{6.01\\text{ kJ/mol}}) = \\hl{3.01\\text{ kJ}}', say: 'Melting happens at one temperature, so use moles times the heat of fusion. 9.0 g of water is 0.50 mol.' },
            { tex: 'q_{\\text{warm}} = (\\hl{9.0\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{50\\,{}^\\circ\\text{C}}) = \\hl{1883\\text{ J}}', say: 'Warming the water changes its temperature, so use $q = m c \\Delta T$.' },
            { tex: '1883\\text{ J} = \\hl{1.88\\text{ kJ}}', say: 'Divide by 1000 to match the kJ of the melting step.' },
            { tex: 'q_{\\text{total}} = \\hl{3.01} + \\hl{1.88} = \\hl{4.89\\text{ kJ}}', say: 'Add the two steps.' }
          ]
        }
      },
      prompt: 'How many kilojoules of heat turn 18.0 g of liquid water at 0 °C into steam at 100 °C?',
      entry: { id: 'kj', label: 'Heat needed', unit: 'kJ' },
      widget,
      table: matterTable({
        bounds: { w: 118, h: 76 },
        layout: 'as-drawn',
        recorder: { at: { x: 115.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        fixtures: [
          heatCurveFixture('rec', { x: 59, y: 28 }, {
            title: 'Water at 0 °C · 18.0 g', T0: 0, phase0: 'liquid', pulses: [4, 12, 40], pulseStart: 2, window: true, showHeat: false,
            plot: { xMin: 0, xMax: 60, yMin: -10, yMax: 120, xStep: 10, yStep: 20 }
          }),
          plaqueFixture('ref', 'Helpful Information', { x: 59, y: 65 }, [
            'Water: $4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$', 'Boiling: $40.65\\text{ kJ/mol}$', '1 mol of water is 18.0 g'
          ], { w: 80 })
        ]
      }),
      hints: [
        'Use the heating curve to trace the path, the plate for the constants, and the field below for your answer.',
        'Break the path from liquid water at 0 °C to steam at 100 °C into two parts: one slope and one flat stretch.',
        'Find the heat for warming the liquid and the heat for boiling it, then combine them.'
      ],
      check(state) {
        const v = typed(state.table, 'kj');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the heat in kilojoules.' };
        if (Math.abs(v - UP) <= 0.4) return { ok: true };
        return { ok: false, msg: `${fixed(v, 1)} kJ would leave the 18.0 g ${leftAs(18.0, WATER_0, v)}.` };
      },
      reward: {
        log: 'Water at 0 °C to steam at 100 °C took 48.2 kJ.',
        title: 'Heat of Vaporization',
        body: 'Warming takes 7.53 kJ and boiling takes 40.65 kJ, totaling 48.2 kJ. Boiling pulls molecules completely apart instead of letting them slide, so it takes nearly seven times the heat of fusion.',
        math: {
          find: 'the heat to turn 18.0 g of water at 0 °C into steam at 100 °C',
          steps: [
            { tex: 'q_{\\text{total}} = q_{\\text{warm}} + q_{\\text{boil}}', say: 'Warm the liquid to 100 °C first, then boil it: two steps with two rules.' },
            { tex: 'q_{\\text{warm}} = (\\hl{18.0\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{100\\,{}^\\circ\\text{C}}) = \\hl{7531\\text{ J}}', say: 'Warming changes the temperature, so use $q = m c \\Delta T$.' },
            { tex: '7531\\text{ J} = \\hl{7.53\\text{ kJ}}', say: 'Divide by 1000 to get kJ.' },
            { tex: 'q_{\\text{boil}} = (\\hl{1.00\\text{ mol}})(\\hl{40.65\\text{ kJ/mol}}) = \\hl{40.65\\text{ kJ}}', say: 'Boiling happens at one temperature, so use moles times the heat of vaporization. 18.0 g of water is 1.00 mol.' },
            { tex: 'q_{\\text{total}} = \\hl{7.53} + \\hl{40.65} = \\hl{48.2\\text{ kJ}}', say: 'Add the two steps.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const cool = coolerFixture('cooler', { x: 52, y: 26 });
    const cards = [
      sampleCard('w100', 'Water 100 °C', { x: 38, y: 62 }, { grams: 1, T: 100, phase: 'liquid' }),
      sampleCard('s100', 'Steam 100 °C', { x: 66, y: 62 }, { grams: 1, T: 100, phase: 'gas' })
    ];
    const choices = [
      stmt('condense', 'Steam releases extra heat when it condenses into liquid', { x: 123, y: 10 }),
      stmt('cool', 'Liquid water releases more heat as it cools to body temperature', { x: 123, y: 26 }),
      stmt('hotter', 'Steam starts at a higher temperature than the water', { x: 123, y: 42 })
    ];
    return {
      id: 's6-burn',
      title: 'Cooling Steam and Water',
      choice: { slot: 'answer', options: ['condense', 'cool', 'hotter'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Boiling absorbed $40.65\\text{ kJ/mol}$ to pull water molecules apart. Cool both $1.00\\text{ g}$ samples from $100\\,^\\circ\\text{C}$ to $37\\,^\\circ\\text{C}$ to see what happens when vapor condenses (turns back to liquid).',
        parts: [
          {
            title: 'Running Boiling Backward',
            body: 'Stage 6 showed that boiling one mole of water absorbs $40.65\\text{ kJ}$ to separate its molecules. When steam condenses (turns from gas back into liquid), those molecules pull back together.'
          },
          {
            title: 'Compare Both Samples',
            body: 'Cool both $1.00\\text{ g}$ samples from $100\\,^\\circ\\text{C}$ down to body temperature ($37\\,^\\circ\\text{C}$) in the cooler. Watch the molecules and compare the total heat released.'
          }
        ]
      },
      prompt: 'After cooling both 100 °C samples to 37 °C, what explains the difference in the heat they release?',
      widget,
      table: matterTable({
        bounds: { w: 146, h: 78 },
        recorder: { at: { x: 143.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [...cards, ...choices],
        fixtures: [cool.fixture],
        zones: { slots: [cool.slot, { id: 'answer', label: 'Explanation', at: { x: 123, y: 58 }, size: { w: 38, h: 14 } }] }
      }),
      hints: [
        'Put each sample card in the cooler and press "Cool", then choose an explanation.',
        'Compare the total heat released (kJ) and watch what the steam molecules do during the flat line at 100 °C.',
        'Boiling absorbed a large amount of heat to separate water molecules, so reversing that process releases the same heat back.'
      ],
      check(state) {
        const t = state.table;
        const card = Object.values(t.pieces).find(p => p.zone === 'slot:answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id === 'condense') return { ok: true };
        if (t.pieces.w100.props.gave == null || t.pieces.s100.props.gave == null) {
          return { ok: false, msg: 'Cool both samples first to compare how much heat each releases.' };
        }
        if (card.id === 'hotter') return { ok: false, msg: 'Both samples start at 100 °C, yet steam releases 2.52 kJ while water releases 0.26 kJ.' };
        return { ok: false, msg: 'Both samples cool from 100 °C to 37 °C as liquid (0.26 kJ). Look at the long flat line on steam\'s curve at 100 °C.' };
      },
      reward: {
        log: 'Steam at 100 °C released about ten times more heat than liquid water at 100 °C.',
        title: 'Condensation Releases Heat',
        body: 'Steam at 100 °C released 2.52 kJ per gram, while liquid water at 100 °C released only 0.26 kJ. Most of steam\'s heat was released while condensing into liquid water at 100 °C.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const map = phaseMapFixture('map', { x: 51, y: 29 });
    return {
      id: 's7-diagram',
      title: 'Skipping the Liquid',
      briefing: {
        speaker: SPEAKER,
        see: 'phase-map',
        body: 'A phase diagram maps solid, liquid, and gas across both pressure and temperature. Below the triple point pressure, no liquid exists; above the critical point, liquid and gas merge into one phase.',
        parts: [
          {
            title: 'Pressure Meets Temperature',
            see: 'phase-map',
            body: 'You have now mapped heating and cooling at normal air pressure, and earlier saw that pressure shifts boiling point. A phase diagram puts pressure and temperature together on one map of solid, liquid, and gas.'
          },
          {
            title: 'Triple Point and Critical Point',
            body: 'At the triple point, solid, liquid, and gas can all meet at once; below that pressure, no liquid forms. Above the critical point, liquid and gas merge into one phase.'
          }
        ]
      },
      prompt: 'At which pressure does warming ice turn straight into vapor without ever forming liquid water?',
      widget,
      table: matterTable({
        bounds: { w: 104, h: 58 },
        recorder: { at: { x: 101.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        fixtures: [map]
      }),
      hints: [
        'Pick a pressure on the "Pressure" dial and press "Heat" to test it.',
        'Compare the phases listed as you heat ice at low pressure versus high pressure.',
        'Find a pressure where the liquid phase disappears and ice turns straight into vapor.'
      ],
      check(state) {
        const t = state.table;
        const r = mapRead(t, 'map');
        if (!r.rows.length) return { ok: false, notYet: true, msg: 'Press "Heat" to warm the ice at the selected pressure.' };
        if (sweptWithoutLiquid(t, 'map')) return { ok: true };
        const last = r.rows[r.rows.length - 1].y;
        return { ok: false, msg: `At ${pressureText(last)}, the ice melted into liquid water before turning to vapor. Try a lower pressure.` };
      },
      reward: {
        log: 'Below 0.611 kPa, ice turned straight to vapor.',
        title: 'Phase Diagrams',
        body: 'On water\'s phase diagram, ice turns straight to vapor below the triple point pressure (0.611 kPa). Above the critical point, liquid and vapor merge into one phase.'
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
      body: 'A heating curve rises while heat warms a sample and stays flat during a phase change, when heat overcomes attractions between molecules. Each flat stretch takes moles × heat of fusion or vaporization, and condensing or freezing releases that same heat back.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const heat = n => Array.from({ length: n }, () => ({ run: 'rec' }));
const typedAns = value => ({ type: { entry: 'kj', value } });
const cookAll = ids => ids.flatMap(id => [put(id, 'slot:cooler.slot'), { run: 'cooler' }]);

export const SOLUTIONS = [
  [dial('mk', 'value', 7), ...heat(8)],
  [put('apart', 'slot:guess')],
  [dial('rec', 'heat', 3), ...heat(3), put('apart', 'slot:why')],
  [...heat(3), typedAns('12.0')],
  [...heat(3), typedAns('12.6')],
  [typedAns('48.2')],
  [...cookAll(HAND.map(s => s.id)), put('condense', 'slot:answer')],
  [dial('map', 'pressure', 1), { run: 'map' }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [dial('mk', 'value', 1), ...heat(8)],
  [],
  [dial('rec', 'heat', 3), ...heat(3), put('bonds', 'slot:why')],
  [typedAns('6.0')],
  [typedAns('16.7')],
  [typedAns('40.6')],
  [...cookAll(HAND.map(s => s.id)), put('hotter', 'slot:answer')],
  [{ run: 'map' }]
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
export const CHECKS = { FLAT_START, FLAT_END, MELT_36, WARM_50, UP, HAND, gaveOf, WATER_TRIPLE };
export { heatRead, coolRead, heatOf };
