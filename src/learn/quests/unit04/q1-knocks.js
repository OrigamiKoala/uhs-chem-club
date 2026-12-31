/**
 * q1-knocks.js — Bellows, bench one: PRESSURE AND TEMPERATURE.
 *
 * 1  PREDICT: which of a box's three pressure meters reads highest       (no instrument)
 * 2  TEST: meters on the roof, side wall, and floor                      -> Pressure (kPa), collisions
 * 3  heat the gas and rank four speed snapshots                          -> Speeds in a gas (Maxwell–Boltzmann)
 * 5  cool the box and follow the pressure line to zero                   -> Absolute zero (−273 °C), kelvin (K)
 * 6  a light and a heavy gas at one temperature                          -> Kinetic energy, kinetic molecular theory
 * 7  halve the volume at constant temperature                            -> Boyle's law
 * 8  pressure factor when compressing to 1.5 L (worked case first)       -> Using Boyle's law (P₁V₁ = P₂V₂)
 * 9  new pressure when nitrogen expands to 16.0 L (worked case first)    -> Expanding a gas (P₂ = P₁V₁ / V₂)
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import {
  gasTable, rig, box, tank, histCard, markerFixture, boxRead, rigAt, cylRead, markerRead, speedBins, toKelvin
} from '../../table/kits/gas.js';
import { widget, put, dial, cardIn, choiceColumn, predictStage, typed } from './_shared.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bpressure\b/i, introducedAt: 1 },
  { term: /\b(?:kpa|kilopascals?)\b/i, introducedAt: 2 },
  { term: /\bcollisions?\b/i, introducedAt: 2 },
  { term: /\babsolute zero\b/i, introducedAt: 5 },
  { term: /\bkelvin\b/i, introducedAt: 5 },
  { term: /\bkinetic energy\b/i, introducedAt: 6 },
  { term: /\bkinetic molecular theory\b/i, introducedAt: 6 },
  { term: /\bboyle.?s law\b/i, introducedAt: 7 }
];

/** Mole, particle and the other words Tallow earned are plain here. */
export const BUILDS_ON = ['unit01/q6-weigh'];

/** The key the player's guess is kept under (`engine/predict.js`). */
export const QUEST_KEY = 'unit04/q1-knocks';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const RIG = 'rig';
const BOX = 'box';
const T0 = 300;

/** The guesses of stage 1 and the verdicts of stage 2: one statement per wall, and the one that says they are alike. */
export const GUESSES = [
  ['roof', 'The roof meter reads highest'],
  ['side', 'The side wall meter reads highest'],
  ['floor', 'The floor meter reads highest'],
  ['same', 'All three read the same']
];

/** The heater of stage 2, in degrees C: the box is warmed and every meter is read again. */
const BOX_TEMPS = [20, 60, 100, 150, 200];
/** Stage 3's heater, in degrees C, and the shared scale of its screen and snapshots. */
const SPREAD = [-73, 27, 227, 527];
const REF_SPEEDS = Math.max(...speedBins('N2', toKelvin(SPREAD[0], 'C'), 24, 2400));
/** Stage 5's heater, in degrees C, used to plot pressure against °C down to zero. */
const ZERO_TEMPS = [-73, -23, 27, 77, 127];
const ZERO_TOL = 10;
/** The piston's settings in stages 6 and 7, in liters: 24 and its halvings, plus 8 and 4. */
const SQUEEZE = [24, 12, 8, 6, 4, 3];
/** Stage 7's cards for what happens to collisions when volume is halved. */
export const COLLISION_CARDS = [
  ['half', 'Half as many'],
  ['same', 'The same'],
  ['twice', 'Twice as many'],
  ['four', 'Four times as many']
];
/** Stage 8's volume beyond the dial (liters). */
const BEYOND = 1.5;
/** Stage 9: expanding nitrogen from 4.0 L at 240 kPa past the 12 L dial to 16.0 L. */
export const EXPAND_VOLS = [4, 6, 8, 12];
export const EXPAND_BEYOND = 16;
/** Moles of N₂ giving 240.0 kPa at 4.0 L and 300 K (n = PV / RT). */
const EXPAND_N = (240 * 4) / (8.314 * 300);

/** Which wall a box reads highest, or 'same' when no wall reads more than the others. */
export function wallMost(q) {
  const ps = q.walls.map(w => w.P);
  const hi = Math.max(...ps);
  const lo = Math.min(...ps);
  if (hi - lo <= hi * 0.005) return 'same';
  return q.walls.find(w => w.P === hi).id;
}

/** Stage 4: three gases on the dial, and three snapshots at the same 300 K on the same scale. */
export const HEAVIER = { gases: ['He', 'N2', 'Xe'], cards: [['a', 'He'], ['b', 'CO2'], ['c', 'Xe']], ref: Math.max(...speedBins('Xe', 300, 24, 2400)) };

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    ...predictStage({
      key: QUEST_KEY,
      title: 'Three Pressure Meters',
      prompt: 'Predict: In a sealed box of gas with pressure meters on its roof, side wall, and floor, which meter reads highest?',
      items: GUESSES,
      props: [tank('sample', 'Sealed gas', { x: 0, y: 0 }, { gas: 'N2', n: 1, V: 10, T: 300, noGauge: true, fixed: true })],
      hints: [
        'Think about whether gas particles settle near the floor or move freely through the whole box.',
        'Picture a single gas particle bouncing inside the box and notice which walls it hits.',
        'Ask whether fast-moving gas particles strike one wall harder or hit every wall about the same.'
      ],
      reward: {
        log: 'Prediction recorded.',
        title: 'Prediction Recorded',
        body: 'Your guess is locked in. Next, you will test a sealed box with three pressure meters.'
      }
    }),
    briefing: {
      speaker: 'Vess',
      body: 'A gas is made of tiny moving particles with mostly empty space between them. A pressure meter measures how hard those particles press against a wall when they hit it.',
      parts: [
        { title: 'Vess', body: 'A gas is made of tiny particles flying around in every direction with mostly empty space between them.' },
        { title: 'Vess', body: 'A pressure meter measures how hard those moving particles press against a wall when they hit it.' }
      ]
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const b = box(BOX, { x: 40, y: 35 }, {
      gas: 'N2', n: 1, V: 10, T: 300, temps: BOX_TEMPS, tempList: 'C', tempStart: 1, units: 'kpa', gaugeMax: 600, w: 74, side: 24, label: 'Sealed box'
    });
    const ch = choiceColumn(GUESSES, { x: 100, slotId: 'show', slotLabel: 'What the meters show' });
    return {
      title: 'Pressure on Every Wall',
      choice: { slot: 'show', options: ['roof', 'side', 'floor', 'same'] },
      briefing: {
        speaker: 'Vess',
        body: 'Test your prediction on a sealed box of nitrogen ($\\ce{N2}$) with meters on three walls. Each meter reads kilopascals (kPa), a unit of force per area of wall.',
        parts: [
          { title: 'Vess', body: 'Test your prediction on a sealed box of nitrogen ($\\ce{N2}$, two nitrogen atoms bonded together) gas with pressure meters on its roof, side wall, and floor.' },
          { title: 'Vess', body: 'Each meter reads pressure in kilopascals (kPa), a unit of force spread over an area of wall. Higher kPa means stronger pressure, and ordinary sea-level air pressure is about $101\\text{ kPa}$.' }
        ]
      },
      prompt: 'Which statement matches the three pressure meters as you heat the box?',
      widget,
      table: gasTable({
        pieces: ch.pieces,
        fixtures: [b],
        zones: { slots: [ch.slot] }
      }, { w: 122, h: 72 }),
      hints: [
        'Watch all three wall readings (ROOF, SIDE WALL, FLOOR) as you heat the box.',
        'Compare the three meters with each other at two different temperatures.',
        'Notice whether any wall gets a higher reading than the others as the gas warms.'
      ],
      check(state) {
        const t = state.table;
        const seen = t.fixtures[BOX].props.seen?.temp || [1];
        if (seen.length < 2) return { ok: false, notYet: true, msg: 'Turn the Heater dial to a warmer setting first so you can compare all three meters.' };
        const card = cardIn(t, 'show');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        const q = boxRead(t, BOX);
        const want = wallMost(q);
        if (card.id === want) return { ok: true };
        return { ok: false, msg: `Look at all three readings (ROOF, SIDE WALL, FLOOR) at ${Math.round(q.tC)} °C and compare them.` };
      },
      reward: {
        log: 'All three meters read the same.',
        title: 'Pressure',
        body: 'Gas particles fly in every direction and collide equally with every wall. Those collisions create pressure, measured in kilopascals (kPa), and heating raised all three meters together.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const r = rig(RIG, { x: 59, y: 21 }, {
      cyls: [{ id: 'a', label: 'Cylinder', gas: 'N2', n: 1, hold: 'V', V: 20, T: T0 }], temps: SPREAD, tempList: 'C', tempStart: 2, vmax: 20,
      speedScreen: true, screenRef: REF_SPEEDS, show: { gauge: false, volume: false, amount: false, temperature: true }, w: 108, h: 36, label: 'Cylinder'
    });
    const snap = (id, label, C) => histCard(id, label, { x: 0, y: 0 }, 'N2', toKelvin(C, 'C'), REF_SPEEDS);
    return {
      title: 'Speeds in a Gas',
      briefing: {
        speaker: 'Vess',
        body: 'In Stage 2, heating the nitrogen raised its pressure. The bar graph shows how many particles move at each speed from $0\\text{ m/s}$ to $2400\\text{ m/s}$.',
        parts: [
          { title: 'Vess', body: 'In Stage 2, heating the nitrogen raised its pressure. Look inside the cylinder to see what heating actually does to the particles\' speeds.' },
          { title: 'Vess', body: 'The bar graph shows speeds from $0\\text{ m/s}$ (meters per second, left) to $2400\\text{ m/s}$ (right), where taller bars mean more particles at that speed. Each snapshot card records that graph at one temperature.' }
        ]
      },
      prompt: 'Order the four speed snapshots from coldest (left) to hottest (right).',
      widget,
      table: gasTable({
        pieces: [snap('a', 'SNAPSHOT A', 527), snap('b', 'SNAPSHOT B', 27), snap('c', 'SNAPSHOT C', 227), snap('d', 'SNAPSHOT D', -73)],
        fixtures: [r],
        zones: { rail: { id: 'rail', at: { x: 59, y: 55 }, size: { w: 104, h: 20 }, first: 'Coldest', last: 'Hottest', items: ['a', 'b', 'c', 'd'], start: ['a', 'b', 'c', 'd'] } }
      }, { w: 118, h: 68 }),
      hints: [
        'Turn the Heater dial and compare the cylinder\'s speed screen with the four snapshots.',
        'Match each heater temperature (−73, 27, 227, and 527 °C) to the snapshot with the same bar shape.',
        'Heating shifts the curve toward higher speeds and spreads it wider, so colder snapshots stay taller and narrower on the left.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 4) return { ok: false, notYet: true, msg: 'Put all four snapshots on the strip.' };
        const temp = id => t.pieces[id].props.T;
        const want = ['a', 'b', 'c', 'd'].sort((x, y) => temp(x) - temp(y));
        if (order.join() === want.join()) return { ok: true };
        for (let i = 0; i < order.length - 1; i++) {
          if (temp(order[i]) > temp(order[i + 1])) {
            return { ok: false, msg: `${t.pieces[order[i]].label} is hotter than ${t.pieces[order[i + 1]].label}: swap them so colder is on the left.` };
          }
        }
        return { ok: false, msg: 'Two adjacent snapshots on the strip are in the wrong order.' };
      },
      reward: {
        log: 'Every gas has a range of speeds.',
        title: 'Speeds in a Gas',
        body: 'Gas particles move at a range of speeds. Heating shifts the whole curve to higher speeds and spreads it wider, which is why warmer gas hits walls harder.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const r = rig(RIG, { x: 59, y: 21 }, {
      cyls: [{ id: 'a', label: 'Cylinder', gas: 'He', n: 1, hold: 'V', V: 20, T: T0 }], gases: HEAVIER.gases, gasStart: 1, gasWithMass: true, vmax: 20,
      speedScreen: true, screenRef: HEAVIER.ref, show: { gauge: false, volume: false, amount: false, temperature: false, kelvin: false }, w: 108, h: 36, title: 'Cylinder at 27 °C', label: 'Cylinder'
    });
    return {
      title: 'Same Temperature, Heavier Gas',
      briefing: {
        speaker: 'Vess',
        body: 'Heating changed the speeds of one gas. Now the temperature stays at $27\\,^\\circ\\text{C}$ and the gas changes, from helium at $4\\text{ g/mol}$ to xenon at $131\\text{ g/mol}$.',
        parts: [
          { title: 'Vess', body: 'Heating changed the speeds of one gas. Now the temperature stays at $27\\,^\\circ\\text{C}$ and the gas in the cylinder changes instead.' },
          { title: 'Vess', body: 'The Gas dial gives the mass of one mole of each gas. Carbon dioxide is not on the dial: its mass, $44\\text{ g/mol}$, lies between nitrogen and xenon.' }
        ]
      },
      prompt: 'Which snapshot shows carbon dioxide ($44\\text{ g/mol}$) at the same temperature as the cylinder?',
      widget,
      table: gasTable({
        pieces: HEAVIER.cards.map(([id, gas], i) => histCard(id, `SNAPSHOT ${id.toUpperCase()}`, { x: 30 + i * 29, y: 85 }, gas, T0, HEAVIER.ref)),
        fixtures: [r],
        zones: { slots: [{ id: 'co2', label: 'Carbon dioxide', at: { x: 59, y: 56 }, size: { w: 30, h: 20 } }] }
      }, { w: 118, h: 98 }),
      hints: [
        'Turn the Gas dial and watch what a heavier gas does to the bars.',
        'Compare the nitrogen bars with the xenon bars.',
        'Carbon dioxide is heavier than nitrogen and lighter than xenon, so its bars must fall between those two.'
      ],
      check(state) {
        const p = cardIn(state.table, 'co2');
        if (!p) return { ok: false, notYet: true, msg: 'Place a snapshot in the slot.' };
        const { gas } = p.props;
        if (gas === 'CO2') return { ok: true };
        return { ok: false, msg: gas === 'O2' ? 'That snapshot is almost the same as nitrogen, a gas of 28 g/mol.' : gas === 'He' ? 'That snapshot reaches higher speeds than nitrogen does.' : 'That snapshot is as tall and narrow as xenon, a gas of 131 g/mol.' };
      },
      reward: {
        log: 'At one temperature, a heavier gas is slower.',
        title: 'Mass and Speed',
        body: 'At one temperature, heavier particles move slower on average. Their bars sit further left and stand taller, because more particles share a narrower range of speeds.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const b = box(BOX, { x: 30, y: 32 }, {
      gas: 'N2', n: 1, V: 10, T: 300, temps: ZERO_TEMPS, tempList: 'C', tempStart: 3, units: 'kpa', gaugeMax: 600,
      plot: { x: 'TC', y: 'P' }, w: 56, side: 19, label: 'Sealed box'
    });
    return {
      title: 'Where Pressure Runs Out',
      briefing: {
        speaker: 'Vess',
        body: 'Heating sped the particles up and raised the pressure, so cooling slows them down and lowers it. Plot several temperatures and extend the line to see where pressure would hit zero.',
        parts: [
          { title: 'Vess', body: 'Heating sped the particles up and raised the pressure. Cooling slows the particles down, so their wall collisions weaken and the pressure drops.' },
          { title: 'Vess', body: 'Record the pressure at several Celsius ($^\\circ\\text{C}$) temperatures to plot points on the graph, then extend the straight line to find where pressure would hit zero.' }
        ]
      },
      prompt: 'At what temperature would this gas\'s pressure reach zero if you kept cooling it?',
      widget,
      table: gasTable({
        fixtures: [b, markerFixture('zero', 'Pressure reaches zero at', { x: 88, y: 50 }, { min: -400, max: 0, step: 10, start: 0, unit: '°C', w: 50 })],
        tools: ['straightedge']
      }, { w: 116, h: 64, recorder: { at: { x: 88, y: 20 }, size: { w: 50, h: 32 }, xLabel: 'Temperature', xUnit: '°C', yLabel: 'Pressure', yUnit: 'kPa', range: { xMin: -300, xMax: 200, yMin: 0, yMax: 400 } } }),
      hints: [
        'Record the pressure at several temperatures on the Heater dial to plot points on the graph.',
        'Notice that the plotted points form a straight line sloping down toward 0 kPa.',
        'Follow the extended straight line past your coldest recorded point to where it crosses 0 kPa.'
      ],
      check(state) {
        const t = state.table;
        const v = markerRead(t, 'zero');
        if (v === 0) return { ok: false, notYet: true, msg: 'At 0 °C the pressure is still 222 kPa. Move the dial to where the line crosses 0 kPa.' };
        if (Math.abs(v - (-273.15)) <= ZERO_TOL) return { ok: true };
        return { ok: false, msg: t.recorder.tool ? `At ${v} °C the line is not at 0 kPa; check where the extended line crosses zero on the graph.` : 'Record at least two temperatures and press Straightedge to extend the line to 0 kPa.' };
      },
      reward: {
        log: 'Pressure reaches zero at $-273\\,^\\circ\\text{C}$.',
        title: 'Absolute Zero and Kelvin',
        body: 'The line hits zero at $-273\\,^\\circ\\text{C}$, called absolute zero. The kelvin scale starts there ($\\text{K} = {}^\\circ\\text{C} + 273$), so $27\\,^\\circ\\text{C}$ is $300\\text{ K}$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const rg = (id, at, label, gas, n, extra) => rig(id, at, {
      cyls: [{ id: 'a', label, gas, n, hold: 'V', V: 20, T: T0, ...(extra.T ? { T: extra.T } : {}) }],
      ...(extra.temps ? { temps: extra.temps, tempList: 'K', tempStart: 1 } : {}), vmax: 20, compact: true, w: 44, h: 46,
      show: { gauge: false, volume: false, temperature: false, amount: false, kelvin: true, speed: true, energy: true },
      words: { speed: 'SPEED', energy: 'KINETIC ENERGY' }
    });
    return {
      title: 'Mass and Kinetic Energy',
      briefing: {
        speaker: 'Vess',
        body: 'You just saw that kelvin temperature tracks gas motion starting from $0\\text{ K}$. Kinetic energy is energy of motion, measured here in zeptojoules ($1\\text{ zJ} = 10^{-21}\\text{ J}$).',
        parts: [
          { title: 'Vess', body: 'You just saw that kelvin temperature tracks gas motion starting from $0\\text{ K}$. Does that mean light helium ($\\ce{He}$) and eleven-times-heavier carbon dioxide ($\\ce{CO2}$) move at the same speed at $300\\text{ K}$?' },
          { title: 'Vess', body: 'Kinetic energy is energy of motion, measured here in zeptojoules ($1\\text{ zJ} = 10^{-21}\\text{ J}$, where J is the joule, a unit of energy, and $10^{-21}$ means $1$ divided by $10^{21}$). A particle has more kinetic energy when it is heavier or moving faster.' }
        ]
      },
      prompt: 'At what temperature do carbon dioxide ($\\ce{CO2}$) particles have the same average kinetic energy as helium ($\\ce{He}$) particles at $300\\text{ K}$?',
      widget,
      table: gasTable({
        fixtures: [
          rg('ra', { x: 25, y: 28 }, 'Cylinder A', 'He', 1, { T: 300 }),
          rg('rb', { x: 73, y: 28 }, 'Cylinder B', 'CO2', 2, { temps: [200, 250, 300, 350, 400] })
        ]
      }, { w: 98, h: 56 }),
      hints: [
        'Turn Cylinder B\'s Heater dial and watch its KINETIC ENERGY reading change.',
        'Compare the KINETIC ENERGY and SPEED readings of both cylinders as Cylinder B warms up.',
        'A heavier particle carries the same kinetic energy at a lower speed, so compare the kinetic energy readings, not the speeds.'
      ],
      check(state) {
        const t = state.table;
        const a = cylRead(t, 'ra', 0);
        const b = cylRead(t, 'rb', 0);
        if (Math.round(t.fixtures.rb.dials.temp.value) === 1 && Math.abs(a.energy - b.energy) > 1e-9) {
          return { ok: false, notYet: true, msg: 'Turn Cylinder B\'s Heater dial first and watch its KINETIC ENERGY reading.' };
        }
        if (Math.abs(a.energy - b.energy) <= 1e-9) return { ok: true };
        return {
          ok: false,
          msg: a.energy > b.energy
            ? `At ${Math.round(b.T)} K, Cylinder B's kinetic energy (${b.energy.toFixed(2)} zJ) is lower than Cylinder A's (${a.energy.toFixed(2)} zJ).`
            : `At ${Math.round(b.T)} K, Cylinder B's kinetic energy (${b.energy.toFixed(2)} zJ) is higher than Cylinder A's (${a.energy.toFixed(2)} zJ).`
        };
      },
      reward: {
        log: 'Same kinetic energy at the same temperature.',
        title: 'Temperature and Kinetic Energy',
        body: 'Both gases share the same average kinetic energy at $300\\text{ K}$, even though lighter helium moves over three times faster. In kinetic molecular theory, temperature measures average kinetic energy, not speed.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const r = rig(RIG, { x: 40, y: 34 }, {
      cyls: [{ id: 'a', label: 'Cylinder', gas: 'He', n: 1, hold: 'dial', V: 24, T: 300 }], volumes: SQUEEZE, volumeStart: 1, vmax: 24, w: 76, h: 56,
      show: { temperature: false, amount: false, knocks: true }, words: { knocks: 'COLLISIONS' }, label: 'Cylinder'
    });
    const ch = choiceColumn(COLLISION_CARDS, { x: 100, slotId: 'answer', slotLabel: 'Collisions' });
    return {
      title: 'Volume and Pressure',
      choice: { slot: 'answer', options: ['half', 'same', 'twice', 'four'] },
      briefing: {
        speaker: 'Vess',
        body: 'So far, heating changed pressure by changing particle speed. Now keep the temperature fixed and change only the cylinder\'s volume.',
        parts: [
          { title: 'Vess', body: 'So far, heating changed pressure by changing particle speed. Now keep the temperature fixed and change only the container\'s volume by moving its sliding lid (a piston).' },
          { title: 'Vess', body: 'Slide the piston to halve the volume (in liters, L) and watch how the wall collisions per second and the pressure respond.' }
        ]
      },
      prompt: 'When the volume is halved, what happens to the collisions with the walls each second?',
      widget,
      table: gasTable({
        pieces: ch.pieces,
        fixtures: [r],
        zones: { slots: [ch.slot] }
      }, { w: 122, h: 72 }),
      hints: [
        'Use the Piston dial to compare two volumes where one is half the other, such as 24 L and 12 L.',
        'Compare the COLLISIONS counter and the pressure at both volumes.',
        'Think about how often the same particles hit the walls when they only have half the distance to cross.'
      ],
      check(state) {
        const t = state.table;
        const seen = t.fixtures[RIG].props.seen?.volume || [1];
        const vols = seen.map(i => SQUEEZE[i - 1]);
        const hasHalf = vols.some(a => vols.some(b => Math.abs(a - 2 * b) < 0.01));
        if (!hasHalf) return { ok: false, notYet: true, msg: 'Turn the Piston dial to compare a volume with half that volume first.' };
        const card = cardIn(t, 'answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id === 'twice') return { ok: true };
        return { ok: false, msg: 'Compare the COLLISIONS counter at 24 L and 12 L on the cylinder.' };
      },
      reward: {
        log: 'Half the volume gives twice the collisions and twice the pressure.',
        title: 'Boyle\'s Law',
        body: 'Halving the volume doubles the wall collisions each second and doubles the pressure. This relationship is Boyle\'s law.',
        model: { type: 'bellows-scene', scene: 'boyle' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const r = rig(RIG, { x: 45, y: 26 }, {
      cyls: [{ id: 'a', label: 'Cylinder', gas: 'He', n: 1, hold: 'dial', V: 24, T: 300 }], volumes: SQUEEZE, volumeStart: 1, vmax: 24, w: 84, h: 48,
      show: { temperature: false, amount: false }, label: 'Cylinder'
    });
    return {
      title: 'Using Boyle\'s Law',
      briefing: {
        speaker: 'Vess',
        body: 'At a fixed temperature, $\\text{pressure} \\times \\text{volume}$ stays constant: $P_1 V_1 = P_2 V_2$. When a quantity doubles, it is multiplied by a factor of 2.',
        parts: [
          { title: 'Vess', body: 'In Stage 7, halving the volume doubled the pressure because $\\text{pressure} \\times \\text{volume}$ stays constant at a fixed temperature.' },
          { title: 'Vess', body: 'We write this as $P_1 V_1 = P_2 V_2$, where the small number $1$ marks the starting pressure ($P$) and volume ($V$), and $2$ marks the new values. Step through another compression example below.' }
        ],
        worked: {
          find: 'the pressure factor when compressing from $12\\text{ L}$ to $3.0\\text{ L}$',
          key: [['P_1, V_1', 'starting pressure and volume'], ['P_2, V_2', 'new pressure and volume']],
          steps: [
            { tex: 'P_1 V_1 = P_2 V_2', say: 'At constant temperature, pressure times volume stays the same before and after the change.' },
            { tex: '\\frac{P_2}{P_1} = \\hl{\\frac{V_1}{V_2}} = \\hl{\\frac{12\\,\\cancel{\\text{L}}}{3.0\\,\\cancel{\\text{L}}}}', say: 'Divide both sides by $P_1 V_2$ so the pressure factor sits on the left and the volume ratio sits on the right.' },
            { tex: '\\frac{P_2}{P_1} = \\hl{4}', say: 'Four times smaller volume means particles hit the walls four times as often, multiplying pressure by $4$.' }
          ]
        }
      },
      prompt: `If this gas starts at $24\\text{ L}$ and is compressed to $${BEYOND}\\text{ L}$, by what factor is its pressure multiplied?`,
      entry: { id: 'ans', label: 'Pressure factor', unit: '×' },
      widget,
      table: gasTable({ fixtures: [r] }, { w: 90, h: 56 }),
      hints: [
        'Compare the starting volume (24 L) with the final volume (1.5 L).',
        'Use the Piston dial to verify that cutting the volume in half doubles the pressure.',
        'Pressure and volume change by opposite factors, so divide the starting volume by the new volume.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the factor by which pressure is multiplied.' };
        const want = 24 / BEYOND;
        if (Math.abs(v - want) / want < 0.02) return { ok: true };
        return {
          ok: false,
          msg: v <= 1
            ? 'Compressing a gas to a smaller volume raises its pressure, so the factor must be greater than 1.'
            : `Multiplying by ${v} matches compressing to ${(24 / v).toFixed(1)} L, not ${BEYOND} L.`
        };
      },
      reward: {
        log: 'Compressing from 24 L to 1.5 L multiplies pressure by 16.',
        title: 'Using Boyle\'s Law',
        body: 'Because $1.5\\text{ L}$ is one-sixteenth of $24\\text{ L}$, the pressure is multiplied by a factor of $16$.',
        math: {
          find: 'the pressure factor for $24\\text{ L}$ compressed to $1.5\\text{ L}$',
          key: [['V_1', 'starting volume, $24\\text{ L}$'], ['V_2', 'final volume, $1.5\\text{ L}$']],
          steps: [
            { tex: 'P_1 V_1 = P_2 V_2', say: 'Start with Boyle\'s law at constant temperature.' },
            { tex: '\\frac{P_2}{P_1} = \\hl{\\frac{24\\,\\cancel{\\text{L}}}{1.5\\,\\cancel{\\text{L}}}}', say: 'Divide the starting volume by the final volume.' },
            { tex: '\\frac{P_2}{P_1} = \\hl{16}', say: 'The gas fills one-sixteenth the volume, so pressure multiplies by $16$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    const r = rig(RIG, { x: 45, y: 26 }, {
      cyls: [{ id: 'a', label: 'Cylinder', gas: 'N2', n: EXPAND_N, hold: 'dial', V: EXPAND_VOLS[0], T: 300 }],
      volumes: EXPAND_VOLS, volumeStart: 1, vmax: 12, w: 84, h: 48,
      show: { temperature: false, amount: false }, label: 'Cylinder'
    });
    return {
      title: 'Expanding a Gas',
      briefing: {
        speaker: 'Vess',
        body: 'Boyle\'s law ($P_1 V_1 = P_2 V_2$) also finds the new pressure when a gas expands into a larger volume. Expanding spreads the particles out so pressure drops.',
        parts: [
          { title: 'Vess', body: 'Stage 8 found a pressure factor when compressing a gas. Boyle\'s law ($P_1 V_1 = P_2 V_2$) also finds the exact new pressure when a gas expands into a larger volume.' },
          { title: 'Vess', body: 'Expanding spreads the same particles across more volume, so they hit the walls less often and the pressure drops. See how $P_2$ is solved on another cylinder below.' }
        ],
        worked: {
          find: 'the new pressure $P_2$ when $5.0\\text{ L}$ at $200\\text{ kPa}$ expands to $25.0\\text{ L}$',
          key: [['P_1', 'starting pressure, $200\\text{ kPa}$'], ['V_1', 'starting volume, $5.0\\text{ L}$'], ['V_2', 'final volume, $25.0\\text{ L}$']],
          steps: [
            { tex: 'P_1 V_1 = P_2 V_2', say: 'Start with Boyle\'s law because the temperature stays fixed.' },
            { tex: 'P_2 = \\hl{\\frac{P_1 V_1}{V_2}}', say: 'Divide both sides by $V_2$ to solve for the new pressure.' },
            { tex: 'P_2 = \\frac{\\hl{200\\,\\text{kPa} \\times 5.0\\,\\cancel{\\text{L}}}}{\\hl{25.0\\,\\cancel{\\text{L}}}}', say: 'Substitute the starting and final values; liters cancel, leaving kPa.' },
            { tex: 'P_2 = \\hl{40\\,\\text{kPa}}', say: 'Five times the volume gives one-fifth the pressure.' }
          ]
        }
      },
      prompt: `If this nitrogen expands from $4.0\\text{ L}$ at $240\\text{ kPa}$ to $${EXPAND_BEYOND}.0\\text{ L}$ at the same temperature, what is its new pressure?`,
      entry: { id: 'ans', label: 'New pressure', unit: 'kPa' },
      widget,
      table: gasTable({ fixtures: [r] }, { w: 90, h: 56 }),
      hints: [
        'Slide the Piston dial to 8 L and 12 L to check that pressure times volume stays equal to 960 kPa·L.',
        'Compare the starting volume (4.0 L) with the final volume (16.0 L).',
        'Rearrange $P_1 V_1 = P_2 V_2$ to solve for $P_2$ by dividing the constant product by $16.0\\text{ L}$.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the new pressure in kPa.' };
        const a = rigAt(t, RIG, { volume: 1 })[0];
        const want = (a.P * a.V) / EXPAND_BEYOND;
        if (Math.abs(v - want) / want < 0.02) return { ok: true };
        return {
          ok: false,
          msg: v >= 240
            ? 'Expanding into a larger volume lowers the pressure below 240 kPa.'
            : `At 16.0 L, ${v} × 16.0 does not match the starting 240 × 4.0 product of 960 kPa·L.`
        };
      },
      reward: {
        log: 'Expanding from 4.0 L to 16.0 L drops pressure to 60 kPa.',
        title: 'Expanding a Gas',
        body: 'Four times the volume spreads the particles out so they hit the walls one-fourth as often, dropping pressure from $240\\text{ kPa}$ to $60\\text{ kPa}$.',
        math: {
          find: 'the new pressure $P_2$ at $16.0\\text{ L}$',
          key: [['P_1', '$240\\text{ kPa}$'], ['V_1', '$4.0\\text{ L}$'], ['V_2', '$16.0\\text{ L}$']],
          steps: [
            { tex: 'P_1 V_1 = P_2 V_2', say: 'Pressure times volume stays constant at fixed temperature.' },
            { tex: 'P_2 = \\hl{\\frac{P_1 V_1}{V_2}} = \\hl{\\frac{240\\,\\text{kPa} \\times 4.0\\,\\cancel{\\text{L}}}{16.0\\,\\cancel{\\text{L}}}}', say: 'Divide the starting product by the final volume.' },
            { tex: 'P_2 = \\frac{\\hl{960\\,\\text{kPa}}}{16.0} = \\hl{60\\,\\text{kPa}}', say: 'Four times the volume gives one-fourth the pressure.' }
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
      body: 'Gas pressure comes from particles colliding equally with every wall. Heating speeds particles up and cooling slows them toward absolute zero ($-273\\,^\\circ\\text{C}$, or $0\\text{ K}$), while temperature measures average kinetic energy. At constant temperature, $P_1 V_1 = P_2 V_2$ (Boyle\'s law).'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [put('floor', 'slot:predict')],
  [dial(BOX, 'temp', 3), dial(BOX, 'temp', 5), put('same', 'slot:show')],
  [dial(RIG, 'temp', 1), dial(RIG, 'temp', 4), put('d', 'rail:0'), put('b', 'rail:1'), put('c', 'rail:2'), put('a', 'rail:3')],
  [dial(RIG, 'gas', 2), dial(RIG, 'gas', 3), put('b', 'slot:co2')],
  [dial(BOX, 'temp', 1), { run: BOX }, dial(BOX, 'temp', 3), { run: BOX }, dial(BOX, 'temp', 5), { run: BOX }, { lay: { kind: 'straightedge', through: [0, 2] } }, dial('zero', 'value', -270)],
  [dial('rb', 'temp', 3)],
  [dial(RIG, 'volume', 2), put('twice', 'slot:answer')],
  [dial(RIG, 'volume', 3), dial(RIG, 'volume', 6), typed('ans', '16')],
  [dial(RIG, 'volume', 3), dial(RIG, 'volume', 4), typed('ans', '60')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial(BOX, 'temp', 3), put('floor', 'slot:show')],
  [put('a', 'rail:0'), put('b', 'rail:1'), put('c', 'rail:2'), put('d', 'rail:3')],
  [dial(RIG, 'gas', 2), put('c', 'slot:co2')],
  [dial(BOX, 'temp', 1), { run: BOX }, dial(BOX, 'temp', 5), { run: BOX }, { lay: { kind: 'straightedge', through: [0, 1] } }, dial('zero', 'value', -100)],
  [dial('rb', 'temp', 4)],
  [dial(RIG, 'volume', 2), put('four', 'slot:answer')],
  [dial(RIG, 'volume', 6), typed('ans', '830')],
  [dial(RIG, 'volume', 4), typed('ans', '960')]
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
export { rigAt, cylRead, boxRead };
