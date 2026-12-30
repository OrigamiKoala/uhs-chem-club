/**
 * Unit 6 · Bench 3 — Liquids and Vapour (q3-boil)
 *
 * A pumping station on the matter kit (`table/kits/matter.js` and its vapour part `matter-vapour.js`): the FLASK seals a liquid with a
 * pressure gauge that rises and levels off, a Heater dial and an Outside dial. Eight stages and ONE click: the belief that water boils at
 * 100 °C, always. The prediction offers it, and the flask's own plot of pressure against temperature overturns it.
 *
 *   1  ether in a sealed flask with leaving/returning counters                         -> vapor pressure, equal rates
 *   2  ether, ethanol and water sealed at 25 °C, ranked by vapor pressure              -> weaker attractions, higher vapor pressure
 *   3  four samples at different temperatures, ranked the same way                     -> heat raises it
 *   4  PREDICT: at what temperature does water boil where the air pressure is 65 kPa?
 *   5  TEST: the plot of the flask's readings, the outside line, a typed figure        -> boiling point
 *   6  butane, n-pentane, acetone and water ranked by boiling point, from the probe    -> attraction sets it
 *   7  surface tension against the attraction of three liquids                         -> surface tension
 *   8  an equal cube of ice and of water, weighed, and two pictures of molecules       -> why ice floats
 *
 * THE WRONG MODEL IS ON THE TABLE. The prediction's first card is "it still boils at 100 °C"; stage 3 is the stage where a strong-attracting
 * liquid out-pushes a weak one because it is hot. A card that has been in the flask keeps what the pressure settled at.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, molCard, probeFixture, selectorFixture, dialAt, whereIs, note, stmt, fixed, probeRead, mleadFixture } from '../../table/kits/matter.js';
import { bubbleFixture } from '../../table/kits/matter-bubble.js';
import { flaskFixture, flaskRead, liquidCard, packCard, surfaceFixture, surfaceRows, cellFixture, fmtP } from '../../table/kits/matter-vapour.js';
import { SUBSTANCES, vaporPressure, boilingPoint, LIQUID_PROPS } from '../../engine/matterdata.js';
import {
  HEATER_STEPS, OUTSIDE_STEPS, MOUNTAIN_KPA, surfacePull, BOX_MASS, PICTURE_COUNT
} from '../../engine/matterdata-vapour.js';

export const meta = { stageCount: 8 };


export const VOCABULARY = [
  { term: /\bvapou?r pressure\b/i, introducedAt: 1 },
  { term: /\bboiling point\b/i, introducedAt: 5 },
  { term: /\bsurface tension\b/i, introducedAt: 8 }
];

/** Attractions are q2's; pressure in kPa is Bellows'; the lattice is Ligar's. */
export const BUILDS_ON = ['unit06/q2-grip', 'unit04/q1-knocks', 'unit03/q2-lattice'];

const SPEAKER = 'Vess';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const FLASK_WELL = 'slot:flask.well';
const PLATE_WELL = 'slot:plate.well';
const CELL_WELL = 'slot:cell.well';
const PROBE_WELL = 'slot:probe.well';
const QUEST_KEY = 'unit06/q3-boil';
const GUESS_LABEL = { always: 'that it still boils at 100 °C', lower: 'below 100 °C', higher: 'above 100 °C' };

const forceName = id => {
  const f = SUBSTANCES[id]?.force;
  return f === 'hydrogen' ? 'hydrogen bond' : f === 'dipole' ? 'dipole–dipole' : 'dispersion';
};
const mass = id => `${SUBSTANCES[id].M.toFixed(SUBSTANCES[id].M < 100 ? 1 : 0)} g/mol`;
/** A row of `n` cards along the bottom of the table. */
const at = (n, y = 54, x0 = 24, pitch = 22) => Array.from({ length: n }, (_, i) => ({ x: x0 + i * pitch, y }));
/** Where a card returns to when the flask is given another: along the bottom rail. */
const shelf = n => Array.from({ length: n }, (_, i) => ({ x: 65 + (i - (n - 1) / 2) * 26, y: 63 }));
const RAIL = (n, first, last) => ({ at: { x: 65, y: 63 }, size: { w: 118, h: 16 }, labelLift: 3.2, first, last });

/* ------------------------------------------------------------------
   THE FIGURES THE STAGES GRADE AGAINST (each recomputed in tools/lib/mirrowen/q3-boil.mjs from the CRC)
   ------------------------------------------------------------------ */

/** Stage 2: three liquids sealed at 25 °C. */
const S2_LIQ = ['ether', 'ethanol', 'H2O'];
const idOf = id => id.toLowerCase();
const byVp25 = ids => [...ids].sort((a, b) => vaporPressure(a, 25) - vaporPressure(b, 25));
export const VP25_ORDER = byVp25(S2_LIQ);

/** Stage 3: four samples of the same molecule (water) at different temperatures. */
const S3 = [
  { id: 'w80', sub: 'H2O', label: 'water', T: 80 },
  { id: 'w20', sub: 'H2O', label: 'water', T: 20 },
  { id: 'w60', sub: 'H2O', label: 'water', T: 60 },
  { id: 'w40', sub: 'H2O', label: 'water', T: 40 }
];
export const WARM_ORDER = [...S3].sort((a, b) => vaporPressure(a.sub, a.T) - vaporPressure(b.sub, b.T)).map(s => s.id);
const WARM_SLIP = [...S3].sort((a, b) => b.T - a.T).map(s => s.id);

/** Stage 5: water where the outside pressure is 65 kPa. */
export const BP_MOUNTAIN = boilingPoint('H2O', MOUNTAIN_KPA);
export const BP_TOL = 3;

/** Stage 6: boiling points of four molecules, ranked by what the probe reads. */
const S6 = ['C4H10', 'C5H12', 'acetone', 'H2O'];
export const BP_ORDER = [...S6].sort((a, b) => SUBSTANCES[a].bp - SUBSTANCES[b].bp);
const MASS_ORDER = [...S6].sort((a, b) => SUBSTANCES[a].M - SUBSTANCES[b].M);

/** Stage 7: three liquids; water has the highest attraction and the highest surface tension. */
const S7 = ['H2O', 'ethanol', 'hexane'];
const S7_OPTIONS = ['Water', 'Ethanol', 'Hexane', '—'];
const rankIds = (ids, f) => [...ids].sort((a, b) => f(a) - f(b));
export const GRIP_ORDER = rankIds(S7, id => SUBSTANCES[id].grip);
export const PULL_ORDER = rankIds(S7, surfacePull);
export const FOLLOWS = 1;

/** Stage 8: the open lattice holds fewer molecules in the same space; the lighter cube is the ice. */
export const ICE_PICTURE = 'pb';

/* ------------------------------------------------------------------
   MESSAGES
   ------------------------------------------------------------------ */

/** The refusal for a rank: the first neighbours that read the wrong way round, with what each read. */
function rankMiss(t, order, read, fmt, unit, instrument, name = id => t.pieces[id].label) {
  const cards = order.map(id => t.pieces[id]);
  if (cards.some(p => read(p) == null)) return { ok: false, msg: `Test every card on the rail in the ${instrument} first.` };
  const k = cards.findIndex((p, i) => i > 0 && read(cards[i - 1]) > read(p));
  if (k < 1) return { ok: false, msg: 'Check the order of the cards on the rail.' };
  const a = cards[k - 1]; const b = cards[k];
  const label = id => name(id).charAt(0).toUpperCase() + name(id).slice(1);
  return { ok: false, msg: `${label(a.id)} (${fmt(read(a))} ${unit}) is left of ${name(b.id)} (${fmt(read(b))} ${unit}), so they are out of order.` };
}

function railCheck(want, read, fmt, unit, instrument, name) {
  return state => {
    const t = state.table;
    const order = t.zones.rail.order;
    if (order.length < want.length) return { ok: false, notYet: true, msg: `Place all ${want.length} cards on the rail.` };
    const cards = order.map(id => t.pieces[id]);
    if (cards.some(p => read(p) == null)) return { ok: false, msg: `Test every card on the rail in the ${instrument} first.` };
    if (order.join() === want.join()) return { ok: true };
    return rankMiss(t, order, read, fmt, unit, instrument, name);
  };
}

const vpOf = p => p.props.vp;
const gripOf = p => p.props.grip;
const kj = v => (v < 1 ? (v + 1e-9).toFixed(2) : (v + 1e-9).toFixed(1));

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const flask = flaskFixture('flask', { x: 44, y: 23 });
    const ether = liquidCard('ether', 'ether', 'ether', { x: 44, y: 54 }, { shown: SUBSTANCES.ether.formula });
    const choices = [
      stmt('none', 'Going from liquid to vapor only', { x: 108, y: 10 }),
      stmt('more', 'Going from vapor to liquid only', { x: 108, y: 26 }),
      stmt('equal', 'Both at the same rate', { x: 108, y: 42 })
    ];
    return {
      id: 's1-equilibrium',
      title: 'Liquid and Vapor',
      choice: { slot: 'answer', options: ['none', 'more', 'equal'] },
      briefing: {
        speaker: SPEAKER,
        body: 'In a sealed flask, fast molecules escape the liquid as vapor, raising pressure in kilopascals (kPa; sea-level air is $101\\text{ kPa}$). Put ether in the flask, press "Settle", and watch the surface when pressure stops rising.',
        parts: [
          {
            title: 'Vapor and Kilopascals',
            body: 'Bench 2 showed that molecules in a liquid attract their neighbors. Still, fast molecules escape the surface into gas, called vapor. Pressure here is measured in kilopascals ($\\text{kPa}$); normal sea-level air is $101\\text{ kPa}$.'
          },
          {
            title: 'Watch the Surface',
            body: 'Place ether in the sealed flask and press "Settle". Watch the molecules crossing the liquid surface after the pressure levels off.'
          }
        ]
      },
      prompt: 'When the pressure stops rising, what are the molecules at the liquid surface doing?',
      widget,
      table: matterTable({
        bounds: { w: 132, h: 72 },
        recorder: { at: { x: 129.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [ether, ...choices],
        fixtures: [flask.fixture],
        zones: { slots: [flask.slot, { id: 'answer', label: 'At steady pressure', at: { x: 108, y: 58 }, size: { w: 40, h: 14 } }] }
      }),
      hints: [
        'Put ether in the flask and press "Settle", then choose an answer.',
        'Watch the molecules inside the flask once the pressure stops climbing.',
        'For the pressure to stay steady while molecules keep moving, escaping and returning must balance.'
      ],
      check(state) {
        const t = state.table;
        const card = Object.values(t.pieces).find(p => p.zone === 'slot:answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (!flaskRead(t, 'flask').valid) return { ok: false, msg: 'Put ether in the flask and press "Settle" first.' };
        if (card.id === 'equal') return { ok: true };
        if (card.id === 'none') return { ok: false, msg: 'If molecules only went from liquid to vapor, the number of vapor molecules and the pressure would keep climbing forever.' };
        return { ok: false, msg: 'If molecules only went from vapor to liquid, the vapor would disappear and the pressure would drop to zero.' };
      },
      reward: {
        log: 'Molecules move from liquid to vapor and from vapor to liquid at the same rate.',
        title: 'Vapor Pressure',
        body: 'Molecules keep leaving the liquid and returning from the vapor at the same rate. So the number of vapor molecules stays steady, and that steady pressure is the vapor pressure.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const flask = flaskFixture('flask', { x: 65, y: 23 });
    const pos = shelf(3);
    const cards = S2_LIQ.map((s, i) => liquidCard(idOf(s), s, SUBSTANCES[s].name.replace('diethyl ', ''), pos[i], { shown: forceName(s) }));
    return {
      id: 's2-sealed',
      title: 'Sealed Liquids',
      briefing: {
        speaker: SPEAKER,
        see: 'vapor-surface',
        body: 'In a closed flask, the steady pressure of the vapor above a liquid is its vapor pressure. Test three liquids at $25\\,^\\circ\\text{C}$ to compare how their attractions affect it.',
        parts: [
          {
            title: 'Vapor Pressure',
            see: 'vapor-surface',
            body: 'Stage 1 showed that a sealed flask settles when escaping and returning rates balance. That steady pressure is called the vapor pressure.'
          },
          {
            title: 'Comparing Three Liquids',
            body: 'Each liquid card names its strongest intermolecular force from Bench 2. Test all three at $25\\,^\\circ\\text{C}$ to see how attraction strength affects vapor pressure.'
          }
        ]
      },
      prompt: 'Order the three liquids from lowest vapor pressure to highest.',
      widget,
      table: matterTable({
        bounds: { w: 130, h: 76 },
        layout: 'as-drawn',
        recorder: { at: { x: 127.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [flask.fixture],
        zones: { slots: [flask.slot], rail: { ...RAIL(3, 'Lowest vapor pressure', 'Highest vapor pressure'), items: cards.map(c => c.id) } }
      }),
      hints: [
        'Test each liquid in the flask with "Settle", then order them on the rail.',
        'Compare the vapor pressure (kPa) each liquid settled at with the attraction named on its card.',
        'Weaker intermolecular forces let molecules escape into the vapor more easily, producing a higher vapor pressure.'
      ],
      check: railCheck(VP25_ORDER.map(idOf), vpOf, fmtP, 'kPa', 'flask'),
      reward: {
        log: 'Weaker intermolecular forces gave a higher vapor pressure.',
        title: 'Intermolecular Forces Set Vapor Pressure',
        body: 'Weaker intermolecular forces let molecules escape the liquid more easily, putting more molecules in the vapor and producing a higher vapor pressure.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const flask = flaskFixture('flask', { x: 65, y: 23 });
    const pos = shelf(4);
    const cards = S3.map((s, i) => liquidCard(s.id, s.sub, s.label, pos[i], { shown: `${s.T} °C`, T: s.T }));
    return {
      id: 's3-warm',
      title: 'Temperature and Vapor Pressure',
      briefing: {
        speaker: SPEAKER,
        body: 'Stage 2 held temperature fixed at $25\\,^\\circ\\text{C}$ and changed the liquid. Now keep the liquid fixed as water and test how temperature changes vapor pressure.'
      },
      prompt: 'Order the four water samples from lowest vapor pressure to highest.',
      widget,
      table: matterTable({
        bounds: { w: 130, h: 76 },
        layout: 'as-drawn',
        recorder: { at: { x: 127.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [flask.fixture],
        zones: { slots: [flask.slot], rail: { ...RAIL(4, 'Lowest vapor pressure', 'Highest vapor pressure'), items: cards.map(c => c.id) } }
      }),
      hints: [
        'Test each water sample in the flask with "Settle", then order them on the rail.',
        'Compare the vapor pressure each sample reached at the temperature printed on its card.',
        'Warmer molecules move faster, so ask which sample has the most molecules moving fast enough to leave the surface.'
      ],
      check: railCheck(WARM_ORDER, vpOf, fmtP, 'kPa', 'flask', id => `${S3.find(s => s.id === id).label} at ${S3.find(s => s.id === id).T} °C`),
      reward: {
        log: 'Warmer water always reached a higher vapor pressure.',
        title: 'Temperature Raises Vapor Pressure',
        body: 'At higher temperatures, molecules move faster and more of them have enough energy to escape the liquid, so vapor pressure climbs steeply with temperature.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict',
    title: 'On the Mountain',
    choice: { slot: 'guess', options: ['always', 'lower', 'higher'] },
    // A PREDICT STAGE: the flask is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'At $100\\,^\\circ\\text{C}$, water\'s vapor pressure equals sea-level air pressure ($101\\text{ kPa}$), letting vapor bubbles form inside. Predict what happens on a mountain where air pressure is only $65\\text{ kPa}$.',
      parts: [
        {
          title: 'What Boiling Requires',
          body: 'Water boils at $100\\,^\\circ\\text{C}$ at sea level because its vapor pressure reaches $101\\text{ kPa}$, matching the outside air pressing down on the surface.'
        },
        {
          title: 'Make a Prediction',
          body: 'On a mountain, outside air pressure is only $65\\text{ kPa}$. Knowing from Stage 3 how vapor pressure changes with temperature, predict when water boils there.'
        }
      ]
    },
    prompt: `Predict: On a mountain where air pressure is lower (${MOUNTAIN_KPA} kPa instead of 101 kPa), will water boil below, above, or at 100 °C?`,
    widget,
    table: matterTable({
      bounds: { w: 112, h: 74 },
      recorder: { at: { x: 109.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
      pieces: [
        note('always', 'It still boils at 100 °C', { x: 28, y: 9 }),
        note('lower', 'It boils below 100 °C', { x: 84, y: 9 }),
        note('higher', 'It boils above 100 °C', { x: 28, y: 62 })
      ],
      fixtures: [mleadFixture('lead', { x: 56, y: 36 }, { scene: 'sealed', w: 64, h: 34, title: 'Watch first' })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 84, y: 61 }, size: { w: 40, h: 14 } }] }
    }),
    hints: [
      'Read all three predictions before you pick one.',
      'Think about how vapor pressure changes as a liquid warms.',
      'Pick the boiling behavior you expect at lower outside pressure.'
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
      body: 'Next, heat water in the flask at 65 kPa outside pressure and watch when bubbles begin to form.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const flask = flaskFixture('flask', { x: 51, y: 31 }, { temps: HEATER_STEPS, outsides: OUTSIDE_STEPS, plot: true, w: 98 });
    const water = liquidCard('h2o', 'H2O', 'water', { x: 112, y: 31 }, { shown: SUBSTANCES.H2O.formula });
    return {
      id: 's5-boil',
      title: 'Where It Boils',
      briefing: {
        speaker: SPEAKER,
        body: 'Set the Outside pressure dial to $65\\text{ kPa}$ to draw the target line on the plot. Step the Heater with "Settle" to find the temperature where water\'s curve crosses that line.',
        parts: [
          {
            title: 'Test Your Prediction',
            body: 'Put water in the flask and set the Outside pressure dial to $65\\text{ kPa}$. That draws an amber target line across the graph.'
          },
          {
            title: 'Reading Between Steps',
            body: 'Step the Heater dial up and press "Settle" to plot points below and above the line. Read the crossing temperature along the horizontal axis between those two steps.'
          }
        ]
      },
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted ${GUESS_LABEL[guess]}. At what temperature does water boil when the outside pressure is ${MOUNTAIN_KPA} kPa?`
          : `At what temperature does water boil when the outside pressure is ${MOUNTAIN_KPA} kPa?`;
      },
      entry: { id: 'bp', label: 'Water boils at', unit: '°C' },
      widget,
      table: matterTable({ bounds: { w: 124, h: 66 }, recorder: { at: { x: 121.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: [water], fixtures: [flask.fixture], zones: { slots: [flask.slot] } }),
      hints: [
        'Put water in the flask, set the Outside pressure dial to 65 kPa, step the Heater dial, and press "Settle".',
        'Watch the plotted vapor pressure curve against the 65 kPa outside pressure line, and notice when boiling starts.',
        'Bubbles of vapor can form once the vapor pressure has risen to match the pressure pressing on the surface.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'bp');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter your answer in the field at the bottom.' };
        if (Math.abs(v - BP_MOUNTAIN) <= BP_TOL) return { ok: true };
        return { ok: false, msg: `At ${fixed(v, 0)} °C, water's vapor pressure is ${fmtP(vaporPressure('H2O', v))} kPa, which does not match the ${MOUNTAIN_KPA} kPa outside pressure.` };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = guess === 'lower' ? 'The flask matched your prediction. ' : guess && GUESS_LABEL[guess] ? 'The flask disagreed with your prediction. ' : '';
        return {
          log: 'Water boiled at 88 °C when the outside pressure was 65 kPa.',
          title: 'Boiling Point',
          body: `${verdict}Water boiled as soon as its vapor pressure reached the 65 kPa outside air pressure, at 88 °C instead of 100 °C.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const choices = [
      note('match', 'Vapor bubbles grow once vapor pressure matches outside air pressure', { x: 36, y: 57 }, { w: 64 }),
      note('weaker', 'Water molecules form weaker hydrogen bonds at high altitude', { x: 106, y: 57 }, { w: 64 }),
      note('hotter', 'Heaters deliver more heat energy on a mountain than at sea level', { x: 36, y: 78 }, { w: 64 })
    ];
    return {
      id: 's5b-why-boil',
      title: 'Why Boiling Point Drops',
      choice: { slot: 'why', options: ['match', 'weaker', 'hotter'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Stage 5 showed water boils at $88\\,^\\circ\\text{C}$ under $65\\text{ kPa}$ of air pressure. Use the cutaway bubble view to see why a bubble survives or collapses inside the liquid.'
      },
      prompt: 'Why did water boil at a lower temperature when the outside air pressure was 65 kPa?',
      widget,
      table: matterTable({
        bounds: { w: 146, h: 88 },
        layout: 'as-drawn',
        recorder: { at: { x: 143.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: choices,
        fixtures: [bubbleFixture('inside', { x: 73, y: 24 }, { w: 80, h: 44 })],
        zones: { slots: [{ id: 'why', label: 'Why it boils lower', at: { x: 106, y: 75 }, size: { w: 46, h: 14 } }] }
      }),
      hints: [
        'Set the Outside air dial to each pressure and step the Water dial up until the bubble lives.',
        'Look back at what the vapor pressure had to reach before bubbles formed inside the liquid.',
        'The outside air presses down on the liquid surface; bubbles can only grow once the vapor pressure inside matches it.'
      ],
      check(state) {
        const t = state.table;
        const card = choices.find(c => t.pieces[c.id].zone === 'slot:why');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an explanation.' };
        if (card.id === 'match') return { ok: true };
        if (card.id === 'weaker') return { ok: false, msg: 'Water molecules have the exact same hydrogen bonds everywhere; only the outside air pressure changed.' };
        return { ok: false, msg: 'The thermometer measures the water itself, which genuinely boiled at 88 °C instead of 100 °C.' };
      },
      reward: {
        log: 'Lower outside pressure means vapor pressure reaches it at a lower temperature.',
        title: 'Why Boiling Point Depends on Pressure',
        body: 'A liquid boils when its vapor pressure equals the outside air pressure so bubbles can form inside it. Lower outside pressure requires less vapor pressure, which is reached at a lower temperature.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const probe = probeFixture('probe', { x: 60, y: 21 });
    const pos = [{ x: 24, y: 59 }, { x: 48, y: 59 }, { x: 72, y: 59 }, { x: 96, y: 59 }];
    const names = { C4H10: 'butane', C5H12: 'n-pentane', acetone: 'acetone', H2O: 'water' };
    const cards = S6.map((s, i) => molCard(idOf(s), s, names[s], pos[i], { dipoles: SUBSTANCES[s].polar, shown: SUBSTANCES[s].formula }));
    return {
      id: 's6-rank',
      title: 'Four Boiling Points',
      briefing: {
        speaker: SPEAKER,
        body: 'Stronger attractions lower a liquid\'s vapor pressure, so it must be heated higher to match outside air pressure. Use the probe to compare the four liquids.',
        parts: [
          {
            title: 'Linking Benches 2 and 3',
            body: 'From Stage 2, stronger intermolecular forces give a lower vapor pressure. From Stages 5 and 6, boiling happens when vapor pressure reaches outside air pressure.'
          },
          {
            title: 'From Attractions to Boiling Point',
            body: 'Separate all four liquids in Bench 2\'s probe (measuring $\\text{kJ/mol}$ to pull one mole apart), then rank their boiling points from lowest to highest.'
          }
        ]
      },
      prompt: 'Order the four liquids from lowest boiling point to highest.',
      widget,
      table: matterTable({
        bounds: { w: 120, h: 70 },
        layout: 'as-drawn',
        recorder: { at: { x: 117.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [probe.fixture],
        zones: { slots: [probe.slot], rail: { at: { x: 60, y: 59 }, size: { w: 110, h: 16 }, labelLift: 3.2, first: 'Lowest boiling point', last: 'Highest boiling point', items: cards.map(c => c.id) } }
      }),
      hints: [
        'Separate each liquid in the probe, then order them on the rail.',
        'Compare the energy each liquid needed in the probe with the others.',
        'Stronger attractions require more energy to separate and lead to a higher boiling point.'
      ],
      check: state => {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 4) return { ok: false, notYet: true, msg: 'Place all 4 cards on the rail.' };
        const cards = order.map(id => t.pieces[id]);
        if (cards.some(p => gripOf(p) == null)) return { ok: false, msg: 'Test every card on the rail in the probe first.' };
        const want = BP_ORDER.map(idOf);
        if (order.join() === want.join()) return { ok: true };
        const rank = p => want.indexOf(p.id);
        const k = cards.findIndex((p, i) => i > 0 && rank(cards[i - 1]) > rank(p));
        if (k < 1) return { ok: false, msg: 'Check the order of the cards on the rail.' };
        const a = cards[k - 1]; const b = cards[k];
        const aName = a.label.charAt(0).toUpperCase() + a.label.slice(1);
        return { ok: false, msg: `${aName} (${kj(gripOf(a))} kJ) is left of ${b.label} (${kj(gripOf(b))} kJ), so their boiling points are out of order.` };
      },
      reward: {
        log: 'Water boiled at a much higher temperature than heavier butane.',
        title: 'Intermolecular Forces Set the Boiling Point',
        body: 'Boiling separates molecules from their neighbors, so stronger intermolecular forces give a higher boiling point. Even though water is lighter than butane, its hydrogen bonds make it boil at a much higher temperature.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const plate = surfaceFixture('plate', { x: 38, y: 23 });
    const answer = selectorFixture('answer', 'Highest surface tension', { x: 100, y: 23 }, { options: S7_OPTIONS, start: S7_OPTIONS.length, w: 46 });
    const pos = at(3, 55, 36, 26);
    const names = { H2O: 'water', ethanol: 'ethanol', hexane: 'hexane' };
    const cards = S7.map((s, i) => liquidCard(idOf(s), s, names[s], pos[i], { shown: SUBSTANCES[s].formula }));
    return {
      id: 's7-surface',
      title: 'Surface Tension',
      briefing: {
        speaker: SPEAKER,
        body: 'Surface molecules have neighbors beside and below them pulling them inward, which creates surface tension. It is measured in $\\text{mN/m}$ (millinewtons per meter of surface edge).',
        parts: [
          {
            title: 'Why a Surface Resists Stretching',
            body: 'Those same intermolecular attractions that set boiling points also shape a liquid\'s surface. Surface molecules have no liquid neighbors above them, so neighbors below and beside pull them inward.'
          },
          {
            title: 'Measuring Surface Tension',
            body: 'Surface tension measures how strongly a liquid\'s surface resists being stretched or broken, in $\\text{mN/m}$ (millinewtons of force per meter of edge; a newton is a unit of force). Test all three liquids on the plate to compare them.'
          }
        ]
      },
      prompt: 'Which of the three liquids has the highest surface tension?',
      widget,
      table: matterTable({ bounds: { w: 126, h: 68 }, recorder: { at: { x: 123.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: cards, fixtures: [plate.fixture, answer], zones: { slots: [plate.slot] } }),
      hints: [
        'Test each liquid on the plate with "Test", then set the answer dial.',
        'Compare the surface tension reading (mN/m) for each liquid on the surface plate.',
        'Stronger attractions between molecules hold the liquid surface together more tightly.'
      ],
      check(state) {
        const t = state.table;
        const v = dialAt(t, 'answer', 'value');
        if (v === S7_OPTIONS.length) return { ok: false, notYet: true, msg: 'Point the answer dial at one of the three liquids.' };
        if (v === FOLLOWS) return { ok: true };
        const rows = surfaceRows(t, 'plate');
        if (rows.length < S7.length) return { ok: false, msg: `You have tested ${rows.length} of the 3 liquids; test all three on the plate first.` };
        const picked = S7_OPTIONS[v - 1];
        return { ok: false, msg: `${picked} read ${surfacePull(S7[v - 1]).toFixed(1)} mN/m; compare all three readings on the plate.` };
      },
      reward: {
        log: 'Water had the highest surface tension.',
        title: 'Surface Tension',
        body: 'Water has the highest surface tension because its molecules attract each other most strongly, making its surface hardest to stretch or break.'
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
      body: 'Fast surface molecules escape into vapor even on cool days, drying puddles below boiling. In a sealed flask vapor pressure increases with temperature and decreases when attractions are stronger. Boiling occurs when vapor pressure reaches outside pressure, and attractions also set surface tension.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const settle = { run: 'flask' };
const rail = order => order.map((id, i) => put(id, `rail:${i}`));
const settleAll = ids => ids.flatMap(id => [put(id, FLASK_WELL), settle]);
const heatSteps = (list, wanted) => wanted.flatMap(T => [dial('flask', 'heat', list.indexOf(T) + 1), settle]);
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const SEALED_ALL = ['ether', 'ethanol', 'h2o'];

export const SOLUTIONS = [
  [put('ether', FLASK_WELL), settle, put('equal', 'slot:answer')],
  [...settleAll(SEALED_ALL), ...rail(VP25_ORDER.map(idOf))],
  [...settleAll(S3.map(s => s.id)), ...rail(WARM_ORDER)],
  [put('lower', 'slot:guess')],
  [put('h2o', FLASK_WELL), dial('flask', 'outside', 3), ...heatSteps(HEATER_STEPS, [60, 70, 80, 90, 100]), typed('bp', '88')],
  [put('match', 'slot:why')],
  [...S6.flatMap(s => [put(idOf(s), PROBE_WELL), { run: 'probe' }]), ...rail(BP_ORDER.map(idOf))],
  [...S7.flatMap(s => [put(idOf(s), PLATE_WELL), { run: 'plate' }]), dial('answer', 'value', FOLLOWS)]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [put('ether', FLASK_WELL), settle, put('more', 'slot:answer')],
  [...settleAll(SEALED_ALL), ...rail([...VP25_ORDER].reverse().map(idOf))],
  [...settleAll(S3.map(s => s.id)), ...rail(WARM_SLIP)],
  [],
  [put('h2o', FLASK_WELL), dial('flask', 'outside', 3), ...heatSteps(HEATER_STEPS, [60, 80, 100]), typed('bp', '100')],
  [put('weaker', 'slot:why')],
  [...S6.flatMap(s => [put(idOf(s), PROBE_WELL), { run: 'probe' }]), ...rail(MASS_ORDER.map(idOf))],
  [...S7.flatMap(s => [put(idOf(s), PLATE_WELL), { run: 'plate' }]), dial('answer', 'value', 2)]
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
  VP25_ORDER, WARM_ORDER, WARM_SLIP, BP_MOUNTAIN, BP_TOL, BP_ORDER, MASS_ORDER, GRIP_ORDER, PULL_ORDER, FOLLOWS, S7_OPTIONS,
  BOX_MASS, PICTURE_COUNT, S3, HEATER_STEPS, OUTSIDE_STEPS, LIQUID_PROPS
};
export { probeRead };
