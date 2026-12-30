/**
 * boss-undertow.js — Learn world 6 elite: THE UNDERTOW.
 *
 * A brine crawler the size of a harbour tug, dragging the quay toward the freeze. It is made of everything Mirrowen measured, and each of
 * its five phases puts the TABLETOP of a bench the player has worked back in front of them, on the matter kit, with a NEW case on the table
 * and the Undertow standing in the table's corner, watching it. Each phase is a different tool and ONE decision:
 *
 *   1  the hold     three jars of other substances sorted by state                  (the press and tank, bench 1)
 *   2  the siphons  four liquids ranked by the heat to pull their molecules apart   (the probe, bench 2)
 *   3  the vent     the temperature ethanol boils at on a mountain, typed            (the vapour flask, bench 3)
 *   4  the melt     the heat to melt and warm 54.0 g of ice to boiling, typed        (the heating curve, bench 5)
 *   5  the dose     the stock needed to make a flask of weaker brine, typed          (the flask bench, bench 6)
 *
 * The fight keeps every rule a bench stage keeps. A phase prompt states the objective and never the route. A hint rung is one sentence
 * and never the answer; rung 1 names the control. A refusal names what the table shows, never the rule. Nothing blocks a correct commit.
 * A miss costs one point of Integrity and three knock the table back, with every reading and hint still kept. The foe is the Undertow
 * itself, in the corner pad of each table (`table/layout.js` `FOE_PAD`: x from 126.5, y to 23.5 on a 150 x 64 table): it only observes,
 * and a boss phase never declares a field stage. No prediction is asked here: a boss tests what the benches taught.
 *
 * Clearing it files the Case File clue. The boss pays no XP: the main story never does.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import {
  matterTable, molCard, probeFixture, plaqueFixture, whereIs, fixed
} from '../../table/kits/matter.js';
import { jarCard, pressFixture } from '../../table/kits/matter-window.js';
import { flaskFixture as vapourFlask, liquidCard } from '../../table/kits/matter-vapour.js';
import { heatCurveFixture } from '../../table/kits/matter-curve.js';
import { flaskFixture as solutionFlask, sample } from '../../table/kits/matter-flask.js';
import { HEATER_STEPS, OUTSIDE_STEPS } from '../../engine/matterdata-vapour.js';
import { stateAt } from '../../engine/matterdata-window.js';
import { SUBSTANCES, boilingPoint, vaporPressure, PHASE_WATER, dilute, stockVolume } from '../../engine/matterdata.js';
import { session } from '../../../session.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit06/q1-states', 'unit06/q2-grip', 'unit06/q3-boil', 'unit06/q5-crossing', 'unit06/q6-solution'
];


const SPEAKER = 'Vess';

/** Every key on these tables says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The Undertow, as every phase's foe: one body, watching the table. It reads no probe, it only observes. */
const UNDERTOW_FOE = [{ id: 'undertow', label: 'The Undertow' }];

const widget = { type: 'table', label: 'The bench' };
export const CLUE_ID = 'clue_mirrowen_freeze';

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const kj = v => (v < 1 ? (v + 1e-9).toFixed(2) : (v + 1e-9).toFixed(1));

/* ------------------------------------------------------------------
   THE FIGURES (every one asked of the planners, none typed twice)
   ------------------------------------------------------------------ */

// Phase 1: three jars of other substances, at temperatures that set their state.
const P1_JARS = [
  { id: 'a', label: 'A', sample: 'CO2', T: -90 },
  { id: 'b', label: 'B', sample: 'I2', T: 150 },
  { id: 'c', label: 'C', sample: 'Ar', T: -150 }
].map(j => ({ ...j, tray: stateAt(j.sample, j.T) }));
const STATE_LABEL = { solid: 'Solid', liquid: 'Liquid', gas: 'Gas' };

// Phase 2: four liquids, whose order by grip is the reverse of their order by mass.
const P2 = ['ether', 'acetone', 'ethanol', 'H2O'];
const P2_BY_GRIP = [...P2].sort((a, b) => SUBSTANCES[a].grip - SUBSTANCES[b].grip);
const idOf = s => s.toLowerCase();

// Phase 3: ethanol on a mountain where the air pushes with the last step of the Outside dial.
const MOUNTAIN_KPA = OUTSIDE_STEPS[OUTSIDE_STEPS.length - 1];
const P3_BP = boilingPoint('ethanol', MOUNTAIN_KPA);
const P3_TOL = 3;

// Phase 4: 54.0 g of ice at 0 °C melted and warmed to 100 °C. 3.00 mol x 6.01 kJ and 54.0 g x 4.184 x 100 °C.
const P4_G = 54.0;
const P4_KJ = ((P4_G / PHASE_WATER.M) * PHASE_WATER.fus * 1000 + P4_G * PHASE_WATER.cLiquid * 100) / 1000;

// Phase 5: 250 mL of 0.300 M from 1.50 M stock.
const P5 = { stockM: 1.5, wantM: 0.3, flask: 250, stocks: [20, 40, 60, 80] };
const P5_ML = stockVolume(P5.stockM, P5.wantM, P5.flask);

/* ------------------------------------------------------------------
   THE FIVE PHASES
   Each keeps the top-right corner clear for the foe (x from 126.5, y to 23.5 on a 150 x 64 table).
   ------------------------------------------------------------------ */

const POUR = { lump: 'kept its solid shape in the tank', pool: 'lay flat in the bottom of the tank', spread: 'spread through the whole tank' };
const said = jar => {
  const did = jar.props.did || {};
  const bits = [];
  if (did.pour) bits.push(POUR[did.pour]);
  if (did.sq != null) bits.push(did.sq < 1 ? `compressed to ${Math.round(did.sq * 100)} % of its volume` : 'did not compress smaller');
  return bits.join(' and ');
};

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const press = pressFixture('press', { x: 47, y: 23 });
    const spots = [{ x: 104, y: 13 }, { x: 104, y: 34 }, { x: 127, y: 34 }];
    const jars = P1_JARS.map((j, i) => jarCard(j.id, j.label, spots[i], { sample: j.sample, T: j.T }));
    const trays = ['solid', 'liquid', 'gas'].map((id, i) => ({ id, label: STATE_LABEL[id], at: { x: 24 + i * 46, y: 62 }, size: { w: 42, h: 24 }, cell: 23, cellH: 22, single: true, view: { solid: 'lump', liquid: 'pool', gas: 'spread' }[id] }));
    return {
      id: 'p1-hold',
      title: 'Phase 1 · The Hold',
      briefing: {
        speaker: SPEAKER,
        body: 'The Undertow combines every Mirrowen bench. Start with Bench 1: these three flasks hold substances other than water, so test how each behaves under the piston and inside the tank.'
      },
      prompt: 'Which sealed flask holds a solid, which holds a liquid, and which holds a gas?',
      widget,
      table: matterTable({ bounds: { w: 140, h: 76 }, recorder: { at: { x: 137.4, y: 45 }, size: { w: 5, h: 3.4 } }, pieces: jars, fixtures: [press.fixture], zones: { slots: [press.slot], trays } }),
      foes: UNDERTOW_FOE,
      encounter: {
        species: 'the undertow',
        act: 'Commit Sort',
        intent: 'The Undertow drags the quay in three flasks, each in a state of its own.'
      },
      hints: [
        'Use the piston and the "Transfer" button on each flask, then drag it into a tray.',
        'Compare what each flask did with what the flasks of water did on the first bench.',
        'A flask sorts by how its contents behave, whatever they are made of.'
      ],
      check(state) {
        const t = state.table;
        const jars = P1_JARS.map(j => t.pieces[j.id]);
        if (jars.some(j => !t.zones.trays[whereIs(t, j.id)])) return { ok: false, notYet: true, msg: 'Put every flask in a tray.' };
        const untested = jars.find(j => !j.props.did?.pour && j.props.did?.sq == null);
        if (untested) return { ok: false, msg: `Try Flask ${untested.label} in the piston or tank first.` };
        const bad = P1_JARS.find(j => whereIs(t, j.id) !== j.tray);
        if (!bad) return { ok: true };
        const s = said(t.pieces[bad.id]);
        return { ok: false, msg: `Flask ${bad.label} sits in the "${STATE_LABEL[whereIs(t, bad.id)]}" tray, but ${s ? `its contents ${s}` : 'it has not been transferred or compressed yet'}.` };
      },
      reward: {
        log: 'Dry ice stayed a solid block, iodine pooled and argon spread.',
        title: 'The Hold Breaks',
        body: 'Whatever the substance, a solid keeps its shape, a liquid keeps its volume and a gas fills its container. Iodine is a liquid at 150 °C and argon a gas at −150 °C.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const probe = probeFixture('probe', { x: 32, y: 21 }, { accepts: ['ether'] });
    const names = { ether: 'diethyl ether', acetone: 'acetone', ethanol: 'ethanol', H2O: 'water' };
    const struct = { ether: '$\\ce{C2H5OC2H5}$', acetone: '$\\ce{CH3COCH3}$', ethanol: '$\\ce{C2H5OH}$', H2O: '$\\ce{H2O}$' };
    const mass = id => `${SUBSTANCES[id].M.toFixed(1)} g/mol`;
    const subOf = id => (id === 'h2o' ? 'H2O' : id);
    const at = [{ x: 24, y: 59 }, { x: 50, y: 59 }, { x: 76, y: 59 }, { x: 102, y: 59 }];
    const cards = P2.map((s, i) => molCard(idOf(s), s, names[s], at[i], { dipoles: SUBSTANCES[s].polar, shown: `${struct[s]} · ${mass(s)}` }));
    return {
      id: 'p2-siphons',
      title: 'Phase 2 · The Siphons',
      briefing: {
        speaker: SPEAKER,
        body: 'The probe tests only diethyl ether as a reference value. Use molecular formulas, polarity, and hydrogen-bonding groups from Bench 2 to rank all four liquids.',
        parts: [
          {
            title: 'One Reference Reading',
            body: 'This damaged probe can only measure diethyl ether directly. Use that reading as a starting point.'
          },
          {
            title: 'Apply Bench 2',
            body: 'Check each card\'s formula and look for $\\ce{O-H}$ groups that form hydrogen bonds, polar groups, and nonpolar parts to rank the four liquids from least heat to most.'
          }
        ]
      },
      prompt: 'Order all four liquids from the least heat needed to boil apart a mole to the most.',
      widget,
      table: matterTable({
        bounds: { w: 126, h: 72 },
        layout: 'as-drawn',
        recorder: { at: { x: 123.4, y: 45 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [probe.fixture],
        zones: { slots: [probe.slot], rail: { at: { x: 63, y: 59 }, size: { w: 116, h: 16 }, labelLift: 3.2, first: 'Needs least heat', last: 'Needs most heat', items: cards.map(c => c.id), start: ['h2o', 'ether', 'ethanol', 'acetone'] } }
      }),
      foes: UNDERTOW_FOE,
      encounter: {
        species: 'the undertow',
        act: 'Commit Order',
        intent: 'The Undertow draws on four siphons, each holding its liquid with an attraction of its own.'
      },
      hints: [
        'Drag diethyl ether into the probe, press "Separate", then put all four cards on the rail.',
        'Look at the structure on each card: which molecules have an $\\ce{O-H}$ bond, and which do not?',
        'Rank the liquids from the weakest intermolecular forces on the left to the strongest on the right.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 4) return { ok: false, notYet: true, msg: 'Put all 4 cards on the rail.' };
        if (order.join() === P2_BY_GRIP.map(idOf).join()) return { ok: true };
        const k = order.findIndex((id, i) => i > 0 && SUBSTANCES[subOf(order[i - 1])].grip > SUBSTANCES[subOf(id)].grip);
        if (k < 1) return { ok: false, msg: 'Check the order of the cards on the rail.' };
        const a = t.pieces[order[k - 1]]; const b = t.pieces[order[k]];
        return { ok: false, msg: `${a.label} (${struct[subOf(a.id)]}) sits left of ${b.label} (${struct[subOf(b.id)]}); check which formula has an $\\ce{O-H}$ group and how polar each molecule is.` };
      },
      reward: {
        log: 'The lightest liquid held on hardest.',
        title: 'The Siphons Slacken',
        body: 'The order by heat is the reverse of the order by mass: water holds on hardest because of its hydrogen bonds, ethanol next, then acetone, and ether has only weak dipole–dipole forces and dispersion.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const flask = vapourFlask('flask', { x: 51, y: 31 }, { temps: HEATER_STEPS, outsides: OUTSIDE_STEPS, plot: true, w: 98 });
    const card = liquidCard('eth', 'ethanol', 'ethanol', { x: 112, y: 42 });
    return {
      id: 'p3-vent',
      title: 'Phase 3 · The Vent',
      briefing: {
        speaker: SPEAKER,
        body: 'Return to Bench 3. Set Outside pressure to $45\\text{ kPa}$, plot ethanol\'s vapor pressure curve with "Settle", and find the temperature where it crosses the amber line.'
      },
      prompt: `At what temperature does ethanol boil when the outside pressure is ${MOUNTAIN_KPA} kPa?`,
      entry: { id: 'bp', label: 'Ethanol boils at', unit: '°C' },
      widget,
      table: matterTable({ bounds: { w: 124, h: 66 }, recorder: { at: { x: 121.4, y: 45 }, size: { w: 5, h: 3.4 } }, pieces: [card], fixtures: [flask.fixture], zones: { slots: [flask.slot] } }),
      foes: UNDERTOW_FOE,
      encounter: {
        species: 'the undertow',
        act: 'Commit Reading',
        intent: 'The Undertow\'s vent opens onto a ridge where the air presses only lightly.'
      },
      hints: [
        'Use the ethanol card, the Heater and Outside dials, the "Settle" button and the number field.',
        'Compare the line of readings on the plot with the amber line for the outside pressure.',
        'Read the temperature where the plotted line meets the amber line, between two heater steps, and type it.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'bp');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type your answer in the field at the bottom.' };
        if (Math.abs(v - P3_BP) <= P3_TOL) return { ok: true };
        return { ok: false, msg: `At ${fixed(v, 0)} °C the flask's pressure is ${fixed(vaporPressure('ethanol', v), 1)} kPa, while the outside pressure is ${MOUNTAIN_KPA} kPa.` };
      },
      reward: {
        log: 'Ethanol reached the outside pressure well below its usual boiling point.',
        title: 'The Vent Closes',
        body: 'A liquid boils when its vapor pressure reaches the pressure outside it, so on a ridge ethanol boils far below the 78 °C it needs at sea level.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const rec = heatCurveFixture('rec', { x: 52, y: 28 }, {
      grams: P4_G, T0: 0, phase0: 'solid', title: 'Ice at 0 °C · 54.0 g', pulses: [4, 12, 40], pulseStart: 2, window: true, showHeat: false,
      plot: { xMin: 0, xMax: 45, yMin: -20, yMax: 120, xStep: 5, yStep: 20 }
    });
    return {
      id: 'p4-melt',
      title: 'Phase 4 · The Melt',
      briefing: {
        speaker: SPEAKER,
        body: 'Combine Bench 5\'s two rules: melting uses $q = n \\Delta H_{\\text{fus}}$ and warming liquid water uses $q = m c \\Delta T$. Add both stretches in kilojoules.'
      },
      prompt: 'How much heat melts 54.0 g of ice at 0 °C and warms the water to 100 °C, in kilojoules?',
      entry: { id: 'kj', label: 'Heat needed', unit: 'kJ' },
      widget,
      table: matterTable({
        bounds: { w: 126, h: 76 },
        layout: 'as-drawn',
        recorder: { at: { x: 123.4, y: 45 }, size: { w: 5, h: 3.4 } },
        fixtures: [rec, plaqueFixture('ref', 'Helpful Information', { x: 52, y: 65 }, [
          'Water: $4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$', 'Melting: $6.01\\text{ kJ/mol}$', '1 mol of water is 18.0 g'
        ], { w: 80 })]
      }),
      foes: UNDERTOW_FOE,
      encounter: {
        species: 'the undertow',
        act: 'Commit Heat',
        intent: 'The Undertow\'s ice armour must be melted and warmed before it lets go.'
      },
      hints: [
        'Use the recorder to see the path, the plate for the figures, and the field for your answer.',
        'Follow the sample from ice at 0 °C to water at 100 °C and count every stretch the line has, level or sloping.',
        'Find the heat for the melting stretch and the warming stretch using the values on the plate, then add them.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'kj');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the heat in kilojoules.' };
        if (Math.abs(v - P4_KJ) <= 0.5) return { ok: true };
        if (v > 1000) return { ok: false, msg: `${fixed(v, 0)} is in joules, not kilojoules.` };
        if (Math.abs(v - 22.6) <= 0.5) return { ok: false, msg: `${fixed(v, 1)} kJ only warms the liquid water to 100 °C; remember the ice at 0 °C must melt first.` };
        if (Math.abs(v - 18.0) <= 0.5) return { ok: false, msg: `${fixed(v, 1)} kJ only melts the ice at 0 °C; remember the water must also warm to 100 °C.` };
        return { ok: false, msg: `${fixed(v, 1)} kJ does not match the total heat needed to both melt 54.0 g of ice at 0 °C and warm the water to 100 °C.` };
      },
      reward: {
        log: 'The ice armor took about 40.6 kJ to melt and warm.',
        title: 'The Armor Melts',
        body: 'Melting 3.00 mol of ice takes 18.0 kJ and warming 54.0 g of water by 100 °C takes 22.6 kJ more: a level stretch of $n \\Delta H$ and a slope of $m c \\Delta T$, 40.6 kJ together.',
        math: {
          find: 'the heat to melt $54.0\\text{ g}$ of ice at $0\\,^\\circ\\text{C}$ and warm the water to $100\\,^\\circ\\text{C}$',
          steps: [
            { tex: 'n = \\frac{\\hl{54.0\\text{ g}}}{\\hl{18.0\\text{ g/mol}}} = \\hl{3.00\\text{ mol}}', say: 'Convert grams of water to moles.' },
            { tex: 'q_{\\text{melt}} = (\\hl{3.00\\text{ mol}})(\\hl{6.01\\text{ kJ/mol}}) = \\hl{18.0\\text{ kJ}}', say: 'Find the heat for the flat melting stretch.' },
            { tex: 'q_{\\text{warm}} = (\\hl{54.0\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{100\\,^\\circ\\text{C}}) = 22{,}594\\text{ J} = \\hl{22.6\\text{ kJ}}', say: 'Find the heat for the warming slope, then divide by 1000 to convert to kilojoules.' },
            { tex: 'q_{\\text{total}} = \\hl{18.0} + \\hl{22.6} = \\hl{40.6\\text{ kJ}}', say: 'Add both stretches together.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const fl = solutionFlask('flask', 2, 2, { stocks: P5.stocks, volume: P5.flask, showM: true });
    const plate = plaqueFixture('target', 'Target', { x: 92, y: 55 }, [`${P5.flask} mL of ${P5.wantM.toFixed(3)} M`], { w: 44 });
    return {
      id: 'p5-dose',
      title: 'Phase 5 · Dilution',
      briefing: {
        speaker: SPEAKER,
        body: 'Return to Bench 6\'s dilution rule, $M_1 V_1 = M_2 V_2$. Test stock volumes on the dial to find one step below and one above the target molarity, then solve for the exact volume.'
      },
      prompt: `How many mL of ${P5.stockM.toFixed(2)} M stock, topped up to ${P5.flask} mL, make a ${P5.wantM.toFixed(3)} M solution?`,
      entry: { id: 'ml', label: 'Stock needed', unit: 'mL' },
      widget,
      table: matterTable({
        bounds: { w: 118, h: 66 },
        layout: 'as-drawn',
        recorder: { at: { x: 115.4, y: 45 }, size: { w: 5, h: 3.4 } },
        pieces: [sample('stock', 'NaCl', 'Stock', { x: 92, y: 34 }, { made: true, stock: true, M: P5.stockM, shown: `${P5.stockM.toFixed(2)} M` })],
        fixtures: [fl.fixture, plate],
        zones: { slots: [fl.mouth] }
      }),
      foes: UNDERTOW_FOE,
      encounter: {
        species: 'the undertow',
        act: 'Commit Dilution',
        intent: 'The Undertow\'s brine is too concentrated; it must be diluted with water first.'
      },
      hints: [
        'Drag the stock into the flask and turn the "Stock volume added" dial, reading the molarity under the particle view.',
        'Compare the molarity at the two steps of the dial either side of the target molarity.',
        'The moles added from the stock are the moles that end up in the flask, so the molarity grows in step with the volume added.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'ml');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type your answer in the field at the bottom.' };
        if (Math.abs(v - P5_ML) <= 0.5) return { ok: true };
        if (v > P5.flask) return { ok: false, msg: `${v} mL is more than the ${P5.flask} mL flask holds.` };
        return { ok: false, msg: `${v} mL of ${P5.stockM.toFixed(2)} M stock in ${P5.flask} mL makes ${fixed(dilute(P5.stockM, v, P5.flask), 3)} M, and the target molarity is ${P5.wantM.toFixed(3)} M.` };
      },
      reward: {
        log: '50.0 mL of 1.50 M stock, topped up to 250 mL, is 0.300 M.',
        title: 'The Undertow Thins',
        body: 'Water changes the liters the moles share, not the moles: 50.0 mL of 1.50 M stock topped up to 250 mL is 0.300 M, and the brine (salty water) is too weak to hold the ice.',
        math: {
          find: 'the volume of $1.50\\text{ M}$ stock needed to make $250\\text{ mL}$ of $0.300\\text{ M}$ solution',
          steps: [
            { tex: 'M_1 V_1 = M_2 V_2', say: 'Diluting keeps solute moles equal.' },
            { tex: 'V_1 = \\frac{(\\hl{0.300\\text{ M}})(\\hl{250\\text{ mL}})}{\\hl{1.50\\text{ M}}} = \\hl{50.0\\text{ mL}}', say: 'Solve for the volume of stock solution needed.' }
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
  speaker: SPEAKER,
  clueAwarded: CLUE_ID,
  sections: [
    {
      heading: 'The Freeze',
      body: 'The Undertow held the harbor with the attractions between molecules: states told by how a flask behaves, attractions ranked by heat, boiling set by the pressure outside, heat counted stretch by stretch, and brine diluted by the liter.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const tryJar = id => [put(id, 'slot:press.well'), dial('press', 'squeeze', 4), { run: 'press' }];
const heatSteps = (list, wanted) => wanted.flatMap(T => [dial('flask', 'heat', list.indexOf(T) + 1), { run: 'flask' }]);
const pull = ids => ids.flatMap(id => [put(id, 'slot:probe.well'), { run: 'probe' }]);
const rail = order => order.map((id, i) => put(id, `rail:${i}`));

export const SOLUTIONS = [
  [...P1_JARS.flatMap(j => [...tryJar(j.id), put(j.id, `tray:${j.tray}`)])],
  [...pull(['ether']), ...rail(P2_BY_GRIP.map(idOf))],
  [put('eth', 'slot:flask.well'), dial('flask', 'outside', OUTSIDE_STEPS.length), ...heatSteps(HEATER_STEPS, [30, 40, 50, 60, 70]), typed('bp', Math.round(P3_BP))],
  [typed('kj', Math.round(P4_KJ * 10) / 10)],
  [put('stock', 'slot:flask.mouth'), dial('flask', 'stock', 2), typed('ml', Math.round(P5_ML))]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [...P1_JARS.flatMap(j => [...tryJar(j.id), put(j.id, `tray:${j.tray === 'gas' ? 'liquid' : j.tray}`)])],
  [...pull(['ether']), ...rail(['h2o', 'ethanol', 'acetone', 'ether'])],
  [typed('bp', 78)],
  [typed('kj', 22.6)],
  [typed('ml', 30)]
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
  // Clearing the last phase files the clue. The boss pays no XP, so this is not a rail.
  const bossCtx = {
    ...ctx,
    reportComplete() {
      ctx.reportComplete();
      session.recordClue?.(DEBRIEF.clueAwarded);
    }
  };
  const runner = createRunner(container, bossCtx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { P1_JARS, P2_BY_GRIP, P3_BP, P4_KJ, P5_ML, MOUNTAIN_KPA };

markFights(STAGES);
