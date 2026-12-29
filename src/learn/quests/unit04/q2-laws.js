/**
 * q2-laws.js — Bellows, bench two: THE GAS LAWS.
 *
 * 1  PREDICT: warmed from 20 °C to 40 °C, how much bigger is the volume
 * 2  TEST: at what kelvin factor does Cylinder B double Cylinder A's volume      -> Charles's law
 * 3  what volume would this gas fill at 327 °C (worked case first)              -> Using Charles's law
 * 4  PREDICT: a sealed tank cools from 293 K to 243 K, what happens to pressure
 * 5  TEST: cool the tank and read the fraction it fell                          -> Gay-Lussac's law
 * 6  what pressure would a sealed tank reach at 227 °C (worked case first)      -> Using Gay-Lussac's law
 * 7  compressed to a third and heated from 300 K to 900 K (past both dials)     -> Combined gas law
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { gasTable, rig, tank, rigAt, cylRead } from '../../table/kits/gas.js';
import { widget, put, dial, cardIn, predictStage, choiceColumn, typed } from './_shared.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bcharles.?s law\b/i, introducedAt: 2 },
  { term: /\bgay.lussac.?s law\b/i, introducedAt: 5 },
  { term: /\bcombined gas law\b/i, introducedAt: 7 }
];

/** Pressure, absolute zero, kelvin and Boyle's law are plain words from q1-knocks. */
export const BUILDS_ON = ['unit04/q1-knocks'];

/** The keys the player's two guesses are kept under (`engine/predict.js`). */
export const KEY_ROOM = 'unit04/q2-laws#room';
export const KEY_TANK = 'unit04/q2-laws#tank';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const RIG = 'rig';
const T20 = 300;
const P_ATM = 101.325;

/** The guesses of stage 1. */
export const ROOM_GUESSES = [['twice', 'Twice as big'], ['little', 'A little bigger'], ['none', 'No bigger']];
/** The guesses of stage 4 (and the verdicts of stage 5). */
export const TANK_GUESSES = [['same', 'Stays the same'], ['sixth', 'Falls by about a sixth'], ['half', 'Falls by about a half']];

/** Stage 2: the volume doubles at twice the kelvin temperature (600 K), which is an exact stop on the dial. */
export const DOUBLE_K = 2 * T20;
export const DOUBLE_TOL = 6;
export const DOUBLE_TEMPS = [300, 400, 500, 600, 700];

/** Stage 3's heater, in kelvin; the volume is asked for at BEYOND_K, past the last setting. */
const REACH_TEMPS = [300, 350, 400, 450];
const BEYOND_K = 600;

/** Stage 5's tank cooler, in kelvin (rising to the right), and the setting the prompt names (243 K). */
export const COOL_TEMPS = [193, 243, 273, 293];
export const COOL_AT = 2;

/** Stage 6: rigid tank at 180.0 kPa and 300 K heated past the 350 K dial to 227 °C (500 K). */
export const GL_TEMPS = [200, 250, 300, 350];
export const GL_BEYOND_K = 500;
const GL_N = (180 * 10) / (8.314 * 300);

/** Stage 7: a sealed gas compressed to a third (6 L -> 2 L) and heated from 300 K to 900 K (past both dials). */
export const COMBINED = { P: 100, V1: 6, V2: 2, T1: 300, T2: 900 };
export function combinedP(c = COMBINED) {
  return c.P * (c.V1 / c.V2) * (c.T2 / c.T1);
}

/** How a tank's pressure changed between two settings, as the card that says so. */
export function fallCard(from, to) {
  const drop = 1 - to / from;
  return drop < 0.02 ? 'same' : drop < 0.33 ? 'sixth' : 'half';
}

/* ------------------------------------------------------------------
   THE SEVEN STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    ...predictStage({
      key: KEY_ROOM,
      title: 'Temperature and Volume',
      prompt: 'Predict: When a gas under a free piston warms from $20\\,^\\circ\\text{C}$ to $40\\,^\\circ\\text{C}$, how much larger does its volume get?',
      items: ROOM_GUESSES,
      props: [tank('sample', 'Gas', { x: 0, y: 0 }, { gas: 'He', n: 1, V: 24, T: T20, noGauge: true, fixed: true })],
      hints: [
        'A free piston moves until the gas inside has the same pressure as the air outside.',
        'Remember from Bench 1 that gas motion tracks temperature starting from absolute zero ($-273\\,^\\circ\\text{C}$), not $0\\,^\\circ\\text{C}$.',
        'Ask whether $40\\,^\\circ\\text{C}$ is really twice as hot as $20\\,^\\circ\\text{C}$ on the kelvin scale.'
      ],
      reward: {
        log: 'Prediction recorded.',
        title: 'Prediction Recorded',
        body: 'Your guess is locked in. Next, two cylinders will test how temperature changes gas volume.'
      }
    }),
    briefing: {
      speaker: 'Vess',
      body: 'Bench 1 showed that heating speeds gas particles up and that kelvin starts at absolute zero ($-273\\,^\\circ\\text{C}$). Now a free piston keeps pressure steady while temperature changes.',
      parts: [
        { title: 'Vess', body: 'In the first bench, heating sped gas particles up and showed that the kelvin scale ($\\text{K} = {}^\\circ\\text{C} + 273$) starts at absolute zero ($-273\\,^\\circ\\text{C}$, where a gas\'s pressure heads to zero).' },
        { title: 'Vess', body: 'Now the piston is free to slide so the gas inside always matches outside air pressure (when a gas cools, outside air slides the piston inward). Warming makes particles hit harder, so the piston slides out to give them more volume.' }
      ]
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const base = { gas: 'He', n: 1, hold: 'P', V: 24, T: T20, P0: P_ATM };
    const a = rig('ra', { x: 25, y: 25 }, { cyls: [{ id: 'a', label: 'Cylinder A', ...base }], vmax: 60, compact: true, w: 44, h: 46, show: { gauge: false, temperature: false, amount: false, kelvin: true } });
    const b = rig('rb', { x: 73, y: 25 }, {
      cyls: [{ id: 'a', label: 'Cylinder B', ...base }], temps: DOUBLE_TEMPS, tempList: 'K', tempStart: 1, vmax: 60, compact: true, w: 44, h: 46, show: { gauge: false, temperature: false, amount: false, kelvin: true }
    });
    return {
      title: 'Doubling the Volume',
      briefing: {
        speaker: 'Vess',
        body: 'Test your prediction on two cylinders under free pistons at constant air pressure. Find the kelvin factor that doubles Cylinder B\'s volume.',
        parts: [
          { title: 'Vess', body: 'Test your prediction on two cylinders under free pistons at constant air pressure.' },
          { title: 'Vess', body: 'Warm Cylinder B until its volume is twice Cylinder A\'s, then find by what factor its kelvin temperature increased.' }
        ]
      },
      prompt: 'By what factor should kelvin temperature increase so volume doubles?',
      entry: { id: 'ans', label: 'Temperature factor', unit: '×' },
      widget,
      table: gasTable({ fixtures: [a, b] }, { w: 98, h: 56 }),
      hints: [
        'Turn Cylinder B\'s Heater dial until its volume is twice Cylinder A\'s.',
        'Compare Cylinder B\'s kelvin temperature at double volume with Cylinder A\'s 300 K.',
        'Divide the kelvin temperature at double volume by the starting 300 K.'
      ],
      check(state) {
        const t = state.table;
        const seen = t.fixtures.rb.props.seen?.temp || [1];
        if (seen.length < 2) return { ok: false, notYet: true, msg: 'Turn Cylinder B\'s Heater dial first.' };
        const v = entryNumber(t, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the factor.' };
        if (Math.abs(v - 2) < 0.02) return { ok: true };
        return { ok: false, msg: v > 2 ? 'At that factor, volume would more than double.' : 'At that factor, volume would less than double.' };
      },
      reward: {
        log: 'Doubling volume takes twice the kelvin temperature.',
        title: 'Charles\'s Law',
        body: '$20\\,^\\circ\\text{C}$ to $40\\,^\\circ\\text{C}$ is only $293\\text{ K}$ to $313\\text{ K}$ (a $7\\%$ rise). Doubling volume takes twice the kelvin temperature ($300\\text{ K}$ to $600\\text{ K}$, factor $2$): Charles\'s law.',
        model: { type: 'bellows-scene', scene: 'charles' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const r = rig(RIG, { x: 45, y: 26 }, {
      cyls: [{ id: 'a', label: 'Cylinder', gas: 'He', n: 1, hold: 'P', V: 24, T: T20, P0: P_ATM }], temps: REACH_TEMPS, tempList: 'K', tempStart: 1, vmax: 60, w: 84, h: 48,
      show: { gauge: false, amount: false, kelvin: true }, label: 'Cylinder'
    });
    return {
      title: 'Using Charles\'s Law',
      briefing: {
        speaker: 'Vess',
        body: 'At constant pressure, $\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$ when temperature is in kelvin. Use kelvin because volume is proportional to temperature only from absolute zero.',
        parts: [
          { title: 'Vess', body: 'In Stage 2, doubling kelvin temperature doubled the volume. At constant pressure, volume divided by kelvin temperature stays constant: $\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$ ($T$ is temperature in kelvin).' },
          { title: 'Vess', body: 'Use kelvin, because volume grows in direct proportion to temperature (doubling one doubles the other) only on a scale starting at absolute zero. At $0\\,^\\circ\\text{C}$ the gas still has a volume, so dividing by $0$ would make no sense.' }
        ],
        worked: {
          find: 'the volume when $15.0\\text{ L}$ at $27\\,^\\circ\\text{C}$ cools to $-73\\,^\\circ\\text{C}$',
          key: [['V_1', 'starting volume, $15.0\\text{ L}$'], ['T_1, T_2', 'temperatures in kelvin']],
          steps: [
            { tex: 'T_1 = 27 + 273 = \\hl{300\\,\\text{K}}, \\quad T_2 = -73 + 273 = \\hl{200\\,\\text{K}}', say: 'Convert both Celsius temperatures to kelvin first.' },
            { tex: '\\frac{V_1}{T_1} = \\frac{V_2}{T_2} \\implies V_2 = \\hl{V_1 \\frac{T_2}{T_1}}', say: 'Multiply both sides by $T_2$ to solve for the new volume.' },
            { tex: 'V_2 = 15.0\\,\\text{L} \\times \\frac{\\hl{200\\,\\cancel{\\text{K}}}}{\\hl{300\\,\\cancel{\\text{K}}}} = \\hl{10.0\\,\\text{L}}', say: 'Cooling to two-thirds of the kelvin temperature shrinks the volume to two-thirds.' }
          ]
        }
      },
      prompt: 'What volume would this gas fill at $327\\,^\\circ\\text{C}$?',
      entry: { id: 'ans', label: 'Volume at 327 °C', unit: 'L' },
      widget,
      table: gasTable({ fixtures: [r] }, { w: 90, h: 56 }),
      hints: [
        'Convert 327 °C to kelvin first using $\\text{K} = {}^\\circ\\text{C} + 273$.',
        'Check that volume divided by kelvin temperature stays constant at every Heater setting.',
        'Find the ratio of the final kelvin temperature to the starting 300 K, then scale the starting volume by it.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the volume in L.' };
        const a = rigAt(t, RIG, { temp: 1 })[0];
        const want = (a.V / a.T) * BEYOND_K;
        if (Math.abs(v - want) / want < 0.03) return { ok: true };
        if (v > 100) return { ok: false, msg: 'That volume is far too large; remember to convert 327 °C to the absolute temperature scale first.' };
        return { ok: false, msg: `At 300 K the cylinder holds ${a.V.toFixed(1)} L; compare the starting temperature and 327 °C on the absolute scale.` };
      },
      reward: {
        log: 'Volume divided by kelvin stayed constant.',
        title: 'Using Charles\'s Law',
        body: '$327\\,^\\circ\\text{C}$ is $600\\text{ K}$ (twice $300\\text{ K}$), so the volume doubles from $24.6\\text{ L}$ to about $49\\text{ L}$.',
        math: {
          find: 'the volume at $327\\,^\\circ\\text{C}$',
          key: [['V_1', '$24.6\\text{ L}$'], ['T_1', '$300\\text{ K}$'], ['T_2', 'final temperature in K']],
          steps: [
            { tex: 'T_2 = 327 + 273 = \\hl{600\\,\\text{K}}', say: 'Convert $327\\,^\\circ\\text{C}$ to kelvin.' },
            { tex: 'V_2 = V_1 \\frac{T_2}{T_1} = 24.6\\,\\text{L} \\times \\frac{\\hl{600\\,\\cancel{\\text{K}}}}{\\hl{300\\,\\cancel{\\text{K}}}}', say: 'Scale the starting volume by the ratio of kelvin temperatures.' },
            { tex: 'V_2 = \\hl{49.2\\,\\text{L}}', say: 'Twice the kelvin temperature doubles the volume.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  {
    ...predictStage({
      key: KEY_TANK,
      title: 'Temperature and Pressure',
      prompt: 'Predict: When a rigid sealed tank cools from $293\\text{ K}$ to $243\\text{ K}$, what happens to its pressure?',
      items: TANK_GUESSES,
      props: [tank('sample', 'Sealed tank', { x: 0, y: 0 }, { gas: 'N2', n: 1, V: 10, T: 293, noGauge: true, fixed: true })],
      hints: [
        'Think about how cooling affects particle speed inside a rigid tank that cannot shrink.',
        'With volume fixed, slower particles hit the tank walls less often and less hard.',
        'Compare how much the kelvin temperature drops (50 K out of 293 K) to predict the pressure drop.'
      ],
      reward: {
        log: 'Prediction recorded.',
        title: 'Prediction Recorded',
        body: 'Your guess is locked in. Next, you will cool a sealed tank on the bench.'
      }
    }),
    briefing: {
      speaker: 'Vess',
      body: 'In Stages 2 and 3, a free piston kept pressure constant. Now the tank walls are rigid so the volume cannot change while the gas cools.',
      parts: [
        { title: 'Vess', body: 'In Stages 2 and 3, a free piston let the gas expand so its pressure stayed constant. Now lock the walls rigid so the volume cannot change.' },
        { title: 'Vess', body: 'Cooling slows gas particles down inside the rigid tank. Predict what happens to the pressure when the tank cools from $293\\text{ K}$ to $243\\text{ K}$.' }
      ]
    }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const r = rig(RIG, { x: 39, y: 31 }, {
      cyls: [{ id: 'a', label: 'Sealed tank', gas: 'N2', n: 1, hold: 'V', V: 10, T: T20 }], temps: COOL_TEMPS, tempList: 'K', tempStart: 4, vmax: 10, w: 74, h: 50,
      show: { amount: false, volume: false, temperature: false, kelvin: true, hits: true, push: true }, label: 'Sealed tank'
    });
    const ch = choiceColumn(TANK_GUESSES, { x: 96, slotId: 'show', slotLabel: 'What the pressure did' });
    return {
      title: 'Pressure in the Cold',
      choice: { slot: 'show', options: ['same', 'sixth', 'half'] },
      briefing: {
        speaker: 'Vess',
        body: 'Test your prediction by cooling the sealed tank from $293\\text{ K}$ to $243\\text{ K}$. Watch how wall hits and force per hit both drop.',
        parts: [
          { title: 'Vess', body: 'Test your prediction by cooling the sealed tank from $293\\text{ K}$ to $243\\text{ K}$.' },
          { title: 'Vess', body: 'Watch the two bars under the cylinder: cooling makes particles hit the walls both less often and with less force per hit.' }
        ]
      },
      prompt: 'By about what fraction does the sealed tank\'s pressure drop when cooled from $293\\text{ K}$ to $243\\text{ K}$?',
      widget,
      table: gasTable({
        pieces: ch.pieces,
        fixtures: [r],
        zones: { slots: [ch.slot] }
      }, { w: 116, h: 64 }),
      hints: [
        'Turn the Heater dial to 243 K and compare the pressure with the starting reading at 293 K.',
        'Find how many kPa the pressure dropped and compare that drop with the starting 244 kPa.',
        'Compare the share of the starting kelvin temperature that was lost with the share of the starting pressure that was lost.'
      ],
      check(state) {
        const t = state.table;
        const card = cardIn(t, 'show');
        if (Math.round(t.fixtures[RIG].dials.temp.value) !== COOL_AT) return { ok: false, notYet: true, msg: 'Turn the Heater dial to 243 K first.' };
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        const p0 = rigAt(t, RIG, { temp: 4 })[0].P;
        const p1 = rigAt(t, RIG, { temp: COOL_AT })[0].P;
        const want = fallCard(p0, p1);
        if (card.id === want) return { ok: true };
        return { ok: false, msg: `Pressure fell from ${Math.round(p0)} kPa to ${Math.round(p1)} kPa; compare that drop with ${Math.round(p0)} kPa.` };
      },
      reward: {
        log: 'Pressure dropped with kelvin temperature.',
        title: 'Gay-Lussac\'s Law',
        body: 'Cooling by $50\\text{ K}$ from $293\\text{ K}$ drops pressure by about a sixth (Gay-Lussac\'s law), so a sealed tank in freezing wind should lose pressure.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const r = rig(RIG, { x: 45, y: 26 }, {
      cyls: [{ id: 'a', label: 'Sealed tank', gas: 'N2', n: GL_N, hold: 'V', V: 10, T: 300 }],
      temps: GL_TEMPS, tempList: 'K', tempStart: 3, vmax: 10, w: 84, h: 48,
      show: { amount: false, volume: false, temperature: false, kelvin: true }, label: 'Sealed tank'
    });
    return {
      title: 'Using Gay-Lussac\'s Law',
      briefing: {
        speaker: 'Vess',
        body: 'At constant volume, pressure divided by kelvin temperature stays constant: $\\frac{P_1}{T_1} = \\frac{P_2}{T_2}$. Notice it has the same form as Charles\'s law.',
        parts: [
          { title: 'Vess', body: 'In Stage 5, cooling a rigid tank lowered its pressure by the same fraction as its kelvin temperature. At constant volume, pressure divided by kelvin temperature stays constant: $\\frac{P_1}{T_1} = \\frac{P_2}{T_2}$.' },
          { title: 'Vess', body: 'Notice this has the same form as Charles\'s law ($\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$), because both volume and pressure grow in step with kelvin temperature. Step through another tank example below.' }
        ],
        worked: {
          find: 'the pressure of a rigid tank heated from $27\\,^\\circ\\text{C}$ ($120\\text{ kPa}$) to $127\\,^\\circ\\text{C}$',
          key: [['P_1', 'starting pressure, $120\\text{ kPa}$'], ['T_1, T_2', 'temperatures in kelvin']],
          steps: [
            { tex: 'T_1 = 27 + 273 = \\hl{300\\,\\text{K}}, \\quad T_2 = 127 + 273 = \\hl{400\\,\\text{K}}', say: 'Convert both temperatures to kelvin so the ratio starts at absolute zero.' },
            { tex: 'P_2 = \\hl{P_1 \\frac{T_2}{T_1}} = 120\\,\\text{kPa} \\times \\frac{\\hl{400\\,\\cancel{\\text{K}}}}{\\hl{300\\,\\cancel{\\text{K}}}}', say: 'Multiply the starting pressure by the ratio of kelvin temperatures.' },
            { tex: 'P_2 = \\hl{160\\,\\text{kPa}}', say: 'Four-thirds of the kelvin temperature gives four-thirds of the pressure.' }
          ]
        }
      },
      prompt: 'What pressure would this sealed tank reach if heated to $227\\,^\\circ\\text{C}$?',
      entry: { id: 'ans', label: 'Pressure at 227 °C', unit: 'kPa' },
      widget,
      table: gasTable({ fixtures: [r] }, { w: 90, h: 56 }),
      hints: [
        'Convert 227 °C to kelvin first using $\\text{K} = {}^\\circ\\text{C} + 273$.',
        'Check that pressure divided by kelvin temperature stays constant across the Heater dial.',
        'Scale the tank\'s starting 180 kPa by the ratio of the final kelvin temperature to 300 K.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the pressure in kPa.' };
        const a = rigAt(t, RIG, { temp: 3 })[0];
        const want = (a.P / a.T) * GL_BEYOND_K;
        if (Math.abs(v - want) / want < 0.02) return { ok: true };
        if (v <= a.P) return { ok: false, msg: 'Heating a rigid tank raises its pressure above the starting 180 kPa.' };
        if (v > 600) return { ok: false, msg: 'That pressure is far too high; convert 227 °C to the absolute temperature scale first.' };
        return { ok: false, msg: `At 300 K the tank reads ${Math.round(a.P)} kPa; check how the pressure scales to 227 °C.` };
      },
      reward: {
        log: 'Pressure divided by kelvin stayed constant.',
        title: 'Using Gay-Lussac\'s Law',
        body: '$227\\,^\\circ\\text{C}$ is $500\\text{ K}$, so $\\frac{P}{T}$ stays $0.60\\,\\frac{\\text{kPa}}{\\text{K}}$ and the pressure climbs from $180\\text{ kPa}$ to $300\\text{ kPa}$.',
        math: {
          find: 'the pressure at $227\\,^\\circ\\text{C}$',
          key: [['P_1', '$180\\text{ kPa}$'], ['T_1', '$300\\text{ K}$'], ['T_2', 'final temperature in K']],
          steps: [
            { tex: 'T_2 = 227 + 273 = \\hl{500\\,\\text{K}}', say: 'Convert $227\\,^\\circ\\text{C}$ to kelvin.' },
            { tex: 'P_2 = P_1 \\frac{T_2}{T_1} = 180\\,\\text{kPa} \\times \\frac{\\hl{500\\,\\cancel{\\text{K}}}}{\\hl{300\\,\\cancel{\\text{K}}}}', say: 'Multiply by the ratio of kelvin temperatures.' },
            { tex: 'P_2 = \\hl{300\\,\\text{kPa}}', say: 'Five-thirds of the kelvin temperature raises the pressure to $300\\text{ kPa}$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const r = rig(RIG, { x: 46, y: 28 }, {
      cyls: [{ id: 'a', label: 'Cylinder', gas: 'He', n: 0.24056, hold: 'dial', V: 6, T: 300 }],
      volumes: [6, 4, 3], volumeStart: 1,
      temps: [300, 450, 600], tempList: 'K', tempStart: 1,
      vmax: 8, w: 86, h: 52, show: { amount: false, temperature: false, kelvin: true }, label: 'Cylinder'
    });
    return {
      title: 'Two Changes at Once',
      briefing: {
        speaker: 'Vess',
        body: 'Combining Boyle\'s, Charles\'s, and Gay-Lussac\'s laws gives $\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}$. Find each pressure factor separately and multiply them together.',
        parts: [
          { title: 'Vess', body: 'You now have three laws: Boyle\'s ($P_1 V_1 = P_2 V_2$), Charles\'s ($\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$), and Gay-Lussac\'s ($\\frac{P_1}{T_1} = \\frac{P_2}{T_2}$). Putting all three together gives the combined gas law: $\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}$.' },
          { title: 'Vess', body: 'When both volume and kelvin temperature change at once, find each pressure factor separately and multiply them. Use the dials to check smaller changes, then see a worked case below.' }
        ],
        worked: {
          find: 'the pressure factor when volume halves and kelvin doubles ($250\\text{ K}$ to $500\\text{ K}$)',
          key: [['V_1 / V_2', 'volume pressure factor'], ['T_2 / T_1', 'temperature pressure factor']],
          steps: [
            { tex: '\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2} \\implies \\frac{P_2}{P_1} = \\hl{\\frac{V_1}{V_2} \\times \\frac{T_2}{T_1}}', say: 'Rearrange the combined gas law to isolate the total pressure factor.' },
            { tex: '\\frac{P_2}{P_1} = \\hl{2} \\times \\hl{\\frac{500\\,\\cancel{\\text{K}}}{250\\,\\cancel{\\text{K}}}} = 2 \\times 2', say: 'Halving volume doubles pressure, and doubling kelvin temperature doubles it again.' },
            { tex: '\\frac{P_2}{P_1} = \\hl{4}', say: 'Multiply the two factors together.' }
          ]
        }
      },
      prompt: 'By what factor is pressure multiplied when volume is cut to a third and temperature rises from $300\\text{ K}$ to $900\\text{ K}$?',
      entry: { id: 'ans', label: 'Pressure factor', unit: '×' },
      widget,
      table: gasTable({ fixtures: [r] }, { w: 92, h: 60 }),
      hints: [
        'Test smaller changes with the Piston and Heater dials, such as 3 L and 600 K, to see how the two factors combine.',
        'Find what factor cutting volume to a third multiplies pressure by, and what factor heating from 300 K to 900 K multiplies it by.',
        'Work out what each change alone does to the pressure before you multiply the two factors together.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the factor by which pressure is multiplied.' };
        const want = 3 * (900 / 300);
        if (Math.abs(v - want) < 0.05) return { ok: true };
        if (Math.abs(v - 3) < 0.05) return { ok: false, msg: 'A factor of 3 only accounts for one of the two changes.' };
        return { ok: false, msg: v > want ? 'The pressure factor is smaller than that.' : 'The pressure factor is larger than that.' };
      },
      reward: {
        log: 'Volume and temperature changes multiply pressure by 9.',
        title: 'Combined Gas Law',
        body: 'Cutting volume to a third multiplies pressure by $3$, and tripling kelvin temperature multiplies it by $3$ again: $3 \\times 3 = 9$ (the combined gas law).',
        math: {
          find: 'the combined pressure factor for $6\\text{ L} \\to 2\\text{ L}$ and $300\\text{ K} \\to 900\\text{ K}$',
          key: [['V_1 / V_2', 'volume factor'], ['T_2 / T_1', 'temperature factor']],
          steps: [
            { tex: '\\frac{P_2}{P_1} = \\frac{V_1}{V_2} \\times \\frac{T_2}{T_1}', say: 'Write the combined gas law as two pressure factors multiplied.' },
            { tex: '\\frac{P_2}{P_1} = \\hl{\\frac{6\\,\\cancel{\\text{L}}}{2\\,\\cancel{\\text{L}}}} \\times \\hl{\\frac{900\\,\\cancel{\\text{K}}}{300\\,\\cancel{\\text{K}}}}', say: 'Substitute both volume and kelvin temperature ratios.' },
            { tex: '\\frac{P_2}{P_1} = \\hl{3 \\times 3} = \\hl{9}', say: 'Both changes triple the pressure, so together they multiply it by $9$.' }
          ]
        },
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
      body: 'At constant pressure, gas volume scales with kelvin temperature (Charles\'s law). At constant volume, gas pressure scales with kelvin temperature (Gay-Lussac\'s law). Combining all three gives $\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}$ (the combined gas law).'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [put('little', 'slot:predict')],
  [dial('rb', 'temp', 4), typed('ans', '2')],
  [dial(RIG, 'temp', 1), dial(RIG, 'temp', 4), typed('ans', '49')],
  [put('sixth', 'slot:predict')],
  [dial(RIG, 'temp', 4), dial(RIG, 'temp', 2), put('sixth', 'slot:show')],
  [dial(RIG, 'temp', 3), dial(RIG, 'temp', 4), typed('ans', '300')],
  [dial(RIG, 'volume', 3), dial(RIG, 'temp', 3), typed('ans', '9')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial('rb', 'temp', 2), typed('ans', '1.5')],
  [dial(RIG, 'temp', 4), typed('ans', '98')],
  [],
  [dial(RIG, 'temp', 2), put('half', 'slot:show')],
  [dial(RIG, 'temp', 4), typed('ans', '150')],
  [dial(RIG, 'volume', 3), typed('ans', '3')]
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
export { rigAt, cylRead };
